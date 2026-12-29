import {
	AbstractInputSuggest,
	App,
	PluginSettingTab,
	requireApiVersion,
	Setting,
	SettingGroup,
	type ExtraButtonComponent
} from "obsidian";
import { getTranslations } from "./i18n";
import type ViewModeLockPlugin from "./main";

export interface ViewModeLockSettings {
	/** Platform-specific behavior evaluated before note and general rules. */
	devicePolicies: Record<DeviceKind, DevicePolicy>;
	/** Enables the global fallback rule: every Markdown note is locked to reading view. */
	globalLockEnabled: boolean;
	applyOnOpen: boolean;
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

export const DEFAULT_SETTINGS: ViewModeLockSettings = {
	devicePolicies: {
		desktop: "follow-rules",
		tablet: "follow-rules",
		phone: "follow-rules"
	},
	globalLockEnabled: false,
	applyOnOpen: false,
	overrideProperty: "view-mode-lock",
	rules: []
};

class ValueSuggest extends AbstractInputSuggest<string> {
	constructor(
		app: App,
		inputEl: HTMLInputElement,
		private readonly candidates: () => string[],
		private readonly onChoose: (value: string) => void
	) {
		super(app, inputEl);
		this.limit = Number.POSITIVE_INFINITY;
	}

	getSuggestions(query: string): string[] {
		const normalized = query.trim().toLowerCase();
		const candidates = this.candidates();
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

interface SettingsRow {
	name: string;
	desc: string;
	aliases?: string[];
	searchable?: boolean;
	render: (setting: Setting) => void | (() => void);
}

interface SettingsSection {
	type: "group";
	heading: string;
	items: SettingsRow[];
	extraButtons?: ((button: ExtraButtonComponent) => void)[];
}

export class ViewModeLockSettingTab extends PluginSettingTab {
	private legacyCleanups: Array<() => void> = [];

	constructor(app: App, private readonly plugin: ViewModeLockPlugin) {
		super(app, plugin);
	}

	display(): void {
		this.renderLegacySettings();
	}

	getSettingDefinitions(): SettingsSection[] {
		const t = getTranslations();
		const intro = (desc: string): SettingsRow => ({
			name: "",
			desc,
			searchable: false,
			render: setting => setting.settingEl.addClass("view-mode-lock-intro")
		});
		const rules = this.plugin.settings.rules;
		return [
			{
				type: "group",
				heading: t.deviceBehaviorHeading,
				items: [
					intro(t.deviceBehaviorDesc),
					...(["desktop", "tablet", "phone"] as const).map((device): SettingsRow => ({
						name: t[device],
						desc: t[`${device}Desc`],
						render: setting => this.addDevicePolicyControl(setting, device)
					}))
				]
			},
			{
				type: "group",
				heading: t.basicRulesHeading,
				items: [
					intro(t.basicRulesDesc),
					{
						name: t.applyOnOpen,
						desc: t.applyOnOpenDesc,
						render: setting => {
							setting.addToggle(toggle => toggle.setValue(this.plugin.settings.applyOnOpen)
								.onChange(async value => {
									this.plugin.settings.applyOnOpen = value;
									await this.plugin.saveSettings();
								}));
						}
					},
					{ name: t.lockAllName, desc: t.lockAllDesc, render: setting => this.addGlobalControl(setting) },
					{ name: t.overrideName, desc: t.overrideDesc, render: setting => this.addOverrideControl(setting) }
				]
			},
			{
				type: "group",
				heading: t.rulesHeading,
				extraButtons: [button => {
					button.setIcon("plus").setTooltip(t.addRule).onClick(() => this.addRule());
				}],
				items: [
					intro(t.rulesDesc),
					...rules.map((rule, index): SettingsRow => ({
						name: t.rule(index + 1),
						desc: rule.enabled ? t.enabled : t.disabled,
						aliases: [t.folder, t.tag, t.property],
						render: setting => this.renderRule(setting, rule)
					})),
					...(rules.length ? [] : [intro(t.newRuleDesc)])
				]
			}
		];
	}

	private renderRule(
		setting: Setting,
		rule: LockRule
	): () => void {
		const translations = getTranslations();
		const suggestions: ValueSuggest[] = [];
		setting.settingEl.addClass("view-mode-lock-rule-card");

		setting.addToggle((toggle) =>
			toggle.setValue(rule.enabled).onChange(async (value) => {
				rule.enabled = value;
				await this.plugin.saveSettings();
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
					await this.plugin.saveSettings();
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
					await this.plugin.saveSettings();
				})
		);

		setting.addExtraButton(button => {
			button.setIcon("trash-2").setTooltip(translations.deleteRule).onClick(() => void this.deleteRule(rule));
		});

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
				.onChange((value) => {
					rule.pattern = value.trim();
					this.plugin.scheduleSave();
				});
			const candidates = () => this.plugin.getSuggestions(rule.kind);
			suggestions.push(new ValueSuggest(this.app, text.inputEl, candidates, (value) => {
				rule.pattern = value;
				void this.plugin.saveSettings();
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
					.onChange((value) => {
						rule.value = value.trim();
						this.plugin.scheduleSave();
					});
				suggestions.push(new ValueSuggest(
					this.app,
					text.inputEl,
					() => this.plugin.getSuggestions("property", rule.pattern),
					(value) => {
						rule.value = value;
						void this.plugin.saveSettings();
					}
				));
			});
		}

		return () => {
			for (const suggestion of suggestions) suggestion.close();
		};
	}

	private renderLegacySettings(): void {
		for (const cleanup of this.legacyCleanups) cleanup();
		this.legacyCleanups = [];
		this.containerEl.empty();

		for (const section of this.getSettingDefinitions()) {
			let list: HTMLElement;
			if (requireApiVersion("1.11.0")) {
				const group = new SettingGroup(this.containerEl).setHeading(section.heading);
				for (const button of section.extraButtons ?? []) group.addExtraButton(button);
				list = group.listEl;
			} else {
				const heading = new Setting(this.containerEl).setName(section.heading).setHeading();
				for (const button of section.extraButtons ?? []) heading.addExtraButton(button);
				list = this.containerEl.createDiv({ cls: "view-mode-lock-legacy-group" });
			}
			for (const item of section.items) {
				const row = new Setting(list).setName(item.name).setDesc(item.desc);
				const cleanup = item.render(row);
				if (cleanup) this.legacyCleanups.push(cleanup);
			}
		}
	}

	refreshSettings(): void {
		if (requireApiVersion("1.13.0")) this.update();
		else this.renderLegacySettings();
	}

	hide(): void {
		this.plugin.discardEmptyRules();
		this.plugin.flushSettings();
		super.hide();
	}

	private addGlobalControl(setting: Setting): void {
		setting.addToggle((toggle) =>
			toggle.setValue(this.plugin.settings.globalLockEnabled).onChange(async (value) => {
				this.plugin.settings.globalLockEnabled = value;
				await this.plugin.saveSettings();
			})
		);
	}

	private addOverrideControl(setting: Setting): void {
		setting.settingEl.addClass("view-mode-lock-override-property");
		setting.addText((text) =>
			text.setPlaceholder(DEFAULT_SETTINGS.overrideProperty)
				.setValue(this.plugin.settings.overrideProperty)
				.onChange((value) => {
					this.plugin.settings.overrideProperty = value.trim() || DEFAULT_SETTINGS.overrideProperty;
					this.plugin.scheduleSave();
				})
		);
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
				})
		);
	}

	private addRule(): void {
		this.plugin.settings.rules.push({
			id: crypto.randomUUID(),
			enabled: true,
			kind: "folder",
			pattern: "",
			value: "",
			mode: "reading"
		});
		this.refreshSettings();
	}

	private async deleteRule(rule: LockRule): Promise<void> {
		const index = this.plugin.settings.rules.indexOf(rule);
		if (index < 0) return;
		this.plugin.settings.rules.splice(index, 1);
		await this.plugin.saveSettings();
		this.refreshSettings();
	}
}
