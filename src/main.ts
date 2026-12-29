import { getAllTags, MarkdownView, Notice, Platform, Plugin, type TFile } from "obsidian";
import { getTranslations } from "./i18n";
import {
	DEFAULT_SETTINGS,
	type DeviceKind,
	type DevicePolicy,
	type LockRule,
	type LockRuleKind,
	type ViewModeLockMode,
	type ViewModeLockSettings,
	ViewModeLockSettingTab
} from "./settings";

type LockDecision = ViewModeLockMode | "off" | "none";

export default class ViewModeLockPlugin extends Plugin {
	settings: ViewModeLockSettings = DEFAULT_SETTINGS;
	private readonly tabModes = new WeakMap<object, {
		file: TFile;
		opened: boolean;
		original?: ViewModeLockMode;
		applied?: ViewModeLockMode;
	}>();
	private timer?: number;
	private pendingFiles = new Set<TFile>();
	private checkAll = false;
	private savedSettings!: ViewModeLockSettings;
	private saving = Promise.resolve();
	private revision = 0;
	private tab!: ViewModeLockSettingTab;
	private readonly suggestions = new Map<string, { values: Set<string>; sorted?: string[] }>();
	private saveTimer?: number;
	private stopped = false;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.savedSettings = structuredClone(this.settings);
		this.tab = new ViewModeLockSettingTab(this.app, this);
		this.addSettingTab(this.tab);
		this.register(() => {
			this.stopped = true;
			window.clearTimeout(this.timer);
			this.flushSettings();
			this.suggestions.clear();
		});
		this.registerEvent(this.app.workspace.on("file-open", (file) => {
			if (file) this.queueEnforcement(file);
		}));
		const translations = getTranslations();

		this.addCommand({
			id: "toggle-current-note-lock",
			name: translations.commandToggleCurrent,
			checkCallback: (checking) => {
				const file = this.getActiveMarkdownFile();
				if (!file) return false;
				if (!checking) void this.toggleCurrentNoteLock(file);
				return true;
			}
		});

		this.addCommand({
			id: "toggle-global-lock",
			name: translations.commandToggleGlobal,
			callback: () => void this.toggleGlobalLock()
		});

