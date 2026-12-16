# Gemini 신년운세를 Cloud Run에 배포하기

<walkthrough-tutorial-duration duration="15"></walkthrough-tutorial-duration>

## 시작하기

GDG 부스에 오신 걸 환영해요! 👋

이번 핸즈온에서는 **명령어 한 줄로** TypeScript 웹앱을 Cloud Run에 배포하고,
**API 키 없이** Gemini를 호출하는 서버를 만들어 봅니다.

**만들게 될 것:** 생년월일을 넣으면 사주를 계산하고, Gemini가 새해 신년운세 카드를 써 주는 웹페이지

**배우는 것:**
- Cloud Run 소스 배포 (Dockerfile 없이!)
- 서비스 계정으로 Vertex AI(Gemini) 호출하기
- 리비전과 트래픽 분할

**다음** 버튼을 눌러 시작하세요.

## 프로젝트 선택하기

랜딩 페이지에서 **DevCon 크레딧 등록**과 **새 프로젝트 만들기**를 마쳤다면,
아래에서 그 프로젝트(`devcon-…`)를 선택하세요.

<walkthrough-project-setup billing="true"></walkthrough-project-setup>

> ⚠️ 아직 안 만들었다면 위에서 **새 프로젝트 만들기**를 고르고,
> 결제 계정은 **DevCon 크레딧을 등록한 결제 계정**으로 선택하세요.
> 개인 카드 결제 계정을 고르면 크레딧이 아니라 **내 카드로 청구**될 수 있어요!

## 준비 스크립트 실행

필요한 API를 켜고 배포 준비를 합니다. 프로젝트 ID는 자동으로 채워져 있어요:

```sh
./setup.sh <walkthrough-project-id/>
```

> 💡 "Authorize Cloud Shell" 창이 뜨면 **Authorize**를 눌러주세요.

이 스크립트가 하는 일:
1. 프로젝트에 연결된 **결제 계정 확인** → DevCon 크레딧 결제 계정이 맞는지 물어보면 확인 후 `Y`
2. Cloud Run, Cloud Build, Artifact Registry, Vertex AI API 활성화
3. 기본 리전을 서울(`asia-northeast3`)로 설정하고 이미지 저장소 준비
4. Cloud Run이 쓰는 **서비스 계정**에 Gemini(Vertex AI) 호출 권한 부여

1~2분 정도 걸려요. ☕ 기다리는 동안 <walkthrough-editor-open-file filePath="src/fortune.ts">src/fortune.ts</walkthrough-editor-open-file>를 열어서
Gemini를 호출하는 코드를 구경해 보세요. **API 키가 어디에도 없다**는 점에 주목!

## 배포하기 🚀

이제 대망의 한 줄입니다:

```sh
gcloud run deploy my-card --source . --allow-unauthenticated
```

무슨 일이 일어나고 있을까요?
1. 소스 코드가 **Cloud Build**로 업로드돼요
2. **Buildpacks**가 `package.json`을 보고 알아서 Node.js 컨테이너를 만들어요 (Dockerfile 불필요!)
3. 이미지가 **Artifact Registry**에 저장돼요
4. **Cloud Run**이 컨테이너를 실행하고 HTTPS URL을 발급해요

2~3분 뒤 `Service URL: https://my-card-...run.app` 이 나오면 성공!

## 내 신년운세 보기 🔮

출력된 **Service URL**을 휴대폰이나 브라우저로 열어보세요.

이름과 생년월일을 넣고 **운세 보기**를 누르면 Gemini 도사가 운세 카드를 써 줘요.
태어난 시간을 모르면 **몰라요**를 체크하세요.

카드 아래쪽에 표시되는 `revision` 값을 기억해 두세요. 다음 단계에서 씁니다!

> ⚠️ 노란색 경고와 함께 🔮 기본 카드가 나온다면 Gemini 호출이 실패한 것이에요.
> 부스 스태프에게 화면을 보여주세요!

**축하해요! 🎉 Cloud Run에 AI 서비스를 배포했어요.**
시간이 더 있다면 보너스 미션에 도전해 보세요.

## 보너스 1: 테마 바꾸기 + 트래픽 분할

환경변수만 바꾸면 **빌드 없이** 새 리비전이 몇 초 만에 만들어져요:

```sh
gcloud run services update my-card --update-env-vars THEME=green
```

페이지를 새로고침하면 초록색으로 바뀌어 있을 거예요. 리비전 목록을 볼까요?

```sh
gcloud run revisions list --service my-card
```

이제 **이전 리비전(파랑)과 새 리비전(초록)에 트래픽을 50:50으로** 나눠봅니다.
`<이전-리비전>` 자리에 목록의 **아래쪽(오래된)** 리비전 이름을 넣으세요:

```sh
gcloud run services update-traffic my-card --to-revisions <이전-리비전>=50,LATEST=50
```

새로고침을 여러 번 해보세요. 파랑과 초록이 번갈아 나오나요? 이게 바로 **카나리 배포**의 원리예요.

## 보너스 2: 도사 바꿔서 재배포

운세를 봐 주는 도사의 말투를 바꿔봅시다.
<walkthrough-editor-open-file filePath="src/prompt.ts">src/prompt.ts</walkthrough-editor-open-file>를 열고 `TONE` 값을 바꿔보세요.

```ts
export const TONE = '조선시대 궁중 점술가';
```

저장한 뒤 다시 배포합니다 (이번엔 빌드가 포함돼요):

```sh
gcloud run deploy my-card --source . --allow-unauthenticated
```

> 💡 새로 배포하면 트래픽이 100% 새 리비전으로 넘어가요.

## 보너스 3: 최소 권한 서비스 계정

지금은 프로젝트의 **기본 서비스 계정**으로 실행되고 있어요. 실무에서는 앱마다
**필요한 권한만 가진 전용 서비스 계정**을 쓰는 게 원칙이에요.

Gemini 호출 권한만 가진 `card-runner`를 만들고:

```sh
gcloud iam service-accounts create card-runner
gcloud projects add-iam-policy-binding <walkthrough-project-id/> \
  --member serviceAccount:card-runner@<walkthrough-project-id/>.iam.gserviceaccount.com \
  --role roles/aiplatform.user --condition=None
```

> 💡 "does not exist" 에러가 나면 계정이 만들어지는 중이에요. 10초 뒤 다시 실행하세요.

빌드 없이 실행 계정만 바꿉니다:

```sh
gcloud run services update my-card \
  --service-account card-runner@<walkthrough-project-id/>.iam.gserviceaccount.com
```

운세가 여전히 잘 나오면 성공! 앱 코드는 한 줄도 안 바꿨는데 실행 신원이 바뀌었어요.

## 마무리

<walkthrough-conclusion-trophy></walkthrough-conclusion-trophy>

오늘 해본 것:
- ✅ `gcloud run deploy --source` 한 줄로 TypeScript 앱 배포
- ✅ 서비스 계정 권한으로 API 키 없이 Gemini 호출 (Lite 코스의 API 키 방식과 비교해 보세요!)
- ✅ 리비전과 트래픽 분할

**크레딧이 계속 소모되지 않도록** 정리해 주세요.
이 프로젝트는 DevCon 실습용으로 만든 것이라 **프로젝트째 삭제**하는 게 가장 깔끔해요:

```sh
./cleanup.sh
```

> 💡 남은 크레딧으로 더 실습하고 싶다면, 스크립트에서 "리소스만 삭제"를 고르면 프로젝트는 남겨둘 수 있어요.

GDG와 함께해 주셔서 감사합니다! 💙❤️💛💚
