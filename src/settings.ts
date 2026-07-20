import {
	AbstractInputSuggest,
	App,
	PluginSettingTab,
	Setting,
	type SettingDefinition,
	type SettingDefinitionItem
} from "obsidian";
import { getTranslations } from "./i18n";
import type ViewModeLockPlugin from "./main";

export interface ViewModeLockSettings {
	/** Platform-specific behavior evaluated before note and general rules. */
	devicePolicies: Record<DeviceKind, DevicePolicy>;
	/** Enables the global fallback rule: every Markdown note is locked to reading view. */
	globalLockEnabled: boolean;
	/** Frontmatter field reserved for explicit per-note policy overrides. */
	overrideProperty: string;
	/** Ordered rules. The first matching rule determines the view mode. */
	rules: LockRule[];
}

export type LockRuleKind = "folder" | "tag" | "property";
export type ViewModeLockMode = "reading" | "live-preview" | "source";
export type DeviceKind = "desktop" | "tablet" | "phone";
export type DevicePolicy = "follow-rules" | "force-reading" | "disable-lock";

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

export interface SuggestionCatalog {
	folders: string[];
	tags: string[];
	properties: string[];
	propertyValues: Map<string, string[]>;
}

export const DEFAULT_SETTINGS: ViewModeLockSettings = {
	devicePolicies: {
		desktop: "follow-rules",
		tablet: "follow-rules",
		phone: "follow-rules"
	},
	globalLockEnabled: false,
	overrideProperty: "view-mode-lock",
	rules: []
};

class ValueSuggest extends AbstractInputSuggest<string> {
	constructor(
		app: App,
		inputEl: HTMLInputElement,
		private readonly candidates: string[] | (() => string[]),
		private readonly onChoose: (value: string) => void
	) {
		super(app, inputEl);
		this.limit = Number.POSITIVE_INFINITY;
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

export class ViewModeLockSettingTab extends PluginSettingTab {
	private legacyCleanups: Array<() => void> = [];

	constructor(app: App, private readonly plugin: ViewModeLockPlugin) {
		super(app, plugin);
	}

	display(): void {
		this.renderLegacySettings();
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const translations = getTranslations();
		const catalog = this.plugin.getSuggestionCatalog();
		const ruleItems: SettingDefinition[] = this.plugin.settings.rules.map((rule, index) => ({
			name: translations.rule(index + 1),
			desc: rule.enabled ? translations.enabled : translations.disabled,
			aliases: [translations.folder, translations.tag, translations.property],
			render: (setting) => this.renderRule(setting, rule, catalog)
		}));

		return [
			{
				name: translations.deviceBehaviorHeading,
				desc: translations.deviceBehaviorDesc,
				render: (setting) => {
					setting.setHeading();
				}
			},
			...(["desktop", "tablet", "phone"] as const).map((device): SettingDefinition => ({
				name: translations[device],
				desc: translations[`${device}Desc`],
				render: (setting) => this.addDevicePolicyControl(setting, device)
			})),
			{
				name: translations.basicRulesHeading,
				desc: translations.basicRulesDesc,
				render: (setting) => {
					setting.setHeading();
				}
			},
			{
				name: translations.lockAllName,
				desc: translations.lockAllDesc,
				render: (setting) => {
					setting.addToggle((toggle) =>
						toggle.setValue(this.plugin.settings.globalLockEnabled).onChange(async (value) => {
							this.plugin.settings.globalLockEnabled = value;
							await this.plugin.saveSettings();
							await this.plugin.enforceActiveView();
						})
					);
				}
			},
			{
				name: translations.overrideName,
				desc: translations.overrideDesc,
				render: (setting) => {
					setting.settingEl.addClass("view-mode-lock-override-property");
					setting.addText((text) =>
						text
							.setPlaceholder(DEFAULT_SETTINGS.overrideProperty)
							.setValue(this.plugin.settings.overrideProperty)
							.onChange(async (value) => {
								const property = value.trim();
								this.plugin.settings.overrideProperty = property || DEFAULT_SETTINGS.overrideProperty;
								await this.plugin.saveSettings();
								await this.plugin.enforceActiveView();
							})
					);
				}
			},
			{
				name: translations.rulesHeading,
				desc: translations.rulesDesc,
				render: (setting) => {
					setting.setHeading();
				}
			},
			{
				type: "list",
				cls: "view-mode-lock-rule-list",
				items: ruleItems,
				emptyState: translations.newRuleDesc,
				onDelete: (index) => void this.deleteRule(index),
				addItem: {
					name: translations.addRule,
					action: () => void this.addRule()
				}
			}
		];
	}

	private renderRule(
		setting: Setting,
		rule: LockRule,
		catalog: SuggestionCatalog
	): () => void {
		const translations = getTranslations();
		const suggestions: ValueSuggest[] = [];
		setting.settingEl.addClass("view-mode-lock-rule-card");

		setting.addToggle((toggle) =>
			toggle.setValue(rule.enabled).onChange(async (value) => {
				rule.enabled = value;
				await this.saveRules();
				this.refreshSettings();
			})
		);
		setting.addDropdown((dropdown) =>
			dropdown
				.addOption("folder", translations.folder)
				.addOption("tag", translations.tag)
				.addOption("property", translations.property)
				.setValue(rule.kind)
				.onChange(async (value) => {
					rule.kind = value as LockRuleKind;
					await this.saveRules();
					this.refreshSettings();
				})
		);
		setting.addDropdown((dropdown) =>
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

		const fields = setting.settingEl.createDiv({ cls: "view-mode-lock-rule-fields" });
		const patternLabels = {
			folder: [translations.folder, translations.folderDesc],
			tag: [translations.tag, translations.tagDesc],
			property: [translations.propertyName, translations.propertyNameDesc]
		} as const;
		const patternSetting = new Setting(fields)
			.setName(patternLabels[rule.kind][0])
			.setDesc(patternLabels[rule.kind][1]);
		patternSetting.addText((text) => {
			text
				.setPlaceholder(rule.kind === "folder"
					? translations.chooseFolder
					: rule.kind === "tag" ? translations.chooseTag : translations.chooseProperty)
				.setValue(rule.pattern)
				.onChange(async (value) => {
					rule.pattern = value.trim();
					await this.saveRules();
				});
			const candidates = rule.kind === "folder"
				? catalog.folders
				: rule.kind === "tag" ? catalog.tags : catalog.properties;
			suggestions.push(new ValueSuggest(this.app, text.inputEl, candidates, (value) => {
				rule.pattern = value;
				void this.saveRules();
			}));
		});

		if (rule.kind === "property") {
			const valueSetting = new Setting(fields)
				.setName(translations.propertyValue)
				.setDesc(translations.propertyValueDesc);
			valueSetting.addText((text) => {
				text
					.setPlaceholder(translations.chooseOrEnterValue)
					.setValue(rule.value)
					.onChange(async (value) => {
						rule.value = value.trim();
						await this.saveRules();
					});
				suggestions.push(new ValueSuggest(
					this.app,
					text.inputEl,
					() => catalog.propertyValues.get(rule.pattern) ?? [],
					(value) => {
						rule.value = value;
						void this.saveRules();
					}
				));
			});
		}

		return () => {
			for (const suggestion of suggestions) suggestion.close();
		};
	}

	private renderLegacySettings(): void {
		const translations = getTranslations();
		for (const cleanup of this.legacyCleanups) cleanup();
		this.legacyCleanups = [];
		this.containerEl.empty();

		new Setting(this.containerEl)
			.setName(translations.deviceBehaviorHeading)
			.setDesc(translations.deviceBehaviorDesc)
			.setHeading();
		for (const device of ["desktop", "tablet", "phone"] as const) {
			const setting = new Setting(this.containerEl)
				.setName(translations[device])
				.setDesc(translations[`${device}Desc`]);
			this.addDevicePolicyControl(setting, device);
		}

		new Setting(this.containerEl)
			.setName(translations.basicRulesHeading)
			.setDesc(translations.basicRulesDesc)
			.setHeading();

		new Setting(this.containerEl)
			.setName(translations.lockAllName)
			.setDesc(translations.lockAllDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.globalLockEnabled).onChange(async (value) => {
					this.plugin.settings.globalLockEnabled = value;
					await this.plugin.saveSettings();
					await this.plugin.enforceActiveView();
				})
			);

		const overrideSetting = new Setting(this.containerEl)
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
						await this.plugin.enforceActiveView();
					})
			);
		overrideSetting.settingEl.addClass("view-mode-lock-override-property");

