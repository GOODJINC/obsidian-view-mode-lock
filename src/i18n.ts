import { getLanguage } from "obsidian";

export interface Translations {
	deviceBehaviorHeading: string;
	deviceBehaviorDesc: string;
	desktop: string;
	desktopDesc: string;
	tablet: string;
	tabletDesc: string;
	phone: string;
	phoneDesc: string;
	followRules: string;
	forceReading: string;
	disableLock: string;
	applyOnOpen: string;
	applyOnOpenDesc: string;
	basicRulesHeading: string;
	basicRulesDesc: string;
	lockAllName: string;
	lockAllDesc: string;
	overrideName: string;
	overrideDesc: string;
	rulesHeading: string;
	rulesDesc: string;
	rule: (number: number) => string;
	enabled: string;
	disabled: string;
	folder: string;
	tag: string;
	property: string;
	reading: string;
	livePreview: string;
	source: string;
	folderDesc: string;
	tagDesc: string;
	propertyName: string;
	propertyNameDesc: string;
	chooseFolder: string;
	chooseTag: string;
	chooseProperty: string;
	propertyValue: string;
	propertyValueDesc: string;
	chooseOrEnterValue: string;
	newRuleDesc: string;
	addRule: string;
	deleteRule: string;
	propertyConflict: string;
	saveError: string;
	viewError: string;
	noteError: string;
	commandToggleCurrent: string;
	commandToggleGlobal: string;
	noteLockEnabled: string;
	noteLockDisabled: string;
	noteSettingSavedDeviceOverride: string;
	globalLockEnabled: string;
	globalLockDisabled: string;
	globalSettingSavedDeviceOverride: string;
}

const EN: Translations = {
	deviceBehaviorHeading: "Device behavior",
	deviceBehaviorDesc: "Choose how View Mode Lock behaves on each device type. Device behavior takes priority over all rules.",
	desktop: "Desktop",
	desktopDesc: "Windows, macOS, and Linux desktop apps.",
	tablet: "Tablet",
	tabletDesc: "Obsidian mobile app on a tablet.",
	phone: "Phone",
	phoneDesc: "Obsidian mobile app on a phone.",
	followRules: "Follow existing rules",
	forceReading: "Always use Reading view",
	disableLock: "Disable locking",
	applyOnOpen: "Apply on open only",
	applyOnOpenDesc: "Allow manual changes after opening a note. Always use Reading view on this device still takes priority.",
	basicRulesHeading: "Default rules",
	basicRulesDesc: "Configure the global fallback and the property used for note-level overrides.",
	lockAllName: "Lock all Markdown notes",
	lockAllDesc: "Use Reading view when no device policy, note override or rule takes priority.",
	overrideName: "Note-level override property",
	overrideDesc: "Default: view-mode-lock. Use reading, live-preview, or source to lock a note; use off to exempt it from all general rules.",
	rulesHeading: "Lock rules",
	rulesDesc: "Priority: device behavior, note override, first matching rule, then global lock.",
	rule: (number) => `Rule ${number}`,
	enabled: "Enabled",
	disabled: "Disabled",
	folder: "Folder",
	tag: "Tag",
	property: "Property",
	reading: "Reading",
	livePreview: "Live Preview",
	source: "Source",
	folderDesc: "Select an existing folder. Notes in subfolders are included.",
	tagDesc: "Select an existing tag or enter one with or without #.",
	propertyName: "Property name",
	propertyNameDesc: "Select an existing note property.",
	chooseFolder: "Choose a folder",
	chooseTag: "Choose a tag",
	chooseProperty: "Choose a property",
	propertyValue: "Property value",
	propertyValueDesc: "The rule matches when the property has this exact value.",
	chooseOrEnterValue: "Choose or enter a value",
	newRuleDesc: "Use + to add a folder, tag, or property rule.",
	addRule: "Add rule",
	deleteRule: "Delete rule",
	propertyConflict: "Note unchanged. Choose a dedicated lock property in settings to protect existing data.",
	saveError: "Could not save settings. Restored the last saved settings.",
	viewError: "Could not change the view mode.",
	noteError: "Could not save the note lock. Check the note properties.",
	commandToggleCurrent: "Toggle lock for current note",
	commandToggleGlobal: "Toggle global reading lock",
	noteLockEnabled: "Reading lock enabled for this note.",
	noteLockDisabled: "Reading lock disabled for this note.",
	noteSettingSavedDeviceOverride: "Note setting saved. The current device behavior takes priority.",
	globalLockEnabled: "Global reading lock enabled.",
	globalLockDisabled: "Global reading lock disabled.",
	globalSettingSavedDeviceOverride: "Global setting saved. The current device behavior takes priority."
};

