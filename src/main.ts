import { MarkdownView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { getTranslations } from "./i18n";
import { DEFAULT_SETTINGS, LockRule, ViewModeLockMode, ViewModeLockSettings, ViewModeLockSettingTab } from "./settings";

type LockDecision = ViewModeLockMode | "off" | "none";

export default class ViewModeLockPlugin extends Plugin {
	settings: ViewModeLockSettings = DEFAULT_SETTINGS;
	private enforceQueued = false;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new ViewModeLockSettingTab(this.app, this));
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
			if (file === this.getActiveMarkdownFile()) this.queueEnforcement();
		}));

		this.app.workspace.onLayoutReady(() => this.queueEnforcement());
	}

	async loadSettings(): Promise<void> {
		const stored = await this.loadData() as Partial<ViewModeLockSettings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...stored,
			overrideProperty: stored?.overrideProperty?.trim() || DEFAULT_SETTINGS.overrideProperty,
			rules: Array.isArray(stored?.rules) ? stored.rules.filter(this.isValidRule).map((rule) => ({
				...rule,
				mode: rule.mode ?? "reading"
			})) : []
		};
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	async enforceActiveLeaf(): Promise<void> {
		const leaf = this.app.workspace.activeLeaf;
		if (leaf) await this.enforceLeaf(leaf);
	}

	private queueEnforcement(): void {
		if (this.enforceQueued) return;
		this.enforceQueued = true;
		window.setTimeout(() => {
			this.enforceQueued = false;
			void this.enforceActiveLeaf();
		}, 0);
	}

	private async enforceLeaf(leaf: WorkspaceLeaf): Promise<void> {
		const view = leaf.view;
		if (!(view instanceof MarkdownView) || !view.file) return;

		const decision = this.getDecision(view.file);
		if (decision === "off" || decision === "none" || this.isAlreadyInMode(view, decision)) return;

		const state = view.getState();
		await view.setState({ ...state, ...this.toViewState(decision) }, { history: false });
	}

	private isAlreadyInMode(view: MarkdownView, decision: ViewModeLockMode): boolean {
		if (decision === "reading") return view.getMode() === "preview";
		if (view.getMode() !== "source") return false;
		const state = view.getState();
		return decision === "source" ? state.source === true : state.source !== true;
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
		const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
		const override = frontmatter?.[this.settings.overrideProperty];

		if (typeof override === "string") {
			const normalized = override.trim().toLowerCase();
			if (normalized === "reading") return "reading";
			if (normalized === "live-preview") return "live-preview";
			if (normalized === "source") return "source";
			if (normalized === "off") return "off";
		}

		const matchingRule = this.settings.rules.find((rule) => this.ruleMatches(rule, file, frontmatter));
		if (matchingRule) return matchingRule.mode;
		return this.settings.globalLockEnabled ? "reading" : "none";
	}

	private isValidRule(rule: unknown): rule is LockRule {
		if (!rule || typeof rule !== "object") return false;
		const candidate = rule as Partial<LockRule>;
		return typeof candidate.id === "string"
			&& typeof candidate.enabled === "boolean"
			&& (candidate.kind === "folder" || candidate.kind === "tag" || candidate.kind === "property")
			&& typeof candidate.pattern === "string"
			&& typeof candidate.value === "string"
			&& (candidate.mode === undefined || candidate.mode === "reading" || candidate.mode === "live-preview" || candidate.mode === "source");
	}

	private ruleMatches(rule: LockRule, file: TFile, frontmatter: Record<string, unknown> | undefined): boolean {
		if (!rule.enabled || !rule.pattern.trim()) return false;
		const pattern = rule.pattern.trim();

		if (rule.kind === "folder") {
			const folder = pattern.replace(/^\/+|\/+$/g, "");
			return file.path.startsWith(`${folder}/`);
		}

		if (rule.kind === "tag") {
			const expected = `#${pattern.replace(/^#+/, "").toLowerCase()}`;
			const tags = this.app.metadataCache.getFileCache(file)?.tags ?? [];
			const inlineMatch = tags.some((tag) => tag.tag.toLowerCase() === expected);
			const frontmatterTags = frontmatter?.tags;
			const values = Array.isArray(frontmatterTags) ? frontmatterTags : [frontmatterTags];
			return inlineMatch || values.some((value) => `#${String(value).replace(/^#+/, "").toLowerCase()}` === expected);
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

	private async toggleCurrentNoteLock(file: TFile): Promise<void> {
		const translations = getTranslations();
		const next: Exclude<LockDecision, "none"> = this.getDecision(file) === "reading" ? "off" : "reading";
		await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
			frontmatter[this.settings.overrideProperty] = next;
		});

		new Notice(next === "reading" ? translations.noteLockEnabled : translations.noteLockDisabled);
		await this.enforceActiveLeaf();
	}

	private async toggleGlobalLock(): Promise<void> {
		const translations = getTranslations();
		this.settings.globalLockEnabled = !this.settings.globalLockEnabled;
		await this.saveSettings();
		new Notice(this.settings.globalLockEnabled ? translations.globalLockEnabled : translations.globalLockDisabled);
		await this.enforceActiveLeaf();
	}
}
