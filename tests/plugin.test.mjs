import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { runInNewContext } from "node:vm";
import { buildSync } from "esbuild";

const bundle = buildSync({
	entryPoints: ["src/main.ts"], bundle: true, external: ["obsidian"],
	format: "cjs", write: false
}).outputFiles[0].text;

class TFile {
	constructor(path) { this.path = path; }
}
class MarkdownView {
	constructor(path) { this.file = new TFile(path); }
	state = { mode: "source", source: false };
	getState() { return this.state; }
	getMode() { return this.state.mode; }
	setState(state) { this.state = state; }
}
const rule = (kind, pattern, mode) => ({ id: pattern, kind, pattern, mode, enabled: true, value: "done" });

async function setup(settings = {}, language = "en") {
	const events = {}, notices = [], mod = {};
	const on = (name, fn) => { events[name] = fn; };
	const views = ["a.md", "b.md"].map(path => new MarkdownView(path));
	const obsidian = {
		Plugin: class {}, AbstractInputSuggest: class {}, TFile, MarkdownView,
		PluginSettingTab: class { containerEl = { isConnected: false }; hide() {} update() {} },
		requireApiVersion: () => true, Platform: {}, getLanguage: () => language, getAllTags: cache => cache.tags,
		Notice: class { constructor(message) { notices.push(message); } }
	};
	runInNewContext(bundle, {
		module: mod, crypto: globalThis.crypto, require: () => obsidian, window: { setTimeout, clearTimeout, setInterval: () => 1 }, structuredClone,
		console: { error() {} }
	});
	const plugin = new mod.exports.default();
	plugin.app = {
		workspace: { on, getActiveViewOfType: () => views[0], onLayoutReady() {}, getLeavesOfType: () => views.map(view => ({ view })) },
		metadataCache: { on, getFileCache: file => file },
		vault: { on },
		fileManager: { processFrontMatter: (file, update) => update(file.frontmatter) }
	};
	for (const key of ["registerInterval", "register", "registerEvent", "addCommand", "addSettingTab"]) plugin[key] = () => {};
	plugin.register = cleanup => { plugin.cleanup = cleanup; };
	plugin.loadData = () => settings;
	plugin.saveData = () => {};
	await plugin.onload();
	return { plugin, events, views, notices, file: views[0].file };
}

test("device > override > first matching rule > global fallback", async () => {
	const { plugin, file } = await setup({ globalLockEnabled: true, rules: [
		rule("folder", "docs", "source"), rule("tag", "draft", "live-preview"),
		rule("property", "status", "source")
	] });
	const check = expected => assert.equal(plugin.getDecision(file), expected);
	check("reading");
	file.frontmatter = { status: ["Done"] };
	check("source");
	file.tags = ["#Draft"];
	check("live-preview");
	file.path = "docs/sub/a.md";
	check("source");
	plugin.settings.rules[0].enabled = false;
	check("live-preview");
	file.frontmatter["view-mode-lock"] = "off";
	check("off");
	plugin.settings.devicePolicies.desktop = "force-reading";
	check("reading");
	plugin.settings.devicePolicies.desktop = "disable-lock";
	check("none");
});

test("same-tab navigation, folder move and split views", async () => {
	const { plugin, views, events } = await setup({ rules: [rule("folder", "docs", "source")] });
	const file = new TFile("docs/c.md");
	views[0].file = file;
	events["file-open"](file);
	await delay(5);
	assert.equal(views[0].state.source, true);
	file.path = "c.md";
	file.frontmatter = { "view-mode-lock": "live-preview" };
	events.rename(file, "docs/c.md");
	await delay(5);
	assert.equal(views[0].state.source, false);
	delete file.frontmatter;
	await plugin.toggleGlobalLock();
	await delay(5);
	assert.ok(views.every(view => view.getMode() === "preview"));
});

