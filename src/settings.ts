import { AbstractInputSuggest, App, PluginSettingTab, Setting } from "obsidian";
import { getTranslations } from "./i18n";
import type ViewModeLockPlugin from "./main";

export interface ViewModeLockSettings {
	/** Enables the global fallback rule: every Markdown note is locked to reading view. */
	globalLockEnabled: boolean;
	/** Frontmatter field reserved for explicit per-note policy overrides. */
	overrideProperty: string;
	/** Ordered rules. The first matching rule locks a note to Reading view. */
	rules: LockRule[];
}

export type LockRuleKind = "folder" | "tag" | "property";
export type ViewModeLockMode = "reading" | "live-preview" | "source";

export interface LockRule {
	id: string;
	enabled: boolean;
	kind: LockRuleKind;
	/** Folder path, tag name, or frontmatter property name. */
	pattern: string;
	/** Required only by property rules. */
	value: string;
	/** View mode applied when this rule matches. */
	mode: ViewModeLockMode;
}

export const DEFAULT_SETTINGS: ViewModeLockSettings = {
	globalLockEnabled: false,
	overrideProperty: "view-mode-lock",
	rules: []
};

/**
 * Suggestions are built only while the Settings tab is open, keeping normal
 * vault navigation free from full-vault scans.
 */
class ValueSuggest extends AbstractInputSuggest<string> {
	constructor(
		app: App,
		inputEl: HTMLInputElement,
		private readonly candidates: string[] | (() => string[]),
		private readonly onChoose: (value: string) => void
	) {
		super(app, inputEl);
		this.limit = 50;
	}

	getSuggestions(query: string): string[] {
		const normalized = query.trim().toLowerCase();
		const candidates = typeof this.candidates === "function" ? this.candidates() : this.candidates;
		return normalized
			? candidates.filter((candidate) => candidate.toLowerCase().includes(normalized))
			: candidates;
	}

	renderSuggestion(value: string, el: HTMLElement): void {
		el.setText(value);
	}

	selectSuggestion(value: string): void {
		this.setValue(value);
		this.onChoose(value);
		this.close();
	}
}

interface SuggestionCatalog {
	folders: string[];
	tags: string[];
	properties: string[];
	propertyValues: Map<string, string[]>;
}

export class ViewModeLockSettingTab extends PluginSettingTab {
	private suggestions: ValueSuggest[] = [];

	constructor(app: App, private readonly plugin: ViewModeLockPlugin) {
		super(app, plugin);
	}

	display(): void {
		const translations = getTranslations();
		const { containerEl } = this;
		for (const suggestion of this.suggestions) suggestion.close();
		this.suggestions = [];
		containerEl.empty();

		containerEl.createEl("h2", { text: "View Mode Lock" });
		containerEl.createEl("p", {
			text: translations.settingsIntro
		});

		new Setting(containerEl)
			.setName(translations.lockAllName)
			.setDesc(translations.lockAllDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.globalLockEnabled).onChange(async (value) => {
					this.plugin.settings.globalLockEnabled = value;
					await this.plugin.saveSettings();
					await this.plugin.enforceActiveLeaf();
				})
			);

