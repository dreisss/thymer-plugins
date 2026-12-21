import { SQRT_X_SVG, SETTINGS_NAV } from './constants.js';
import {
	openSettingsModal,
	createPageHeader,
	createToggleRow,
	createIconButton,
	createDragHandle,
	makeSortableList,
	createCodeEditor
} from '../../../shared/thymer-ui/index.js';

export const settingsModalMethods = {
	// =========================================================================
	// 7. MODAL DE CONFIGURAÇÕES (USANDO @shared/thymer-ui)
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
		const initialSnapshot = JSON.stringify(draft);
		const isDirty = () => JSON.stringify(draft) !== initialSnapshot;

		const saveAll = async () => {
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
				title: 'Settings saved',
				dismissible: true,
				autoDestroyTime: 2000
			});
		};

		const handle = openSettingsModal({
			title: 'Equation',
			iconHtml: SQRT_X_SVG,
			navItems: SETTINGS_NAV,
			initialTab: 'general',
			searchPlaceholder: 'Search...',
			backdropClass: 'teq-modal-backdrop',
			ui: this.ui,
			onClose: () => {
				this.settingsModalHandle = null;
				this.settingsModalEl = null;
			},
			footerActions: [
				{
					label: 'Revert',
					variant: 'ghost',
					isDisabled: () => !isDirty(),
					onClick: ({ rerender }) => {
						draft = cloneDraftFromSettings();
						rerender();
					}
				},
				{
					label: 'Save',
					variant: 'primary',
					onClick: saveAll
				}
			],
			renderPage: (activeTab, scrollPane, { rerender, syncFooter }) => {
				if (activeTab === 'general') {
					scrollPane.appendChild(
						createPageHeader(
							'Autocomplete',
							'Command suggestions and docs while editing.'
						)
					);
					scrollPane.appendChild(
						createToggleRow({
							title: 'Documentation panel',
							description: 'Show command signature and live preview next to suggestions.',
							checked: draft.showAutocompleteDocs,
							onChange: (v) => { draft.showAutocompleteDocs = v; syncFooter(); }
						})
					);
					scrollPane.appendChild(
						createToggleRow({
							title: 'Argument hints',
							description: 'Show placeholders like {num}{den} next to commands.',
							checked: draft.showInputHints,
							onChange: (v) => { draft.showInputHints = v; syncFooter(); }
						})
					);
					return;
				}

				if (activeTab === 'macros') {
					scrollPane.appendChild(
						createPageHeader(
							'Macros',
							'Custom commands available in all equations. Supports #1, #2, etc.'
						)
					);
					const list = document.createElement('div');
					list.className = 'tui-native-list';
					if (draft.macros.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No macros yet. Example: <code>\\R</code> → <code>\\mathbb{R}</code>.</div>';
					}
					const rowEls = [];
					draft.macros.forEach((m, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-native-row';
						const grip = createDragHandle('Drag to reorder macro');
						const kIn = document.createElement('input');
						kIn.className = 'tui-input tui-input-inline tui-mono teq-macro-key';
						kIn.placeholder = '\\R';
						kIn.value = m.key;
						kIn.addEventListener('input', () => { m.key = kIn.value; syncFooter(); });
						const vIn = document.createElement('input');
						vIn.className = 'tui-input tui-input-inline tui-mono';
						vIn.placeholder = '\\mathbb{R}';
						vIn.value = m.val;
						vIn.addEventListener('input', () => { m.val = vIn.value; syncFooter(); });
						const acts = document.createElement('div');
						acts.className = 'tui-native-row-actions';
						acts.appendChild(createIconButton({
							icon: 'ti-circle-minus',
							variant: 'ghost',
							title: 'Remove macro',
							onClick: () => { draft.macros.splice(idx, 1); rerender(); }
						}));
						r.append(grip, kIn, vIn, acts);
						list.appendChild(r);
						rowEls.push(r);
					});
					makeSortableList(list, {
						items: rowEls,
						onReorder: (from, to) => {
							const [moved] = draft.macros.splice(from, 1);
							draft.macros.splice(to, 0, moved);
							rerender();
						}
					});
					const addBtn = createIconButton({
						icon: 'ti-plus',
						label: 'Add macro',
						variant: 'default',
						title: 'Add custom macro',
						onClick: () => { draft.macros.push({ key: '\\', val: '' }); rerender(); }
					});
					addBtn.style.marginTop = '12px';
					scrollPane.append(list, addBtn);
					return;
				}

				if (activeTab === 'environments') {
					scrollPane.innerHTML = `
						<h2 class="tui-page-title">Environments</h2>
						<p class="tui-page-desc">Wrap <code>\\begin{name}...\\end{name}</code> blocks with custom LaTeX.</p>
					`;
					const list = document.createElement('div');
					list.className = 'tui-native-list';
					if (draft.environments.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No environments yet. Example: <code>box</code>, <code>\\boxed{</code>, <code>}</code>.</div>';
					}
					const rowEls = [];
					draft.environments.forEach((env, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-native-row';
						const grip = createDragHandle('Drag to reorder environment');
						const nIn = document.createElement('input');
						nIn.className = 'tui-input tui-input-inline tui-mono teq-env-name';
						nIn.placeholder = 'name';
						nIn.value = env.name || '';
						nIn.addEventListener('input', () => { env.name = nIn.value; syncFooter(); });
						const bIn = document.createElement('input');
						bIn.className = 'tui-input tui-input-inline tui-mono';
						bIn.placeholder = 'before (\\boxed{)';
						bIn.value = env.before || '';
						bIn.addEventListener('input', () => { env.before = bIn.value; syncFooter(); });
						const aIn = document.createElement('input');
						aIn.className = 'tui-input tui-input-inline tui-mono';
						aIn.placeholder = 'after (})';
						aIn.value = env.after || '';
						aIn.addEventListener('input', () => { env.after = aIn.value; syncFooter(); });
						const acts = document.createElement('div');
						acts.className = 'tui-native-row-actions';
						acts.appendChild(createIconButton({
							icon: 'ti-circle-minus',
							variant: 'ghost',
							title: 'Remove environment',
							onClick: () => { draft.environments.splice(idx, 1); rerender(); }
						}));
						r.append(grip, nIn, bIn, aIn, acts);
						list.appendChild(r);
						rowEls.push(r);
					});
					makeSortableList(list, {
						items: rowEls,
						onReorder: (from, to) => {
							const [moved] = draft.environments.splice(from, 1);
							draft.environments.splice(to, 0, moved);
							rerender();
						}
					});
					const addBtn = createIconButton({
						icon: 'ti-plus',
						label: 'Add environment',
						variant: 'default',
						title: 'Add custom environment',
						onClick: () => { draft.environments.push({ name: '', args: 0, before: '', after: '' }); rerender(); }
					});
					addBtn.style.marginTop = '12px';
					scrollPane.append(list, addBtn);
					return;
				}

				if (activeTab === 'counters') {
					scrollPane.innerHTML = `
						<h2 class="tui-page-title">Counters</h2>
						<p class="tui-page-desc">Page-scoped counters for <code>\\stepcounter</code>, <code>\\setcounter</code>, and <code>\\the&lt;name&gt;</code>.</p>
					`;
					const list = document.createElement('div');
					list.className = 'tui-native-list';
					if (draft.counters.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No counters yet. Example: <code>eq</code> starting at <code>0</code>.</div>';
					}
					const rowEls = [];
					draft.counters.forEach((c, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-native-row';
						const grip = createDragHandle('Drag to reorder counter');
						const nIn = document.createElement('input');
						nIn.className = 'tui-input tui-input-inline tui-mono';
						nIn.placeholder = 'Name (e.g. eq)';
						nIn.value = c.name || '';
						nIn.addEventListener('input', () => { c.name = nIn.value; syncFooter(); });
						const iIn = document.createElement('input');
						iIn.type = 'number';
						iIn.className = 'tui-input tui-input-inline tui-mono teq-counter-init';
						iIn.placeholder = '0';
						iIn.value = String(c.initial ?? 0);
						iIn.addEventListener('input', () => { c.initial = Number(iIn.value) || 0; syncFooter(); });
						const acts = document.createElement('div');
						acts.className = 'tui-native-row-actions';
						acts.appendChild(createIconButton({
							icon: 'ti-circle-minus',
							variant: 'ghost',
							title: 'Remove counter',
							onClick: () => { draft.counters.splice(idx, 1); rerender(); }
						}));
						r.append(grip, nIn, iIn, acts);
						list.appendChild(r);
						rowEls.push(r);
					});
					makeSortableList(list, {
						items: rowEls,
						onReorder: (from, to) => {
							const [moved] = draft.counters.splice(from, 1);
							draft.counters.splice(to, 0, moved);
							rerender();
						}
					});
					const addBtn = createIconButton({
						icon: 'ti-plus',
						label: 'Add counter',
						variant: 'default',
						title: 'Add custom counter',
						onClick: () => { draft.counters.push({ name: '', initial: 0 }); rerender(); }
					});
					addBtn.style.marginTop = '12px';
					scrollPane.append(list, addBtn);
					return;
				}

				// Global Preamble
				scrollPane.innerHTML = `
					<h2 class="tui-page-title">Global Preamble</h2>
					<p class="tui-page-desc">LaTeX prepended to every equation (<code>\\newcommand</code>, <code>\\DeclareMathOperator</code>, <code>\\def</code>, <code>\\newenvironment</code>, <code>\\newcounter</code>).</p>
				`;
				const editor = createCodeEditor({
					value: draft.customPreamble,
					placeholder: '\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\DeclareMathOperator{\\Tr}{Tr}',
					onInput: (val) => { draft.customPreamble = val; syncFooter(); }
				});
				editor.classList.add('teq-preamble-editor');
				scrollPane.appendChild(editor);
			}
		});

		handle.backdrop?.addEventListener('keydown', (ev) => {
			if ((ev.ctrlKey || ev.metaKey) && (ev.key === 's' || ev.key === 'S' || ev.key === 'Enter')) {
				ev.preventDefault();
				ev.stopPropagation();
				saveAll();
			}
		}, true);

		this.settingsModalHandle = handle;
		this.settingsModalEl = handle.backdrop;
	},

	closeSettingsModal() {
		if (this.settingsModalHandle) {
			const h = this.settingsModalHandle;
			this.settingsModalHandle = null;
			this.settingsModalEl = null;
			h.close();
		} else if (this.settingsModalEl) {
			this.settingsModalEl.remove();
			this.settingsModalEl = null;
		}
	}
};