test("unrelated values are preserved and supported values toggle", async () => {
	const { plugin, file, notices } = await setup({ overrideProperty: "status" });
	for (const value of ["Done", ["reading"], false, null, 0]) {
		file.frontmatter = { status: value };
		await plugin.toggleCurrentNoteLock(file);
		assert.equal(file.frontmatter.status, value);
	}
	assert.equal(notices.length, 5);
	file.frontmatter = {};
	await plugin.toggleCurrentNoteLock(file);
	assert.equal(file.frontmatter.status, "reading");
	await plugin.toggleCurrentNoteLock(file);
	assert.equal(file.frontmatter.status, "off");
});

test("failed save restores the most recent successful settings", async () => {
	const { plugin, notices } = await setup();
	await plugin.toggleGlobalLock();
	plugin.saveData = () => { throw new Error("write failed"); };
	await plugin.toggleGlobalLock();
	assert.equal(plugin.settings.globalLockEnabled, true);
	assert.match(notices.at(-1), /Could not save/);
});

test("suggestions scan only requested data and reuse it until vault changes", async () => {
	const { plugin, events } = await setup({ rules: [rule("tag", "custom", "reading")] });
	let scans = 0;
	const files = Array.from({ length: 10000 }, (_, i) => ({
		tags: ["#tag" + i], frontmatter: { status: ["Done", "Next", null], number: i }
	}));
	plugin.app.vault.getMarkdownFiles = () => { scans++; return files; };
	plugin.app.vault.getAllFolders = () => [{ path: "docs" }];
	plugin.tab.getSettingDefinitions();
	assert.deepEqual([...plugin.getSuggestions("folder")], ["docs"]);
	assert.equal(scans, 0);
	const tags = plugin.getSuggestions("tag");
	assert.equal(tags.length, 10001);
	for (let i = 0; i < 20; i++) assert.equal(plugin.getSuggestions("tag"), tags);
	assert.equal(scans, 1);
	plugin.settings.rules[0].pattern = "new";
	await plugin.saveSettings();
	assert.ok(plugin.getSuggestions("tag").includes("new"));
	assert.equal(scans, 1);
	files.pop();
	events.deleted();
	events.resolved();
	assert.equal(scans, 1);
	assert.ok(!plugin.getSuggestions("tag").includes("tag9999"));
	assert.deepEqual([...plugin.getSuggestions("property")], ["number", "status"]);
	assert.deepEqual([...plugin.getSuggestions("property", "status")], ["Done", "Next"]);
});

test("multiple tag rules read tags only once per decision", async () => {
	const rules = Array.from({ length: 20 }, (_, i) => rule("tag", "tag" + i, "reading"));
	const { plugin, file } = await setup({ rules });
	let reads = 0;
	Object.defineProperty(file, "tags", { get() { reads++; return ["#TAG19"]; } });
	assert.equal(plugin.getDecision(file), "reading");
	assert.equal(reads, 1);
});

test("typing coalesces saves and closing settings flushes edits", async () => {
	const { plugin } = await setup();
	const writes = [];
	plugin.saveData = snapshot => writes.push(snapshot.overrideProperty);
	for (const char of "Projects") {
		plugin.settings.overrideProperty = char;
		plugin.scheduleSave();
	}
	assert.equal(writes.length, 0);
	await delay(350);
	assert.deepEqual(writes, ["s"]);
	plugin.settings.overrideProperty = "last";
	plugin.scheduleSave();
	plugin.tab.hide();
	await plugin.saving;
	assert.deepEqual(writes, ["s", "last"]);
});

test("unload saves pending edits once without changing any views", async () => {
	const { plugin, views } = await setup();
	let writes = 0;
	plugin.saveData = () => { writes++; };
	plugin.settings.globalLockEnabled = true;
	plugin.queueEnforcement();
	plugin.scheduleSave();
	plugin.cleanup();
	await delay(350);
	assert.equal(writes, 1);
	assert.ok(views.every(view => view.getMode() === "source"));
});

