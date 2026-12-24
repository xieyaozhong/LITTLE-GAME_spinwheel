/* Manual update: a button next to the battle stages that checks version.json and, when the site has
   a newer build, clears the app's saved copies and reloads the newest files. It also checks quietly
   on its own now and then and marks the button when an update is waiting. */
(() => {
  const BUILD = '20261224-1';                 // keep equal to version.json
  const q = s => document.querySelector(s);
  const A = () => window.ArenaOnline;
  const FLAG = 'spinarena-updated-to';
  let latest = '', checking = false, lastCheck = 0, forceArmed = 0;

  /* ---------- markup ---------- */
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'updateBtn'; btn.className = 'update-btn';
  btn.innerHTML = '<span class="ub-ico" aria-hidden="true">⟳</span><span class="ub-txt">更新</span><i class="ub-dot" aria-hidden="true"></i>';
  btn.title = `目前版本 ${BUILD}・點一下檢查並套用最新版本`;
  btn.setAttribute('aria-label', '檢查更新');
  const toast = document.createElement('div');
  toast.className = 'update-toast'; toast.hidden = true; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'app-update.css?v=1'; document.head.appendChild(css);
  function place() {
    const steps = q('.phase-steps');
    if (steps) steps.appendChild(btn);
    else (q('header') || document.body).appendChild(btn);
    const foot = q('.app-footer');
    if (foot && !foot.querySelector('.build-tag')) {
      const tag = document.createElement('span'); tag.className = 'build-tag'; tag.textContent = `版本 ${BUILD}`;
      foot.appendChild(tag);
    }
  }
  place();

  let toastTimer = 0;
  function say(text, ms = 3600, tone = '') {
    toast.textContent = text; toast.className = 'update-toast ' + tone; toast.hidden = false;
    clearTimeout(toastTimer); if (ms) toastTimer = setTimeout(() => { toast.hidden = true; }, ms);
  }
  function busy(on, label) {
    btn.classList.toggle('busy', on); btn.disabled = on;
    btn.querySelector('.ub-txt').textContent = label || '更新';
  }

  /* ---------- version check ---------- */
  async function fetchLatest() {
    const res = await fetch('version.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('http ' + res.status);
    const j = await res.json();
    if (!j || typeof j.build !== 'string') throw new Error('bad version file');
    return { build: j.build.slice(0, 40), notes: typeof j.notes === 'string' ? j.notes.slice(0, 120) : '' };
  }
  const newer = b => b && b !== BUILD;
  function mark(b) {
    latest = b || latest;
    const has = newer(latest);
    btn.classList.toggle('has-update', has);
    btn.title = has ? `有新版本 ${latest}（目前 ${BUILD}）・點一下更新` : `目前版本 ${BUILD}・點一下檢查並套用最新版本`;
  }
  async function quietCheck() {
    if (checking || !navigator.onLine || Date.now() - lastCheck < 5 * 60 * 1000) return;
    checking = true; lastCheck = Date.now();
    try {
      const v = await fetchLatest(); const was = newer(latest);
      mark(v.build);
      if (newer(v.build) && !was) say(`有新版本 ${v.build}，按「更新」套用。`, 6000, 'info');
    } catch (_) { } finally { checking = false; }
  }

  /* ---------- applying ---------- */
  async function apply(target) {
    busy(true, '更新中');
    say('正在更新到最新版本…', 0, 'info');
    try { sessionStorage.setItem(FLAG, target || 'reload'); } catch (_) { }
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.race([Promise.all(regs.map(r => r.update().catch(() => { }))), new Promise(r => setTimeout(r, 2500))]);
      }
      if (window.caches) { const keys = await caches.keys(); await Promise.all(keys.filter(k => k.startsWith('spinarena')).map(k => caches.delete(k))); }
    } catch (_) { }
    const u = new URL(location.href);
    u.searchParams.set('u', Date.now().toString(36));    // a fresh address skips any copy the browser kept
    location.replace(u.toString());
  }
  async function onClick() {
    if (running) { say('對戰進行中，結束後再更新。', 3000, 'warn'); return; }
    const role = A()?.role?.() || 'off';
    if (role !== 'off' && !confirm('更新會重新載入頁面，連線房間會自動重新接上。要更新嗎？')) return;
    if (forceArmed && Date.now() < forceArmed) { forceArmed = 0; apply(''); return; }
    busy(true, '檢查中');
    let v = null;
    try { v = await fetchLatest(); } catch (_) { }
    busy(false);
    if (!v) { say(navigator.onLine ? '暫時連不上網站，稍後再試。' : '目前沒有網路，連上後再更新。', 3600, 'warn'); return; }
    mark(v.build);
    if (newer(v.build)) { apply(v.build); return; }
    forceArmed = Date.now() + 5000;
    btn.querySelector('.ub-txt').textContent = '重新載入';
    setTimeout(() => { if (!btn.disabled) btn.querySelector('.ub-txt').textContent = '更新'; }, 5000);
    say(`已是最新版本（${BUILD}）。畫面怪怪的話，5 秒內再按一次會重新載入。`, 5000, 'ok');
  }
  btn.addEventListener('click', onClick);

  /* ---------- after an update ---------- */
  try {
    const to = sessionStorage.getItem(FLAG);
    if (to) {
      sessionStorage.removeItem(FLAG);
      setTimeout(() => say(to === 'reload' ? '已重新載入。' : (to === BUILD ? `已更新到最新版本 ${BUILD}` : `已重新載入（版本 ${BUILD}）`), 4200, 'ok'), 600);
    }
  } catch (_) { }
  // keep the address tidy: drop the one-time update stamp
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('u')) { u.searchParams.delete('u'); history.replaceState(null, '', u.toString()); }
  } catch (_) { }

  setTimeout(quietCheck, 5000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') quietCheck(); });
  setInterval(quietCheck, 15 * 60 * 1000);

  window.ArenaUpdate = { build: BUILD, check: quietCheck, apply, get latest() { return latest; } };
})();
