/**
 * Calendar collection customization for Thymer (compatible with Google Calendar sync).
 *
 * - Adds a `Calendar: New Event` Command Palette modal with 100% Thymer-native controls
 *   (custom theme-aware date calendar popover, time picker popover, and calendar select
 *   popover — no raw browser <select> or <input type="date">).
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
		this._activePopoverCleanup = null;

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
		this._closePopover();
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

	_closePopover() {
		if (typeof this._activePopoverCleanup === 'function') {
			const fn = this._activePopoverCleanup;
			this._activePopoverCleanup = null;
			fn();
		}
	}

	_mountPopover(popEl, triggerEl, minWidth = 220) {
		this._closePopover();
		document.body.appendChild(popEl);

		const position = () => {
			if (!popEl.isConnected || !triggerEl.isConnected) return;
			const rect = triggerEl.getBoundingClientRect();
			const vv = window.visualViewport;
			const vpTop = vv ? vv.offsetTop : 0;
			const vpLeft = vv ? vv.offsetLeft : 0;
			const vw = vv ? vv.width : (window.innerWidth || 1024);
			const vh = vv ? vv.height : (window.innerHeight || 768);
			popEl.style.minWidth = `${Math.min(Math.max(minWidth, Math.round(rect.width)), vw - 24)}px`;
			popEl.style.maxWidth = `${Math.max(180, vw - 24)}px`;
			popEl.style.left = `${Math.round(rect.left)}px`;
			popEl.style.top = `${Math.round(rect.bottom + 4)}px`;

			const pRect = popEl.getBoundingClientRect();
			let left = rect.left;
			let top = rect.bottom + 4;
			if (left + pRect.width > vpLeft + vw - 12) left = Math.max(vpLeft + 12, rect.right - pRect.width);
			if (top + pRect.height > vpTop + vh - 12 && rect.top - pRect.height - 4 > vpTop + 12) {
				top = rect.top - pRect.height - 4;
			}
			popEl.style.left = `${Math.round(Math.max(vpLeft + 12, left))}px`;
			popEl.style.top = `${Math.round(Math.max(vpTop + 12, top))}px`;
		};
		position();

		let lastWidth = window.innerWidth || 0;
		const onOutside = (ev) => {
			if (popEl.contains(ev.target) || triggerEl.contains(ev.target)) return;
			this._closePopover();
		};
		const onResize = () => {
			const curW = window.innerWidth || lastWidth;
			if (Math.abs(curW - lastWidth) > 2) {
				this._closePopover();
				return;
			}
			position();
		};

		const tid = setTimeout(() => {
			document.addEventListener('pointerdown', onOutside, { capture: true, passive: true });
			window.addEventListener('resize', onResize, { passive: true });
			window.visualViewport?.addEventListener('resize', position, { passive: true });
			window.visualViewport?.addEventListener('scroll', position, { passive: true });
		}, 0);

		this._activePopoverCleanup = () => {
			clearTimeout(tid);
			document.removeEventListener('pointerdown', onOutside, true);
			window.removeEventListener('resize', onResize);
			window.visualViewport?.removeEventListener('resize', position);
			window.visualViewport?.removeEventListener('scroll', position);
			popEl.remove();
			triggerEl?.focus?.();
		};
	}

	_injectModalCSS() {
		this.ui?.injectCSS?.(`
			.tcal-backdrop {
				position: fixed;
				inset: 0;
				z-index: 10020;
				background: color-mix(in srgb, #000 46%, transparent);
				display: flex;
				align-items: center;
				justify-content: center;
				padding: 16px;
				animation: tcal-fade-in 90ms ease-out;
			}
			@keyframes tcal-fade-in {
				from { opacity: 0; }
				to { opacity: 1; }
			}
			@keyframes tcal-pop-in {
				from { opacity: 0; transform: translateY(-4px) scale(0.985); }
				to { opacity: 1; transform: translateY(0) scale(1); }
			}
			.tcal-dialog {
				position: relative;
				width: 100%;
				max-width: 460px;
				border-radius: var(--modal-radius, 10px);
				background: var(--panel-bg-color, var(--cmdpal-bg-color, var(--cards-bg)));
				border: 1px solid var(--divider-color, var(--cards-border-color));
				box-shadow: 0 20px 56px color-mix(in srgb, #000 46%, transparent);
				color: var(--text-default, var(--panel-fg-color));
				font-family: var(--font-sans, inherit);
				font-size: var(--text-size-small, 14px);
				padding: 20px 22px 18px;
				box-sizing: border-box;
				animation: tcal-pop-in 110ms cubic-bezier(0.16, 1, 0.3, 1);
			}
			.tcal-close-x {
				position: absolute;
				top: 14px;
				right: 14px;
				width: 26px;
				height: 26px;
				border: none;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-muted);
				display: inline-flex;
				align-items: center;
				justify-content: center;
				cursor: pointer;
				font-size: 16px;
				line-height: 1;
				transition: background-color 80ms ease, color 80ms ease;
			}
			.tcal-close-x:hover {
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
				color: var(--text-default);
			}
			.tcal-title {
				display: flex;
				align-items: center;
				gap: 8px;
				font-size: 15px;
				font-weight: 600;
				color: var(--text-default);
				margin-bottom: 16px;
				padding-right: 28px;
			}
			.tcal-title .ti {
				font-size: 17px;
				color: var(--text-muted);
			}
			.tcal-field {
				display: flex;
				flex-direction: column;
				gap: 5px;
				margin-bottom: 12px;
			}
			.tcal-field label {
				font-size: 12px;
				font-weight: 500;
				color: var(--text-muted);
			}
			.tcal-row {
				display: grid;
				grid-template-columns: 1.35fr 1fr;
				gap: 10px;
			}
			.tcal-input,
			.tcal-trigger {
				width: 100%;
				height: 32px;
				padding: 0 10px;
				border-radius: var(--radius-normal, 5px);
				border: var(--input-border, 1px solid var(--divider-color));
				background: var(--input-bg-color, var(--cards-bg, transparent));
				color: var(--input-fg-color, var(--text-default));
				font-family: inherit;
				font-size: var(--text-size-small, 13.5px);
				box-sizing: border-box;
				outline: none;
				transition: border-color 90ms ease, background-color 90ms ease;
			}
			.tcal-input::placeholder {
				color: var(--text-muted);
				opacity: 0.72;
			}
			.tcal-input:focus,
			.tcal-trigger:focus-visible {
				border: var(--input-border-focus, 1px solid var(--color-primary-500));
			}
			.tcal-trigger {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				cursor: pointer;
				text-align: left;
			}
			.tcal-trigger:hover {
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
			}
			.tcal-trigger-main {
				display: inline-flex;
				align-items: center;
				gap: 7px;
				min-width: 0;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
			.tcal-trigger-main .ti {
				font-size: 14px;
				color: var(--text-muted);
				flex-shrink: 0;
			}
			.tcal-trigger-chevron {
				font-size: 13px;
				color: var(--text-muted);
				flex-shrink: 0;
			}
			.tcal-cal-dot {
				width: 10px;
				height: 10px;
				border-radius: 3px;
				flex-shrink: 0;
				background: var(--color-primary-500, #5b8cff);
			}
			.tcal-hint {
				font-size: 12px;
				color: var(--text-muted);
				margin-top: 2px;
			}
			.tcal-actions {
				display: flex;
				justify-content: flex-end;
				gap: 8px;
				margin-top: 16px;
			}
			.tcal-btn {
				height: 30px;
				padding: 0 13px;
				border-radius: var(--button-radius, var(--radius-normal, 5px));
				border: 1px solid var(--divider-color, var(--cards-border-color));
				background: var(--cards-bg, transparent);
				color: var(--text-default);
				font-family: inherit;
				font-size: 12.5px;
				font-weight: 500;
				cursor: pointer;
				transition: background-color 80ms ease, border-color 80ms ease;
			}
			.tcal-btn-ghost {
				border-color: transparent;
				background: transparent;
				color: var(--text-muted);
			}
			.tcal-btn-ghost:hover {
				color: var(--text-default);
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
			}
			.tcal-btn-primary {
				background: var(--button-primary-bg-color, var(--color-primary-500));
				color: var(--button-primary-fg-color, #ffffff);
				border-color: var(--button-primary-border-color, transparent);
			}
			.tcal-btn-primary:hover {
				background: var(--button-primary-bg-hover-color, var(--color-primary-400, var(--button-primary-bg-color)));
			}

			/* ====== Thymer-native Floating Popovers (Date / Time / Calendar Select) ====== */
			.tcal-popover {
				position: fixed;
				z-index: 10040;
				border-radius: var(--modal-radius, 8px);
				background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
				border: 1px solid var(--divider-color, var(--cards-border-color));
				box-shadow: 0 12px 32px color-mix(in srgb, #000 36%, transparent);
				color: var(--text-default, var(--panel-fg-color));
				font-family: var(--font-sans, inherit);
				font-size: var(--text-size-small, 13.5px);
				box-sizing: border-box;
				animation: tcal-pop-in 95ms cubic-bezier(0.16, 1, 0.3, 1);
				overflow: hidden;
			}
			.tcal-pop-list {
				padding: 5px;
				max-height: 230px;
				overflow-y: auto;
				display: flex;
				flex-direction: column;
				gap: 2px;
			}
			.tcal-pop-item {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				width: 100%;
				padding: 6px 9px;
				border: none;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-default);
				font-family: inherit;
				font-size: inherit;
				text-align: left;
				cursor: pointer;
				box-sizing: border-box;
				transition: background-color 75ms ease, color 75ms ease;
			}
			.tcal-pop-item:hover {
				background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 10%, transparent)));
				color: var(--cmdpal-hover-fg-color, var(--text-default));
			}
			.tcal-pop-item.is-selected,
			.tcal-pop-item.is-selected:hover {
				background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
			}

			/* Date calendar grid */
			.tcal-cal-pop {
				width: 264px;
				padding: 10px;
			}
			.tcal-cal-head {
				display: flex;
				align-items: center;
				justify-content: space-between;
				margin-bottom: 8px;
			}
			.tcal-cal-month {
				font-size: 13px;
				font-weight: 600;
				color: var(--text-default);
			}
			.tcal-cal-nav {
				width: 26px;
				height: 26px;
				border: none;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-muted);
				display: inline-flex;
				align-items: center;
				justify-content: center;
				cursor: pointer;
			}
			.tcal-cal-nav:hover {
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
				color: var(--text-default);
			}
			.tcal-cal-grid {
				display: grid;
				grid-template-columns: repeat(7, 1fr);
				gap: 2px;
			}
			.tcal-cal-dow {
				text-align: center;
				font-size: 11px;
				font-weight: 600;
				color: var(--text-muted);
				padding: 3px 0;
				user-select: none;
			}
			.tcal-cal-day {
				height: 28px;
				border: 1px solid transparent;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-default);
				font-family: inherit;
				font-size: 12.5px;
				font-variant-numeric: tabular-nums;
				cursor: pointer;
				display: inline-flex;
				align-items: center;
				justify-content: center;
				transition: background-color 75ms ease, color 75ms ease, border-color 75ms ease;
			}
			.tcal-cal-day:hover {
				background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 10%, transparent)));
			}
			.tcal-cal-day.is-out {
				color: var(--text-muted);
				opacity: 0.45;
			}
			.tcal-cal-day.is-today {
				border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				font-weight: 600;
			}
			.tcal-cal-day.is-selected,
			.tcal-cal-day.is-selected:hover {
				background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
				border-color: transparent;
				font-weight: 600;
			}
			.tcal-cal-quick {
				display: flex;
				gap: 6px;
				margin-top: 8px;
				padding-top: 8px;
				border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			}
			.tcal-cal-quick button {
				flex: 1;
				height: 26px;
				border-radius: var(--radius-normal, 5px);
				border: 1px solid var(--thin-divider-color, var(--divider-color));
				background: var(--cards-bg, transparent);
				color: var(--text-muted);
				font-family: inherit;
				font-size: 12px;
				cursor: pointer;
			}
			.tcal-cal-quick button:hover {
				color: var(--text-default);
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			}
			.tcal-time-head {
				padding: 6px;
				border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			}
			.tcal-time-head input {
				width: 100%;
				height: 28px;
				padding: 0 8px;
				border-radius: var(--radius-normal, 4px);
				border: var(--input-border, 1px solid var(--divider-color));
				background: var(--input-bg-color, var(--panel-bg-color));
				color: var(--input-fg-color, var(--text-default));
				font-family: inherit;
				font-size: 13px;
				box-sizing: border-box;
				outline: none;
			}
			.tcal-time-head input:focus {
				border: var(--input-border-focus, 1px solid var(--color-primary-500));
			}
			@media (max-width: 640px) {
				.tcal-backdrop {
					padding: 0;
					width: 100vw;
					height: 100vh;
					height: 100dvh;
					align-items: stretch;
					justify-content: stretch;
				}
				.tcal-dialog {
					width: 100vw;
					max-width: 100vw;
					height: 100vh;
					height: 100dvh;
					max-height: 100vh;
					max-height: 100dvh;
					padding: calc(16px + env(safe-area-inset-top, 0px)) 16px calc(14px + env(safe-area-inset-bottom, 0px));
					border: 0;
					border-radius: 0;
					overflow-y: auto;
				}
				.tcal-row {
					grid-template-columns: 1fr;
					gap: 0;
				}
				.tcal-input,
				.tcal-trigger {
					height: 38px;
					font-size: 16px;
				}
				.tcal-btn {
					height: 36px;
					font-size: 13.5px;
				}
				.tcal-pop-item {
					min-height: 38px;
					font-size: 14.5px;
				}
				.tcal-cal-day {
					height: 34px;
					font-size: 14px;
				}
				.tcal-time-head input {
					height: 36px;
					font-size: 16px;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				.tcal-backdrop,
				.tcal-dialog,
				.tcal-popover {
					animation: none !important;
				}
				.tcal-close-x,
				.tcal-input,
				.tcal-trigger,
				.tcal-btn,
				.tcal-pop-item,
				.tcal-cal-day {
					transition: none !important;
				}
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

	_formatPrettyDate(iso) {
		if (!iso) return 'Pick a date';
		const [y, m, d] = iso.split('-').map(Number);
		if (!y || !m || !d) return iso;
		const dt = new Date(y, m - 1, d, 12, 0, 0);
		try {
			return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
		} catch {
			return iso;
		}
	}

	_enumColorVar(colorIdx) {
		const map = {
			0: 'var(--enum-red-fg, #e5484d)',
			1: 'var(--enum-orange-fg, #f76b15)',
			2: 'var(--enum-green-fg, #30a46c)',
			3: 'var(--enum-blue-fg, #0090ff)',
			4: 'var(--enum-cyan-fg, #00a2c7)',
			5: 'var(--enum-purple-fg, #8e4ec6)',
			6: 'var(--enum-pink-fg, #d6409f)',
			7: 'var(--text-muted, #888)',
			10: 'var(--enum-green-fg, #30a46c)'
		};
		return map[Number(colorIdx)] || 'var(--color-primary-500, #5b8cff)';
	}

	_openDatePopover(triggerEl, currentIso, onPick) {
		const today = new Date();
		const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
		const [initY, initM] = (currentIso || todayIso).split('-').map(Number);
		let viewYear = initY || today.getFullYear();
		let viewMonth = (initM || today.getMonth() + 1) - 1;

		const pop = document.createElement('div');
		pop.className = 'tcal-popover tcal-cal-pop';

		const render = () => {
			pop.innerHTML = '';

			const head = document.createElement('div');
			head.className = 'tcal-cal-head';

			const prevBtn = document.createElement('button');
			prevBtn.type = 'button';
			prevBtn.className = 'tcal-cal-nav';
			prevBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';
			prevBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				viewMonth--;
				if (viewMonth < 0) { viewMonth = 11; viewYear--; }
				render();
			});

			const monthLbl = document.createElement('span');
			monthLbl.className = 'tcal-cal-month';
			try {
				monthLbl.textContent = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
			} catch {
				monthLbl.textContent = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
			}

			const nextBtn = document.createElement('button');
			nextBtn.type = 'button';
			nextBtn.className = 'tcal-cal-nav';
			nextBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';
			nextBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				viewMonth++;
				if (viewMonth > 11) { viewMonth = 0; viewYear++; }
				render();
			});

			head.append(prevBtn, monthLbl, nextBtn);
			pop.appendChild(head);

			const grid = document.createElement('div');
			grid.className = 'tcal-cal-grid';
			for (const dName of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) {
				const h = document.createElement('div');
				h.className = 'tcal-cal-dow';
				h.textContent = dName;
				grid.appendChild(h);
			}

			const firstDay = new Date(viewYear, viewMonth, 1).getDay();
			const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
			const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

			const makeCell = (y, m, d, isOut) => {
				const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'tcal-cal-day';
				if (isOut) btn.classList.add('is-out');
				if (iso === todayIso) btn.classList.add('is-today');
				if (iso === currentIso) btn.classList.add('is-selected');
				btn.textContent = String(d);
				btn.addEventListener('click', (ev) => {
					ev.stopPropagation();
					onPick(iso);
					this._closePopover();
				});
				return btn;
			};

			for (let i = firstDay - 1; i >= 0; i--) {
				const pm = viewMonth === 0 ? 11 : viewMonth - 1;
				const py = viewMonth === 0 ? viewYear - 1 : viewYear;
				grid.appendChild(makeCell(py, pm, prevMonthDays - i, true));
			}
			for (let d = 1; d <= daysInMonth; d++) {
				grid.appendChild(makeCell(viewYear, viewMonth, d, false));
			}
			const totalCells = firstDay + daysInMonth;
			const trailing = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
			for (let d = 1; d <= trailing; d++) {
				const nm = viewMonth === 11 ? 0 : viewMonth + 1;
				const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
				grid.appendChild(makeCell(ny, nm, d, true));
			}
			pop.appendChild(grid);

			const quick = document.createElement('div');
			quick.className = 'tcal-cal-quick';

			const todayBtn = document.createElement('button');
			todayBtn.type = 'button';
			todayBtn.textContent = 'Today';
			todayBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				onPick(todayIso);
				this._closePopover();
			});

			const tom = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
			const tomIso = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, '0')}-${String(tom.getDate()).padStart(2, '0')}`;
			const tomBtn = document.createElement('button');
			tomBtn.type = 'button';
			tomBtn.textContent = 'Tomorrow';
			tomBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				onPick(tomIso);
				this._closePopover();
			});

			quick.append(todayBtn, tomBtn);
			pop.appendChild(quick);
		};

		render();
		this._mountPopover(pop, triggerEl, 264);
	}

	_openTimePopover(triggerEl, currentTime, onPick) {
		const pop = document.createElement('div');
		pop.className = 'tcal-popover';

		const head = document.createElement('div');
		head.className = 'tcal-time-head';
		const customIn = document.createElement('input');
		customIn.type = 'text';
		customIn.placeholder = 'HH:MM (e.g. 14:30)';
		customIn.value = currentTime || '';
		customIn.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				const v = customIn.value.trim();
				if (!v) { onPick(''); this._closePopover(); return; }
				const m = v.match(/^(\d{1,2}):(\d{2})$/);
				if (m) {
					const hh = Math.min(23, Number(m[1]));
					const mm = Math.min(59, Number(m[2]));
					onPick(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
					this._closePopover();
				}
			}
		});
		head.appendChild(customIn);
		pop.appendChild(head);

		const list = document.createElement('div');
		list.className = 'tcal-pop-list';

		const addOpt = (val, label) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `tcal-pop-item${val === currentTime ? ' is-selected' : ''}`;
			btn.innerHTML = `<span>${label}</span>${val === currentTime ? '<i class="ti ti-check" aria-hidden="true"></i>' : ''}`;
			btn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				onPick(val);
				this._closePopover();
			});
			list.appendChild(btn);
		};

		addOpt('', 'All day');
		for (let h = 7; h <= 23; h++) {
			for (const m of [0, 30]) {
				const t = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
				addOpt(t, t);
			}
		}

		pop.appendChild(list);
		this._mountPopover(pop, triggerEl, 180);
		const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 640);
		if (!isCoarse) customIn.focus();
	}

	_openCalendarSelectPopover(triggerEl, choices, currentId, onPick) {
		const pop = document.createElement('div');
		pop.className = 'tcal-popover';

		const list = document.createElement('div');
		list.className = 'tcal-pop-list';

		for (const ch of choices) {
			const btn = document.createElement('button');
			btn.type = 'button';
			const isSel = ch.id === currentId;
			btn.className = `tcal-pop-item${isSel ? ' is-selected' : ''}`;
			const dotColor = this._enumColorVar(ch.color);
			btn.innerHTML = `
				<span class="tcal-trigger-main">
					<span class="tcal-cal-dot" style="background:${dotColor};"></span>
					<span>${String(ch.label || '').replace(/</g, '&lt;')}</span>
				</span>
				${isSel ? '<i class="ti ti-check" aria-hidden="true"></i>' : ''}
			`;
			btn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				onPick(ch.id);
				this._closePopover();
			});
			list.appendChild(btn);
		}

		pop.appendChild(list);
		this._mountPopover(pop, triggerEl, 220);
	}

	async _openNewEventModal() {
		if (typeof document === 'undefined') return;
		this._closePopover();
		if (typeof this._activeModalCleanup === 'function') this._activeModalCleanup();

		const col = await this._getCalendarCollection();
		const defaultYmd = this._resolveCreationYmd();
		let selectedIso = defaultYmd.length === 8
			? `${defaultYmd.slice(0, 4)}-${defaultYmd.slice(4, 6)}-${defaultYmd.slice(6, 8)}`
			: '';
		let selectedTime = '';

		const cfg = col?.getConfiguration?.() || this.getConfiguration?.();
		const calField = cfg?.fields?.find((f) => f.id === 'FGCALCALEND0001' || f.label === 'Calendar');
		const calChoices = (calField?.choices || []).filter((c) => c.active !== false);
		let selectedCalId = this._getDefaultCalendarChoiceId(col);

		const backdrop = document.createElement('div');
		backdrop.className = 'tcal-backdrop';

		const dialog = document.createElement('div');
		dialog.className = 'tcal-dialog';

		dialog.innerHTML = `
			<button type="button" class="tcal-close-x" title="Close" aria-label="Close">×</button>
			<div class="tcal-title"><i class="ti ti-calendar-event" aria-hidden="true"></i><span>New Event</span></div>
			<div class="tcal-field">
				<label>Title</label>
				<input type="text" class="tcal-input tcal-in-title" placeholder="Event title" autocomplete="off" />
			</div>
			<div class="tcal-row">
				<div class="tcal-field">
					<label>Date</label>
					<button type="button" class="tcal-trigger tcal-date-btn"></button>
				</div>
				<div class="tcal-field">
					<label>Time</label>
					<button type="button" class="tcal-trigger tcal-time-btn"></button>
				</div>
			</div>
			<div class="tcal-field">
				<label>Calendar</label>
				<button type="button" class="tcal-trigger tcal-cal-btn"></button>
			</div>
			<div class="tcal-actions">
				<button type="button" class="tcal-btn tcal-btn-ghost tcal-btn-cancel">Cancel</button>
				<button type="button" class="tcal-btn tcal-btn-primary tcal-btn-create">Create</button>
			</div>
		`;

		const closeX = dialog.querySelector('.tcal-close-x');
		const titleIn = dialog.querySelector('.tcal-in-title');
		const dateBtn = dialog.querySelector('.tcal-date-btn');
		const timeBtn = dialog.querySelector('.tcal-time-btn');
		const calBtn = dialog.querySelector('.tcal-cal-btn');
		const cancelBtn = dialog.querySelector('.tcal-btn-cancel');
		const createBtn = dialog.querySelector('.tcal-btn-create');

		const syncDateBtn = () => {
			dateBtn.innerHTML = `
				<span class="tcal-trigger-main">
					<i class="ti ti-calendar" aria-hidden="true"></i>
					<span>${this._formatPrettyDate(selectedIso)}</span>
				</span>
				<i class="ti ti-selector tcal-trigger-chevron" aria-hidden="true"></i>
			`;
		};

		const syncTimeBtn = () => {
			timeBtn.innerHTML = `
				<span class="tcal-trigger-main">
					<i class="ti ti-clock" aria-hidden="true"></i>
					<span>${selectedTime || 'All day'}</span>
				</span>
				<i class="ti ti-selector tcal-trigger-chevron" aria-hidden="true"></i>
			`;
		};

		const syncCalBtn = () => {
			const ch = calChoices.find((c) => c.id === selectedCalId) || calChoices[0];
			const dotColor = ch ? this._enumColorVar(ch.color) : 'var(--color-primary-500)';
			const label = ch ? String(ch.label || '').replace(/</g, '&lt;') : 'Select calendar';
			calBtn.innerHTML = `
				<span class="tcal-trigger-main">
					<span class="tcal-cal-dot" style="background:${dotColor};"></span>
					<span>${label}</span>
				</span>
				<i class="ti ti-selector tcal-trigger-chevron" aria-hidden="true"></i>
			`;
		};

		syncDateBtn();
		syncTimeBtn();
		syncCalBtn();

		dateBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			this._openDatePopover(dateBtn, selectedIso, (iso) => {
				selectedIso = iso;
				syncDateBtn();
			});
		});

		timeBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			this._openTimePopover(timeBtn, selectedTime, (t) => {
				selectedTime = t;
				syncTimeBtn();
			});
		});

		calBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			this._openCalendarSelectPopover(calBtn, calChoices, selectedCalId, (id) => {
				selectedCalId = id;
				syncCalBtn();
			});
		});

		const onWheelLock = (ev) => {
			if (ev.target?.closest?.('.tcal-pop-list')) return;
			ev.preventDefault();
		};
		backdrop.addEventListener('wheel', onWheelLock, { passive: false });

		const close = () => {
			this._closePopover();
			document.removeEventListener('keydown', onKeyDown, true);
			backdrop.removeEventListener('wheel', onWheelLock);
			backdrop.remove();
			if (this._activeModalCleanup === close) this._activeModalCleanup = null;
		};
		this._activeModalCleanup = close;

		const onKeyDown = (ev) => {
			if (ev.key === 'Escape') {
				ev.preventDefault();
				ev.stopPropagation();
				if (typeof this._activePopoverCleanup === 'function') {
					this._closePopover();
					return;
				}
				close();
			}
		};

		const submit = async () => {
			const title = titleIn.value.trim();
			if (!title) {
				titleIn.focus();
				return;
			}
			const iso = selectedIso;
			const timeStr = selectedTime;
			const calId = selectedCalId;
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
					// Important: leave `Google Title` empty on newly created events so the
					// Google Calendar sync plugin recognizes it as a new Thymer event,
					// creates it in Google Calendar, and populates `Google Link` + `Google Title`.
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

		closeX.addEventListener('click', close);
		cancelBtn.addEventListener('click', close);
		createBtn.addEventListener('click', submit);
		titleIn.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				submit();
			}
		});
		backdrop.addEventListener('mousedown', (ev) => {
			if (ev.target === backdrop) {
				if (typeof this._activePopoverCleanup === 'function') {
					this._closePopover();
					return;
				}
				close();
			}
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
				const dt = hasTime
					? new DateTime(dtObj)
					: (typeof DateTime.dateOnly === 'function' ? DateTime.dateOnly(y, m - 1, d) : new DateTime(dtObj));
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

		// Never populate `Google Title` before the event is linked to Google Calendar
		// (`Google Link` populated), otherwise Google Calendar sync skips creating it.
		const linkProp = rec.prop?.('FGCALLINK000001') || rec.prop?.('Google Link');
		const hasGoogleLink = Boolean(String(linkProp?.text?.() || '').trim());
		if (!hasGoogleLink) return;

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
