#!/usr/bin/env bash
# 실습 준비: 결제 계정 확인, API 활성화, 배포용 저장소/권한 설정
# 사용법: ./setup.sh <PROJECT_ID>  (재실행해도 됨)
set -euo pipefail
# gcloud가 출력이 숨겨진 상태로 y/N 질문을 띄우고 멈추지 않도록 모든 확인 프롬프트를 끈다
export CLOUDSDK_CORE_DISABLE_PROMPTS=1

REGION="${REGION:-asia-northeast3}"
REPO="cloud-run-source-deploy" # run deploy --source 기본 저장소

if [[ -n "${1:-}" ]]; then
  gcloud config set project "$1" --quiet >/dev/null 2>&1
fi
PROJECT_ID="$(gcloud config get-value project 2>/dev/null || true)"
if [[ -z "${PROJECT_ID}" || "${PROJECT_ID}" == "(unset)" ]]; then
  echo "❌ 프로젝트를 알려주세요:  ./setup.sh <내-프로젝트-ID>"
  exit 1
fi
echo "📦 프로젝트: ${PROJECT_ID}"

# API 활성화 직후에는 서비스 계정/IAM 전파가 늦어 실패할 수 있음
retry() {
  local n=0
  until "$@" >/dev/null 2>&1; do
    n=$((n + 1))
    if (( n >= 6 )); then
      echo "❌ 실패: $*" && "$@"
      return 1
    fi
    sleep 5
  done
}

echo "▶ 1/4 결제 계정 확인"
echo "   Cloud Billing API 켜는 중… (처음엔 30초쯤 걸려요)"
timeout 120 gcloud services enable cloudbilling.googleapis.com --project "${PROJECT_ID}" </dev/null >/dev/null 2>&1 || true
BILLING_ERR="$(mktemp)"
BILLING_ACCOUNT="$(timeout 60 gcloud billing projects describe "${PROJECT_ID}" --format='value(billingAccountName)' </dev/null 2>"${BILLING_ERR}")" || {
  echo "⚠️  결제 계정 정보를 읽지 못했어요. 결제 계정 확인은 건너뛰고 계속할게요."
  echo "   크레딧 결제 계정이 연결됐는지 여기서 직접 확인해 주세요:"
  echo "   https://console.cloud.google.com/billing/linkedaccount?project=${PROJECT_ID}"
  sed 's/^/   | /' "${BILLING_ERR}" | head -3
  BILLING_ACCOUNT="unknown"
}
rm -f "${BILLING_ERR}"
if [[ -z "${BILLING_ACCOUNT}" ]]; then
  echo "❌ 이 프로젝트에 결제 계정이 연결되어 있지 않아요."
  echo "   DevCon 크레딧을 등록한 결제 계정을 연결해 주세요:"
  echo "   https://console.cloud.google.com/billing/linkedaccount?project=${PROJECT_ID}"
  exit 1
fi
if [[ "${BILLING_ACCOUNT}" != "unknown" ]]; then
  BILLING_ID="${BILLING_ACCOUNT#billingAccounts/}"
  BILLING_NAME="$(timeout 30 gcloud billing accounts describe "${BILLING_ID}" --format='value(displayName)' </dev/null 2>/dev/null || echo '(이름 확인 불가)')"
  echo "   💳 연결된 결제 계정: ${BILLING_NAME} (${BILLING_ID})"
  echo "   크레딧 잔액 확인: https://console.cloud.google.com/billing/${BILLING_ID}/credits"
  if [[ -t 0 && -z "${SKIP_BILLING_CONFIRM:-}" ]]; then
    read -r -p "   DevCon 크레딧을 등록한 결제 계정이 맞나요? [Y/n] " answer
    if [[ "${answer:-Y}" =~ ^[Nn] ]]; then
      echo "   결제 계정 변경: https://console.cloud.google.com/billing/linkedaccount?project=${PROJECT_ID}"
      echo "   크레딧 결제 계정으로 바꾼 뒤 다시 실행하세요."
      exit 1
    fi
  fi
fi

echo "▶ 2/4 API 활성화 (1~2분 걸릴 수 있어요)"
# compute API를 켜야 기본 서비스 계정이 생성됨
gcloud services enable \
  compute.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  aiplatform.googleapis.com \
  --project "${PROJECT_ID}"

echo "▶ 3/4 배포 준비: 리전(${REGION}) + 이미지 저장소"
gcloud config set run/region "${REGION}" --quiet >/dev/null 2>&1
# 배포 중 저장소 생성 프롬프트가 뜨지 않도록 미리 생성
if ! gcloud artifacts repositories describe "${REPO}" --location "${REGION}" --project "${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${REPO}" \
    --repository-format docker --location "${REGION}" --project "${PROJECT_ID}" \
    --description "Cloud Run source deployments" --quiet
fi

echo "▶ 4/4 권한 부여 (기본 서비스 계정: 빌드 + Gemini 호출)"
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
for ROLE in roles/run.builder roles/aiplatform.user; do
  retry gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member "serviceAccount:${COMPUTE_SA}" --role "${ROLE}" --condition=None --quiet
done

echo ""
echo "✅ 준비 완료! 이제 배포해 보세요:"
echo ""
echo "   gcloud run deploy my-card --source . --allow-unauthenticated"
