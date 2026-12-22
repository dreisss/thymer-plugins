/**
 * Property Manager — Thymer AppPlugin
 *
 * Centralized manager for Thymer properties:
 * - Synchronize shared properties and Choice options across collections
 * - Save & apply reusable Property Templates
 * - Rearrange collection fields via drag-and-drop
 * - Automatically populate Default Values when new records are created
 */

import { normalizeConfig } from './schema.js';
import { applyDefaultRulesToRecord } from './defaults.js';
import { openGlobalPropertiesModal } from './modal.js';
import { createThymerCustomConfigStore } from '../../../shared/thymer-ui/index.js';

export class Plugin extends AppPlugin {
	onLoad() {
		this._activeModal = null;
		this._cmdHandle = null;
		this._recordCreatedHandlerId = null;
		this._pendingTimers = new Set();
		this._configStore = createThymerCustomConfigStore({
			plugin: this,
			customKey: 'globalProperties',
			cachePrefix: 'tgp_config_cache_v1',
			guardMs: 10000,
			normalize: normalizeConfig,
			onUpdate: (nextCfg) => {
				this._config = nextCfg;
				this._syncDefaultsListener();
			}
		});
		this._config = this._configStore.load();

		this._cmdHandle = this.ui.addCommandPaletteCommand({
			label: 'Property Manager',
			icon: 'ti-adjustments',
			onSelected: () => {
				this._openModal();
			}
		});

		this._syncDefaultsListener();
	}

	onUnload() {
		for (const tid of this._pendingTimers || []) {
			clearTimeout(tid);
		}
		this._pendingTimers?.clear?.();

		if (this._recordCreatedHandlerId) {
			try {
				this.events?.off?.(this._recordCreatedHandlerId);
			} catch {}
			this._recordCreatedHandlerId = null;
		}

		try {
			this._activeModal?.close?.();
		} catch {}
		this._activeModal = null;

		try {
			this._cmdHandle?.remove?.();
		} catch {}
		this._cmdHandle = null;
	}

	_syncDefaultsListener() {
		const shouldListen =
			this._config?.defaults?.enabled !== false &&
			(this._config?.defaults?.rules || []).some((r) => r.enabled !== false);

		if (!shouldListen) {
			if (this._recordCreatedHandlerId) {
				try {
					this.events?.off?.(this._recordCreatedHandlerId);
				} catch {}
				this._recordCreatedHandlerId = null;
			}
			return;
		}

		if (this._recordCreatedHandlerId || !this.events?.on) return;

		this._recordCreatedHandlerId = this.events.on('record.created', (ev) => {
			if (!ev?.recordGuid || !ev?.collectionGuid) return;
			// Delay slightly so Thymer finishes initializing the record's own properties
			const tid = setTimeout(() => {
				this._pendingTimers.delete(tid);
				try {
					const rec = this.data?.getRecord?.(ev.recordGuid);
					if (!rec) return;
					applyDefaultRulesToRecord(rec, ev.collectionGuid, this._config.defaults);
				} catch (err) {
					console.error('[Property Manager] Default values error:', err);
				}
			}, 60);
			this._pendingTimers.add(tid);
		});
	}

	_persistConfig(nextConfig) {
		this._configStore.commit(nextConfig).catch((err) => {
			console.error('[Property Manager] Failed to save plugin configuration:', err);
		});
	}

	async _openModal() {
		if (this._activeModal) {
			this._activeModal.close();
			this._activeModal = null;
		}

		let rawCollections = [];
		try {
			rawCollections = (await this.data.getAllCollections()) || [];
		} catch (err) {
			console.error('[Property Manager] Failed to load collections:', err);
			this.ui?.addToaster?.({
				title: 'Property Manager',
				message: 'Could not load workspace collections.',
				dismissible: true
			});
			return;
		}

		const collections = rawCollections
			.map((colApi) => {
				const cfg = colApi.getConfiguration?.() || {};
				return {
					guid: colApi.getGuid?.() || colApi.guid || '',
					name: colApi.getName?.() || cfg.name || 'Collection',
					icon: cfg.icon || 'ti-folder',
					managedFields: Boolean(cfg.managed?.fields),
					config: cfg,
					api: colApi
				};
			})
			.filter((c) => c.guid && !c.managedFields)
			.sort((a, b) => a.name.localeCompare(b.name));

		this._activeModal = openGlobalPropertiesModal({
			config: this._config,
			collections,
			onSaveConfig: (nextCfg) => this._persistConfig(nextCfg),
			onToast: (message) => {
				this.ui?.addToaster?.({
					title: 'Property Manager',
					message,
					dismissible: true,
					autoDestroyTime: 3500
				});
			},
			ui: this.ui
		});
	}
}
