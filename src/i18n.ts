import { getLanguage } from "obsidian";

export interface Translations {
	settingsIntro: string;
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
	deleteRule: string;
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
	newRule: string;
	newRuleDesc: string;
	addRule: string;
	commandToggleCurrent: string;
	commandToggleGlobal: string;
	noteLockEnabled: string;
	noteLockDisabled: string;
	globalLockEnabled: string;
	globalLockDisabled: string;
}

const EN: Translations = {
	settingsIntro: "A note-level override always takes precedence over the global setting.",
	lockAllName: "Lock all Markdown notes",
	lockAllDesc: "Open Markdown notes in Reading view and return them to Reading view when the mode changes.",
	overrideName: "Note-level override property",
	overrideDesc: "Default: view-mode-lock. Use reading, live-preview, or source to lock a note; use off to exempt it from all general rules.",
	rulesHeading: "Lock rules",
	rulesDesc: "A matching rule locks a note to its selected view mode. Note-level overrides remain higher priority.",
	rule: (number) => `Rule ${number}`,
	enabled: "Enabled",
	disabled: "Disabled",
	folder: "Folder",
	tag: "Tag",
	property: "Property",
	reading: "Reading",
	livePreview: "Live Preview",
	source: "Source",
	deleteRule: "Delete rule",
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
	newRule: "New rule",
	newRuleDesc: "Add another folder, tag, or property rule.",
	addRule: "Add rule",
	commandToggleCurrent: "Toggle lock for current note",
	commandToggleGlobal: "Toggle global reading lock",
	noteLockEnabled: "Reading lock enabled for this note.",
	noteLockDisabled: "Reading lock disabled for this note.",
	globalLockEnabled: "Global reading lock enabled.",
	globalLockDisabled: "Global reading lock disabled."
};

const KO: Translations = {
	settingsIntro: "노트별 설정은 항상 전체 설정보다 우선합니다.",
	lockAllName: "모든 마크다운 노트 잠금",
	lockAllDesc: "모든 마크다운 노트를 읽기 모드로 열고 보기 모드가 변경되면 다시 읽기 모드로 전환합니다.",
	overrideName: "노트별 재정의 속성",
	overrideDesc: "기본값: view-mode-lock. reading, live-preview, source로 보기 모드를 고정하거나 off로 모든 일반 규칙에서 제외할 수 있습니다.",
	rulesHeading: "잠금 규칙",
	rulesDesc: "조건에 맞는 노트를 선택한 보기 모드로 고정합니다. 노트별 설정이 더 높은 우선순위를 가집니다.",
	rule: (number) => `규칙 ${number}`,
	enabled: "사용",
	disabled: "사용 안 함",
	folder: "폴더",
	tag: "태그",
	property: "속성",
	reading: "읽기 모드",
	livePreview: "라이브 프리뷰",
	source: "소스 모드",
	deleteRule: "규칙 삭제",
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
	newRule: "새 규칙",
	newRuleDesc: "폴더, 태그 또는 속성 규칙을 추가합니다.",
	addRule: "규칙 추가",
	commandToggleCurrent: "현재 노트 잠금 전환",
	commandToggleGlobal: "전체 읽기 모드 잠금 전환",
	noteLockEnabled: "현재 노트의 읽기 모드 잠금을 켰습니다.",
	noteLockDisabled: "현재 노트의 읽기 모드 잠금을 해제했습니다.",
	globalLockEnabled: "전체 읽기 모드 잠금을 켰습니다.",
	globalLockDisabled: "전체 읽기 모드 잠금을 해제했습니다."
};

export function getTranslations(): Translations {
	return getLanguage().toLowerCase().startsWith("ko") ? KO : EN;
}