		new Setting(this.containerEl)
			.setName(translations.rulesHeading)
			.setDesc(translations.rulesDesc)
			.setHeading();

		const catalog = this.plugin.getSuggestionCatalog();
		for (const [index, rule] of this.plugin.settings.rules.entries()) {
			const card = this.containerEl.createDiv();
			const ruleSetting = new Setting(card)
				.setName(translations.rule(index + 1))
				.setDesc(rule.enabled ? translations.enabled : translations.disabled);
			const cleanup = this.renderRule(ruleSetting, rule, catalog);
			ruleSetting.addExtraButton((button) =>
				button.setIcon("trash-2").onClick(() => void this.deleteRule(index))
			);
			this.legacyCleanups.push(cleanup);
		}

		new Setting(this.containerEl)
			.setName(translations.newRuleDesc)
			.addButton((button) =>
				button.setButtonText(translations.addRule).setCta().onClick(() => void this.addRule())
			);
	}

	private refreshSettings(): void {
		this.renderLegacySettings();
	}

	private addDevicePolicyControl(setting: Setting, device: DeviceKind): void {
		const translations = getTranslations();
		setting.addDropdown((dropdown) =>
			dropdown
				.addOption("follow-rules", translations.followRules)
				.addOption("force-reading", translations.forceReading)
				.addOption("disable-lock", translations.disableLock)
				.setValue(this.plugin.settings.devicePolicies[device])
				.onChange(async (value) => {
					this.plugin.settings.devicePolicies[device] = value as DevicePolicy;
					await this.plugin.saveSettings();
					await this.plugin.enforceActiveView();
				})
		);
	}

	private async addRule(): Promise<void> {
		this.plugin.settings.rules.push({
			id: crypto.randomUUID(),
			enabled: true,
			kind: "folder",
			pattern: "",
			value: "",
			mode: "reading"
		});
		await this.saveRules();
		this.refreshSettings();
	}

	private async deleteRule(index: number): Promise<void> {
		this.plugin.settings.rules.splice(index, 1);
		await this.saveRules();
		this.refreshSettings();
	}

	private async saveRules(): Promise<void> {
		await this.plugin.saveSettings();
		await this.plugin.enforceActiveView();
	}
}
