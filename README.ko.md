# View Mode Lock

[English](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.md) · **한국어** · [简体中文](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.zh-CN.md)

[![Release](https://img.shields.io/github/v/release/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27view-mode-lock%27%5D.downloads&label=Obsidian%20downloads&color=7c3aed)](https://community.obsidian.md/plugins/view-mode-lock) [![MIT](https://img.shields.io/github/license/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE)

옵시디언에서 대시보드는 **읽기 모드**, 초안은 **라이브 프리뷰**, 템플릿은 **소스 모드**로 열어 보세요. 지정한 모드를 계속 유지하거나 노트를 열 때만 적용할 수 있습니다.

[**옵시디언에서 설치하기**](https://community.obsidian.md/plugins/view-mode-lock) · [릴리즈 노트](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) · [문제 신고](https://github.com/GOODJINC/obsidian-view-mode-lock/issues)

PC, 태블릿, 휴대폰에서 Obsidian 1.8.7 이상을 지원합니다. 옵시디언의 언어 설정에 따라 한국어, 영어, 중국어 간체로 표시하며 그 외 언어는 영어로 표시합니다.

## 대시보드 폴더에 첫 규칙 만들기

1. **설정 → 커뮤니티 플러그인**에서 **View Mode Lock**을 설치하고 활성화합니다.
2. **설정 → View Mode Lock**을 엽니다. 처음 설치하면 규칙은 0개입니다.
3. **잠금 규칙** 옆의 **+**를 누르고 **폴더**와 **읽기 모드**를 선택한 다음 대시보드 폴더를 지정합니다.
4. 해당 폴더의 노트를 열어 보세요. 가끔 편집도 하고 싶다면 **기본 규칙 → 열 때만 적용**을 켜세요. 노트를 연 뒤에는 보기 모드를 자유롭게 바꿀 수 있습니다.

기본적으로 지정한 보기 모드를 계속 유지합니다. 이 기능은 파일의 쓰기 권한을 제한하지 않습니다. 같은 탭에서 잠금이 없는 노트로 이동하면 플러그인이 바꾼 모드가 그대로 유지된 경우에만 이전 모드를 복원합니다.

## 규칙 설정 예시

활성화된 규칙 중 위에서부터 처음 일치하는 규칙을 적용합니다. 넓은 범위에 적용할 규칙보다 예외로 둘 규칙을 먼저 등록하세요.

| 순서 | 조건 | 보기 모드 |
| --- | --- | --- |
| 1 | 태그 `#작성중` | 라이브 프리뷰 |
| 2 | 속성 `상태`의 값이 `발행완료` | 읽기 모드 |
| 3 | 폴더 `템플릿` | 소스 모드 |

위 예시에서 `템플릿` 폴더에 있는 노트에 `#작성중` 태그가 있으면 1번 규칙에 따라 라이브 프리뷰로 열립니다. 폴더 규칙은 하위 폴더까지 포함합니다. 태그는 `#`을 생략해도 됩니다. 입력할 때 보관함의 항목을 추천하며, 아무것도 입력하지 않은 기본 폴더 규칙은 저장하지 않습니다.

### 어떤 설정이 먼저 적용되나요?

1. **기기별 동작** — PC, 태블릿, 휴대폰마다 선택합니다. **항상 읽기 모드**는 **열 때만 적용**을 켜도 계속 읽기 모드를 유지합니다. **잠금 사용 안 함**은 모든 잠금을 건너뜁니다. **기존 규칙 따르기**를 선택하면 다음 순서로 확인합니다.
2. **노트별 설정** — 해당 노트에 지원하는 속성값이 있으면 우선 적용합니다.
3. **잠금 규칙** — 목록에서 처음 일치한 규칙을 적용합니다.
4. **모든 마크다운 노트 잠금** — 위 설정이 적용되지 않을 때 읽기 모드로 엽니다. 이 옵션이 꺼져 있으면 일치하지 않는 노트는 자유롭게 전환할 수 있습니다.

## 특정 노트만 예외로 두기

노트 맨 위에 다음 속성을 추가하세요. 이미 속성 영역이 있다면 그 안에 가운데 줄만 추가하세요.

```yaml
---
view-mode-lock: "off"
---
```

| 속성값 | 동작 |
| --- | --- |
| `reading` | 읽기 모드 |
| `live-preview` | 라이브 프리뷰 |
| `source` | 소스 모드 |
| `off` | 일반 규칙과 전체 잠금에서 제외 |

다시 규칙을 따르려면 속성 자체를 삭제하세요. **노트별 재정의 속성**에서 이름을 바꿀 수 있습니다. 잠금 전용 속성을 사용하세요. 노트 잠금 명령은 인식하지 못하는 값을 보호하지만, 위 표에 있는 값은 변경할 수 있습니다.

## 명령어와 단축키

- **현재 노트 잠금 전환**은 규칙에 따라 읽기 모드가 적용되는 경우 `off`를, 그 외에는 `reading`을 기록합니다.
- **전체 읽기 모드 잠금 전환**은 기본으로 적용되는 읽기 잠금을 켜거나 끕니다.

명령 실행 후에도 기기별 설정이 우선합니다. 기본 단축키는 없으며 **설정 → 단축키**에서 원하는 키를 지정할 수 있습니다.

## 수동 설치

[최신 릴리즈](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest)에서 `main.js`, `manifest.json`, `styles.css`를 내려받아 보관함의 `.obsidian/plugins/view-mode-lock/`에 복사하세요. 옵시디언을 다시 불러온 뒤 플러그인을 활성화합니다. 업데이트할 때는 기존 설정이 담긴 `data.json`을 유지하세요.

## 개발

```bash
npm ci
npm test
npm run build
npm run lint
```

[MIT](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE) © 2026 GOODJINC
