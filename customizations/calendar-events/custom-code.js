/**
 * Calendar collection customization for Thymer (compatible with Google Calendar sync).
 *
 * - Adds a `Calendar: New Event` Command Palette modal to create events with their real
 *   title, date, optional time, calendar, and confirmed status in a single step (avoiding
 *   "Untitled" syncs to Google Calendar).
 * - Auto-fills missing Date, default Calendar, and Event Status on newly created events
 *   using the clicked calendar day or the active Journal daily page.
 * - Keeps `Title` and `Google Title` synchronized while stripping duplicate-name suffixes.
 * - Appends `(YYYY-MM-DD)` / `(YYYY-MM-DD HH:MM)` / `#2` only when duplicate event names exist.
 */

class Plugin extends CollectionPlugin {
	onLoad() {
		this._unloaded = false;
		this._running = false;
		this._timer = null;
		this._eventIds = [];
		this._uiHandles = [];
		this._lastJournalDate = null;
		this._lastClickedDate = null;
		this._lastClickedAt = 0;
		this._lastTitles = new Map();
		this._lastGoogleTitles = new Map();
		this._activeModalCleanup = null;

		this._injectModalCSS();

		const schedule = (ms = 600) => {
			if (this._unloaded) return;
			if (this._timer) clearTimeout(this._timer);
			this._timer = setTimeout(() => {
				this._timer = null;
				this._dedupeEventNames();
			}, ms);
		};

		const captureJournalDate = () => {
			const ymd = this._getActiveJournalYmd();
			if (ymd) this._lastJournalDate = ymd;
		};

		this._onPointerDown = (ev) => {
			try {
				const target = ev?.target?.closest?.('[data-date], [data-day], [data-iso], [data-ymd], [aria-label]');
				if (!target) return;
				const raw =
					target.getAttribute('data-date') ||
					target.getAttribute('data-day') ||
					target.getAttribute('data-iso') ||
					target.getAttribute('data-ymd') ||
					target.getAttribute('aria-label') ||
					'';
				const ymd = this._parseYmd(raw);
				if (ymd) {
					this._lastClickedDate = ymd;
					this._lastClickedAt = Date.now();
				}
			} catch {}
		};

		if (typeof document !== 'undefined') {
			document.addEventListener('pointerdown', this._onPointerDown, { capture: true, passive: true });
		}

		if (typeof this.ui?.addCommandPaletteCommand === 'function') {
			this._uiHandles.push(
				this.ui.addCommandPaletteCommand({
					label: 'Calendar: New Event',
					icon: 'calendar-event',
					onSelected: () => this._openNewEventModal()
				})
			);
		}

		this._eventIds.push(
			this.events.on('panel.navigated', captureJournalDate),
			this.events.on('panel.focused', captureJournalDate),
			this.events.on('record.created', (ev) => {
				const rec = ev?.getRecord?.();
				if (!this._isCalendarRecord(rec)) return;
				const targetYmd = this._resolveCreationYmd();
				setTimeout(async () => {
					if (this._unloaded) return;
					const col = await this._getCalendarCollection();
					this._ensureEventDefaults(rec, targetYmd, col);
					this._syncTitles(rec, false);
					schedule(500);
				}, 250);
			}),
			this.events.on('record.updated', (ev) => {
				if (this._running) return;
				const rec = ev?.getRecord?.();
				if (!this._isCalendarRecord(rec)) return;
				this._syncTitles(rec, Boolean(ev?.source?.isLocal));
				schedule(900);
			})
		);

		captureJournalDate();
		schedule(1500);
	}

	onUnload() {
		this._unloaded = true;
		if (this._timer) clearTimeout(this._timer);
		this._timer = null;
		if (typeof this._activeModalCleanup === 'function') {
			this._activeModalCleanup();
			this._activeModalCleanup = null;
		}
		if (typeof document !== 'undefined' && this._onPointerDown) {
			document.removeEventListener('pointerdown', this._onPointerDown, { capture: true });
		}
		for (const id of this._eventIds || []) {
			try { this.events.off(id); } catch {}
		}
		this._eventIds = [];
		for (const h of this._uiHandles || []) {
			try { h?.remove?.(); } catch {}
		}
		this._uiHandles = [];
	}

