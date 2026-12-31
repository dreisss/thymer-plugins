/**
 * Deep Workspace Planner Adapter encapsulating all Thymer collection,
 * datetime property, and task-query SDK interactions behind a clean seam.
 */

import { normClockTime, normIsoDate, parseJournalTagLine, parseJournalTimedLine, parseTaskMeta } from './planner-layout.js';
import { DEFAULT_PLANNER_JOURNAL_TAGS, getLocalIsoDate } from './schema.js';

const COLOR_PALETTE = ['blue', 'green', 'orange', 'purple', 'pink', 'cyan', 'yellow', 'red'];

export function createPlannerRepository(dataApi, getCatalog) {
	const getCollectionsMeta = async () => {
		if (!dataApi || typeof dataApi.getAllCollections !== 'function') return [];
		try {
			const cols = await dataApi.getAllCollections();
			return (cols || []).map((col) => {
				const cfg = col.getConfiguration?.() || {};
				const fields = Array.isArray(cfg.fields) ? cfg.fields.filter((f) => f && f.active !== false) : [];
				const views = Array.isArray(cfg.views) ? cfg.views : [];
				const dateFields = fields
					.filter((f) => f.type === 'datetime' && f.id !== 'created_at' && f.id !== 'updated_at')
					.map((f) => ({ id: f.id, label: f.label || f.id, icon: f.icon || 'ti-calendar-event' }));
				const choiceFields = fields
					.filter((f) => f.type === 'choice' && f.id !== 'collection')
					.map((f) => ({ id: f.id, label: f.label || f.id, icon: f.icon || 'ti-tag', choices: f.choices || [] }));
				return {
					guid: col.guid,
					name: col.getName?.() || cfg.name || 'Collection',
					icon: cfg.icon || 'ti-folder',
					isJournal: typeof col.isJournalPlugin === 'function' && col.isJournalPlugin(),
					hasCalendarView: views.some((v) => v?.type === 'calendar'),
					dateFields,
					choiceFields,
					_col: col
				};
			});
		} catch {
			return [];
		}
	};

	const getEventsForRange = async (startIso, endIso) => {
		const integ = getCatalog()?.calendarIntegration;
		if (integ?.enabled === false) return [];
		const cols = await getCollectionsMeta();
		const eligible = cols.filter((c) => !c.isJournal);
		const sources = Array.isArray(integ?.sources) && integ.sources.length > 0
			? integ.sources.filter((s) => s && s.enabled !== false)
			: [{
				collectionGuid: integ?.collectionGuid || '',
				dateFieldId: integ?.dateFieldId || '',
				colorFieldId: integ?.colorFieldId || '',
				enabled: true
			}];

		const events = [];
		const seenEventKeys = new Set();

		const sourceConfigs = sources.map((src) => {
			const targetColMeta = (src.collectionGuid && eligible.find((c) => c.guid === src.collectionGuid))
				|| (!src.collectionGuid && (
					eligible.find((c) => c.name.toLowerCase() === 'calendar')
					|| eligible.find((c) => c.hasCalendarView)
					|| eligible.find((c) => c.dateFields.length > 0)
				))
				|| null;
			if (!targetColMeta || !targetColMeta._col) return null;

			const dateField = (src.dateFieldId && targetColMeta.dateFields.find((f) => f.id === src.dateFieldId))
				|| targetColMeta.dateFields[0]
				|| null;
			if (!dateField) return null;

			const colorField = (src.colorFieldId && targetColMeta.choiceFields.find((f) => f.id === src.colorFieldId))
				|| targetColMeta.choiceFields[0]
				|| null;

			return { src, targetColMeta, dateField, colorField };
		}).filter(Boolean);

		const recordsBySource = await Promise.all(
			sourceConfigs.map(async (cfg) => {
				try {
					return (await cfg.targetColMeta._col.getAllRecords?.()) || [];
				} catch (err) {
					console.error('[Habit Tracker] Failed to load events for Planner:', err);
					return [];
				}
			})
		);

		sourceConfigs.forEach(({ src, targetColMeta, dateField, colorField }, idx) => {
			const choiceColorMap = new Map();
			if (colorField && Array.isArray(colorField.choices)) {
				colorField.choices.forEach((ch, chIdx) => {
					if (!ch?.id) return;
					const rawC = String(ch.color || '').toLowerCase();
					const mapped = COLOR_PALETTE.includes(rawC)
						? rawC
						: COLOR_PALETTE[(Number.isFinite(Number(ch.color)) ? Math.abs(Number(ch.color)) : chIdx) % COLOR_PALETTE.length];
					choiceColorMap.set(ch.id, mapped);
				});
			}

			for (const rec of recordsBySource[idx]) {
				const prop = rec?.prop?.(dateField.id) || rec?.prop?.(dateField.label);
				if (!prop) continue;

				const dtList = [];
				if (typeof prop.datetimes === 'function') {
					for (const dt of prop.datetimes() || []) {
						const v = typeof dt?.value === 'function' ? dt.value() : dt;
						if (v && typeof v === 'object') dtList.push(v);
					}
				}
				if (dtList.length === 0 && typeof prop.datetime === 'function') {
					const dt = prop.datetime();
					const v = typeof dt?.value === 'function' ? dt.value() : dt;
					if (v && typeof v === 'object') dtList.push(v);
				}
				if (dtList.length === 0 && typeof prop.val === 'function') {
					const rawVal = prop.val();
					if (Array.isArray(rawVal)) {
						for (const item of rawVal) {
							if (item && typeof item === 'object' && item.d) dtList.push(item);
						}
					} else if (rawVal && typeof rawVal === 'object' && rawVal.d) {
						dtList.push(rawVal);
					}
				}
				if (dtList.length === 0) continue;

				let color = COLOR_PALETTE.includes(src.defaultColor) ? src.defaultColor : 'blue';
				if (colorField) {
					const cProp = rec.prop?.(colorField.id) || rec.prop?.(colorField.label);
					const cid = (typeof cProp?.choice === 'function' ? cProp.choice() : null)
						|| (typeof cProp?.selectedChoices === 'function' ? cProp.selectedChoices()[0] : null)
						|| (typeof cProp?.val === 'function' ? (Array.isArray(cProp.val()) ? cProp.val()[0] : cProp.val()) : null);
					if (cid && choiceColorMap.has(cid)) color = choiceColorMap.get(cid);
				}

				const title = (typeof rec.getName === 'function' ? rec.getName() : rec.name) || 'Event';

				dtList.forEach((dtObj, dtIdx) => {
					if (!dtObj || !dtObj.d) return;
					const evStart = normIsoDate(dtObj.d);
					if (!evStart) return;
					const evEnd = dtObj.r?.d ? (normIsoDate(dtObj.r.d) || evStart) : evStart;
					if (evEnd < startIso || evStart > endIso) return;

					const dedupKey = `${rec.guid}|${dateField.id}|${dtIdx}`;
					if (seenEventKeys.has(dedupKey)) return;
					seenEventKeys.add(dedupKey);

					events.push({
						guid: rec.guid,
						title,
						collectionGuid: targetColMeta.guid,
						collectionName: targetColMeta.name,
						dateFieldId: dateField.id,
						colorFieldId: colorField?.id || '',
						colorChoices: colorField?.choices || [],
						startIso: evStart,
						endIso: evEnd,
						startTime: normClockTime(dtObj.t),
						endTime: normClockTime(dtObj.r?.t),
						color,
						record: rec
					});
				});
			}
		});
		return events;
	};

	const updateEvent = async (ev, patch) => {
		const rec = ev?.record;
		if (!rec || !patch) return false;
		try {
			if (typeof patch.title === 'string' && patch.title.trim() && patch.title.trim() !== ev.title) {
				const cleanTitle = patch.title.trim();
				if (typeof rec.setName === 'function') {
					await rec.setName(cleanTitle);
				} else {
					const tProp = rec.prop?.('title');
					if (typeof tProp?.set === 'function') await tProp.set(cleanTitle);
				}
			}
			if (patch.startIso) {
				const prop = rec.prop?.(ev.dateFieldId || 'when') || rec.prop?.('When') || rec.prop?.('Date');
				if (prop && typeof prop.set === 'function') {
					const toCompact = (iso) => String(iso).replace(/-/g, '');
					const toTimeCompact = (hhmm) => (hhmm ? String(hhmm).replace(':', '') : '');
					const nextVal = { d: toCompact(patch.startIso) };
					if (patch.startTime) nextVal.t = { t: toTimeCompact(patch.startTime) };
					if ((patch.endIso && patch.endIso !== patch.startIso) || patch.endTime) {
						nextVal.r = { d: toCompact(patch.endIso || patch.startIso) };
						if (patch.endTime) nextVal.r.t = { t: toTimeCompact(patch.endTime) };
					}
					await prop.set(nextVal);
				}
			}
			if (typeof patch.color === 'string' && patch.color && patch.color !== ev.color) {
				let fieldId = ev.colorFieldId;
				let choices = ev.colorChoices || [];
				if (!fieldId && ev.collectionGuid) {
					const created = await createColorChoiceField(ev.collectionGuid);
					if (created) {
						fieldId = created.id;
						choices = created.choices || [];
						ev.colorFieldId = fieldId;
						ev.colorChoices = choices;
					}
				}
				const cProp = (fieldId ? rec.prop?.(fieldId) : null) || rec.prop?.('Color') || rec.prop?.('color');
				if (cProp && typeof cProp.set === 'function') {
					const matched = choices.find((c) => c && (c.color === patch.color || c.id === patch.color || c.label?.toLowerCase() === patch.color));
					await cProp.set(matched ? matched.id : patch.color);
				}
			}
			return true;
		} catch (err) {
			console.error('[Habit Tracker] Failed to update event:', err);
			return false;
		}
	};

	const refTitleCache = new Map();
	const resolveRefTitle = (guid) => {
		if (!guid) return '';
		if (refTitleCache.has(guid)) return refTitleCache.get(guid);
		let title = '';
		try {
			const rec = dataApi?.getRecord?.(guid);
			title = (typeof rec?.getName === 'function' ? rec.getName() : rec?.name) || '';
		} catch {}
		refTitleCache.set(guid, title);
		return title;
	};

	const getTasksForDay = async (iso, dayRecord = null) => {
		refTitleCache.clear();
		const seen = new Set();
		const metas = [];
		const addTask = (item, sourceKind = 'journal', precomputed = null) => {
			if (!item || item.type !== 'task') return null;
			const id = item.guid || `${sourceKind}:${metas.length}`;
			if (seen.has(id)) return null;
			seen.add(id);
			const meta = precomputed || parseTaskMeta(item, iso, resolveRefTitle);
			metas.push(meta);
			return meta;
		};

		if (dayRecord && typeof dayRecord.getLineItems === 'function') {
			try {
				const items = await dayRecord.getLineItems(false);
				for (const it of items || []) addTask(it, 'journal');
			} catch {}
		}

		if (dataApi && typeof dataApi.searchByQuery === 'function') {
			try {
				const res = await dataApi.searchByQuery('@task', 250);
				for (const item of res?.lines || []) {
					if (!item || item.type !== 'task') continue;
					const meta = parseTaskMeta(item, iso, resolveRefTitle);
					if (!meta.taskIso) continue;
					if (meta.taskIso === iso || meta.isOverdue) {
						addTask(item, 'upcoming', meta);
					}
				}
			} catch {}
		}

		return metas.sort((a, b) => {
			if (a.isDone !== b.isDone) return a.isDone ? 1 : -1;
			if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
			return 0;
		});
	};

	const toLocalIsoFromDate = (dt) => (
		dt instanceof Date && !Number.isNaN(dt.getTime()) ? getLocalIsoDate(dt) : ''
	);

	const getTasksForRange = async (startIso = '', endIso = '', todayIso = '', dayRecordsByIso = null) => {
		refTitleCache.clear();
		const items = [];
		const byGuid = new Map();
		const mentionsByGuid = new Map();
		const recordMention = (guid, iso) => {
			if (!guid || !iso) return;
			const cur = mentionsByGuid.get(guid);
			if (!cur) {
				mentionsByGuid.set(guid, { first: iso, last: iso });
			} else {
				if (iso < cur.first) cur.first = iso;
				if (iso > cur.last) cur.last = iso;
			}
		};

		if (dayRecordsByIso && typeof dayRecordsByIso.entries === 'function') {
			await Promise.all(
				[...dayRecordsByIso.entries()].map(async ([iso, rec]) => {
					if (!rec || typeof rec.getLineItems !== 'function') return;
					try {
						const lineItems = await rec.getLineItems(false);
						for (const li of lineItems || []) {
							if (!li) continue;
							if (li.type === 'task' && li.guid) {
								if (!byGuid.has(li.guid)) byGuid.set(li.guid, li);
								recordMention(li.guid, iso);
							}
							for (const seg of li.segments || []) {
								if (seg?.type === 'ref' && seg.text?.guid) {
									recordMention(seg.text.guid, iso);
								}
							}
						}
					} catch {}
				})
			);
		}

		if (dataApi && typeof dataApi.searchByQuery === 'function') {
			try {
				const res = await dataApi.searchByQuery('@task', 1000);
				for (const item of res?.lines || []) {
					if (!item || item.type !== 'task') continue;
					const id = item.guid || `task:${byGuid.size}`;
					if (!byGuid.has(id)) byGuid.set(id, item);
				}
			} catch {}
		}

		for (const [id, item] of byGuid.entries()) {
			const meta = parseTaskMeta(item, todayIso || endIso || startIso, resolveRefTitle);
			let record = null;
			try { record = item.getRecord?.() || null; } catch {}
			let journalIso = '';
			if (record && typeof record.getJournalDetails === 'function') {
				const jd = record.getJournalDetails();
				const rawJd = String(jd?.date || '').trim();
				if (/^\d{8}$/.test(rawJd)) journalIso = `${rawJd.slice(0, 4)}-${rawJd.slice(4, 6)}-${rawJd.slice(6, 8)}`;
				else if (/^\d{4}-\d{2}-\d{2}$/.test(rawJd)) journalIso = rawJd;
			}
			const mention = mentionsByGuid.get(id) || (record?.guid ? mentionsByGuid.get(record.guid) : null);
			const dates = [];
			if (meta.startIso) dates.push(meta.startIso);
			if (meta.endIso) dates.push(meta.endIso);
			if (journalIso) dates.push(journalIso);
			if (mention) {
				dates.push(mention.first, mention.last);
			}
			if (dates.length === 0) {
				const singleDay = meta.isDone
					? toLocalIsoFromDate(item.getUpdatedAt?.())
					: (toLocalIsoFromDate(item.getCreatedAt?.()) || toLocalIsoFromDate(item.getUpdatedAt?.()));
				if (singleDay) dates.push(singleDay);
			}
			if (dates.length === 0) continue;
			dates.sort();
			const tStart = dates[0];
			const tEnd = dates[dates.length - 1];
			if (startIso && endIso && (tEnd < startIso || tStart > endIso)) continue;
			items.push({
				guid: id,
				title: meta.label,
				startIso: tStart,
				endIso: tEnd,
				startTime: meta.startTime || '',
				endTime: meta.endTime || '',
				isDone: meta.isDone,
				isOverdue: meta.isOverdue,
				color: meta.isDone ? 'green' : (meta.isOverdue ? 'red' : 'blue'),
				task: item,
				record
			});
		}

		return items.sort((a, b) => {
			if (a.startIso !== b.startIso) return a.startIso.localeCompare(b.startIso);
			return String(a.startTime || '').localeCompare(String(b.startTime || ''));
		});
	};

	const updateTaskTime = async (pt, startTime, endTime, fallbackIso) => {
		const task = pt?.task;
		if (!task) return false;
		const nextVal = startTime ? (endTime ? `${startTime}-${endTime}` : startTime) : '';
		try {
			await task.setMetaProperty?.('time', nextVal || null);
			if (Array.isArray(task.segments) && typeof task.setSegments === 'function') {
				const segs = task.segments.map((seg) => (
					seg && typeof seg.text === 'object' && seg.text !== null
						? { ...seg, text: { ...seg.text } }
						: { ...seg }
				));
				const dtIdx = segs.findIndex((seg) => seg?.type === 'datetime');
				const compactDate = (pt.taskIso || fallbackIso).replace(/-/g, '');
				const toT = (hhmm) => (hhmm ? { t: `${hhmm.replace(':', '')}00` } : null);
				if (dtIdx !== -1) {
					const curDt = { ...(segs[dtIdx].text || {}), d: segs[dtIdx].text?.d || compactDate };
					if (startTime) {
						curDt.t = toT(startTime);
						if (endTime) curDt.r = { d: curDt.r?.d || curDt.d, t: toT(endTime) };
						else if (curDt.r && !curDt.r.d) delete curDt.r;
						else if (curDt.r) delete curDt.r.t;
					} else {
						delete curDt.t;
						if (curDt.r) delete curDt.r.t;
					}
					segs[dtIdx].text = curDt;
					await task.setSegments(segs);
				} else if (startTime) {
					const newDt = { d: compactDate, t: toT(startTime) };
					if (endTime) newDt.r = { d: compactDate, t: toT(endTime) };
					segs.push({ type: 'datetime', text: newDt });
					await task.setSegments(segs);
				}
			}
			return true;
		} catch {
			return false;
		}
	};

	const createColorChoiceField = async (collectionGuid) => {
		if (!collectionGuid || !dataApi || typeof dataApi.getAllCollections !== 'function') return null;
		try {
			const cols = await dataApi.getAllCollections();
			const col = (cols || []).find((c) => c?.guid === collectionGuid);
			if (!col || typeof col.getConfiguration !== 'function' || typeof col.saveConfiguration !== 'function') return null;
			const cfg = col.getConfiguration();
			if (!cfg || !Array.isArray(cfg.fields)) return null;
			const existing = cfg.fields.find((f) => f && f.active !== false && f.type === 'choice' && f.label?.toLowerCase() === 'color');
			if (existing) return { id: existing.id, label: existing.label, icon: existing.icon || 'ti-palette', choices: existing.choices || [] };
			const usedIds = new Set(cfg.fields.map((f) => f?.id).filter(Boolean));
			let id = 'color';
			let n = 2;
			while (usedIds.has(id)) { id = `color_${n++}`; }
			const choices = COLOR_PALETTE.map((c) => ({
				id: c,
				label: c.charAt(0).toUpperCase() + c.slice(1),
				color: c,
				active: true
			}));
			const newField = { id, label: 'Color', type: 'choice', icon: 'ti-palette', choices, active: true };
			const pageFieldIds = Array.isArray(cfg.page_field_ids) ? [...cfg.page_field_ids, id] : undefined;
			await col.saveConfiguration({
				...cfg,
				fields: [...cfg.fields, newField],
				...(pageFieldIds ? { page_field_ids: pageFieldIds } : {})
			});
			return { id, label: newField.label, icon: newField.icon, choices };
		} catch (err) {
			console.error('[Habit Tracker] Failed to create Color field:', err);
			return null;
		}
	};

	const getJournalTimedEvents = async (dayRecordsByIso, startIso = '', endIso = '') => {
		refTitleCache.clear();
		if (!dayRecordsByIso || typeof dayRecordsByIso.entries !== 'function') return [];
		const integ = getCatalog?.()?.calendarIntegration;
		const rawTagRules = integ?.journalTags === undefined ? DEFAULT_PLANNER_JOURNAL_TAGS : integ.journalTags;
		const tagRules = integ?.journalTagsEnabled === false
			? []
			: (Array.isArray(rawTagRules) ? rawTagRules.filter((t) => t && t.enabled !== false && t.tag) : []);
		const events = [];
		const seen = new Set();
		await Promise.all(
			Array.from(dayRecordsByIso.entries()).map(async ([dayIso, rec]) => {
				if (!rec || typeof rec.getLineItems !== 'function') return;
				try {
					const items = await rec.getLineItems(false);
					for (const li of items || []) {
						const ev = (tagRules.length > 0 ? parseJournalTagLine(li, dayIso, tagRules, resolveRefTitle) : null)
							|| parseJournalTimedLine(li, dayIso, resolveRefTitle);
						if (!ev) continue;
						if (startIso && ev.endIso < startIso) continue;
						if (endIso && ev.startIso > endIso) continue;
						if (seen.has(ev.guid)) continue;
						seen.add(ev.guid);
						events.push({ ...ev, record: rec });
					}
				} catch {}
			})
		);
		return events;
	};

	return {
		getCollectionsMeta,
		getEventsForRange,
		getJournalTimedEvents,
		updateEvent,
		getTasksForDay,
		getTasksForRange,
		updateTaskTime,
		createColorChoiceField
	};
}
