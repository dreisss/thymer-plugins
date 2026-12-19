import { SQRT_X_SVG, SETTINGS_NAV } from './constants.js';
import { escapeHtml } from './segments.js';

export const settingsModalMethods = {
	// =========================================================================
	// 7. MODAL DE CONFIGURAÇÕES (ESTILO NATIVO 2 COLUNAS DO THYMER)
	// =========================================================================

	openSettingsModal() {
		this.closeSettingsModal();
		this.closePopover(true, 'none');

		const cloneDraftFromSettings = () => ({
			showAutocompleteDocs: this.settings.showAutocompleteDocs !== false,
			showInputHints: this.settings.showInputHints !== false,
			macros: Object.entries(this.settings.macros || {}).map(([k, v]) => ({ key: k, val: v })),
			environments: (this.settings.environments || []).map((e) => ({ ...e })),
			counters: (this.settings.counters || []).map((c) => ({ ...c })),
			customPreamble: this.settings.customPreamble || ''
		});

		let draft = cloneDraftFromSettings();
		let activeTab = 'general';
		let searchQuery = '';

		const backdrop = document.createElement('div');
		backdrop.className = 'teq-modal-backdrop';

		const shell = document.createElement('div');
		shell.className = 'teq-settings-shell';
		backdrop.appendChild(shell);

		// Sidebar fixa
		const navCol = document.createElement('div');
		navCol.className = 'teq-settings-nav';

		const brand = document.createElement('div');
		brand.className = 'teq-settings-brand';
		brand.innerHTML = `${SQRT_X_SVG}<span>Equation Settings</span>`;

		const searchInput = document.createElement('input');
		searchInput.className = 'teq-settings-search';
		searchInput.type = 'text';
		searchInput.placeholder = 'Search settings...';

		const navList = document.createElement('div');
		navList.className = 'teq-nav-list';
		navCol.append(brand, searchInput, navList);

		// Painel direito
		const mainCol = document.createElement('div');
		mainCol.className = 'teq-settings-main';

		const closeBtn = document.createElement('button');
		closeBtn.type = 'button';
		closeBtn.className = 'teq-settings-close';
		closeBtn.textContent = '✕';
		closeBtn.addEventListener('click', () => this.closeSettingsModal());

		const scrollPane = document.createElement('div');
		scrollPane.className = 'teq-settings-scroll';

		const footer = document.createElement('div');
		footer.className = 'teq-settings-foot';

		const revertBtn = document.createElement('button');
		revertBtn.type = 'button';
		revertBtn.className = 'teq-link-btn';
		revertBtn.textContent = 'Revert changes';
		revertBtn.addEventListener('click', () => {
			draft = cloneDraftFromSettings();
			renderContent();
		});

		const saveBtn = document.createElement('button');
		saveBtn.type = 'button';
		saveBtn.className = 'teq-done-btn';
		saveBtn.textContent = 'Save';
		saveBtn.addEventListener('click', async () => {
			const macrosObj = {};
			for (const m of draft.macros) {
				const k = (m.key || '').trim();
				if (k && k !== '\\' && m.val) macrosObj[k.startsWith('\\') ? k : `\\${k}`] = m.val;
			}
			await this.saveSettings({
				showAutocompleteDocs: draft.showAutocompleteDocs,
				showInputHints: draft.showInputHints,
				macros: macrosObj,
				environments: draft.environments.filter((e) => e.name && e.name.trim()),
				counters: draft.counters.filter((c) => c.name && c.name.trim()),
				customPreamble: draft.customPreamble
			});
			this.closeSettingsModal();
			this.ui.addToaster({
				title: 'Equation Settings saved',
				dismissible: true,
				autoDestroyTime: 2000
			});
		});

		footer.append(revertBtn, saveBtn);
		mainCol.append(closeBtn, scrollPane, footer);
		shell.append(navCol, mainCol);

		const renderNav = () => {
			navList.innerHTML = '';
			const q = searchQuery.trim().toLowerCase();
			const filtered = SETTINGS_NAV.filter((item) =>
				!q || item.label.toLowerCase().includes(q) || item.keywords.includes(q)
			);
			let lastGroup = null;
			for (const item of filtered) {
				if (item.group !== lastGroup) {
					const g = document.createElement('div');
					g.className = 'teq-nav-group';
					g.textContent = item.group;
					navList.appendChild(g);
					lastGroup = item.group;
				}
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `teq-nav-btn${activeTab === item.id ? ' teq-nav-active' : ''}`;
				btn.innerHTML = `<i class="ti ${item.icon}"></i><span>${item.label}</span>`;
				btn.addEventListener('click', () => {
					activeTab = item.id;
					renderNav();
					renderContent();
				});
				navList.appendChild(btn);
			}
		};

		const makeRadioPair = (title, desc, currentBool, onLabel, offLabel, onChange) => {
			const block = document.createElement('div');
			block.className = 'teq-field-block';
			block.innerHTML = `<div class="teq-field-label">${escapeHtml(title)}</div>`;
			const grid = document.createElement('div');
			grid.className = 'teq-option-grid';

			const mkCard = (label, val) => {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `teq-option-card${currentBool === val ? ' teq-option-active' : ''}`;
				btn.innerHTML = `<span class="teq-radio-dot"></span><span>${escapeHtml(label)}</span>`;
				btn.addEventListener('click', () => {
					onChange(val);
					renderContent();
				});
				return btn;
			};

			grid.append(mkCard(onLabel, true), mkCard(offLabel, false));
			block.appendChild(grid);
			if (desc) {
				const d = document.createElement('div');
				d.className = 'teq-page-desc';
				d.style.marginTop = '8px';
				d.style.marginBottom = '0';
				d.textContent = desc;
				block.appendChild(d);
			}
			return block;
		};

		const renderContent = () => {
			scrollPane.innerHTML = '';

			if (activeTab === 'general') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Autocomplete</h2>
					<p class="teq-page-desc">Configure how LaTeX command suggestions, argument hints, and inline documentation behave inside the equation popover.</p>
				`;
				scrollPane.appendChild(
					makeRadioPair(
						'Side documentation panel',
						'Displays command descriptions, argument signatures, and a live KaTeX preview next to autocomplete suggestions.',
						draft.showAutocompleteDocs,
						'Shown',
						'Hidden',
						(v) => { draft.showAutocompleteDocs = v; }
					)
				);
				scrollPane.appendChild(
					makeRadioPair(
						'Command argument hints',
						'Shows inline parameter placeholders such as {num}{den} and _{lower}^{upper} beside each LaTeX command.',
						draft.showInputHints,
						'Enabled',
						'Disabled',
						(v) => { draft.showInputHints = v; }
					)
				);
				return;
			}

			if (activeTab === 'macros') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Macros</h2>
					<p class="teq-page-desc">Define reusable LaTeX commands applied globally across every equation on all pages. Arguments like #1 and #2 are supported.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.macros.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom macros yet. Example: <code>\\R</code> → <code>\\mathbb{R}</code> or <code>\\norm</code> → <code>\\left\\|#1\\right\\|</code>.</div>';
				}
				draft.macros.forEach((m, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const kIn = document.createElement('input');
					kIn.className = 'teq-input';
					kIn.style.maxWidth = '150px';
					kIn.placeholder = '\\R';
					kIn.value = m.key;
					kIn.addEventListener('input', () => { m.key = kIn.value; });
					const vIn = document.createElement('input');
					vIn.className = 'teq-input';
					vIn.placeholder = '\\mathbb{R}';
					vIn.value = m.val;
					vIn.addEventListener('input', () => { m.val = vIn.value; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.macros.splice(idx, 1); renderContent(); });
					r.append(kIn, vIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add macro';
				addBtn.addEventListener('click', () => { draft.macros.push({ key: '\\', val: '' }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			if (activeTab === 'environments') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Environments</h2>
					<p class="teq-page-desc">Create custom <code>\\begin{name}...\\end{name}</code> environments by specifying the LaTeX wrapper inserted before and after the body.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.environments.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom environments yet. Example: name <code>box</code>, before <code>\\boxed{</code>, after <code>}</code>.</div>';
				}
				draft.environments.forEach((env, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const nIn = document.createElement('input');
					nIn.className = 'teq-input';
					nIn.style.maxWidth = '120px';
					nIn.placeholder = 'name';
					nIn.value = env.name || '';
					nIn.addEventListener('input', () => { env.name = nIn.value; });
					const bIn = document.createElement('input');
					bIn.className = 'teq-input';
					bIn.placeholder = 'before (\\boxed{)';
					bIn.value = env.before || '';
					bIn.addEventListener('input', () => { env.before = bIn.value; });
					const aIn = document.createElement('input');
					aIn.className = 'teq-input';
					aIn.placeholder = 'after (})';
					aIn.value = env.after || '';
					aIn.addEventListener('input', () => { env.after = aIn.value; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.environments.splice(idx, 1); renderContent(); });
					r.append(nIn, bIn, aIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add environment';
				addBtn.addEventListener('click', () => { draft.environments.push({ name: '', args: 0, before: '', after: '' }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			if (activeTab === 'counters') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Counters</h2>
					<p class="teq-page-desc">Define page-scoped counters usable with <code>\\stepcounter{name}</code>, <code>\\setcounter{name}{n}</code>, <code>\\addtocounter</code>, <code>\\arabic</code>, <code>\\roman</code>, <code>\\Roman</code>, and <code>\\the&lt;name&gt;</code>.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.counters.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom counters yet. Example: name <code>eq</code> with initial value <code>0</code>.</div>';
				}
				draft.counters.forEach((c, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const nIn = document.createElement('input');
					nIn.className = 'teq-input';
					nIn.placeholder = 'counter name (ex: eq)';
					nIn.value = c.name || '';
					nIn.addEventListener('input', () => { c.name = nIn.value; });
					const iIn = document.createElement('input');
					iIn.type = 'number';
					iIn.className = 'teq-input';
					iIn.style.maxWidth = '100px';
					iIn.placeholder = '0';
					iIn.value = String(c.initial ?? 0);
					iIn.addEventListener('input', () => { c.initial = Number(iIn.value) || 0; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.counters.splice(idx, 1); renderContent(); });
					r.append(nIn, iIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add counter';
				addBtn.addEventListener('click', () => { draft.counters.push({ name: '', initial: 0 }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			// Global Preamble (editor com números de linha igual ao Keyboard Shortcuts do Thymer)
			scrollPane.innerHTML = `
				<h2 class="teq-page-title">Global Preamble</h2>
				<p class="teq-page-desc">Custom LaTeX code applied to every equation across all pages. Supports <code>\\newcommand</code>, <code>\\DeclareMathOperator</code>, <code>\\def</code>, <code>\\newenvironment</code>, and <code>\\newcounter</code>.</p>
			`;
			const editorBox = document.createElement('div');
			editorBox.className = 'teq-code-editor';

			const gutter = document.createElement('div');
			gutter.className = 'teq-code-gutter';

			const preTa = document.createElement('textarea');
			preTa.className = 'teq-preamble-ta';
			preTa.spellcheck = false;
			preTa.placeholder = '% Example global LaTeX preamble:\n\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\DeclareMathOperator{\\Tr}{Tr}\n\\newcounter{eq}';
			preTa.value = draft.customPreamble;

			const updateGutter = () => {
				const lines = Math.max(12, preTa.value.split('\n').length);
				gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
			};
			preTa.addEventListener('input', () => {
				draft.customPreamble = preTa.value;
				updateGutter();
			});
			preTa.addEventListener('scroll', () => {
				gutter.scrollTop = preTa.scrollTop;
			});

			updateGutter();
			editorBox.append(gutter, preTa);
			scrollPane.appendChild(editorBox);
		};

		searchInput.addEventListener('input', () => {
			searchQuery = searchInput.value;
			renderNav();
		});

		backdrop.addEventListener('mousedown', (e) => {
			if (e.target === backdrop) this.closeSettingsModal();
		});
		backdrop.addEventListener('keydown', (e) => {
			e.stopPropagation();
			if (e.key === 'Escape') { e.preventDefault(); this.closeSettingsModal(); }
		});

		renderNav();
		renderContent();
		document.body.appendChild(backdrop);
		this.settingsModalEl = backdrop;
	},

	closeSettingsModal() {
		if (this.settingsModalEl) {
			this.settingsModalEl.remove();
			this.settingsModalEl = null;
		}
	}

};
