import { parseVideoUrl } from './url-parser.js';
import { fetchVideoMetadata } from './metadata.js';
import { promptForVideoUrl, closeActiveVideoUrlPrompt } from './url-prompt.js';
import { findProperty, applyDefaultStatus, enrichVideoRecord } from './enricher.js';

const DEFAULT_CONFIG = {
	autoFillOnLinkChange: true,
	defaultStatus: 'Not Started',
	humanCollectionName: 'Humans',
	uploadBannerAsBlob: true,
	bannerFormat: 'webp',
	bannerQuality: 0.8,
	bannerMaxWidth: 1280,
	fields: {
		status: 'Status',
		author: 'Author',
		link: 'Link'
	}
};

/**
 * Insert a clickable record reference segment (renders with the collection icon + record title)
 * at the given character offset inside a line item's segments array.
 *
 * @param {Array<{type: string, text: any}>} segments
 * @param {string} recordGuid
 * @param {number|null} caretOffset
 * @returns {Array<{type: string, text: any}>}
 */
export function insertRefAtOffset(segments, recordGuid, caretOffset) {
	const refSeg = { type: 'ref', text: { guid: recordGuid } };
	const list = Array.isArray(segments)
		? segments.map((s) => ({ type: s.type, text: s.text }))
		: [];

	if (list.length === 0 || (list.length === 1 && list[0].type === 'text' && list[0].text === '')) {
		return [refSeg, { type: 'text', text: ' ' }];
	}

	if (typeof caretOffset !== 'number' || caretOffset < 0 || Number.isNaN(caretOffset)) {
		const last = list[list.length - 1];
		const needsLeadingSpace = last?.type === 'text' && typeof last.text === 'string' && last.text.length > 0 && !/\s$/.test(last.text);
		if (needsLeadingSpace) return [...list, { type: 'text', text: ' ' }, refSeg, { type: 'text', text: ' ' }];
		return [...list, refSeg, { type: 'text', text: ' ' }];
	}

	let rem = Math.max(0, Math.floor(caretOffset));
	const out = [];
	let inserted = false;

	for (const seg of list) {
		if (!inserted) {
			if (typeof seg.text === 'string') {
				const len = seg.text.length;
				if (rem <= len) {
					const before = seg.text.slice(0, rem);
					const after = seg.text.slice(rem);
					if (before) out.push({ type: seg.type, text: before });
					out.push(refSeg);
					if (after) out.push({ type: seg.type, text: after });
					else out.push({ type: 'text', text: ' ' });
					inserted = true;
					continue;
				}
				rem -= len;
			} else {
				const segLen = typeof seg.text?.title === 'string' ? seg.text.title.length : 1;
				if (rem === 0) {
					out.push(refSeg, seg);
					inserted = true;
					continue;
				}
				rem = Math.max(0, rem - segLen);
			}
		}
		out.push(seg);
	}

	if (!inserted) {
		out.push(refSeg, { type: 'text', text: ' ' });
	}
	return out;
}

/**
 * Find the Thymer line item GUID and character offset for the current DOM selection.
 * @returns {{lineGuid: string, offset: number|null} | null}
 */
function captureCursorSnapshot() {
	if (typeof window === 'undefined' || typeof document === 'undefined') return null;
	const sel = window.getSelection?.();
	const startNode = sel?.anchorNode || document.activeElement;
	if (!startNode) return null;

	let el = startNode.nodeType === 1 ? startNode : startNode.parentElement;
	let lineEl = null;
	let lineGuid = null;

	while (el && el !== document.body) {
		const candidate =
			el.getAttribute?.('data-guid') ||
			el.getAttribute?.('data-item-guid') ||
			el.getAttribute?.('data-line-guid') ||
			el.dataset?.guid ||
			el.dataset?.itemGuid ||
			el.dataset?.lineGuid;
		if (candidate && typeof candidate === 'string') {
			lineEl = el;
			lineGuid = candidate;
			break;
		}
		el = el.parentElement;
	}

	if (!lineGuid) return null;

	let offset = null;
	if (sel && sel.rangeCount > 0 && lineEl && lineEl.contains(sel.anchorNode)) {
		try {
			const range = document.createRange();
			range.selectNodeContents(lineEl);
			range.setEnd(sel.anchorNode, sel.anchorOffset);
			offset = range.toString().length;
		} catch {
			offset = null;
		}
	}

	return { lineGuid, offset };
}

