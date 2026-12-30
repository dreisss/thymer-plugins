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
		this._modalSeq = 0;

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
		if (typeof document !== 'undefined') {
			for (const stale of document.querySelectorAll('.tcal-backdrop')) stale.remove();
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
				background: color-mix(in srgb, #000 54%, transparent);
				backdrop-filter: blur(2px);
				display: flex;
				align-items: center;
				justify-content: center;
				padding: 16px;
				user-select: none;
				-webkit-user-select: none;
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
				box-shadow: var(--input-border-shadow, 0 0 0 2px color-mix(in srgb, var(--color-primary-500) 22%, transparent));
			}
			.tcal-btn:focus-visible,
			.tcal-close-x:focus-visible,
			.tcal-clear-link:focus-visible,
			.tcal-pop-item:focus-visible,
			.tcal-cal-nav:focus-visible,
			.tcal-cal-day:focus-visible,
			.tcal-cal-quick button:focus-visible,
			.tcal-dt-tab:focus-visible,
			.tcal-cal-month:focus-visible,
			.tcal-dt-year:focus-visible,
			.tcal-switch:focus-visible,
			.tcal-dt-link-btn:focus-visible,
			.tcal-dt-ok:focus-visible {
				outline: 2px solid var(--color-primary-500, #5b8cff);
				outline-offset: 2px;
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
				width: 278px;
				padding: 0;
				display: flex;
				flex-direction: column;
				overflow: hidden;
			}
			.tcal-dt-quick {
				width: 100%;
				padding: 10px 12px;
				border: none;
				border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
				background: transparent;
				color: var(--input-fg-color, var(--text-default));
				font-family: inherit;
				font-size: 13px;
				outline: none;
				box-sizing: border-box;
				user-select: text;
				-webkit-user-select: text;
			}
			.tcal-dt-quick::placeholder {
				color: var(--text-muted);
			}
			.tcal-dt-tabs {
				display: flex;
				align-items: center;
				gap: 14px;
				padding: 6px 12px 0;
				border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			}
			.tcal-dt-tab {
				position: relative;
				display: inline-flex;
				align-items: center;
				gap: 4px;
				padding: 4px 2px 7px;
				border: none;
				background: transparent;
				color: var(--text-muted);
				font-family: inherit;
				font-size: 12.5px;
				font-weight: 500;
				cursor: pointer;
			}
			.tcal-dt-tab-x {
				display: inline-flex;
				align-items: center;
				justify-content: center;
				width: 14px;
				height: 14px;
				border-radius: 3px;
				font-size: 12px;
				line-height: 1;
				color: var(--text-muted);
				opacity: 0.75;
			}
			.tcal-dt-tab-x:hover {
				opacity: 1;
				background: var(--input-bg-color, rgba(128,128,128,0.14));
				color: var(--text-default);
			}
			.tcal-dt-tab.is-active {
				color: var(--text-default);
				font-weight: 600;
			}
			.tcal-dt-tab.is-active::after {
				content: '';
				position: absolute;
				left: 0;
				right: 0;
				bottom: -1px;
				height: 2px;
				background: var(--text-default);
				border-radius: 1px;
			}
			.tcal-dt-body {
				padding: 10px 12px 8px;
				display: flex;
				flex-direction: column;
				gap: 8px;
			}
			.tcal-cal-head {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 6px;
			}
			.tcal-cal-month {
				font-size: 13px;
				font-weight: 600;
				color: var(--text-default);
				border: none;
				background: transparent;
				font-family: inherit;
				padding: 2px 6px;
				margin-left: -6px;
				border-radius: var(--radius-normal, 5px);
				cursor: pointer;
				transition: background-color 75ms ease;
			}
			.tcal-cal-month:hover {
				background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 10%, transparent)));
			}
			.tcal-dt-year-grid {
				display: grid;
				grid-template-columns: repeat(5, minmax(0, 1fr));
				gap: 4px;
				padding: 2px 0;
			}
			.tcal-dt-year {
				height: 30px;
				padding: 0;
				border: none;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-default);
				font-family: inherit;
				font-size: 12.5px;
				font-variant-numeric: tabular-nums;
				cursor: pointer;
				transition: background-color 75ms ease, color 75ms ease;
			}
			.tcal-dt-year:hover {
				background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent)));
			}
			.tcal-dt-year.is-selected,
			.tcal-dt-year.is-selected:hover {
				background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
				font-weight: 600;
			}
			.tcal-cal-nav-group {
				display: inline-flex;
				align-items: center;
				gap: 2px;
			}
			.tcal-cal-nav {
				width: 24px;
				height: 24px;
				border: none;
				border-radius: var(--radius-normal, 5px);
				background: transparent;
				color: var(--text-muted);
				display: inline-flex;
				align-items: center;
				justify-content: center;
				cursor: pointer;
				font-size: 12px;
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
				font-weight: 500;
				color: var(--text-muted);
				padding: 2px 0;
				user-select: none;
			}
			.tcal-cal-day {
				position: relative;
				height: 28px;
				border: none;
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
				transition: background-color 75ms ease, color 75ms ease;
			}
			.tcal-cal-day:hover {
				background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent)));
			}
			.tcal-cal-day.is-out {
				color: var(--text-muted);
				opacity: 0.45;
			}
			.tcal-cal-day.is-today {
				box-shadow: inset 0 0 0 1.5px var(--cmdpal-selected-bg-color, var(--color-primary-500));
			}
			.tcal-cal-day.is-in-range {
				background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 18%, transparent);
				border-radius: 3px;
			}
			.tcal-cal-day.is-selected,
			.tcal-cal-day.is-selected:hover {
				background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
				font-weight: 600;
			}
			.tcal-cal-day.is-disabled {
				opacity: 0.4;
				cursor: not-allowed;
			}
			.tcal-cal-day.is-disabled:hover {
				background: transparent;
				opacity: 1;
				color: transparent;
			}
			.tcal-cal-day.is-disabled:hover::after {
				content: '×';
				position: absolute;
				inset: 0;
				margin: auto;
				width: 18px;
				height: 18px;
				border-radius: 999px;
				background: var(--enum-red-fg, #e5484d);
				color: var(--button-primary-fg-color, #ffffff);
				font-size: 13px;
				font-weight: 700;
				line-height: 18px;
				text-align: center;
			}
			.tcal-dt-controls {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				padding-top: 8px;
				margin-top: 2px;
				border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			}
			.tcal-dt-time-wrap {
				display: inline-flex;
				align-items: center;
				gap: 6px;
				font-size: 12.5px;
				color: var(--text-muted);
				white-space: nowrap;
			}
			.tcal-dt-time-wrap.is-on {
				color: var(--text-default);
			}
			.tcal-switch {
				width: 28px;
				height: 16px;
				border-radius: 999px;
				border: 1px solid var(--divider-color, rgba(255,255,255,0.2));
				background: color-mix(in srgb, var(--text-muted) 28%, transparent);
				position: relative;
				cursor: pointer;
				padding: 0;
				flex-shrink: 0;
			}
			.tcal-switch::after {
				content: '';
				position: absolute;
				top: 2px;
				left: 2px;
				width: 10px;
				height: 10px;
				border-radius: 50%;
				background: var(--text-default);
				transition: transform 120ms ease;
			}
			.tcal-switch.is-on {
				background: var(--button-primary-bg-color, var(--color-primary-500));
				border-color: transparent;
			}
			.tcal-switch.is-on::after {
				transform: translateX(12px);
				background: var(--button-primary-fg-color, #fff);
			}
			.tcal-dt-time-input {
				width: 58px;
				height: 24px;
				padding: 0 6px;
				border-radius: var(--radius-normal, 4px);
				border: var(--input-border, 1px solid var(--divider-color));
				background: var(--input-bg-color, var(--panel-bg-color));
				color: var(--input-fg-color, var(--text-default));
				font-family: inherit;
				font-size: 12.5px;
				font-variant-numeric: tabular-nums;
				text-align: center;
				outline: none;
				box-sizing: border-box;
				user-select: text;
				-webkit-user-select: text;
			}
			.tcal-dt-time-input:focus {
				border: var(--input-border-focus, 1px solid var(--color-primary-500));
			}
			.tcal-dt-link-btn {
				border: none;
				background: transparent;
				color: var(--text-muted);
				font-family: inherit;
				font-size: 12px;
				cursor: pointer;
				padding: 2px 4px;
				border-radius: var(--radius-normal, 4px);
				white-space: nowrap;
				flex-shrink: 0;
			}
			.tcal-dt-link-btn:hover {
				color: var(--text-default);
				background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			}
			.tcal-dt-summary {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				margin: 2px 10px 10px;
				padding: 5px 6px 5px 10px;
				border-radius: var(--radius-normal, 6px);
				border: 1px solid color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 26%, transparent);
				background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 15%, transparent);
			}
			.tcal-dt-summary-lbl {
				display: inline-flex;
				align-items: center;
				gap: 6px;
				min-width: 0;
				flex: 1;
				font-size: 12.5px;
				font-weight: 500;
				color: var(--text-default);
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
			}
			.tcal-dt-summary-lbl i {
				color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
				font-size: 14px;
				flex-shrink: 0;
			}
			.tcal-dt-ok {
				height: 22px;
				padding: 0 8px;
				border-radius: var(--radius-normal, 4px);
				border: 1px solid var(--divider-color, color-mix(in srgb, var(--text-default) 14%, transparent));
				background: color-mix(in srgb, var(--text-default) 8%, transparent);
				color: var(--text-default);
				font-family: inherit;
				font-size: 11.5px;
				font-weight: 600;
				cursor: pointer;
				flex-shrink: 0;
			}
			.tcal-dt-ok:hover {
				background: color-mix(in srgb, var(--text-default) 14%, transparent);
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
				.tcal-cal-day,
				.tcal-cal-month,
				.tcal-dt-year,
				.tcal-switch::after,
				.tcal-dt-tab,
				.tcal-dt-nav-dot {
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

	_escapeHtml(str) {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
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

	_openDatePopover(triggerEl, state, onChange) {
		const today = new Date();
		const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
		let activeTab = 'start';
		let viewMode = 'days';
		let startIso = state.startIso || todayIso;
		let endIso = state.endIso || '';
		let hasEnd = Boolean(endIso && endIso !== startIso);
		let timeEnabled = Boolean(state.startTime || state.endTime);
		let startTime = state.startTime || '09:00';
		let endTime = state.endTime || '10:00';

		const getTargetIso = () => (activeTab === 'end' && hasEnd ? (endIso || startIso) : startIso);
		const [initY, initM] = getTargetIso().split('-').map(Number);
		let viewYear = initY || today.getFullYear();
		let viewMonth = (initM || today.getMonth() + 1) - 1;

		const pop = document.createElement('div');
		pop.className = 'tcal-popover tcal-cal-pop';

		const quickInput = document.createElement('input');
		quickInput.type = 'text';
		quickInput.className = 'tcal-dt-quick';
		quickInput.placeholder = 'Try: today, Aug 1, monday 3pm';

		const tabsBar = document.createElement('div');
		tabsBar.className = 'tcal-dt-tabs';
		const startTab = document.createElement('button');
		startTab.type = 'button';
		startTab.className = 'tcal-dt-tab';
		startTab.textContent = 'Start';
		const endTab = document.createElement('button');
		endTab.type = 'button';
		endTab.className = 'tcal-dt-tab';
		const endTabLabel = document.createElement('span');
		endTabLabel.textContent = 'End';
		const endTabClose = document.createElement('span');
		endTabClose.className = 'tcal-dt-tab-x';
		endTabClose.title = 'Remove end date';
		endTabClose.setAttribute('aria-label', 'Remove end date');
		endTabClose.textContent = '×';
		endTab.append(endTabLabel, endTabClose);
		tabsBar.append(startTab, endTab);

		const body = document.createElement('div');
		body.className = 'tcal-dt-body';

		const emit = () => {
			onChange({
				startIso,
				endIso: hasEnd ? endIso : '',
				startTime: timeEnabled ? startTime : '',
				endTime: timeEnabled && hasEnd ? endTime : ''
			});
		};

		const applyIso = (iso) => {
			if (activeTab === 'end' && hasEnd) {
				if (iso < startIso) {
					endIso = startIso;
					startIso = iso;
				} else {
					endIso = iso;
				}
			} else {
				startIso = iso;
				if (hasEnd && endIso && endIso < startIso) endIso = startIso;
			}
			const [yy, mm] = iso.split('-').map(Number);
			if (yy && mm) { viewYear = yy; viewMonth = mm - 1; }
			emit();
		};

		const parseQuick = (raw) => {
			let q = String(raw || '').trim().toLowerCase();
			if (!q) return null;

			let parsedTime = null;
			const timeMatch = q.match(/(?:^|\s)(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|(?:^|\s)(\d{1,2}):(\d{2})\b/);
			if (timeMatch) {
				if (timeMatch[3]) {
					let h = Number(timeMatch[1]);
					const m = Number(timeMatch[2] || 0);
					if (timeMatch[3] === 'pm' && h < 12) h += 12;
					if (timeMatch[3] === 'am' && h === 12) h = 0;
					if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
				} else {
					const h = Number(timeMatch[4]);
					const m = Number(timeMatch[5]);
					if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
				}
				q = q.replace(timeMatch[0], ' ').trim();
			}

			const toIso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
			const numWords = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
			const wordKeys = Object.keys(numWords).join('|');
			let iso = null;

			const relMatch = q.match(new RegExp(`^(?:in\\s+)?(\\d+|${wordKeys})\\s+(day|days|week|weeks|month|months|year|years)$`));
			if (!q && parsedTime) {
				iso = activeTab === 'end' && hasEnd ? (endIso || startIso) : startIso;
			} else if (q === 'today' || q === 'hoje') {
				iso = todayIso;
			} else if (q === 'tomorrow' || q === 'amanha' || q === 'amanhã') {
				iso = toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
			} else if (q === 'yesterday' || q === 'ontem') {
				iso = toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
			} else if (relMatch) {
				const count = /^\d+$/.test(relMatch[1]) ? Number(relMatch[1]) : numWords[relMatch[1]];
				const unit = relMatch[2];
				const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
				if (unit.startsWith('day')) d.setDate(d.getDate() + count);
				else if (unit.startsWith('week')) d.setDate(d.getDate() + count * 7);
				else if (unit.startsWith('month')) d.setMonth(d.getMonth() + count);
				else if (unit.startsWith('year')) d.setFullYear(d.getFullYear() + count);
				iso = toIso(d);
			} else if (/^\d{4}-\d{2}-\d{2}$/.test(q)) {
				iso = q;
			} else {
				const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
				const shortDays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
				const wdClean = q.replace(/^next\s+/, '');
				const wdIdx = weekdays.findIndex((w, idx) => w === wdClean || shortDays[idx] === wdClean);
				if (wdIdx !== -1) {
					const diff = (wdIdx - today.getDay() + 7) % 7 || 7;
					iso = toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff));
				} else {
					const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
					const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
					const mOnly = q.match(/^([a-z]+)(?:\s+(\d{1,2}))?(?:[,\s]+(\d{4}))?$/);
					if (mOnly) {
						const mIdx = months.findIndex((m, idx) => m === mOnly[1] || shortMonths[idx] === mOnly[1]);
						if (mIdx !== -1) {
							const dayNum = mOnly[2] ? Math.max(1, Math.min(31, Number(mOnly[2]))) : 1;
							let yr = mOnly[3] ? Number(mOnly[3]) : today.getFullYear();
							if (!mOnly[3]) {
								const cand = new Date(yr, mIdx, dayNum);
								if (cand < new Date(today.getFullYear(), today.getMonth(), today.getDate())) yr++;
							}
							iso = toIso(new Date(yr, mIdx, dayNum));
						}
					}
					if (!iso) {
						const parsed = new Date(raw);
						if (!Number.isNaN(parsed.getTime())) {
							if (parsed.getFullYear() < 2000 && !/\b\d{4}\b/.test(q)) parsed.setFullYear(today.getFullYear());
							iso = toIso(parsed);
						}
					}
				}
			}

			if (!iso) return null;
			return { iso, time: parsedTime };
		};

		const head = document.createElement('div');
		head.className = 'tcal-cal-head';
		const monthLbl = document.createElement('button');
		monthLbl.type = 'button';
		monthLbl.className = 'tcal-cal-month';
		monthLbl.title = 'Select year';
		const navGroup = document.createElement('div');
		navGroup.className = 'tcal-cal-nav-group';

		const prevBtn = document.createElement('button');
		prevBtn.type = 'button';
		prevBtn.className = 'tcal-cal-nav';
		prevBtn.title = 'Previous month';
		prevBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';

		const todayDotBtn = document.createElement('button');
		todayDotBtn.type = 'button';
		todayDotBtn.className = 'tcal-cal-nav';
		todayDotBtn.title = 'Jump to today';
		todayDotBtn.innerHTML = '<i class="ti ti-circle" aria-hidden="true"></i>';

		const nextBtn = document.createElement('button');
		nextBtn.type = 'button';
		nextBtn.className = 'tcal-cal-nav';
		nextBtn.title = 'Next month';
		nextBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';

		navGroup.append(prevBtn, todayDotBtn, nextBtn);
		head.append(monthLbl, navGroup);

		const grid = document.createElement('div');
		grid.className = 'tcal-cal-grid';

		const controls = document.createElement('div');
		controls.className = 'tcal-dt-controls';
		const timeWrap = document.createElement('div');
		timeWrap.className = 'tcal-dt-time-wrap';
		const timeSwitch = document.createElement('button');
		timeSwitch.type = 'button';
		timeSwitch.className = 'tcal-switch';
		const timeLbl = document.createElement('span');
		const timeIn = document.createElement('input');
		timeIn.type = 'text';
		timeIn.className = 'tcal-dt-time-input';
		timeIn.placeholder = '09:00';
		timeWrap.append(timeSwitch, timeLbl, timeIn);

		const endToggleBtn = document.createElement('button');
		endToggleBtn.type = 'button';
		endToggleBtn.className = 'tcal-dt-link-btn';
		controls.append(timeWrap, endToggleBtn);

		const summary = document.createElement('div');
		summary.className = 'tcal-dt-summary';
		const summaryLbl = document.createElement('span');
		summaryLbl.className = 'tcal-dt-summary-lbl';
		const okBtn = document.createElement('button');
		okBtn.type = 'button';
		okBtn.className = 'tcal-dt-ok';
		okBtn.textContent = 'OK';
		summary.append(summaryLbl, okBtn);

		const updateRangePreview = (hoverIso) => {
			if (!hasEnd || viewMode !== 'days') return;
			const endAnchor = endIso || startIso;
			let lo = startIso;
			let hi = endAnchor;
			if (hoverIso) {
				if (activeTab === 'end') {
					if (hoverIso < startIso) {
						lo = startIso;
						hi = endAnchor;
					} else {
						lo = startIso;
						hi = hoverIso;
					}
				} else {
					lo = hoverIso > endAnchor ? endAnchor : hoverIso;
					hi = hoverIso > endAnchor ? hoverIso : endAnchor;
				}
			}
			for (const cellBtn of grid.children) {
				const k = cellBtn.dataset.iso || '';
				if (!k) continue;
				cellBtn.classList.toggle('is-in-range', k > lo && k < hi);
			}
		};

		const render = () => {
			tabsBar.style.display = hasEnd ? 'flex' : 'none';
			startTab.classList.toggle('is-active', activeTab === 'start');
			endTab.classList.toggle('is-active', activeTab === 'end');

			timeWrap.classList.toggle('is-on', timeEnabled);
			timeSwitch.classList.toggle('is-on', timeEnabled);
			timeLbl.textContent = timeEnabled ? 'Set time:' : 'Set time';
			timeIn.style.display = timeEnabled ? 'inline-block' : 'none';
			timeIn.value = activeTab === 'end' && hasEnd ? endTime : startTime;
			endToggleBtn.style.display = hasEnd ? 'none' : 'inline-flex';
			endToggleBtn.textContent = '+ End date';

			try {
				monthLbl.textContent = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
			} catch {
				monthLbl.textContent = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
			}

			grid.innerHTML = '';
			if (viewMode === 'years') {
				grid.className = 'tcal-dt-year-grid';
				const startYear = Math.floor((viewYear - 1) / 30) * 30 + 1;
				for (let y = startYear; y < startYear + 30; y++) {
					const yBtn = document.createElement('button');
					yBtn.type = 'button';
					yBtn.className = `tcal-dt-year${y === viewYear ? ' is-selected' : ''}`;
					yBtn.textContent = String(y);
					yBtn.addEventListener('click', (ev) => {
						ev.stopPropagation();
						viewYear = y;
						viewMode = 'days';
						render();
					});
					grid.appendChild(yBtn);
				}
			} else {
				grid.className = 'tcal-cal-grid';
				for (const dName of ['M', 'T', 'W', 'T', 'F', 'S', 'S']) {
					const h = document.createElement('div');
					h.className = 'tcal-cal-dow';
					h.textContent = dName;
					grid.appendChild(h);
				}

				const firstDow = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
				const startCell = new Date(viewYear, viewMonth, 1 - firstDow);
				const endAnchor = hasEnd && endIso ? endIso : startIso;

				for (let i = 0; i < 42; i++) {
					const cell = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
					const iso = `${cell.getFullYear()}-${String(cell.getMonth() + 1).padStart(2, '0')}-${String(cell.getDate()).padStart(2, '0')}`;
					const isDisabled = hasEnd && activeTab === 'end' && iso < startIso;
					const btn = document.createElement('button');
					btn.type = 'button';
					btn.className = 'tcal-cal-day';
					btn.dataset.iso = iso;
					if (cell.getMonth() !== viewMonth) btn.classList.add('is-out');
					if (iso === todayIso) btn.classList.add('is-today');
					if (iso === startIso || (hasEnd && iso === endAnchor)) btn.classList.add('is-selected');
					else if (hasEnd && iso > startIso && iso < endAnchor) btn.classList.add('is-in-range');
					if (isDisabled) btn.classList.add('is-disabled');
					btn.textContent = String(cell.getDate());
					btn.addEventListener('mouseenter', () => updateRangePreview(iso));
					btn.addEventListener('click', (ev) => {
						ev.stopPropagation();
						if (isDisabled) return;
						applyIso(iso);
						render();
					});
					grid.appendChild(btn);
				}
			}

			const sTxt = `${this._formatPrettyDate(startIso)}${timeEnabled && startTime ? ` ${startTime}` : ''}`;
			const fullTxt = hasEnd && endIso && endIso !== startIso
				? `${sTxt} – ${this._formatPrettyDate(endIso)}${timeEnabled && endTime ? ` ${endTime}` : ''}`
				: sTxt;
			summaryLbl.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${this._escapeHtml(fullTxt)}</span>`;
		};

		grid.addEventListener('mouseleave', () => updateRangePreview(null));

		startTab.addEventListener('click', (ev) => {
			ev.stopPropagation();
			activeTab = 'start';
			const [yy, mm] = startIso.split('-').map(Number);
			if (yy && mm) { viewYear = yy; viewMonth = mm - 1; }
			render();
		});
		endTabClose.addEventListener('click', (ev) => {
			ev.stopPropagation();
			hasEnd = false;
			endIso = '';
			activeTab = 'start';
			const [yy, mm] = startIso.split('-').map(Number);
			if (yy && mm) { viewYear = yy; viewMonth = mm - 1; }
			emit();
			render();
		});
		endTab.addEventListener('click', (ev) => {
			ev.stopPropagation();
			if (!hasEnd) return;
			activeTab = 'end';
			const [yy, mm] = (endIso || startIso).split('-').map(Number);
			if (yy && mm) { viewYear = yy; viewMonth = mm - 1; }
			render();
		});
		monthLbl.addEventListener('click', (ev) => {
			ev.stopPropagation();
			viewMode = viewMode === 'years' ? 'days' : 'years';
			render();
		});
		prevBtn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			if (viewMode === 'years') {
				viewYear -= 30;
			} else {
				viewMonth--;
				if (viewMonth < 0) { viewMonth = 11; viewYear--; }
			}
			render();
		});
		nextBtn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			if (viewMode === 'years') {
				viewYear += 30;
			} else {
				viewMonth++;
				if (viewMonth > 11) { viewMonth = 0; viewYear++; }
			}
			render();
		});
		todayDotBtn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			viewMode = 'days';
			applyIso(todayIso);
			render();
		});
		timeSwitch.addEventListener('click', (ev) => {
			ev.stopPropagation();
			timeEnabled = !timeEnabled;
			emit();
			render();
		});
		timeIn.addEventListener('change', () => {
			const m = timeIn.value.trim().match(/^(\d{1,2}):(\d{2})$/);
			if (m) {
				const norm = `${String(Math.min(23, Number(m[1]))).padStart(2, '0')}:${String(Math.min(59, Number(m[2]))).padStart(2, '0')}`;
				if (activeTab === 'end' && hasEnd) endTime = norm;
				else startTime = norm;
				emit();
			}
			render();
		});
		endToggleBtn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			if (hasEnd) {
				hasEnd = false;
				endIso = '';
				activeTab = 'start';
			} else {
				hasEnd = true;
				endIso = startIso;
				activeTab = 'end';
			}
			emit();
			render();
		});
		quickInput.addEventListener('input', () => {
			const res = parseQuick(quickInput.value);
			if (!res) return;
			if (res.time) {
				timeEnabled = true;
				if (activeTab === 'end' && hasEnd) endTime = res.time;
				else startTime = res.time;
			}
			applyIso(res.iso);
			render();
		});
		quickInput.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') {
				ev.preventDefault();
				const res = parseQuick(quickInput.value);
				if (res) {
					if (res.time) {
						timeEnabled = true;
						if (activeTab === 'end' && hasEnd) endTime = res.time;
						else startTime = res.time;
					}
					applyIso(res.iso);
				}
				this._closePopover();
			}
		});
		okBtn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			this._closePopover();
		});

		body.append(head, grid, controls);
		pop.append(quickInput, tabsBar, body, summary);
		render();
		this._mountPopover(pop, triggerEl, 278);
		const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 640);
		if (!isCoarse) quickInput.focus();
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
					<span>${this._escapeHtml(ch.label)}</span>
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
		if (typeof document === 'undefined' || this._unloaded) return;
		const modalSeq = ++this._modalSeq;
		this._closePopover();
		if (typeof this._activeModalCleanup === 'function') this._activeModalCleanup();
		for (const stale of document.querySelectorAll('.tcal-backdrop')) stale.remove();

		const col = await this._getCalendarCollection();
		if (this._unloaded || modalSeq !== this._modalSeq) return;
		const defaultYmd = this._resolveCreationYmd();
		let selectedIso = defaultYmd.length === 8
			? `${defaultYmd.slice(0, 4)}-${defaultYmd.slice(4, 6)}-${defaultYmd.slice(6, 8)}`
			: '';
		let selectedTime = '';
		let endIso = '';
		let endTime = '';

		const cfg = col?.getConfiguration?.() || this.getConfiguration?.();
		const calField = cfg?.fields?.find((f) => f.id === 'FGCALCALEND0001' || f.label === 'Calendar');
		const calChoices = (calField?.choices || []).filter((c) => c.active !== false);
		let selectedCalId = this._getDefaultCalendarChoiceId(col);

		const backdrop = document.createElement('div');
		backdrop.className = 'tcal-backdrop';

		const dialog = document.createElement('div');
		dialog.className = 'tcal-dialog';
		dialog.setAttribute('role', 'dialog');
		dialog.setAttribute('aria-modal', 'true');
		dialog.setAttribute('aria-labelledby', 'tcal-dialog-title');

		dialog.innerHTML = `
			<button type="button" class="tcal-close-x" title="Close" aria-label="Close">×</button>
			<div id="tcal-dialog-title" class="tcal-title"><i class="ti ti-calendar-event" aria-hidden="true"></i><span>New Event</span></div>
			<div class="tcal-field">
				<label for="tcal-in-title">Title</label>
				<input id="tcal-in-title" type="text" class="tcal-input tcal-in-title" placeholder="Event title" autocomplete="off" />
			</div>
			<div class="tcal-field">
				<label for="tcal-when-btn">When</label>
				<button id="tcal-when-btn" type="button" class="tcal-trigger tcal-when-btn"></button>
			</div>
			<div class="tcal-field">
				<label for="tcal-cal-btn">Calendar</label>
				<button id="tcal-cal-btn" type="button" class="tcal-trigger tcal-cal-btn"></button>
			</div>
			<div class="tcal-actions">
				<button type="button" class="tcal-btn tcal-btn-ghost tcal-btn-cancel">Cancel</button>
				<button type="button" class="tcal-btn tcal-btn-primary tcal-btn-create">Create</button>
			</div>
		`;

		const closeX = dialog.querySelector('.tcal-close-x');
		const titleIn = dialog.querySelector('.tcal-in-title');
		const whenBtn = dialog.querySelector('.tcal-when-btn');
		const calBtn = dialog.querySelector('.tcal-cal-btn');
		const cancelBtn = dialog.querySelector('.tcal-btn-cancel');
		const createBtn = dialog.querySelector('.tcal-btn-create');

		const syncWhenBtn = () => {
			const sTxt = `${this._formatPrettyDate(selectedIso)}${selectedTime ? ` ${selectedTime}` : ''}`;
			const fullTxt = endIso && endIso !== selectedIso
				? `${sTxt} – ${this._formatPrettyDate(endIso)}${endTime ? ` ${endTime}` : ''}`
				: sTxt;
			whenBtn.innerHTML = `
				<span class="tcal-trigger-main">
					<i class="ti ti-calendar-event" aria-hidden="true"></i>
					<span>${this._escapeHtml(fullTxt)}</span>
				</span>
				<i class="ti ti-selector tcal-trigger-chevron" aria-hidden="true"></i>
			`;
		};

		const syncCalBtn = () => {
			const ch = calChoices.find((c) => c.id === selectedCalId) || calChoices[0];
			const dotColor = ch ? this._enumColorVar(ch.color) : 'var(--color-primary-500)';
			const label = ch ? this._escapeHtml(ch.label) : 'Select calendar';
			calBtn.innerHTML = `
				<span class="tcal-trigger-main">
					<span class="tcal-cal-dot" style="background:${dotColor};"></span>
					<span>${label}</span>
				</span>
				<i class="ti ti-selector tcal-trigger-chevron" aria-hidden="true"></i>
			`;
		};

		syncWhenBtn();
		syncCalBtn();

		whenBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			this._openDatePopover(whenBtn, {
				startIso: selectedIso,
				endIso,
				startTime: selectedTime,
				endTime
			}, (next) => {
				selectedIso = next.startIso;
				endIso = next.endIso;
				selectedTime = next.startTime;
				endTime = next.endTime;
				syncWhenBtn();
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

		const prevHtmlOverflow = document.documentElement.style.overflow;
		const prevBodyOverflow = document.body.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		document.body.style.overflow = 'hidden';

		const close = () => {
			this._closePopover();
			document.removeEventListener('keydown', onKeyDown, true);
			backdrop.removeEventListener('wheel', onWheelLock);
			document.documentElement.style.overflow = prevHtmlOverflow;
			document.body.style.overflow = prevBodyOverflow;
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

		let submitting = false;
		const submit = async () => {
			if (submitting || this._unloaded) return;
			const title = titleIn.value.trim();
			if (!title) {
				titleIn.focus();
				return;
			}
			submitting = true;
			const iso = selectedIso;
			const timeStr = selectedTime;
			const eIso = endIso;
			const eTimeStr = endTime;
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
						this._setDateProperty(rec, iso, timeStr, eIso, eTimeStr);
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
			if (ev.key === 'Enter' && !ev.repeat) {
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

	_buildDateTime(isoDate, timeStr = '') {
		const [y, m, d] = isoDate.split('-').map(Number);
		if (!y || !m || !d) return null;
		const hasTime = Boolean(timeStr && /^\d{2}:\d{2}$/.test(timeStr));
		if (typeof DateTime === 'function') {
			if (hasTime) {
				const [hh, mm] = timeStr.split(':').map(Number);
				return typeof DateTime.dateAndTime === 'function'
					? DateTime.dateAndTime(y, m - 1, d, hh, mm, 0)
					: new DateTime(new Date(y, m - 1, d, hh, mm, 0));
			}
			return typeof DateTime.dateOnly === 'function'
				? DateTime.dateOnly(y, m - 1, d)
				: new DateTime(new Date(y, m - 1, d));
		}
		return null;
	}

	_setDateProperty(rec, isoDate, timeStr = '', endIsoDate = '', endTimeStr = '') {
		const prop = rec.prop?.('FGCALWHEN000001') || rec.prop?.('Date');
		if (!prop || typeof prop.set !== 'function') return;

		const [y, m, d] = isoDate.split('-').map(Number);
		if (!y || !m || !d) return;
		const ymd = `${String(y).padStart(4, '0')}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;

		const hasRange = Boolean((endIsoDate && endIsoDate !== isoDate) || endTimeStr);
		const targetEndIso = endIsoDate || isoDate;

		try {
			const startDt = this._buildDateTime(isoDate, timeStr);
			if (startDt) {
				if (hasRange && typeof startDt.setRangeEnd === 'function') {
					const endDt = this._buildDateTime(targetEndIso, endTimeStr);
					if (endDt) startDt.setRangeEnd(endDt);
				}
				prop.set(startDt.value());
				return;
			}
		} catch {}

		try {
			const hasTime = Boolean(timeStr && /^\d{2}:\d{2}$/.test(timeStr));
			const val = hasTime
				? { d: ymd, t: { t: timeStr.replace(':', '') } }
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