const KO: Translations = {
	deviceBehaviorHeading: "기기별 동작",
	deviceBehaviorDesc: "기기 종류에 따라 View Mode Lock의 동작을 선택합니다. 기기별 동작은 모든 잠금 규칙보다 우선합니다.",
	desktop: "PC",
	desktopDesc: "Windows, macOS 및 Linux 데스크톱 앱에 적용합니다.",
	tablet: "태블릿",
	tabletDesc: "태블릿에서 실행되는 Obsidian 모바일 앱에 적용합니다.",
	phone: "휴대폰",
	phoneDesc: "휴대폰에서 실행되는 Obsidian 모바일 앱에 적용합니다.",
	followRules: "기존 규칙 따르기",
	forceReading: "항상 읽기 모드",
	disableLock: "잠금 사용 안 함",
	applyOnOpen: "열 때만 적용",
	applyOnOpenDesc: "노트를 연 뒤에는 보기 모드를 자유롭게 바꿀 수 있습니다. 기기별 ‘항상 읽기 모드’는 계속 우선합니다.",
	basicRulesHeading: "기본 규칙",
	basicRulesDesc: "전체 기본 동작과 노트별 재정의에 사용할 속성을 설정합니다.",
	lockAllName: "모든 마크다운 노트 잠금",
	lockAllDesc: "기기별 설정, 노트별 설정 또는 일치하는 규칙이 우선하지 않을 때 읽기 모드로 고정합니다.",
	overrideName: "노트별 재정의 속성",
	overrideDesc: "기본값: view-mode-lock. reading, live-preview, source로 보기 모드를 고정하거나 off로 모든 일반 규칙에서 제외할 수 있습니다.",
	rulesHeading: "잠금 규칙",
	rulesDesc: "기기별 설정 → 노트별 설정 → 첫 번째 일치 규칙 → 전체 잠금 순으로 적용합니다.",
	rule: (number) => `규칙 ${number}`,
	enabled: "사용",
	disabled: "사용 안 함",
	folder: "폴더",
	tag: "태그",
	property: "속성",
	reading: "읽기 모드",
	livePreview: "라이브 프리뷰",
	source: "소스 모드",
	folderDesc: "기존 폴더를 선택합니다. 하위 폴더의 노트도 포함됩니다.",
	tagDesc: "기존 태그를 선택하거나 # 포함 여부와 관계없이 직접 입력합니다.",
	propertyName: "속성 이름",
	propertyNameDesc: "기존 노트 속성을 선택합니다.",
	chooseFolder: "폴더 선택",
	chooseTag: "태그 선택",
	chooseProperty: "속성 선택",
	propertyValue: "속성값",
	propertyValueDesc: "속성값이 정확히 일치할 때 규칙을 적용합니다.",
	chooseOrEnterValue: "값을 선택하거나 입력",
	newRuleDesc: "오른쪽 위의 + 버튼으로 폴더, 태그 또는 속성 규칙을 추가하세요.",
	addRule: "규칙 추가",
	deleteRule: "규칙 삭제",
	propertyConflict: "기존 정보를 보호하기 위해 노트를 변경하지 않았습니다. 설정에서 잠금 전용 속성명을 지정해 주세요.",
	saveError: "저장에 실패해 마지막으로 저장된 설정으로 복구했습니다.",
	viewError: "보기 모드를 변경하지 못했습니다.",
	noteError: "잠금 설정을 저장하지 못했습니다. 노트 속성을 확인해 주세요.",
	commandToggleCurrent: "현재 노트 잠금 전환",
	commandToggleGlobal: "전체 읽기 모드 잠금 전환",
	noteLockEnabled: "현재 노트의 읽기 모드 잠금을 켰습니다.",
	noteLockDisabled: "현재 노트의 읽기 모드 잠금을 해제했습니다.",
	noteSettingSavedDeviceOverride: "노트 설정을 저장했습니다. 현재 기기의 동작 설정이 우선합니다.",
	globalLockEnabled: "전체 읽기 모드 잠금을 켰습니다.",
	globalLockDisabled: "전체 읽기 모드 잠금을 해제했습니다.",
	globalSettingSavedDeviceOverride: "전체 잠금 설정을 저장했습니다. 현재 기기의 동작 설정이 우선합니다."
};

