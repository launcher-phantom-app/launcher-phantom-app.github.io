document.addEventListener('DOMContentLoaded', () => {
  const release = window.PHANTOM_RELEASE;
  if (!release || !release.ready || typeof release.file !== 'string') return;

  const localInstaller = /^downloads\/[A-Za-z0-9._-]+\.exe$/.test(release.file);
  const githubInstaller = /^https:\/\/github\.com\/DEYLL2345\/phantom-app\/releases\/download\/v\d+\.\d+\.\d+\/Phantom-Setup-\d+\.\d+\.\d+\.exe$/.test(release.file);
  if (!localInstaller && !githubInstaller) return;

  const link = document.getElementById('download-link');
  if (!link) return;
  link.href = release.file;
  if (localInstaller) link.setAttribute('download', '');
  else link.removeAttribute('download');
  link.textContent = 'Скачать для Windows ↓';
  link.classList.remove('disabled');
  link.removeAttribute('aria-disabled');
  link.removeAttribute('tabindex');

  const status = document.getElementById('release-status');
  if (status) status.textContent = 'Актуальная подписанная версия Phantom App доступна.';
  const meta = document.getElementById('release-meta');
  if (meta) meta.textContent = 'Windows x64 · ' + release.size;
  const checksum = document.getElementById('checksum');
  if (checksum) checksum.textContent = 'SHA-256: ' + release.sha256;
});
