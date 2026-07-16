# View Mode Lock

[English](README.md) | 한국어

Obsidian 노트를 읽기, 라이브 프리뷰 또는 소스 모드로 고정하는 플러그인입니다.

## 주요 기능

- 모든 마크다운 노트를 읽기 모드로 고정
- 폴더, 태그 또는 속성값을 기준으로 규칙 생성
- 개별 노트에 최우선 예외 설정
- PC, 모바일, 태블릿 지원
- Obsidian 앱 언어가 한국어이면 한국어, 그 외에는 영어로 표시
- Obsidian 메타데이터 캐시를 사용한 가벼운 동작

## 사용 방법

**설정 → View Mode Lock**을 엽니다.

- **Lock all Markdown notes**를 켜면 모든 노트를 읽기 모드로 고정합니다.
- 규칙을 추가하면 폴더, 태그 또는 속성값에 따라 보기 모드를 지정할 수 있습니다.
- 입력할 때 현재 저장소의 폴더, 태그, 속성명과 속성값이 추천됩니다.

폴더 규칙에는 하위 폴더도 포함됩니다. 여러 규칙이 일치하면 목록에서 먼저 일치한 규칙을 적용합니다.

## 언어

View Mode Lock은 **Obsidian → 설정 → 일반 → 언어**에서 선택한 언어를 따릅니다. Obsidian 언어가 한국어이면 한국어로 표시하고, 그 외에는 영어로 표시합니다. 시스템 언어는 사용하지 않습니다.

### 노트별 설정

노트 속성에 `view-mode-lock`을 추가합니다.

```yaml
view-mode-lock: reading
```

지원하는 값:

| 값 | 동작 |
| --- | --- |
| `reading` | 읽기 모드로 고정 |
| `live-preview` | 라이브 프리뷰로 고정 |
| `source` | 소스 모드로 고정 |
| `off` | 모든 잠금 규칙에서 제외 |

속성 이름은 플러그인 설정에서 변경할 수 있습니다.

### 적용 우선순위

1. 노트별 설정
2. 폴더, 태그 및 속성 규칙
3. 전체 읽기 모드 잠금

## 명령어와 단축키

- **Toggle lock for current note**: 현재 노트를 `reading`과 `off` 사이에서 전환합니다.
- **Toggle global reading lock**: 전체 읽기 모드 잠금을 켜거나 끕니다.

기본 단축키는 지정되어 있지 않습니다. **설정 → 단축키**에서 원하는 키를 지정할 수 있습니다.

## 수동 설치

다음 파일을 `.obsidian/plugins/view-mode-lock/` 폴더에 복사합니다.

- `main.js`
- `manifest.json`
- `styles.css`

Obsidian을 다시 불러온 후 커뮤니티 플러그인에서 **View Mode Lock**을 활성화합니다.

## 개발

```bash
npm install
npm run build
npm run lint
```

## 라이선스

[MIT](LICENSE) © 2026 GOODJINC
