const { creditUrl, repoUrl } = window.HANDSON ?? {};

const credit = document.getElementById('credit-link');
if (creditUrl) {
  credit.href = creditUrl;
} else {
  credit.classList.add('hidden');
  document.getElementById('credit-missing').classList.remove('hidden');
}

const full = document.getElementById('full-link');
if (repoUrl) {
  const params = new URLSearchParams({
    cloudshell_git_repo: repoUrl,
    cloudshell_tutorial: 'tutorial.md',
    show: 'ide,terminal',
  });
  full.href = `https://shell.cloud.google.com/cloudshell/editor?${params}`;
} else {
  full.removeAttribute('target');
  full.addEventListener('click', (e) => {
    e.preventDefault();
    alert('Full 코스 링크가 아직 설정되지 않았어요. 부스 스태프에게 문의해 주세요.');
  });
}
