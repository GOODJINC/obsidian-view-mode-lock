import { App, PluginSettingTab, Setting } from "obsidian";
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

export interface LockRule {
	id: string;
	enabled: boolean;
	kind: LockRuleKind;
	/** Folder path, tag name, or frontmatter property name. */
	pattern: string;
	/** Required only by property rules. */
	value: string;
}

export const DEFAULT_SETTINGS: ViewModeLockSettings = {
	globalLockEnabled: false,
	overrideProperty: "view-mode-lock",
	rules: []
};

export class ViewModeLockSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: ViewModeLockPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "View Mode Lock" });
		containerEl.createEl("p", {
			text: "A note-level override always takes precedence over the global setting."
		});

		new Setting(containerEl)
			.setName("Lock all Markdown notes")
			.setDesc("Open Markdown notes in Reading view and return them to Reading view when the mode changes.")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.globalLockEnabled).onChange(async (value) => {
					this.plugin.settings.globalLockEnabled = value;
					await this.plugin.saveSettings();
					await this.plugin.enforceActiveLeaf();
				})
			);

		new Setting(containerEl)
			.setName("Note-level override property")
			.setDesc("Default: view-mode-lock. Use reading to lock a note, or off to exempt it from all general rules.")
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

		containerEl.createEl("h3", { text: "Lock rules" });
		containerEl.createEl("p", {
			text: "A matching rule locks a note to Reading view. Note-level overrides remain higher priority."
		});

		for (const rule of this.plugin.settings.rules) {
			const setting = new Setting(containerEl)
				.setName("Rule")
				.setDesc("Folder paths include subfolders. Use a tag with or without #.");

			setting.addToggle((toggle) =>
				toggle.setValue(rule.enabled).onChange(async (value) => {
					rule.enabled = value;
					await this.saveRules();
				})
			);
			setting.addDropdown((dropdown) =>
				dropdown
					.addOption("folder", "Folder")
					.addOption("tag", "Tag")
					.addOption("property", "Property")
					.setValue(rule.kind)
					.onChange(async (value) => {
						rule.kind = value as LockRuleKind;
						await this.saveRules();
						this.display();
					})
			);
			setting.addText((text) =>
				text
					.setPlaceholder(rule.kind === "folder" ? "Archive" : rule.kind === "tag" ? "published" : "status")
					.setValue(rule.pattern)
					.onChange(async (value) => {
						rule.pattern = value.trim();
						await this.saveRules();
					})
			);
			if (rule.kind === "property") {
				setting.addText((text) =>
					text
						.setPlaceholder("published")
						.setValue(rule.value)
						.onChange(async (value) => {
							rule.value = value.trim();
							await this.saveRules();
						})
				);
			}
			setting.addExtraButton((button) =>
				button.setIcon("trash-2").setTooltip("Delete rule").onClick(async () => {
					this.plugin.settings.rules = this.plugin.settings.rules.filter((candidate) => candidate.id !== rule.id);
					await this.saveRules();
					this.display();
				})
			);
		}

		new Setting(containerEl).addButton((button) =>
			button.setButtonText("Add rule").setCta().onClick(async () => {
				this.plugin.settings.rules.push({
					id: crypto.randomUUID(),
					enabled: true,
					kind: "folder",
					pattern: "",
					value: ""
				});
				await this.saveRules();
				this.display();
			})
		);
	}

	private async saveRules(): Promise<void> {
		await this.plugin.saveSettings();
		await this.plugin.enforceActiveLeaf();
	}
}
