import { SQRT_X_SVG, SETTINGS_NAV } from './constants.js';
import {
	openSettingsModal,
	createPageHeader,
	createRadioGroup,
	createButton,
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

		const handle = openSettingsModal({
			title: 'Equation Settings',
			iconHtml: SQRT_X_SVG,
			navItems: SETTINGS_NAV,
			initialTab: 'general',
			searchPlaceholder: 'Search settings...',
			backdropClass: 'teq-modal-backdrop',
			ui: this.ui,
			onClose: () => {
				this.settingsModalHandle = null;
				this.settingsModalEl = null;
			},
			footerActions: [
				{
					label: 'Revert changes',
					variant: 'ghost',
					onClick: ({ rerender }) => {
						draft = cloneDraftFromSettings();
						rerender();
					}
				},
				{
					label: 'Save',
					variant: 'primary',
					onClick: async () => {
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
					}
				}
			],
			renderPage: (activeTab, scrollPane, { rerender }) => {
				if (activeTab === 'general') {
					scrollPane.appendChild(
						createPageHeader(
							'Autocomplete',
							'Configure how LaTeX command suggestions, argument hints, and inline documentation behave inside the equation popover.'
						)
					);
					scrollPane.appendChild(
						createRadioGroup({
							title: 'Side documentation panel',
							description: 'Displays command descriptions, argument signatures, and a live KaTeX preview next to autocomplete suggestions.',
							value: draft.showAutocompleteDocs,
							options: [
								{ label: 'Shown', value: true },
								{ label: 'Hidden', value: false }
							],
							onChange: (v) => { draft.showAutocompleteDocs = v; rerender(); }
						})
					);
					scrollPane.appendChild(
						createRadioGroup({
							title: 'Command argument hints',
							description: 'Shows inline parameter placeholders such as {num}{den} and _{lower}^{upper} beside each LaTeX command.',
							value: draft.showInputHints,
							options: [
								{ label: 'Enabled', value: true },
								{ label: 'Disabled', value: false }
							],
							onChange: (v) => { draft.showInputHints = v; rerender(); }
						})
					);
					return;
				}

				if (activeTab === 'macros') {
					scrollPane.appendChild(
						createPageHeader(
							'Macros',
							'Define reusable LaTeX commands applied globally across every equation on all pages. Arguments like #1 and #2 are supported.'
						)
					);
					const list = document.createElement('div');
					list.className = 'tui-list';
					if (draft.macros.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No custom macros yet. Example: <code>\\R</code> → <code>\\mathbb{R}</code> or <code>\\norm</code> → <code>\\left\\|#1\\right\\|</code>.</div>';
					}
					draft.macros.forEach((m, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-row';
						const kIn = document.createElement('input');
						kIn.className = 'tui-input tui-mono';
						kIn.style.maxWidth = '150px';
						kIn.placeholder = '\\R';
						kIn.value = m.key;
						kIn.addEventListener('input', () => { m.key = kIn.value; });
						const vIn = document.createElement('input');
						vIn.className = 'tui-input tui-mono';
						vIn.placeholder = '\\mathbb{R}';
						vIn.value = m.val;
						vIn.addEventListener('input', () => { m.val = vIn.value; });
						const del = createButton({
							label: '✕',
							onClick: () => { draft.macros.splice(idx, 1); rerender(); }
						});
						r.append(kIn, vIn, del);
						list.appendChild(r);
					});
					const addBtn = createButton({
						label: '+ Add macro',
						onClick: () => { draft.macros.push({ key: '\\', val: '' }); rerender(); }
					});
					addBtn.style.marginTop = '10px';
					scrollPane.append(list, addBtn);
					return;
				}

				if (activeTab === 'environments') {
					scrollPane.innerHTML = `
						<h2 class="tui-page-title">Environments</h2>
						<p class="tui-page-desc">Create custom <code>\\begin{name}...\\end{name}</code> environments by specifying the LaTeX wrapper inserted before and after the body.</p>
					`;
					const list = document.createElement('div');
					list.className = 'tui-list';
					if (draft.environments.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No custom environments yet. Example: name <code>box</code>, before <code>\\boxed{</code>, after <code>}</code>.</div>';
					}
					draft.environments.forEach((env, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-row';
						const nIn = document.createElement('input');
						nIn.className = 'tui-input tui-mono';
						nIn.style.maxWidth = '120px';
						nIn.placeholder = 'name';
						nIn.value = env.name || '';
						nIn.addEventListener('input', () => { env.name = nIn.value; });
						const bIn = document.createElement('input');
						bIn.className = 'tui-input tui-mono';
						bIn.placeholder = 'before (\\boxed{)';
						bIn.value = env.before || '';
						bIn.addEventListener('input', () => { env.before = bIn.value; });
						const aIn = document.createElement('input');
						aIn.className = 'tui-input tui-mono';
						aIn.placeholder = 'after (})';
						aIn.value = env.after || '';
						aIn.addEventListener('input', () => { env.after = aIn.value; });
						const del = createButton({
							label: '✕',
							onClick: () => { draft.environments.splice(idx, 1); rerender(); }
						});
						r.append(nIn, bIn, aIn, del);
						list.appendChild(r);
					});
					const addBtn = createButton({
						label: '+ Add environment',
						onClick: () => { draft.environments.push({ name: '', args: 0, before: '', after: '' }); rerender(); }
					});
					addBtn.style.marginTop = '10px';
					scrollPane.append(list, addBtn);
					return;
				}

				if (activeTab === 'counters') {
					scrollPane.innerHTML = `
						<h2 class="tui-page-title">Counters</h2>
						<p class="tui-page-desc">Define page-scoped counters usable with <code>\\stepcounter{name}</code>, <code>\\setcounter{name}{n}</code>, <code>\\addtocounter</code>, <code>\\arabic</code>, <code>\\roman</code>, <code>\\Roman</code>, and <code>\\the&lt;name&gt;</code>.</p>
					`;
					const list = document.createElement('div');
					list.className = 'tui-list';
					if (draft.counters.length === 0) {
						list.innerHTML = '<div class="tui-empty-hint">No custom counters yet. Example: name <code>eq</code> with initial value <code>0</code>.</div>';
					}
					draft.counters.forEach((c, idx) => {
						const r = document.createElement('div');
						r.className = 'tui-row';
						const nIn = document.createElement('input');
						nIn.className = 'tui-input tui-mono';
						nIn.placeholder = 'counter name (ex: eq)';
						nIn.value = c.name || '';
						nIn.addEventListener('input', () => { c.name = nIn.value; });
						const iIn = document.createElement('input');
						iIn.type = 'number';
						iIn.className = 'tui-input tui-mono';
						iIn.style.maxWidth = '100px';
						iIn.placeholder = '0';
						iIn.value = String(c.initial ?? 0);
						iIn.addEventListener('input', () => { c.initial = Number(iIn.value) || 0; });
						const del = createButton({
							label: '✕',
							onClick: () => { draft.counters.splice(idx, 1); rerender(); }
						});
						r.append(nIn, iIn, del);
						list.appendChild(r);
					});
					const addBtn = createButton({
						label: '+ Add counter',
						onClick: () => { draft.counters.push({ name: '', initial: 0 }); rerender(); }
					});
					addBtn.style.marginTop = '10px';
					scrollPane.append(list, addBtn);
					return;
				}

				// Global Preamble
				scrollPane.innerHTML = `
					<h2 class="tui-page-title">Global Preamble</h2>
					<p class="tui-page-desc">Custom LaTeX code applied to every equation across all pages. Supports <code>\\newcommand</code>, <code>\\DeclareMathOperator</code>, <code>\\def</code>, <code>\\newenvironment</code>, and <code>\\newcounter</code>.</p>
				`;
				scrollPane.appendChild(
					createCodeEditor({
						value: draft.customPreamble,
						placeholder: '% Example global LaTeX preamble:\n\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\DeclareMathOperator{\\Tr}{Tr}\n\\newcounter{eq}',
						onInput: (val) => { draft.customPreamble = val; }
					})
				);
			}
		});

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