	_injectModalCSS() {
		this.ui?.injectCSS?.(`
			.tcal-backdrop {
				position: fixed;
				inset: 0;
				z-index: 10020;
				background: rgba(0, 0, 0, 0.45);
				display: flex;
				align-items: center;
				justify-content: center;
				padding: 16px;
			}
			.tcal-dialog {
				width: 100%;
				max-width: 420px;
				border-radius: var(--modal-radius, 10px);
				background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
				border: 1px solid var(--divider-color, var(--cards-border-color));
				box-shadow: 0 18px 48px rgba(0, 0, 0, 0.42);
				color: var(--text-default, var(--panel-fg-color));
				font-family: var(--font-sans, inherit);
				font-size: var(--text-size-small, 14px);
				padding: 18px;
				box-sizing: border-box;
			}
			.tcal-title {
				display: flex;
				align-items: center;
				gap: 8px;
				font-size: 15px;
				font-weight: 600;
				margin-bottom: 14px;
			}
			.tcal-field {
				display: flex;
				flex-direction: column;
				gap: 5px;
				margin-bottom: 12px;
			}
			.tcal-field label {
				font-size: 12px;
				color: var(--text-muted);
			}
			.tcal-row {
				display: grid;
				grid-template-columns: 1fr 1fr;
				gap: 10px;
			}
			.tcal-input {
				width: 100%;
				height: 34px;
				padding: 0 10px;
				border-radius: var(--radius-normal, 6px);
				border: var(--input-border, 1px solid var(--divider-color));
				background: var(--input-bg-color, var(--panel-bg-color));
				color: var(--input-fg-color, var(--text-default));
				font-family: inherit;
				font-size: inherit;
				box-sizing: border-box;
				outline: none;
			}
			.tcal-input:focus {
				border: var(--input-border-focus, 1px solid var(--color-primary-500));
			}
			.tcal-actions {
				display: flex;
				justify-content: flex-end;
				gap: 8px;
				margin-top: 14px;
			}
			.tcal-btn {
				height: 32px;
				padding: 0 14px;
				border-radius: var(--button-radius, var(--radius-normal, 6px));
				border: 1px solid var(--divider-color);
				background: var(--cards-bg, transparent);
				color: var(--text-default);
				font-family: inherit;
				font-size: inherit;
				font-weight: 500;
				cursor: pointer;
			}
			.tcal-btn-primary {
				background: var(--button-primary-bg-color, var(--color-primary-500));
				color: var(--button-primary-fg-color, #ffffff);
				border-color: var(--button-primary-border-color, transparent);
			}
		`);
	}

	async _getCalendarCollection() {
		if (this.collection) return this.collection;
		return (
			this.data?.getCollectionByGuid?.(this.getGuid()) ||
			(await this.data?.getAllCollections?.())?.find((c) => c.getGuid?.() === this.getGuid()) ||
			null
		);
	}

	_getDefaultCalendarChoiceId(col) {
		try {
			const cfg = col?.getConfiguration?.() || this.getConfiguration?.();
			const field = cfg?.fields?.find((f) => f.id === 'FGCALCALEND0001' || f.label === 'Calendar');
			const choices = (field?.choices || []).filter((c) => c.active !== false);
			const personal = choices.find((c) => /personal/i.test(c.label || ''));
			if (personal?.id) return personal.id;
			const nonHoliday = choices.find((c) => !/holiday|birthday/i.test(c.label || ''));
			if (nonHoliday?.id) return nonHoliday.id;
			if (choices[0]?.id) return choices[0].id;
		} catch {}
		return '';
	}

