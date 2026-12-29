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

async function setup(settings = {}) {
	const events = {}, notices = [], mod = {};
	const on = (name, fn) => { events[name] = fn; };
	const views = ["a.md", "b.md"].map(path => new MarkdownView(path));
	const obsidian = {
		Plugin: class {}, AbstractInputSuggest: class {}, TFile, MarkdownView,
		PluginSettingTab: class { containerEl = { isConnected: false }; },
		Platform: {}, getLanguage: () => "en", getAllTags: cache => cache.tags,
		Notice: class { constructor(message) { notices.push(message); } }
	};
	runInNewContext(bundle, {
		module: mod, require: () => obsidian, window: globalThis, structuredClone,
		console: { error() {} }
	});
	const plugin = new mod.exports.default();
	plugin.app = {
		workspace: { on, onLayoutReady() {}, getLeavesOfType: () => views.map(view => ({ view })) },
		metadataCache: { on, getFileCache: file => file },
		vault: { on },
		fileManager: { processFrontMatter: (file, update) => update(file.frontmatter) }
	};
	for (const key of ["register", "registerEvent", "addCommand", "addSettingTab"]) plugin[key] = () => {};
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
