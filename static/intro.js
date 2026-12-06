(() => {
  const root = document.documentElement;
  const el = document.getElementById('intro');
  if (!root.classList.contains('wg-intro') || !el) return;
  const video = el.querySelector('video');
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    try { sessionStorage.setItem('wg-intro', '1'); } catch (e) { /* storage unavailable */ }
    el.classList.add('leaving');
    root.classList.add('intro-done');
    setTimeout(() => { el.remove(); root.classList.remove('wg-intro'); }, 700);
  };

  video.addEventListener('timeupdate', () => {
    if (video.currentTime > 2.7) el.classList.add('titled');
    if (video.duration && video.currentTime > video.duration - 0.45) finish();
  });
  video.addEventListener('ended', finish);
  video.addEventListener('error', finish);
  el.addEventListener('click', finish);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); }, { once: true });

  const guard = setTimeout(() => { if (video.paused) finish(); }, 2500);
  const p = video.play();
  if (p && p.catch) p.catch(() => { clearTimeout(guard); finish(); });
})();
