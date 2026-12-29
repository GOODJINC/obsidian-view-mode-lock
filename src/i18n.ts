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

export function getTranslations(): Translations {
	return getLanguage().toLowerCase().startsWith("ko") ? KO : EN;
}
