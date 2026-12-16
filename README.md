# DevCon Cloud 핸즈온: Gemini 신년운세

생년월일로 사주를 계산하고 Gemini가 새해 신년운세 카드를 써 주는 웹앱을
Google Cloud에 직접 배포해 보는 핸즈온입니다.

[![Open in Cloud Shell](https://gstatic.com/cloudssh/images/open-btn.svg)](https://shell.cloud.google.com/cloudshell/editor?cloudshell_git_repo=https://github.com/gdsc-ssu/2026-devcon-handson&cloudshell_tutorial=tutorial.md&show=ide%2Cterminal)

## 시작 전에

안내 페이지: https://2026-devcon.gdgocsoongsil.com

1. **DevCon 크레딧 등록** (부스에서 안내하는 링크, 개인 Gmail 계정 권장)
2. 크레딧을 등록한 결제 계정으로 **실습용 새 프로젝트** 만들기

> 다른 결제 계정을 연결하면 크레딧이 아니라 내 카드로 청구될 수 있어요.

## 코스

| 코스 | 시간 | 내용 |
|---|---|---|
| **Lite** | 약 5분 | Cloud 콘솔에서 Gemini API 키를 만들고, [Lite 페이지](https://2026-devcon.gdgocsoongsil.com/lite.html)에서 그 키로 운세 보기 |
| **Full** | 약 15분 | Cloud Shell에서 명령어 두 줄로 Cloud Run에 배포하고, API 키 없이 Vertex AI Gemini 호출 |

Full 코스는 위의 **Open in Cloud Shell** 버튼을 누르면 오른쪽에 튜토리얼이 열립니다.

```sh
./setup.sh <프로젝트-ID>
gcloud run deploy my-card --source . --allow-unauthenticated
```

## 끝나면 정리하기

크레딧이 계속 소모되지 않도록 실습 프로젝트를 정리해 주세요.

```sh
./cleanup.sh
```

Lite 코스만 했다면 Cloud 콘솔 Gemini Platform → API 키 화면에서 키를 삭제하거나, 콘솔에서 프로젝트를 종료하면 됩니다.

## 구조

```
src/            Express 서버, 사주 계산(saju.ts), Vertex AI Gemini 호출(fortune.ts)
                src/prompt.ts의 TONE으로 도사 말투 변경
public/         운세 카드 UI
setup.sh        결제 계정 확인, API 활성화, 배포 준비
cleanup.sh      프로젝트 삭제 또는 실습 리소스만 삭제
tutorial.md     Cloud Shell 튜토리얼
```

## 로컬에서 실행

```sh
pnpm install
gcloud auth application-default login
GOOGLE_CLOUD_PROJECT=<프로젝트-ID> pnpm dev   # http://localhost:8080
```

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `THEME` | `blue` | 카드 색상 (`blue` / `red` / `yellow` / `green`) |
| `GEMINI_MODEL` | `gemini-3.5-flash` | Vertex AI 모델 ID |
| `GOOGLE_CLOUD_LOCATION` | `global` | Vertex AI 엔드포인트 위치 |
