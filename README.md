# GDG 부스 핸즈온: Gemini 캐릭터 카드 × Google Cloud

참가자는 모두 **DevCon 크레딧 등록 → 크레딧 결제 계정으로 새 프로젝트 생성**까지 공통으로 한 뒤, 두 코스 중 하나를 고릅니다.

| 코스 | 시간 | 내용 | 위치 |
|---|---|---|---|
| **Lite** | ~5분 | 내 프로젝트에서 Gemini API 키 발급 → 부스 웹페이지에서 그 키로 카드 생성 (폰 가능) | `site/` |
| **Full** | ~15분 | Cloud Shell에서 `./setup.sh` + `gcloud run deploy --source .` 로 내 서버 배포, API 키 없이 Vertex AI 호출 | 이 저장소 루트 |

부스 QR 코드는 **랜딩 페이지**(`site/public/index.html`) 하나만 걸면 됩니다. 랜딩이 공통 단계를 안내하고 코스를 고르게 해요.

## 구조

```
src/server.ts   Express 서버 (/api/info, /api/card, 정적 파일)
src/card.ts     Vertex AI Gemini 호출 (구조화 JSON 출력) + 실패 시 기본 카드
src/prompt.ts   세계관(STYLE) — 보너스 미션에서 참가자가 수정
public/         카드 UI (THEME 환경변수: blue | red | yellow | green)
public/assets/story.js  카드를 인스타 스토리(1080x1920) PNG로 저장 (site/public/assets/story.js와 동일 파일)
setup.sh        결제 계정 확인 + API 활성화 + AR 저장소 생성 + 기본 SA에 run.builder/aiplatform.user 부여
cleanup.sh      프로젝트 삭제(권장) 또는 실습 리소스만 삭제
tutorial.md     Cloud Shell 튜토리얼 (우측 패널에 단계별로 표시)

site/public/index.html  랜딩: 크레딧 등록 → 새 프로젝트 → 코스 선택 (+ FAQ)
site/public/lite.html   Lite 코스: API 키 입력 → 브라우저에서 Gemini API 직접 호출
site/public/config.js   ✏️ 크레딧 링크, 저장소 URL 설정
site/wrangler.jsonc     Cloudflare Workers 정적 배포 설정
```

## 랜딩 + Lite 페이지 (`site/`)

서버 없는 정적 파일입니다. 어디에 올려도 되고, Cloudflare Workers라면:

```bash
cd site
npx wrangler deploy
```

배포 전에 `site/public/config.js`의 `creditUrl`(크레딧 등록 링크)과 `repoUrl`(Full 코스 GitHub 저장소)을 채우세요.
`repoUrl`로 "Open in Cloud Shell" 링크가 자동 생성됩니다.

**Lite 코스의 키 보안**
- 참가자 키는 브라우저에서 `generativelanguage.googleapis.com`으로만 직접 전송됩니다. 운영진 서버는 없습니다.
- `lite.html`의 CSP(`connect-src`)가 다른 곳으로의 전송을 브라우저 차원에서 막습니다.
- 키는 저장하지 않습니다(localStorage 미사용, 뒤로가기 시 입력값 초기화).
- 결제가 연결된 키라 유출 시 크레딧이 깎이므로, 페이지 마지막에 키 삭제/프로젝트 종료를 안내합니다.
- 모델은 `lite.html?model=<모델 ID>`로 바꿔서 리허설할 수 있습니다.

## 참가자 전제: DevCon 크레딧 흐름

1. 참가자가 Cloud Credits Redemption Flow로 크레딧을 등록하면 크레딧은 **결제 계정**에 붙습니다.
2. 그 결제 계정에 연결한 **실습 전용 새 프로젝트**를 만들어 그 안에서만 진행합니다.
   (튜토리얼의 프로젝트 만들기 단계 + `setup.sh`의 결제 계정 확인이 이 부분을 담당)
3. 실습이 끝나면 `cleanup.sh`로 **프로젝트째 삭제**하는 걸 기본으로 안내합니다.

**스태프가 꼭 봐줘야 하는 실수**
- 기존 프로젝트나 개인 카드 결제 계정을 선택함 → 크레딧이 아니라 카드로 청구됨.
  `setup.sh`가 연결된 결제 계정 이름을 보여주고 확인을 받습니다.
- 회사·학교 Workspace 계정으로 진행함 → 조직 정책 때문에 크레딧 등록, 프로젝트 생성,
  `--allow-unauthenticated`가 막힐 수 있습니다. **개인 Gmail 계정**으로 안내하세요.