export class Plugin extends CollectionPlugin {
	onLoad() {
		this._unloaded = false;
		this._eventIds = [];
		this._uiHandles = [];
		this._processingRecords = new Set();
		this._lastProcessedUrl = new Map();
		this._handledNewVideoGuids = new Set();
		this._isAutoPromptOpen = false;
		this._skipAutoPrompt = false;
		this._autoPromptTimers = new Set();
		this._lastCursorSnapshot = null;
		this._cursorDebounceTimer = null;
		this._onSelectionChange = null;
		this._onPaletteShortcut = null;

		this._config = this._loadConfig();
		this._bindCursorTracker();
		this._registerCommands();
		this._registerEventHandlers();
	}

	onUnload() {
		this._unloaded = true;
		for (const tid of this._autoPromptTimers || []) clearTimeout(tid);
		this._autoPromptTimers?.clear();
		closeActiveVideoUrlPrompt();
		if (this._cursorDebounceTimer !== null) {
			clearTimeout(this._cursorDebounceTimer);
			this._cursorDebounceTimer = null;
		}
		if (this._onSelectionChange && typeof document !== 'undefined') {
			document.removeEventListener('selectionchange', this._onSelectionChange);
			this._onSelectionChange = null;
		}
		if (this._onPaletteShortcut && typeof window !== 'undefined') {
			window.removeEventListener('keydown', this._onPaletteShortcut, true);
			this._onPaletteShortcut = null;
		}
		for (const id of this._eventIds || []) {
			this.events.off(id);
		}
		for (const handle of this._uiHandles || []) {
			if (handle && typeof handle.remove === 'function') {
				handle.remove();
			}
		}
		this._eventIds = [];
		this._uiHandles = [];
		this._processingRecords?.clear();
		this._lastProcessedUrl?.clear();
		this._handledNewVideoGuids?.clear();
		this._isAutoPromptOpen = false;
		this._lastCursorSnapshot = null;
	}

