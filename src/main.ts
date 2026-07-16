import { MarkdownView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, LockRule, ViewModeLockSettings, ViewModeLockSettingTab } from "./settings";

type LockDecision = "reading" | "off" | "none";

export default class ViewModeLockPlugin extends Plugin {
	settings: ViewModeLockSettings = DEFAULT_SETTINGS;
	private enforceQueued = false;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new ViewModeLockSettingTab(this.app, this));

		this.addCommand({
			id: "toggle-current-note-lock",
			name: "Toggle lock for current note",
			checkCallback: (checking) => {
				const file = this.getActiveMarkdownFile();
				if (!file) return false;
				if (!checking) void this.toggleCurrentNoteLock(file);
				return true;
			}
		});

		this.addCommand({
			id: "toggle-global-lock",
			name: "Toggle global reading lock",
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
			rules: Array.isArray(stored?.rules) ? stored.rules.filter(this.isValidRule) : []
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
		if (decision !== "reading" || view.getMode() === "preview") return;

		const state = view.getState();
		await view.setState({ ...state, mode: "preview" }, { history: false });
	}

	private getDecision(file: TFile): LockDecision {
		const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
		const override = frontmatter?.[this.settings.overrideProperty];

		if (typeof override === "string") {
			const normalized = override.trim().toLowerCase();
			if (normalized === "reading") return "reading";
			if (normalized === "off") return "off";
		}

		if (this.settings.rules.some((rule) => this.ruleMatches(rule, file, frontmatter))) return "reading";
		return this.settings.globalLockEnabled ? "reading" : "none";
	}

	private isValidRule(rule: unknown): rule is LockRule {
		if (!rule || typeof rule !== "object") return false;
		const candidate = rule as Partial<LockRule>;
		return typeof candidate.id === "string"
			&& typeof candidate.enabled === "boolean"
			&& (candidate.kind === "folder" || candidate.kind === "tag" || candidate.kind === "property")
			&& typeof candidate.pattern === "string"
			&& typeof candidate.value === "string";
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
		const next: Exclude<LockDecision, "none"> = this.getDecision(file) === "reading" ? "off" : "reading";
		await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
			frontmatter[this.settings.overrideProperty] = next;
		});

		new Notice(next === "reading" ? "Reading lock enabled for this note." : "Reading lock disabled for this note.");
		await this.enforceActiveLeaf();
	}

	private async toggleGlobalLock(): Promise<void> {
		this.settings.globalLockEnabled = !this.settings.globalLockEnabled;
		await this.saveSettings();
		new Notice(this.settings.globalLockEnabled ? "Global reading lock enabled." : "Global reading lock disabled.");
		await this.enforceActiveLeaf();
	}
}