const ZH_CN: Translations = {
	deviceBehaviorHeading: "设备行为",
	deviceBehaviorDesc: "选择视图模式锁定在不同设备上的行为。设备行为的优先级高于所有锁定规则。",
	desktop: "桌面端",
	desktopDesc: "适用于 Windows、macOS 和 Linux 桌面应用。",
	tablet: "平板电脑",
	tabletDesc: "适用于平板电脑上的 Obsidian 移动应用。",
	phone: "手机",
	phoneDesc: "适用于手机上的 Obsidian 移动应用。",
	followRules: "遵循现有规则",
	forceReading: "始终使用阅读视图",
	disableLock: "禁用锁定",
	applyOnOpen: "仅打开时应用",
	applyOnOpenDesc: "打开笔记后可手动切换视图。设备的“始终使用阅读视图”设置仍优先。",
	basicRulesHeading: "默认规则",
	basicRulesDesc: "配置全局默认行为，以及用于单篇笔记覆盖设置的属性。",
	lockAllName: "锁定所有 Markdown 笔记",
	lockAllDesc: "当设备设置、笔记设置和规则均未指定其他行为时，使用阅读视图。",
	overrideName: "单篇笔记覆盖属性",
	overrideDesc: "默认属性名：view-mode-lock。使用 reading、live-preview 或 source 锁定笔记的视图模式；使用 off 可让笔记不受任何常规规则影响。",
	rulesHeading: "锁定规则",
	rulesDesc: "优先级：设备设置 → 笔记设置 → 首条匹配规则 → 全局锁定。",
	rule: (number) => `规则 ${number}`,
	enabled: "已启用",
	disabled: "已禁用",
	folder: "文件夹",
	tag: "标签",
	property: "属性",
	reading: "阅读视图",
	livePreview: "实时预览",
	source: "源码模式",
	folderDesc: "选择现有文件夹，同时包含其子文件夹中的笔记。",
	tagDesc: "选择现有标签，或直接输入标签（可带或不带 #）。",
	propertyName: "属性名称",
	propertyNameDesc: "选择现有的笔记属性。",
	chooseFolder: "选择文件夹",
	chooseTag: "选择标签",
	chooseProperty: "选择属性",
	propertyValue: "属性值",
	propertyValueDesc: "仅当属性值完全一致时才匹配此规则。",
	chooseOrEnterValue: "选择或输入值",
	newRuleDesc: "点击右上角的 + 添加文件夹、标签或属性规则。",
	addRule: "添加规则",
	deleteRule: "删除规则",
	propertyConflict: "笔记未更改。请在设置中指定专用的锁定属性，以保护已有数据。",
	saveError: "无法保存设置。已恢复上次保存的设置。",
	viewError: "无法切换视图模式。",
	noteError: "无法保存笔记锁定设置。请检查笔记属性。",
	commandToggleCurrent: "切换当前笔记的视图锁定",
	commandToggleGlobal: "切换全局阅读视图锁定",
	noteLockEnabled: "已为当前笔记启用阅读视图锁定。",
	noteLockDisabled: "已为当前笔记禁用阅读视图锁定。",
	noteSettingSavedDeviceOverride: "笔记设置已保存，但当前设备的行为设置具有更高优先级。",
	globalLockEnabled: "已启用全局阅读视图锁定。",
	globalLockDisabled: "已禁用全局阅读视图锁定。",
	globalSettingSavedDeviceOverride: "全局设置已保存，但当前设备的行为设置具有更高优先级。"
};

export function getTranslations(): Translations {
	const language = getLanguage().toLowerCase();
	if (/^zh(?:$|[-_](?:cn|sg|hans)(?:$|[-_]))/.test(language)) return ZH_CN;
	if (language.startsWith("ko")) return KO;
	return EN;
}