	_bindCursorTracker() {
		if (typeof document === 'undefined') return;
		const captureNow = () => {
			const snap = captureCursorSnapshot();
			if (snap) this._lastCursorSnapshot = snap;
		};
		this._onSelectionChange = () => {
			if (this._cursorDebounceTimer !== null) clearTimeout(this._cursorDebounceTimer);
			this._cursorDebounceTimer = setTimeout(() => {
				this._cursorDebounceTimer = null;
				captureNow();
			}, 250);
		};
		this._onPaletteShortcut = (ev) => {
			if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'p' || ev.key === 'P' || ev.key === 'k' || ev.key === 'K')) {
				captureNow();
			}
		};
		document.addEventListener('selectionchange', this._onSelectionChange);
		if (typeof window !== 'undefined') {
			window.addEventListener('keydown', this._onPaletteShortcut, true);
		}
	}

	_loadConfig() {
		const raw = this.getConfiguration()?.custom || {};
		return {
			...DEFAULT_CONFIG,
			...raw,
			fields: {
				...DEFAULT_CONFIG.fields,
				...(raw.fields || {})
			}
		};
	}

	_registerCommands() {
		this._uiHandles.push(
			this.ui.addCommandPaletteCommand({
				label: 'Videos: Add Video from URL',
				icon: 'movie',
				onSelected: () => this._handleAddVideoFromUrl()
			})
		);

		this._uiHandles.push(
			this.ui.addCommandPaletteCommand({
				label: 'Videos: Update Current Video',
				icon: 'refresh',
				onSelected: () => this._handleUpdateCurrentVideo()
			})
		);
	}

	_registerEventHandlers() {
		this._eventIds.push(
			this.events.on('record.created', (ev) => {
				if (!ev.source?.isLocal) return;
				const record = ev.getRecord();
				if (!record) return;
				applyDefaultStatus(record, this._config);
				if (this._skipAutoPrompt) return;
				this._handleAutoOpenNewVideo(record);
			})
		);

		this._eventIds.push(
			this.events.on('record.updated', (ev) => {
				if (!ev.source?.isLocal) return;
				if (!this._config.autoFillOnLinkChange) return;
				this._handleRecordUpdated(ev);
			})
		);
	}

	async _openRecordInPanel(recordGuid) {
		if (!recordGuid) return;
		const navTarget = {
			type: typeof NAVIGATION_PANEL_EDITOR !== 'undefined' ? NAVIGATION_PANEL_EDITOR : 'edit_panel',
			rootId: recordGuid,
			subId: null,
			workspaceGuid: null
		};
		let panel = this.ui.getActivePanel();
		if (!panel && typeof this.ui.createPanel === 'function') {
			panel = await this.ui.createPanel();
		}
		if (panel && typeof panel.navigateTo === 'function') {
			await panel.navigateTo(navTarget);
		}
	}

	async _handleAutoOpenNewVideo(record) {
		if (!record?.guid) return;
		if (this._handledNewVideoGuids.has(record.guid) || this._isAutoPromptOpen) return;
		this._handledNewVideoGuids.add(record.guid);

		// Wait briefly in case the caller sets Link right after creation
		await new Promise((r) => {
			const tid = setTimeout(() => {
				this._autoPromptTimers?.delete(tid);
				r();
			}, 120);
			this._autoPromptTimers?.add(tid);
		});
		if (this._unloaded || this._handledNewVideoGuids === null) return;
		if (this._processingRecords.has(record.guid)) return;

		// Ensure this record actually belongs to Videos (has the Link/URL property)
		const linkProp = findProperty(record, this._config.fields.link);
		if (!linkProp || linkProp.text?.()) return;

		await this._openRecordInPanel(record.guid);

		this._isAutoPromptOpen = true;
		let rawUrl = null;
		try {
			rawUrl = await promptForVideoUrl(this.ui);
		} finally {
			this._isAutoPromptOpen = false;
		}
		if (!rawUrl || this._unloaded) return;

		const parsed = parseVideoUrl(rawUrl);
		if (!parsed) {
			this.ui.addToaster({
				title: 'Invalid video URL',
				message: 'Please enter a valid http(s) video URL.',
				dismissible: true,
				autoDestroyTime: 5000
			});
			return;
		}

		await this._runEnrichment(record, parsed.normalizedUrl, true, true);
	}

	async _handleAddVideoFromUrl() {
		// Capture cursor position BEFORE opening the modal (which steals focus)
		const cursorSnapshot = captureCursorSnapshot() || this._lastCursorSnapshot;

		const rawUrl = await promptForVideoUrl(this.ui);
		if (!rawUrl) return;

		const parsed = parseVideoUrl(rawUrl);
		if (!parsed) {
			this.ui.addToaster({
				title: 'Invalid video URL',
				message: 'Please enter a valid http(s) video URL.',
				dismissible: true,
				autoDestroyTime: 5000
			});
			return;
		}

		// Fetch metadata first so we can create the record with the real video title
		const metadata = await fetchVideoMetadata(parsed);
		const title = metadata.title || parsed.normalizedUrl;

		const newGuid = this.collection.createRecord(title);
		if (!newGuid) {
			this.ui.addToaster({
				title: 'Failed to create video',
				message: 'Could not create a new record in this collection.',
				dismissible: true,
				autoDestroyTime: 5000
			});
			return;
		}
		this._handledNewVideoGuids.add(newGuid);

		// Insert clickable record link with icon where the cursor was
		if (cursorSnapshot?.lineGuid) {
			try {
				const lineItem = await this.data.getLineItem(cursorSnapshot.lineGuid);
				if (lineItem) {
					const nextSegments = insertRefAtOffset(lineItem.segments, newGuid, cursorSnapshot.offset);
					await lineItem.setSegments(nextSegments);
				}
			} catch {
				// Non-fatal: still enrich and navigate to the newly created video
			}
		}

		// Navigate active panel to the newly created video record immediately so the UI feels instant
		await this._openRecordInPanel(newGuid);

		const record = this.data.getRecord(newGuid);
		if (record) {
			await this._runEnrichment(record, parsed.normalizedUrl, true, false, metadata);
		}
	}

	async _handleUpdateCurrentVideo() {
		const panel = this.ui.getActivePanel();
		const record = panel?.getActiveRecord();
		if (!record) {
			this.ui.addToaster({
				title: 'No video open',
				message: 'Open a video record before running Update Current Video.',
				dismissible: true,
				autoDestroyTime: 4000
			});
			return;
		}

		const linkProp = findProperty(record, this._config.fields.link);
		const rawUrl = linkProp?.text?.();
		if (!rawUrl) {
			this.ui.addToaster({
				title: 'Missing Link',
				message: `Add a URL to "${this._config.fields.link}" first.`,
				dismissible: true,
				autoDestroyTime: 4000
			});
			return;
		}

		const result = await this._runEnrichment(record, rawUrl, true, true);
		if (result?.ok) {
			const bannerNote = result.bannerMode === 'blob'
				? 'Banner saved offline'
				: result.bannerMode === 'url'
					? 'Banner linked via URL (offline upload unavailable)'
					: 'No banner found';
			this.ui.addToaster({
				title: 'Video updated',
				message: bannerNote,
				dismissible: true,
				autoDestroyTime: 4000
			});
		}
	}

	_getLinkFieldId() {
		const target = (this._config?.fields?.link || 'Link').trim().toLowerCase();
		const fields = this.getConfiguration()?.fields || [];
		const match = fields.find(
			(f) => f?.label?.trim().toLowerCase() === target || f?.id?.trim().toLowerCase() === target
		);
		return match?.id || null;
	}

	_handleRecordUpdated(ev) {
		const record = ev.getRecord();
		if (!record) return;
		if (this._processingRecords.has(record.guid)) return;

		// Only react when the Link property itself was modified in this event
		const linkFieldId = this._getLinkFieldId();
		const changedProps = ev.properties;
		if (!changedProps || typeof changedProps !== 'object') return;

		const changedKeys = Object.keys(changedProps);
		const linkChanged = linkFieldId
			? changedKeys.includes(linkFieldId)
			: changedKeys.some((k) => k.toLowerCase() === (this._config.fields.link || 'Link').toLowerCase());
		if (!linkChanged) return;

		const linkProp = findProperty(record, this._config.fields.link);
		const rawUrl = linkProp?.text?.();
		if (!rawUrl) {
			this._lastProcessedUrl.delete(record.guid);
			return;
		}

		const parsed = parseVideoUrl(rawUrl);
		if (!parsed) return;

		const lastUrl = this._lastProcessedUrl.get(record.guid);
		if (lastUrl === parsed.normalizedUrl) return;

		this._runEnrichment(record, parsed.normalizedUrl, false);
	}

	async _runEnrichment(record, rawUrl, notifyOnError, updateTitle = false, prefetchedMetadata = null) {
		const guid = record.guid;
		if (this._processingRecords.has(guid)) return null;

		const parsed = parseVideoUrl(rawUrl);
		if (!parsed) return null;

		this._processingRecords.add(guid);
		this._lastProcessedUrl.set(guid, parsed.normalizedUrl);

		try {
			return await enrichVideoRecord({
				data: this.data,
				ui: this.ui,
				record,
				rawUrl: parsed.normalizedUrl,
				config: this._config,
				updateTitle,
				prefetchedMetadata
			});
		} catch (err) {
			this._lastProcessedUrl.delete(guid);
			if (notifyOnError) {
				this.ui.addToaster({
					title: 'Video enrichment failed',
					message: err?.message || String(err),
					dismissible: true,
					autoDestroyTime: 6000
				});
			}
			return { ok: false };
		} finally {
			this._processingRecords.delete(guid);
		}
	}
}