		const overridePropertySetting = new Setting(containerEl)
			.setName(translations.overrideName)
			.setDesc(translations.overrideDesc)
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.overrideProperty)
					.setValue(this.plugin.settings.overrideProperty)
					.onChange(async (value) => {
						const property = value.trim();
						this.plugin.settings.overrideProperty = property || DEFAULT_SETTINGS.overrideProperty;
						await this.plugin.saveSettings();
						await this.plugin.enforceActiveLeaf();
					})
			);
		overridePropertySetting.settingEl.addClass("view-mode-lock-override-property");

		containerEl.createEl("h3", { text: translations.rulesHeading });
		containerEl.createEl("p", {
			text: translations.rulesDesc
		});
		const catalog = this.collectSuggestionCatalog();

		for (const [index, rule] of this.plugin.settings.rules.entries()) {
			const card = containerEl.createDiv({ cls: "view-mode-lock-rule-card" });
			const header = new Setting(card)
				.setName(translations.rule(index + 1))
				.setDesc(rule.enabled ? translations.enabled : translations.disabled);
			header.settingEl.addClass("view-mode-lock-rule-header");

			header.addToggle((toggle) =>
				toggle.setValue(rule.enabled).onChange(async (value) => {
					rule.enabled = value;
					await this.saveRules();
					this.display();
				})
			);
			header.addDropdown((dropdown) =>
				dropdown
					.addOption("folder", translations.folder)
					.addOption("tag", translations.tag)
					.addOption("property", translations.property)
					.setValue(rule.kind)
					.onChange(async (value) => {
						rule.kind = value as LockRuleKind;
						await this.saveRules();
						this.display();
					})
			);
			header.addDropdown((dropdown) =>
				dropdown
					.addOption("reading", translations.reading)
					.addOption("live-preview", translations.livePreview)
					.addOption("source", translations.source)
					.setValue(rule.mode)
					.onChange(async (value) => {
						rule.mode = value as ViewModeLockMode;
						await this.saveRules();
					})
			);
			header.addExtraButton((button) =>
				button.setIcon("trash-2").setTooltip(translations.deleteRule).onClick(async () => {
					this.plugin.settings.rules = this.plugin.settings.rules.filter((candidate) => candidate.id !== rule.id);
					await this.saveRules();
					this.display();
				})
			);

			const patternLabels = {
				folder: [translations.folder, translations.folderDesc],
				tag: [translations.tag, translations.tagDesc],
				property: [translations.propertyName, translations.propertyNameDesc]
			} as const;
			const patternSetting = new Setting(card)
				.setName(patternLabels[rule.kind][0])
				.setDesc(patternLabels[rule.kind][1]);
			patternSetting.settingEl.addClass("view-mode-lock-rule-condition");
			patternSetting.addText((text) => {
				text
					.setPlaceholder(rule.kind === "folder" ? translations.chooseFolder : rule.kind === "tag" ? translations.chooseTag : translations.chooseProperty)
					.setValue(rule.pattern)
					.onChange(async (value) => {
						rule.pattern = value.trim();
						await this.saveRules();
					});
				const candidates = rule.kind === "folder"
					? catalog.folders
					: rule.kind === "tag" ? catalog.tags : catalog.properties;
				const suggestion = new ValueSuggest(this.app, text.inputEl, candidates, (value) => {
					rule.pattern = value;
					void this.saveRules();
				});
				this.suggestions.push(suggestion);
			});
			if (rule.kind === "property") {
				const valueSetting = new Setting(card)
					.setName(translations.propertyValue)
					.setDesc(translations.propertyValueDesc);
				valueSetting.settingEl.addClass("view-mode-lock-rule-condition");
				valueSetting.addText((text) => {
					text
						.setPlaceholder(translations.chooseOrEnterValue)
						.setValue(rule.value)
						.onChange(async (value) => {
							rule.value = value.trim();
							await this.saveRules();
						});
					const suggestion = new ValueSuggest(
						this.app,
						text.inputEl,
						() => catalog.propertyValues.get(rule.pattern) ?? [],
						(value) => {
							rule.value = value;
							void this.saveRules();
						}
					);
					this.suggestions.push(suggestion);
				});
			}
		}

		const addRuleSetting = new Setting(containerEl)
			.setName(translations.newRule)
			.setDesc(translations.newRuleDesc)
			.addButton((button) =>
			button.setButtonText(translations.addRule).setCta().onClick(async () => {
				this.plugin.settings.rules.push({
					id: crypto.randomUUID(),
					enabled: true,
					kind: "folder",
					pattern: "",
					value: "",
					mode: "reading"
				});
				await this.saveRules();
				this.display();
			})
			);
		addRuleSetting.settingEl.addClass("view-mode-lock-add-rule");
	}

	private collectSuggestionCatalog(): SuggestionCatalog {
		const folders = this.app.vault.getAllFolders()
			.map((folder) => folder.path)
			.filter(Boolean)
			.sort((a, b) => a.localeCompare(b));
		const tags = new Set<string>();
		const properties = new Set<string>();
		const propertyValues = new Map<string, Set<string>>();

		for (const file of this.app.vault.getMarkdownFiles()) {
			const cache = this.app.metadataCache.getFileCache(file);
			for (const tag of cache?.tags ?? []) tags.add(tag.tag.replace(/^#/, ""));
			const frontmatter = cache?.frontmatter;
			if (!frontmatter) continue;

			for (const [key, rawValue] of Object.entries(frontmatter)) {
				if (key === "position") continue;
				properties.add(key);
				const values = Array.isArray(rawValue) ? rawValue : [rawValue];
				for (const value of values) {
					if (value === null || value === undefined || typeof value === "object") continue;
					const text = String(value).trim();
					if (!text) continue;
					if (!propertyValues.has(key)) propertyValues.set(key, new Set());
					propertyValues.get(key)?.add(text);
					if (key === "tags") tags.add(text.replace(/^#/, ""));
				}
			}
		}

		return {
			folders,
			tags: [...tags].sort((a, b) => a.localeCompare(b)),
			properties: [...properties].sort((a, b) => a.localeCompare(b)),
			propertyValues: new Map(
				[...propertyValues].map(([key, values]) => [key, [...values].sort((a, b) => a.localeCompare(b))])
			)
		};
	}

	private async saveRules(): Promise<void> {
		await this.plugin.saveSettings();
		await this.plugin.enforceActiveLeaf();
	}
}