## 운영진 준비

### 1. 공개 GitHub 저장소로 올리기
이 디렉터리를 별도 공개 저장소로 push 합니다. (`setup.sh`, `cleanup.sh` 실행 권한 유지)

### 2. "Open in Cloud Shell" 링크
```
https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/gdsc-ssu/2026-devcon-handson&cloudshell_tutorial=tutorial.md&show=ide%2Cterminal
```
`site/public/config.js`에 `repoUrl`만 넣으면 랜딩 페이지의 Full 버튼이 이 링크로 연결됩니다.
**부스 QR은 랜딩 페이지 주소로** 만드세요.

### 3. 리허설 (필수!)
**새 Gmail → DevCon 크레딧 등록 → 새 프로젝트 생성**부터 끝까지 한 번 돌려보세요. 확인할 것:
- [ ] 크레딧 등록 후 생긴 결제 계정이 프로젝트 만들기 화면에서 선택되는지
- [ ] 실습 후 결제 콘솔에서 사용 금액이 **크레딧으로 차감**되는지 (Vertex AI 사용분 포함)
- [ ] `./setup.sh`가 에러 없이 끝나는지 (API 전파 지연 시 재실행하면 됨)
- [ ] 첫 `--source` 배포가 2~3분 안에 끝나는지
- [ ] 카드에 🥚(기본 카드)가 아니라 Gemini 결과가 나오는지
  - 안 나오면 카드 하단 경고 메시지 또는 `gcloud run services logs read my-card` 확인
  - 모델이 바뀌었으면 `--update-env-vars GEMINI_MODEL=<모델명>` 으로 교체
- [ ] 보너스 1(트래픽 분할), 보너스 2(재배포), 보너스 3(전용 서비스 계정) 동작
- [ ] **Lite:** AI Studio에서 크레딧 프로젝트로 키 발급 → 카드 생성까지 되는지
  - 결제 연결 직후 키가 무료 티어로 잡히는지, 유료 티어 반영까지 몇 분 걸리는지
  - 사용 금액이 크레딧으로 차감되는지

## 설정 (환경변수)

| 변수 | 기본값 | 설명 |
|---|---|---|
| `GEMINI_MODEL` | `gemini-3.5-flash` | Vertex AI 모델 ID |
| `GOOGLE_CLOUD_LOCATION` | `global` | Vertex AI 엔드포인트 위치 |
| `GOOGLE_CLOUD_PROJECT` | (메타데이터 서버) | 로컬 실행 시에만 지정 |
| `THEME` | `blue` | 카드 색상 (트래픽 분할 데모용) |

## 로컬 개발

```bash
pnpm install
gcloud auth application-default login     # Gemini까지 테스트하려면
GOOGLE_CLOUD_PROJECT=<프로젝트> pnpm dev  # http://localhost:8080
```
ADC 없이 실행하면 Gemini 대신 기본 카드(🥚)가 나옵니다.

## 트러블슈팅

| 증상 | 원인 / 해결 |
|---|---|
| `setup.sh` 1단계에서 결제 계정 없음 | 프로젝트에 크레딧 결제 계정 연결 (스크립트가 링크 출력) |
| 결제 계정 이름이 크레딧 계정이 아님 | `N` 선택 후 콘솔에서 결제 계정 변경, 다시 실행 |
| 프로젝트 생성·배포가 정책 오류로 막힘 | Workspace(회사·학교) 계정 → 개인 Gmail로 다시 진행 |
| API 활성화 실패 | 결제 계정 연결 직후 전파 지연 → 1분 뒤 재실행 |
| 빌드 중 권한 에러 | `./setup.sh` 재실행 (compute 기본 SA에 `roles/run.builder` 부여) |
| 카드가 🥚 + `PERMISSION_DENIED` | IAM 전파 대기(1분) 후 새로고침. 계속되면 `./setup.sh` 재실행 |
| Lite: "키가 올바르지 않아요" | 키 일부만 복사됨 → AI Studio에서 다시 복사 |
| Lite: 429 한도 초과 | 키가 결제 없는 프로젝트(무료 티어)에서 만들어짐 → 크레딧 프로젝트로 키 재발급 |
| 카드가 🥚 + `NOT_FOUND` 모델 | `GEMINI_MODEL` 교체 |
| 페이지 403 | `--allow-unauthenticated` 누락 |