		this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.queueEnforcement()));
		this.registerEvent(this.app.workspace.on("layout-change", () => this.queueEnforcement()));
		this.registerEvent(this.app.metadataCache.on("changed", (file) => {
			this.suggestions.clear();
			this.queueEnforcement(file);
		}));
		const invalidate = () => this.suggestions.clear();
		this.registerEvent(this.app.metadataCache.on("deleted", invalidate));
		this.registerEvent(this.app.metadataCache.on("resolved", invalidate));
		this.registerEvent(this.app.vault.on("create", invalidate));
		this.registerEvent(this.app.vault.on("delete", invalidate));
		this.registerEvent(this.app.vault.on("rename", () => {
			invalidate();
			this.queueEnforcement();
		}));

		// Some direct mode changes do not emit layout-change. Check only the
		// active locked view, without re-evaluating rules on every tick.
		this.registerInterval(window.setInterval(() => this.checkActiveMode(), 350));
		this.app.workspace.onLayoutReady(() => this.queueEnforcement());
	}

	async loadSettings(): Promise<void> {
		const stored = await this.loadData() as Partial<ViewModeLockSettings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...stored,
			applyOnOpen: stored?.applyOnOpen === true,
			devicePolicies: {
				desktop: this.normalizeDevicePolicy(stored?.devicePolicies?.desktop),
				tablet: this.normalizeDevicePolicy(stored?.devicePolicies?.tablet),
				phone: this.normalizeDevicePolicy(stored?.devicePolicies?.phone)
			},
			overrideProperty: typeof stored?.overrideProperty === "string" && stored.overrideProperty.trim() || DEFAULT_SETTINGS.overrideProperty,
			rules: Array.isArray(stored?.rules) ? stored.rules.filter(this.isValidRule).map((rule) => ({
				...rule,
				mode: rule.mode ?? "reading"
			})) : []
		};
		this.discardEmptyRules();
	}

	private keepRule(this: void, rule: LockRule): boolean {
		return rule.kind !== "folder" || rule.mode !== "reading" || !rule.enabled
			|| !!rule.pattern.trim() || !!rule.value.trim();
	}

	discardEmptyRules(): void {
		this.settings.rules = this.settings.rules.filter(this.keepRule);
	}

	scheduleSave(): void {
		// A pending edit must survive an older write failing before this timer fires.
		this.revision++;
		window.clearTimeout(this.saveTimer);
		this.saveTimer = window.setTimeout(() => this.flushSettings(), 300);
	}

	flushSettings(): void {
		if (this.saveTimer !== undefined) void this.saveSettings();
	}

	async saveSettings(): Promise<boolean> {
		window.clearTimeout(this.saveTimer);
		this.saveTimer = undefined;
		const snapshot = structuredClone(this.settings);
		snapshot.rules = snapshot.rules.filter(this.keepRule);
		const revision = ++this.revision;
		const save = this.saving.then(async () => {
			await this.saveData(snapshot);
			this.savedSettings = snapshot;
			for (const entry of this.suggestions.values()) entry.sorted = undefined;
		});
		this.saving = save.catch(() => undefined);
		try {
			await save;
		} catch (error) {
			console.error(error);
			if (revision === this.revision) {
				this.settings = structuredClone(this.savedSettings);
				if (!this.stopped && this.tab.containerEl.isConnected) this.tab.refreshSettings();
				new Notice(getTranslations().saveError);
				this.queueEnforcement();
			}
			return false;
		}
		if (revision === this.revision) this.queueEnforcement();
		return true;
	}

	private queueEnforcement(file?: TFile): void {
		if (this.stopped) return;
		if (file) this.pendingFiles.add(file);
		else this.checkAll = true;
		if (this.timer !== undefined) return;
		this.timer = window.setTimeout(() => {
			this.timer = undefined;
			const all = this.checkAll;
			const files = this.pendingFiles;
			this.checkAll = false;
			this.pendingFiles = new Set();
			for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
				if (!(view instanceof MarkdownView) || !view.file || (!all && !files.has(view.file))) continue;
				void this.enforceView(view).catch((error: unknown) => {
					console.error(error);
					new Notice(getTranslations().viewError);
				});
			}
		}, 0);
	}

	private checkActiveMode(): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view?.file) return;
		const tracked = this.tabModes.get(view.leaf ?? view);
		if (!tracked?.applied || tracked.opened || tracked.file !== view.file) return;
		const changed = tracked.applied === "reading"
			? view.getMode() !== "preview"
			: view.getMode() !== "source" || (view.getState().source === true) !== (tracked.applied === "source");
		if (changed) this.queueEnforcement(view.file);
	}

	private async enforceView(view: MarkdownView): Promise<void> {
		if (!view.file) return;

		const file = view.file;
		const key = view.leaf ?? view;
		const previous = this.tabModes.get(key);
		const sameFile = previous?.file === file;
		const decision = this.getDecision(file);
		const onOpen = this.settings.applyOnOpen
			&& this.settings.devicePolicies[this.getCurrentDeviceKind()] === "follow-rules";
		if (onOpen && sameFile && previous.opened) return;

		const state = view.getState();
		const current = view.getMode() === "preview" ? "reading" : state.source === true ? "source" : "live-preview";
		const inherited = previous?.applied === current ? previous.original : undefined;
		const unlocked = decision === "off" || decision === "none";
		// Restore only a mode that this tab inherited from our last change.
		const target = unlocked ? inherited : decision;
		const next = {
			file,
			opened: onOpen && (!unlocked || !!this.app.metadataCache.getFileCache(file)),
			original: unlocked ? undefined : (sameFile ? previous.original : inherited) ?? (current !== target ? current : undefined),
			applied: unlocked ? undefined : decision
		};
		this.tabModes.set(key, next);
		if (!target || current === target) return;
		try {
			await view.setState({ ...state, ...this.toViewState(target) }, { history: false });
		} catch (error) {
			if (this.tabModes.get(key) === next) this.tabModes.delete(key);
			throw error;
		}
	}

	private toViewState(mode: ViewModeLockMode): Record<string, unknown> {
		switch (mode) {
			case "reading":
				return { mode: "preview" };
			case "live-preview":
				return { mode: "source", source: false };
			case "source":
				return { mode: "source", source: true };
		}
	}

	private getDecision(file: TFile): LockDecision {
		const devicePolicy = this.settings.devicePolicies[this.getCurrentDeviceKind()];
		if (devicePolicy === "force-reading") return "reading";
		if (devicePolicy === "disable-lock") return "none";
		return this.getRulesDecision(file);
	}

	private getRulesDecision(file: TFile): LockDecision {
		const cache = this.app.metadataCache.getFileCache(file);
		const frontmatter = this.toRecord(cache?.frontmatter);
		const override = frontmatter?.[this.settings.overrideProperty];

		if (typeof override === "string") {
			const normalized = override.trim().toLowerCase();
			if (normalized === "reading") return "reading";
			if (normalized === "live-preview") return "live-preview";
			if (normalized === "source") return "source";
			if (normalized === "off") return "off";
		}

		let tags: Set<string> | undefined;
		const getTags = () => tags ??= new Set((cache ? getAllTags(cache) ?? [] : []).map(tag => tag.toLowerCase()));
		const matchingRule = this.settings.rules.find((rule) => this.ruleMatches(rule, file, frontmatter, getTags));
		if (matchingRule) return matchingRule.mode;
		return this.settings.globalLockEnabled ? "reading" : "none";
	}

	private isValidRule(this: void, rule: unknown): rule is LockRule {
		if (!rule || typeof rule !== "object") return false;
		const candidate = rule as Partial<LockRule>;
		return typeof candidate.id === "string"
			&& typeof candidate.enabled === "boolean"
			&& (candidate.kind === "folder" || candidate.kind === "tag" || candidate.kind === "property")
			&& typeof candidate.pattern === "string"
			&& typeof candidate.value === "string"
			&& (candidate.mode === undefined || candidate.mode === "reading" || candidate.mode === "live-preview" || candidate.mode === "source");
	}

	private ruleMatches(rule: LockRule, file: TFile, frontmatter: Record<string, unknown> | undefined, getTags: () => Set<string>): boolean {
		if (!rule.enabled || !rule.pattern.trim()) return false;
		const pattern = rule.pattern.trim();

		if (rule.kind === "folder") {
			const folder = pattern.replace(/^\/+|\/+$/g, "");
			return file.path.startsWith(`${folder}/`);
		}

		if (rule.kind === "tag") {
			const expected = `#${pattern.replace(/^#+/, "").toLowerCase()}`;
			return getTags().has(expected);
		}

		const actual = frontmatter?.[pattern];
		if (actual === undefined || rule.value.trim() === "") return false;
		const expected = rule.value.trim().toLowerCase();
		const values = Array.isArray(actual) ? actual : [actual];
		return values.some((value) => String(value).trim().toLowerCase() === expected);
	}

	private getActiveMarkdownFile(): TFile | null {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		return view?.file ?? null;
	}

	private normalizeDevicePolicy(this: void, value: unknown): DevicePolicy {
		return value === "force-reading" || value === "disable-lock" || value === "follow-rules"
			? value
			: "follow-rules";
	}

	getCurrentDeviceKind(): DeviceKind {
		if (Platform.isTablet) return "tablet";
		if (Platform.isPhone || Platform.isMobileApp) return "phone";
		return "desktop";
	}

	private toRecord(this: void, value: unknown): Record<string, unknown> | undefined {
		return value !== null && typeof value === "object"
			? value as Record<string, unknown>
			: undefined;
	}

	getSuggestions(kind: LockRuleKind, property?: string): string[] {
		const key = property === undefined ? kind : "value:" + property;
		let entry = this.suggestions.get(key);
		if (!entry) {
			entry = { values: this.collectSuggestions(kind, property) };
			this.suggestions.set(key, entry);
		}
		if (entry.sorted) return entry.sorted;

		// Rule edits only affect the merged list, not the underlying vault data.
		const extra = new Set<string>();
		for (const rule of this.savedSettings.rules) {
			if (rule.kind !== kind || !rule.pattern || kind === "folder") continue;
			let value = rule.pattern;
			if (kind === "tag") value = value.replace(/^#/, "");
			else if (property !== undefined) value = rule.pattern === property ? rule.value : "";
			if (value && !entry.values.has(value)) extra.add(value);
		}
		entry.sorted = [...entry.values, ...extra].sort();
		return entry.sorted;
	}

	private collectSuggestions(kind: LockRuleKind, property?: string): Set<string> {
		if (kind === "folder") return new Set(this.app.vault.getAllFolders().map(folder => folder.path).filter(Boolean));
		const values = new Set<string>();
		for (const file of this.app.vault.getMarkdownFiles()) {
			const cache = this.app.metadataCache.getFileCache(file);
			if (!cache) continue;
			if (kind === "tag") {
				for (const tag of getAllTags(cache) ?? []) values.add(tag.replace(/^#/, ""));
			} else if (property === undefined) {
				for (const name of Object.keys(cache.frontmatter ?? {})) {
					if (name !== "position") values.add(name);
				}
			} else if (property !== "position" && cache.frontmatter && Object.hasOwn(cache.frontmatter, property)) {
				const raw: unknown = cache.frontmatter[property];
				for (const value of Array.isArray(raw) ? raw : [raw]) {
					if (value == null || typeof value === "object") continue;
					const text = String(value).trim();
					if (text) values.add(text);
				}
			}
		}
		return values;
	}

	private async toggleCurrentNoteLock(file: TFile): Promise<void> {
		const translations = getTranslations();
		const next: Exclude<LockDecision, "none"> = this.getRulesDecision(file) === "reading" ? "off" : "reading";
		const key = this.settings.overrideProperty;
		const conflict = new Error("Property in use");
		try {
			await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
				const properties = this.toRecord(frontmatter);
				if (!properties || ["__proto__", "constructor", "prototype"].includes(key)) throw conflict;
				if (Object.hasOwn(properties, key)) {
					const value = properties[key];
					if (typeof value !== "string" || !["reading", "source", "live-preview", "off"].includes(value.trim().toLowerCase())) {
						throw conflict;
					}
				}
				properties[key] = next;
			});
		} catch (error) {
			if (error !== conflict) console.error(error);
			new Notice(error === conflict ? translations.propertyConflict : translations.noteError);
			return;
		}

		const devicePolicy = this.settings.devicePolicies[this.getCurrentDeviceKind()];
		new Notice(devicePolicy === "follow-rules"
			? next === "reading" ? translations.noteLockEnabled : translations.noteLockDisabled
			: translations.noteSettingSavedDeviceOverride);
		this.queueEnforcement(file);
	}

	private async toggleGlobalLock(): Promise<void> {
		const translations = getTranslations();
		this.settings.globalLockEnabled = !this.settings.globalLockEnabled;
		if (!await this.saveSettings()) return;
		const devicePolicy = this.settings.devicePolicies[this.getCurrentDeviceKind()];
		new Notice(devicePolicy === "follow-rules"
			? this.settings.globalLockEnabled ? translations.globalLockEnabled : translations.globalLockDisabled
			: translations.globalSettingSavedDeviceOverride);
	}
}
