/* Moves UI V9 — what a top can do, shown where the player looks for it.
   - While picking: a box in each panel names the 特性 (if it has one), the 戰技 and the 絕招 of the chosen top and says what they do. For a custom
     top the moves follow its two highest numbers, so the box changes while the sliders are moved.
   - While fighting: a thin 氣 line under each energy bar, and under the arena one card per move: a 戰技 card fills as it
     cools down, an 絕招 card fills with 氣, and the card of a running move lights up. A broken move shakes its card.
   Interface only: it reads the battle and never writes to it. */
(() => {
  const MV = window.ArenaMoves; if (!MV) return;
  const q = (s, r = document) => r.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const css = document.createElement('style'); css.textContent = `
.mv-box{border-color:#ffd27766!important;background:linear-gradient(135deg,#ffd27717,#ff6a8a12)!important}
.mv-box>small{display:block;margin-top:8px;padding-top:7px;border-top:1px solid #ffffff14;font-size:11px;line-height:1.55;color:#93a3bf}
.mv-line{display:grid;grid-template-columns:auto minmax(0,1fr);gap:9px;align-items:start;margin-top:8px}
.mv-line>i{margin-top:1px;padding:3px 7px;border-radius:7px;border:1px solid #5fd4ff55;background:#5fd4ff1f;color:#a9e9ff;font-size:10px;font-style:normal;font-weight:900;letter-spacing:.08em;white-space:nowrap}
.mv-line.ult>i{border-color:#ffd27766;background:#ffd27724;color:#ffe3a6}
.mv-line.own>i{border-color:#7dffc066;background:#7dffc01f;color:#a8ffd8}
.mv-line b{display:block;font-size:14px;line-height:1.35;color:#f6f8ff}
.mv-line p{margin:2px 0 0;font-size:12px;line-height:1.5;color:#aab7ce}
.qi{height:3px;margin-top:3px;border-radius:9px;overflow:hidden;background:#ffffff12}
.qi>i{display:block;height:100%;width:100%;border-radius:9px;transform:scaleX(0);transform-origin:0 50%;background:#ffc65a;transition:transform .14s linear}
.hud>div:last-child .qi>i{transform-origin:100% 50%}
.qi.full>i{background:#fff0b8;box-shadow:0 0 8px #ffd277}
body.phase-select .qi{display:none}
.mv-hud{display:none}
body.phase-battle .mv-hud{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;max-width:680px;margin:8px auto 0}
.mv-side{--c:#5fd4ff;display:grid;gap:5px;align-content:start;min-width:0}.mv-side.r{--c:#ff7896}
.mv-chip{position:relative;display:flex;align-items:center;gap:7px;min-height:32px;padding:0 10px;overflow:hidden;border-radius:10px;border:1px solid #ffffff1c;background:#0b1324;color:#8d9bb5;font-size:13px;font-weight:800;white-space:nowrap}
.mv-side.r .mv-chip{flex-direction:row-reverse}
.mv-chip>u{position:absolute;inset:0;transform:scaleX(0);transform-origin:0 50%;background:color-mix(in srgb,var(--c) 26%,transparent);text-decoration:none;transition:transform .14s linear}
.mv-side.r .mv-chip>u{transform-origin:100% 50%}
.mv-chip.ult>u{background:linear-gradient(90deg,#ff9a4a3d,#ffd27757)}
.mv-chip>em{position:relative;flex:none;font-size:10px;font-style:normal;font-weight:900;letter-spacing:.06em;color:var(--c);opacity:.9}.mv-chip.ult>em{color:#ffd277}
.mv-chip>b{position:relative;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mv-chip.ready{color:#f4f7ff;border-color:color-mix(in srgb,var(--c) 60%,transparent)}
.mv-chip.ult.ready{border-color:#ffd277;box-shadow:0 0 12px #ffd27744}
.mv-chip.on{color:#04101a;border-color:#fff;background:var(--c)}.mv-chip.on>em{color:#04101a}.mv-chip.on>u{opacity:0}
.mv-chip.ult.on{background:linear-gradient(90deg,#ffb04a,#ffe08a)}
.mv-chip.cut{color:#ffd9de;border-color:#ff5b6b;background:#4a0f1c;animation:mvCut .4s}.mv-chip.cut>u{opacity:0}
@keyframes mvCut{20%{transform:translateX(-5px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}
@media(max-height:700px){.mv-chip{min-height:27px;font-size:12px}body.phase-battle .mv-hud{margin-top:6px;gap:6px}}
@media(prefers-reduced-motion:reduce){.mv-chip.cut{animation:none}}`; document.head.appendChild(css);

  /* ---------- picking: the box in the panel ---------- */
  const line = (id, note = '') => { const m = MV.M[id]; return m ? `<div class="mv-line${m.big ? ' ult' : ''}"><i>${m.big ? '絕招' : '戰技'}</i><div><b>${esc(m.name)}</b><p>${note}${esc(m.text)}</p></div></div>` : ''; };
  const own = c => { const t = MV.TRAITS?.[c.shape]; return t ? `<div class="mv-line own"><i>特性</i><div><b>${esc(t.name)}</b><p>${esc(t.text)}</p></div></div>` : ''; };
  function describe(id) {
    const c = cfg[id], host = q('#' + id); if (!c || !host || !host.firstElementChild) return; const s = MV.setOf(c), key = `${s.quick}|${s.big}|${MV.TRAITS?.[c.shape]?.name || ''}`, old = q('.mv-box', host); if (old && old.dataset.key === key) return;
    const el = old || document.createElement('div'), free = !!MV.M[s.quick]?.like || !!MV.M[s.big]?.like || /^(thrust|brace|breathe|tramp|veer|triple|pulse|rekindle|drop|drive)$/.test(s.quick); el.className = 'combo-box mv-box'; el.dataset.key = key;
    el.innerHTML = `<strong>${own(c) ? '特性與招式' : '招式'}</strong>${own(c)}${line(s.quick)}${line(s.big)}${s.big === 'orbit' ? line('pincer') : ''}<small>${s.quick ? '戰技每隔幾秒會看準時機自動出手。' : ''}絕招要先集滿「氣」：時間和交鋒都會累積；蓄力時被重擊就會「破招」。${free ? '戰技跟著最高的數值改變，絕招跟著第二高的。' : ''}</small>`;
    if (!old) { const first = q('.combo-box', host); if (first) first.insertAdjacentElement('afterend', el); else host.appendChild(el); }
  }
  const safe = id => { try { describe(id); } catch (e) { console.error(e); } };
  const prevPanel = renderPanel; renderPanel = function (id) { prevPanel(id); safe(id); };
  for (const id of ['p1', 'p2']) { safe(id); for (const n of ['input', 'change']) q('#' + id)?.addEventListener(n, () => setTimeout(() => safe(id), 0)); }

  /* ---------- fighting: 氣 lines and move cards ---------- */
  const lines = ['#e1', '#e2'].map(s => { const bar = q(s)?.parentElement; if (!bar) return null; const el = document.createElement('div'); el.className = 'qi'; el.innerHTML = '<i></i>'; bar.insertAdjacentElement('afterend', el); return el; });
  const hud = document.createElement('div'); hud.className = 'mv-hud'; hud.setAttribute('aria-label', '雙方招式'); hud.innerHTML = ['b', 'r'].map(k => `<div class="mv-side ${k}"><div class="mv-chip quick"><u></u><em>戰技</em><b></b></div><div class="mv-chip ult"><u></u><em>絕招</em><b></b></div></div>`).join('');
  q('.arena-shell')?.insertAdjacentElement('afterend', hud);
  const sides = [...hud.children].map((el, i) => ({ i, el, quick: q('.quick', el), big: q('.ult', el), was: {}, cdMax: 1, cut: 0, t: null })), teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const put = (s, k, v, fn) => { if (s.was[k] !== v) { s.was[k] = v; fn(v); } };
  function side(s) {
    const mine = tops.filter(t => teamOf(t) === s.i && t.mvSet && (t.mvSet.quick || t.mvSet.big)), t = mine.find(o => !o.out && !o.burst) || mine[0]; if (!t) return; if (t !== s.t) { s.t = t; s.cdMax = Math.max(1, t.mvCd || 1); s.cut = 0; }
    const S = t.mvSet, M = MV.M, on = t.mvPh ? t.mvId : '', big = on && M[on]?.big, quick = on && !big, twin = S.big === 'orbit' && t.splitPart && tops.some(o => o !== t && teamOf(o) === s.i && !o.out && !o.burst), qi = Math.max(0, Math.min(100, t.mvGauge || 0));
    if ((t.mvCd || 0) > s.cdMax || t.mvCd > s.last) s.cdMax = Math.max(1, t.mvCd); s.last = t.mvCd;
    put(s, 'hasQ', !!S.quick, v => { s.quick.style.display = v ? '' : 'none'; }); put(s, 'q', S.quick, v => { q('b', s.quick).textContent = M[v]?.name || ''; });
    put(s, 'b', big ? (t.mvCopy ? '複寫・' : '') + M[on].name : M[twin ? 'pincer' : S.big]?.name || '', v => { q('b', s.big).textContent = v; });
    const cool = S.quick ? Math.max(0, Math.min(1, 1 - (t.mvCd || 0) / s.cdMax)) : 0; put(s, 'cd', Math.round(cool * 40), v => { q('u', s.quick).style.transform = `scaleX(${v / 40})`; }); put(s, 'qi', Math.round(qi / 2), v => { q('u', s.big).style.transform = `scaleX(${v / 50})`; if (lines[s.i]) { lines[s.i].firstChild.style.transform = `scaleX(${v / 50})`; lines[s.i].classList.toggle('full', v >= 50); } });
    const now = performance.now(), qs = quick ? 'on' : cool >= 1 ? 'ready' : '', bs = now < s.cut ? 'cut' : big ? 'on' : qi >= 100 ? 'ready' : ''; put(s, 'qs', qs, v => { s.quick.className = 'mv-chip quick ' + v; }); put(s, 'bs', bs, v => { s.big.className = 'mv-chip ult ' + v; });
  }
  // a broken wind-up: the card of the broken top shakes
  let events = 0; const Q = window.ArenaFXQueue; if (Q) { const push = Q.push; Q.push = function (...it) { for (const e of it) if (e && e.type === 'mvBreak') { const s = sides[teamOf(e.a)]; if (s) { s.cut = performance.now() + 900; events++; } } return push.apply(this, it); }; }
  let last = 0; const prev = drawScene; drawScene = function () { prev(); const n = performance.now(); if (n - last < 80 || !tops.length || !document.body.classList.contains('phase-battle')) return; last = n; try { sides.forEach(side); } catch (e) { console.error(e); } };
  window.ArenaMovesUI = { describe, sides, get breaks() { return events; } };
  document.documentElement.dataset.movesUi = 'v9';
})();