	async _openNewEventModal() {
		if (typeof document === 'undefined') return;
		if (typeof this._activeModalCleanup === 'function') this._activeModalCleanup();

		const col = await this._getCalendarCollection();
		const defaultYmd = this._resolveCreationYmd();
		const defaultIso = defaultYmd.length === 8
			? `${defaultYmd.slice(0, 4)}-${defaultYmd.slice(4, 6)}-${defaultYmd.slice(6, 8)}`
			: '';

		const cfg = col?.getConfiguration?.() || this.getConfiguration?.();
		const calField = cfg?.fields?.find((f) => f.id === 'FGCALCALEND0001' || f.label === 'Calendar');
		const calChoices = (calField?.choices || []).filter((c) => c.active !== false);
		const defaultCalId = this._getDefaultCalendarChoiceId(col);

		const backdrop = document.createElement('div');
		backdrop.className = 'tcal-backdrop';

		const dialog = document.createElement('div');
		dialog.className = 'tcal-dialog';

		dialog.innerHTML = `
			<div class="tcal-title"><i class="ti ti-calendar-event" aria-hidden="true"></i><span>New Calendar Event</span></div>
			<div class="tcal-field">
				<label>Event title</label>
				<input type="text" class="tcal-input tcal-in-title" placeholder="e.g. Dentist, Team call…" autocomplete="off" />
			</div>
			<div class="tcal-row">
				<div class="tcal-field">
					<label>Date</label>
					<input type="date" class="tcal-input tcal-in-date" value="${defaultIso}" />
				</div>
				<div class="tcal-field">
					<label>Time (optional)</label>
					<input type="time" class="tcal-input tcal-in-time" />
				</div>
			</div>
			<div class="tcal-field">
				<label>Calendar</label>
				<select class="tcal-input tcal-in-cal"></select>
			</div>
			<div class="tcal-actions">
				<button type="button" class="tcal-btn tcal-btn-cancel">Cancel</button>
				<button type="button" class="tcal-btn tcal-btn-primary tcal-btn-create">Create Event</button>
			</div>
		`;

		const titleIn = dialog.querySelector('.tcal-in-title');
		const dateIn = dialog.querySelector('.tcal-in-date');
		const timeIn = dialog.querySelector('.tcal-in-time');
		const calSelect = dialog.querySelector('.tcal-in-cal');
		const cancelBtn = dialog.querySelector('.tcal-btn-cancel');
		const createBtn = dialog.querySelector('.tcal-btn-create');

		for (const ch of calChoices) {
			const opt = document.createElement('option');
			opt.value = ch.id;
			opt.textContent = ch.label;
			if (ch.id === defaultCalId) opt.selected = true;
			calSelect.appendChild(opt);
		}

		const close = () => {
			document.removeEventListener('keydown', onKeyDown, true);
			backdrop.remove();
			if (this._activeModalCleanup === close) this._activeModalCleanup = null;
		};
		this._activeModalCleanup = close;

		const onKeyDown = (ev) => {
			if (ev.key === 'Escape') {
				ev.preventDefault();
				ev.stopPropagation();
				close();
			}
		};

		const submit = async () => {
			const title = titleIn.value.trim();
			if (!title) {
				titleIn.focus();
				return;
			}
			const iso = dateIn.value.trim();
			const timeStr = timeIn.value.trim();
			const calId = calSelect.value || defaultCalId;
			close();

			const targetCol = col || (await this._getCalendarCollection());
			if (!targetCol || typeof targetCol.createRecord !== 'function') {
				this.ui?.addToaster?.({
					title: 'Failed to create event',
					message: 'Calendar collection is not available.',
					dismissible: true,
					autoDestroyTime: 4000
				});
				return;
			}

			this._running = true;
			try {
				const created = targetCol.createRecord(title);
				const newGuid = typeof created === 'string' ? created : created?.guid;
				if (!newGuid) return;

				const rec = typeof created === 'object' && created?.prop
					? created
					: this.data?.getRecord?.(newGuid);

				if (rec) {
					const gProp = rec.prop?.('FGCALGTITLE0001') || rec.prop?.('Google Title');
					if (gProp && typeof gProp.set === 'function') gProp.set(title);

					const calProp = rec.prop?.('FGCALCALEND0001') || rec.prop?.('Calendar');
					if (calProp && calId) {
						if (typeof calProp.setChoice === 'function') {
							try { calProp.setChoice(calId); } catch { calProp.set?.(calId); }
						} else if (typeof calProp.set === 'function') {
							calProp.set(calId);
						}
					}

					const statusProp = rec.prop?.('FGCALSTATUS0001') || rec.prop?.('Event Status');
					if (statusProp) {
						if (typeof statusProp.setChoice === 'function') {
							try { statusProp.setChoice('CGCALSCONFIR001'); } catch { statusProp.set?.('CGCALSCONFIR001'); }
						} else if (typeof statusProp.set === 'function') {
							statusProp.set('CGCALSCONFIR001');
						}
					}

					if (iso) {
						this._setDateProperty(rec, iso, timeStr);
					}

					this._lastTitles.set(newGuid, title);
					this._lastGoogleTitles.set(newGuid, title);
				}

				const panel = this.ui?.getActivePanel?.();
				if (panel && typeof panel.navigateTo === 'function') {
					panel.navigateTo({
						type: typeof NAVIGATION_PANEL_EDITOR !== 'undefined' ? NAVIGATION_PANEL_EDITOR : 'edit_panel',
						rootId: newGuid,
						subId: null,
						workspaceGuid: null
					});
				}
			} finally {
				this._running = false;
			}
		};

		cancelBtn.addEventListener('click', close);
		createBtn.addEventListener('click', submit);
		titleIn.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				submit();
			}
		});
		dateIn.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				submit();
			}
		});
		timeIn.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				submit();
			}
		});
		backdrop.addEventListener('mousedown', (ev) => {
			if (ev.target === backdrop) close();
		});
		document.addEventListener('keydown', onKeyDown, true);

		backdrop.appendChild(dialog);
		document.body.appendChild(backdrop);
		if (typeof requestAnimationFrame === 'function') {
			requestAnimationFrame(() => titleIn.focus());
		} else {
			titleIn.focus();
		}
	}

	_setDateProperty(rec, isoDate, timeStr = '') {
		const prop = rec.prop?.('FGCALWHEN000001') || rec.prop?.('Date');
		if (!prop || typeof prop.set !== 'function') return;

		const [y, m, d] = isoDate.split('-').map(Number);
		if (!y || !m || !d) return;
		const ymd = `${String(y).padStart(4, '0')}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;

		let dtObj = new Date(y, m - 1, d);
		let hasTime = false;
		if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
			const [hh, mm] = timeStr.split(':').map(Number);
			dtObj = new Date(y, m - 1, d, hh, mm, 0);
			hasTime = true;
		}

		try {
			if (typeof DateTime === 'function') {
				const dt = new DateTime(dtObj);
				if (hasTime && typeof dt.setTime === 'function') {
					dt.setTime({ hour: dtObj.getHours(), minute: dtObj.getMinutes() });
				}
				prop.set(dt.value());
				return;
			}
		} catch {}

		try {
			const val = hasTime
				? { d: ymd, t: { t: `${String(dtObj.getHours()).padStart(2, '0')}${String(dtObj.getMinutes()).padStart(2, '0')}` } }
				: { d: ymd };
			prop.set(val);
		} catch {}
	}

	_isCalendarRecord(rec) {
		if (!rec) return false;
		try {
			if (rec.collection?.getGuid?.() === this.getGuid()) return true;
		} catch {}
		try {
			return Boolean(rec.prop?.('FGCALGTITLE0001') || rec.prop?.('FGCALWHEN000001'));
		} catch {
			return false;
		}
	}

	_parseYmd(raw) {
		if (!raw) return '';
		if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
			const y = raw.getFullYear();
			const m = String(raw.getMonth() + 1).padStart(2, '0');
			const d = String(raw.getDate()).padStart(2, '0');
			return `${y}${m}${d}`;
		}
		const s = String(raw).trim();
		const compact = s.match(/\b(\d{4})(\d{2})(\d{2})\b/);
		if (compact) return `${compact[1]}${compact[2]}${compact[3]}`;
		const iso = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
		if (iso) return `${iso[1]}${iso[2]}${iso[3]}`;
		return '';
	}

	_getActiveJournalYmd() {
		try {
			const panel = this.ui?.getActivePanel?.();
			const rec = panel?.getActiveRecord?.();
			const details = typeof rec?.getJournalDetails === 'function' ? rec.getJournalDetails() : null;
			if (details?.date) return this._parseYmd(details.date);
		} catch {}
		return '';
	}

	_resolveCreationYmd() {
		if (this._lastClickedDate && Date.now() - this._lastClickedAt < 10000) {
			return this._lastClickedDate;
		}
		const activeJournal = this._getActiveJournalYmd();
		if (activeJournal) return activeJournal;
		if (this._lastJournalDate) return this._lastJournalDate;
		return this._parseYmd(new Date());
	}

	_ensureEventDefaults(rec, ymd, col) {
		if (!rec) return;
		if (ymd && ymd.length === 8) {
			const { dateStr } = this._extractEventDateParts(rec);
			if (!dateStr) {
				const iso = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
				this._setDateProperty(rec, iso);
			}
		}
		const calProp = rec.prop?.('FGCALCALEND0001') || rec.prop?.('Calendar');
		if (calProp && !calProp.choice?.() && !calProp.text?.()) {
			const defaultCalId = this._getDefaultCalendarChoiceId(col);
			if (defaultCalId) {
				try {
					if (typeof calProp.setChoice === 'function') calProp.setChoice(defaultCalId);
					else if (typeof calProp.set === 'function') calProp.set(defaultCalId);
				} catch {}
			}
		}
		const statusProp = rec.prop?.('FGCALSTATUS0001') || rec.prop?.('Event Status');
		if (statusProp && !statusProp.choice?.() && !statusProp.text?.()) {
			try {
				if (typeof statusProp.setChoice === 'function') statusProp.setChoice('CGCALSCONFIR001');
				else if (typeof statusProp.set === 'function') statusProp.set('CGCALSCONFIR001');
			} catch {}
		}
	}

	_stripDedupeSuffix(name) {
		return String(name || '')
			.replace(/\s*\(\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?\)(?:\s*#\d+)?$|\s*#\d+$/, '')
			.trim();
	}

	_syncTitles(rec, isLocalUpdate) {
		if (!rec || this._running) return;
		const gProp = rec.prop?.('FGCALGTITLE0001') || rec.prop?.('Google Title');
		if (!gProp) return;

		const rawTitle = String(rec.getName?.() || '').trim();
		const cleanTitle = /^(untitled|new event)$/i.test(rawTitle) ? '' : this._stripDedupeSuffix(rawTitle);
		const gTitle = String(gProp.text?.() || '').trim();

		const prevTitle = this._lastTitles.get(rec.guid);
		const prevGTitle = this._lastGoogleTitles.get(rec.guid);

		this._running = true;
		try {
			if (cleanTitle && !gTitle && typeof gProp.set === 'function') {
				gProp.set(cleanTitle);
				this._lastTitles.set(rec.guid, cleanTitle);
				this._lastGoogleTitles.set(rec.guid, cleanTitle);
				return;
			}
			if (!cleanTitle && gTitle && typeof rec.setName === 'function') {
				rec.setName(gTitle);
				this._lastTitles.set(rec.guid, gTitle);
				this._lastGoogleTitles.set(rec.guid, gTitle);
				return;
			}
			if (isLocalUpdate && cleanTitle && gTitle && cleanTitle !== gTitle) {
				if (prevTitle !== undefined && cleanTitle !== prevTitle && typeof gProp.set === 'function') {
					gProp.set(cleanTitle);
					this._lastTitles.set(rec.guid, cleanTitle);
					this._lastGoogleTitles.set(rec.guid, cleanTitle);
					return;
				}
				if (prevGTitle !== undefined && gTitle !== prevGTitle && typeof rec.setName === 'function') {
					rec.setName(gTitle);
					this._lastTitles.set(rec.guid, gTitle);
					this._lastGoogleTitles.set(rec.guid, gTitle);
					return;
				}
			}
			if (cleanTitle) this._lastTitles.set(rec.guid, cleanTitle);
			if (gTitle) this._lastGoogleTitles.set(rec.guid, gTitle);
		} catch {
		} finally {
			this._running = false;
		}
	}

	_extractEventDateParts(rec) {
		const prop =
			rec.prop?.('FGCALWHEN000001') ||
			rec.prop?.('Date') ||
			rec.prop?.('When') ||
			rec.prop?.('FGCALDUEDATE001') ||
			rec.prop?.('Due Date');
		if (!prop) return { dateStr: '', timeStr: '' };

		try {
			const dt = typeof prop.date === 'function' ? prop.date() : null;
			if (dt instanceof Date && !Number.isNaN(dt.getTime())) {
				const y = dt.getFullYear();
				const m = String(dt.getMonth() + 1).padStart(2, '0');
				const d = String(dt.getDate()).padStart(2, '0');
				const hh = String(dt.getHours()).padStart(2, '0');
				const mm = String(dt.getMinutes()).padStart(2, '0');
				return {
					dateStr: `${y}-${m}-${d}`,
					timeStr: hh === '00' && mm === '00' ? '' : `${hh}:${mm}`
				};
			}
		} catch {}

		try {
			const txt = String(prop.text?.() || '').trim();
			const iso = txt.match(/(\d{4}-\d{2}-\d{2})/);
			const tm = txt.match(/(\d{2}:\d{2})/);
			if (iso) return { dateStr: iso[1], timeStr: tm ? tm[1] : '' };
			if (txt) {
				const parsed = new Date(txt);
				if (!Number.isNaN(parsed.getTime())) {
					const y = parsed.getFullYear();
					const m = String(parsed.getMonth() + 1).padStart(2, '0');
					const d = String(parsed.getDate()).padStart(2, '0');
					return { dateStr: `${y}-${m}-${d}`, timeStr: '' };
				}
			}
		} catch {}

		return { dateStr: '', timeStr: '' };
	}

	async _dedupeEventNames() {
		if (this._unloaded || this._running) return;
		this._running = true;
		try {
			const col = await this._getCalendarCollection();
			if (!col || typeof col.getAllRecords !== 'function') return;

			const records = (await col.getAllRecords()) || [];
			const byName = new Map();
			const usedNames = new Set();

			for (const rec of records) {
				const name = String(rec.getName?.() || '').trim();
				if (!name) continue;
				const base = this._stripDedupeSuffix(name);
				if (base && !this._lastTitles.has(rec.guid)) this._lastTitles.set(rec.guid, base);
				const gTxt = String((rec.prop?.('FGCALGTITLE0001') || rec.prop?.('Google Title'))?.text?.() || '').trim();
				if (gTxt && !this._lastGoogleTitles.has(rec.guid)) this._lastGoogleTitles.set(rec.guid, gTxt);

				const key = name.toLowerCase();
				usedNames.add(key);
				if (!byName.has(key)) byName.set(key, []);
				byName.get(key).push({ rec, name });
			}

			for (const [, group] of byName.entries()) {
				if (group.length < 2) continue;

				for (const { rec, name } of group) {
					if (this._unloaded) return;
					if (/\(\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?\)$/.test(name)) continue;

					const { dateStr, timeStr } = this._extractEventDateParts(rec);
					let candidate = dateStr ? `${name} (${dateStr})` : '';
					if (!candidate || usedNames.has(candidate.toLowerCase())) {
						if (dateStr && timeStr) {
							candidate = `${name} (${dateStr} ${timeStr})`;
						}
					}
					if (!candidate || usedNames.has(candidate.toLowerCase())) {
						let n = 2;
						const base = dateStr ? `${name} (${dateStr})` : name;
						while (usedNames.has(`${base} #${n}`.toLowerCase())) n++;
						candidate = `${base} #${n}`;
					}

					if (candidate && candidate !== name && typeof rec.setName === 'function') {
						usedNames.add(candidate.toLowerCase());
						try {
							rec.setName(candidate);
						} catch {}
					}
				}
			}
		} finally {
			this._running = false;
		}
	}
}