test("settings keep three groups, descriptions and one plus through edits", async () => {
	const { plugin } = await setup();
	const tab = plugin.tab;
	let updates = 0;
	tab.update = () => { updates++; };
	const check = count => {
		const sections = tab.getSettingDefinitions();
		assert.equal(sections.length, 3);
		for (const section of sections) {
			assert.equal(section.type, "group");
			assert.ok(section.heading);
			assert.equal(section.items[0].name, "");
			assert.ok(section.items[0].desc);
		}
		const rules = sections[2];
		assert.equal(rules.extraButtons.length, 1);
		const button = {
			setIcon(icon) { assert.equal(icon, "plus"); return this; },
			setTooltip() { return this; }, onClick(fn) { this.add = fn; }
		};
		rules.extraButtons[0](button);
		assert.equal(rules.items.filter(item => item.name).length, count);
		assert.equal(rules.items.length, 1 + Math.max(1, count));
		return button.add;
	};
	check(0)();
	await delay(5);
	check(1)();
	await delay(5);
	check(2);
	await tab.deleteRule(plugin.settings.rules[0]);
	check(1);
	await tab.deleteRule(plugin.settings.rules[0]);
	check(0);
	assert.equal(updates, 4);
});

test("fresh install and abandoned default rows leave no saved rules", async () => {
	const {plugin} = await setup(null);
	assert.equal(plugin.settings.rules.length, 0);
	plugin.tab.addRule();
	await plugin.saveSettings();
	assert.equal(plugin.savedSettings.rules.length, 0);
	plugin.tab.hide();
	assert.equal(plugin.settings.rules.length, 0);
	const old = await setup({rules: [{...rule("folder", "", "reading"), value: ""}, rule("tag", "draft", "source")]});
	assert.equal(old.plugin.settings.rules.length, 1);
});

test("same-tab navigation restores only plugin changes, per tab", async () => {
	const {plugin, views} = await setup({rules:[rule("folder", "Docs", "reading")]});
	for (const view of views) view.file = new TFile("Docs/locked.md");
	views[1].state = {mode:"preview"};
	for (const view of views) {
		await plugin.enforceView(view);
		assert.equal(view.getMode(), "preview");
		view.file = new TFile("free.md");
		await plugin.enforceView(view);
	}
	assert.equal(views[0].getMode(), "source");
	assert.equal(views[0].state.source, false);
	assert.equal(views[1].getMode(), "preview");
});

test("open only permits manual edits until navigation, strict device policy wins", async () => {
	const {plugin, views:[view]} = await setup({globalLockEnabled:true, applyOnOpen:true});
	await plugin.enforceView(view);
	assert.equal(view.getMode(), "preview");
	view.state = {mode:"source", source:true};
	await plugin.enforceView(view);
	assert.equal(view.getMode(), "source");
	view.file = new TFile("another.md");
	await plugin.enforceView(view);
	assert.equal(view.getMode(), "preview");
	view.state = {mode:"source", source:true};
	plugin.settings.devicePolicies.desktop = "force-reading";
	await plugin.enforceView(view);
	assert.equal(view.getMode(), "preview");
});

test("simplified Chinese, Korean and fallback settings", async () => {
	for (const [language, title] of [["zh","设备行为"],["zh-CN","设备行为"],["zh-Hans","设备行为"],["ko","기기별 동작"],["zh-TW","Device behavior"],["fr","Device behavior"]]) {
		const {plugin} = await setup({}, language);
		assert.equal(plugin.tab.getSettingDefinitions()[0].heading, title);
	}
});

test("strict mode catches silent switches and open-only leaves them alone", async () => {
	const {plugin, views:[view]} = await setup({globalLockEnabled:true});
	await plugin.enforceView(view);
	view.state = {mode:"source"};
	plugin.checkActiveMode();
	await delay(10);
	assert.equal(view.getMode(), "preview");
	plugin.settings.applyOnOpen = true;
	await plugin.enforceView(view);
	view.state = {mode:"source"};
	plugin.checkActiveMode();
	await delay(10);
	assert.equal(view.getMode(), "source");
});
