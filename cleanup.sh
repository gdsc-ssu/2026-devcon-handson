#!/usr/bin/env bash
# 실습 정리: 1) 프로젝트 삭제  2) 실습 리소스만 삭제
set -euo pipefail

REGION="${REGION:-$(gcloud config get-value run/region 2>/dev/null || true)}"
REGION="${REGION:-asia-northeast3}"
PROJECT_ID="$(gcloud config get-value project 2>/dev/null)"
SA_EMAIL="card-runner@${PROJECT_ID}.iam.gserviceaccount.com" # 보너스 3

echo "🧹 정리할 프로젝트: ${PROJECT_ID}"
echo "   1) 프로젝트 전체 삭제 (권장)"
echo "   2) 실습 리소스만 삭제하고 프로젝트는 유지"
read -r -p "선택 [1/2]: " choice

case "${choice}" in
  1)
    read -r -p "정말 '${PROJECT_ID}' 프로젝트를 삭제할까요? 프로젝트 ID를 입력해 확인: " confirm
    if [[ "${confirm}" != "${PROJECT_ID}" ]]; then
      echo "입력이 일치하지 않아 취소했어요."
      exit 1
    fi
    gcloud projects delete "${PROJECT_ID}" --quiet
    echo "✅ 프로젝트 삭제 요청 완료. (30일 안에는 콘솔에서 복구할 수 있어요)"
    ;;
  2)
    gcloud run services delete my-card --region "${REGION}" --quiet || true
    gcloud artifacts repositories delete cloud-run-source-deploy --location "${REGION}" --quiet || true
    gcloud storage rm -r "gs://${PROJECT_ID}_cloudbuild" --quiet 2>/dev/null || true
    PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
    for MEMBER in "serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" "serviceAccount:${SA_EMAIL}"; do
      gcloud projects remove-iam-policy-binding "${PROJECT_ID}" \
        --member "${MEMBER}" --role roles/aiplatform.user --condition=None --quiet >/dev/null 2>&1 || true
    done
    gcloud iam service-accounts delete "${SA_EMAIL}" --quiet 2>/dev/null || true
    echo "✅ 실습 리소스 삭제 완료."
    ;;
  *)
    echo "취소했어요."
    exit 1
    ;;
esac
