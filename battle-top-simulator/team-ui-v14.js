/* Team UI V14 — putting two tops together, and the button that lets their bond go.
   Picking (雙打): each panel shows its team as two cards with pictures. Tap a card to change that top (the sheet of top-picker-v10.js,
     where tops that have a 羈絆 with the partner are marked), ⇄ changes who goes first, 隨機組隊 draws a team, the parts of both are
     under their cards. Between them stands the bond: what it is called, what it does, and a small moving picture of it. Without one
     the panel says which single change would bring one. 羈絆圖鑑 lists all of them; any can be taken from there.
   Battle: a wide button per side under the arena, with the partner on it. It fills, lights up, and sets the bond off when tapped
     (online only one's own). For a team without a bond it shows who is waiting.
   window.ArenaTeam: keys(id), set(id, a, b), random(id), book(id). Interface only; the rules are in relay-battle-mode.js and bonds-v14.js. */
(() => {
  const RS = window.__relayBattleState, BD = window.ArenaBonds, TP = window.ArenaTopPicker; if (!RS || !BD || !TP) return;
  const q = (s, r = document) => r?.querySelector(s), qa = (s, r = document) => [...(r?.querySelectorAll(s) || [])], esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const { sin, cos, PI, min, max, abs, floor } = Math, TAU = PI * 2, clamp01 = v => max(0, min(1, v)), lerp = (a, b, k) => a + (b - a) * k, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const teamOf = id => id === 'p1' ? 0 : 1, KEYS = TP.keys.filter(k => metaPresets[k]), giant = k => !!metaPresets[k]?.relayDoubleSlot, css = b => BD.EL[b.el][0], pic = k => TP.picture(k), nameOf = k => metaPresets[k]?.name || k;

  const st = document.createElement('style'); st.textContent = `
#p1.tm-on>*:not(.tm-box),#p2.tm-on>*:not(.tm-box){display:none!important}
.tm-box{--b:#7f8db0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin-top:4px}
.tm-head{display:flex;align-items:center;gap:8px}.tm-head b{font-size:16px;font-weight:900;margin-right:auto}
.tm-head button{min-height:38px;padding:0 13px;border-radius:99px;border:1px solid #ffffff24;background:#ffffff0d;color:#dbe6fb;font:inherit;font-size:13px;font-weight:800;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}
.tm-head .tm-book{border-color:#ffd27766;background:#ffd2771c;color:#ffe3a6}
.tm-pair{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px}
.tm-pair.one{grid-template-columns:minmax(0,1fr);gap:0}
.tm-pair:not(.one)::before{content:"";position:absolute;left:22%;right:22%;top:76px;height:6px;border-radius:9px;background:#ffffff14}
.tm-pair.linked::before{background:linear-gradient(90deg,transparent,var(--b),#fff,var(--b),transparent);background-size:220% 100%;box-shadow:0 0 18px var(--b);animation:tmFlow 1.5s linear infinite}
@keyframes tmFlow{from{background-position:110% 0}to{background-position:-110% 0}}
.tm-col{display:grid;gap:8px;align-content:start;min-width:0}
.tm-slot{position:relative;display:block;width:100%;min-width:0;min-height:0;padding:26px 6px 11px;border-radius:18px;border:1px solid #ffffff1f;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--c) 38%,transparent),transparent 64%),#0d1527;color:#f4f7ff;font:inherit;text-align:center;letter-spacing:0;text-transform:none;cursor:pointer}
.linked .tm-slot{border-color:color-mix(in srgb,var(--b) 70%,transparent)}
.tm-slot:active{transform:scale(.985)}.tm-slot[disabled]{cursor:default}
.tm-slot>i{position:absolute;left:9px;top:8px;padding:3px 9px;border-radius:99px;background:#ffffff1a;color:#e8effd;font-size:11.5px;font-style:normal;font-weight:900;white-space:nowrap}
.tm-slot .tm-pic{position:relative;display:block;width:min(118px,82%);margin:0 auto;filter:drop-shadow(0 9px 12px #0009)}.tm-slot canvas{position:absolute;inset:0;width:100%;height:100%}.tm-slot .tm-pic.drawn .tp-pic{visibility:hidden}
.tm-slot b{display:block;margin-top:2px;font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-slot small{display:block;margin-top:3px;font-size:12px;line-height:1.45;color:#a9b8d3}
.tm-slot em{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:99px;border:1px solid #ffffff2b;background:#ffffff14;color:#eaf1ff;font-size:12px;font-style:normal;font-weight:800;white-space:nowrap}
.tm-col{container-type:inline-size}.tm-col .pt-mini{justify-content:center;width:100%;margin:0;white-space:nowrap;overflow:hidden}@container (max-width:124px){.pt-mini .pt-pic{display:none!important}}
.tm-swap{position:absolute;z-index:2;left:50%;top:79px;width:44px;height:44px;min-height:0;margin:-22px 0 0 -22px;padding:0;border-radius:50%;border:2px solid #ffffff40;background:#16213a;color:#fff;font-size:20px;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 6px 16px #0008}
.linked .tm-swap{border-color:var(--b);background:color-mix(in srgb,var(--b) 34%,#111a30)}.tm-swap:active{transform:rotate(180deg)}
.tm-one{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;align-items:center;text-align:left;padding:12px}.tm-one .tm-pic{width:112px}.tm-one>span b{white-space:normal}.tm-one i:not(.tp-pic){display:inline-block;margin-bottom:6px;padding:3px 9px;border-radius:99px;background:#ffffff1a;font-size:11.5px;font-style:normal;font-weight:900}
.tm-bond{overflow:hidden;border-radius:18px;border:1px solid color-mix(in srgb,var(--b) 62%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--b) 26%,#0c1424),#0b1222 62%)}
.tm-bond canvas{display:block;width:100%;height:124px}
.tm-bond>div{padding:2px 14px 14px}.tm-bond em{display:inline-block;padding:3px 9px;border-radius:99px;background:var(--b);color:#0a0f1c;font-size:11.5px;font-style:normal;font-weight:900}.tm-bond strong{display:block;margin-top:6px;font-size:20px;font-weight:900;line-height:1.25;color:#fff}.tm-bond p{margin:5px 0 0;font-size:13.5px;line-height:1.6;color:#d3def2}
.tm-none{padding:13px 14px;border-radius:18px;border:1px dashed #ffffff2b;background:#ffffff07}.tm-none strong{font-size:15px;font-weight:900}.tm-none p{margin:4px 0 0;font-size:13px;line-height:1.55;color:#a9b8d3}
.tm-tips{display:flex;gap:8px;margin:11px -14px -2px;padding:0 14px 4px;overflow-x:auto;scrollbar-width:none}.tm-tips::-webkit-scrollbar{display:none}
.tm-tips button{flex:0 0 auto;display:grid;grid-template-columns:46px auto;gap:0 8px;align-items:center;min-height:58px;padding:5px 13px 5px 6px;border-radius:14px;border:1px solid color-mix(in srgb,var(--b) 55%,transparent);background:color-mix(in srgb,var(--b) 14%,#0d1527);color:#f4f7ff;font:inherit;text-align:left;letter-spacing:0;text-transform:none;cursor:pointer}
.tm-tips .tp-pic{grid-row:1/3;width:46px}.tm-tips b{align-self:end;font-size:13.5px;font-weight:900;white-space:nowrap}.tm-tips small{align-self:start;font-size:12px;color:color-mix(in srgb,var(--b) 70%,#fff);white-space:nowrap}
.bk-show{--b:#7f8db0;flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;margin:0 14px 12px;padding:0 14px 12px;overflow:hidden;border-radius:18px;border:1px solid color-mix(in srgb,var(--b) 62%,transparent);background:linear-gradient(150deg,color-mix(in srgb,var(--b) 28%,#0c1424),#0b1222 64%)}
.bk-show canvas{grid-column:1/-1;display:block;width:calc(100% + 28px);height:118px;margin:0 -14px}.bk-show b{font-size:18px;font-weight:900}.bk-show p{grid-column:1/2;margin:0;font-size:13px;line-height:1.55;color:#cfdaf0}.bk-show button{grid-row:2/4;grid-column:2;min-height:46px;padding:0 16px;border-radius:14px;border:0;background:linear-gradient(120deg,#ffd46a,#ff9a5a);color:#1c1003;font:inherit;font-size:14px;font-weight:900;letter-spacing:0;white-space:nowrap;cursor:pointer}
.bk-card{--b:#7f8db0;position:relative;display:block;min-width:0;min-height:0;padding:8px 8px 11px;border-radius:16px;border:1px solid #ffffff17;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--b) 32%,transparent),transparent 66%),#ffffff08;color:#f2f6ff;font:inherit;text-align:center;letter-spacing:0;text-transform:none;cursor:pointer}
.bk-card>span{display:flex;justify-content:center}.bk-card .tp-pic{width:46%;margin:0 -3%}.bk-card b{display:block;font-size:14.5px;font-weight:900;line-height:1.35}.bk-card small{display:block;margin-top:2px;font-size:12px;line-height:1.4;color:#a9b8d3}.bk-card em{position:absolute;left:8px;top:8px;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--b) 80%,#fff);color:#0a0f1c;font-size:10.5px;font-style:normal;font-weight:900}
.bk-card[aria-pressed=true]{border-color:var(--b);box-shadow:inset 0 0 0 1px var(--b)}
.bk-grid{grid-template-columns:repeat(auto-fill,minmax(142px,1fr))!important}
@media(max-height:640px){.bk-show canvas{display:none}.bk-show{padding-top:10px}}
.tm-box button:focus-visible,.bk-show button:focus-visible,.bk-card:focus-visible,.bd-btn:focus-visible{outline:3px solid #ffd277;outline-offset:2px}

.relay-mode-control label.tm-label{display:block!important}.tm-label>select{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;opacity:0!important;transition:none!important;pointer-events:none}
.tm-mode{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px;padding:5px;border-radius:15px;background:#0a1122;border:1px solid #ffffff1a}
.tm-mode button{display:block;min-height:50px;padding:5px 8px;border-radius:11px;border:1px solid transparent;background:none;color:#a9b8d3;font:inherit;letter-spacing:0;text-transform:none;text-align:center;cursor:pointer}.tm-mode b{display:block;font-size:15.5px;font-weight:900;line-height:1.3}.tm-mode small{display:block;font-size:11.5px;font-weight:700;line-height:1.3;opacity:.85}
.tm-mode button[aria-pressed=true]{background:linear-gradient(130deg,#2f9fd8,#6b54e8);color:#fff;box-shadow:0 5px 16px #3f8cff44}.tm-mode button:disabled{cursor:default}.tm-mode button:focus-visible{outline:3px solid #ffd277;outline-offset:1px}

.bd-hud{display:none}
body.phase-battle .bd-hud.on{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;max-width:680px;margin:8px auto 0}
.bd-btn{--b:#7f8db0;position:relative;display:flex;align-items:center;gap:8px;min-width:0;min-height:52px;padding:4px 12px 4px 6px;overflow:hidden;border-radius:15px;border:1px solid #ffffff22;background:#0b1324;color:#c3cfe6;font:inherit;text-align:left;letter-spacing:0;text-transform:none;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.bd-btn.r{flex-direction:row-reverse;text-align:right;padding:4px 6px 4px 12px}
.bd-btn>u{position:absolute;inset:0;transform:scaleX(0);transform-origin:0 50%;background:linear-gradient(90deg,color-mix(in srgb,var(--b) 20%,transparent),color-mix(in srgb,var(--b) 52%,transparent));text-decoration:none;transition:transform .16s linear}.bd-btn.r>u{transform-origin:100% 50%}
.bd-btn .tp-pic{position:relative;flex:none;width:42px;filter:drop-shadow(0 2px 4px #000b)}
.bd-btn>span{position:relative;min-width:0;flex:1}.bd-btn small{display:block;font-size:11px;font-weight:800;line-height:1.3;color:#93a3bf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-btn b{display:block;font-size:15px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-btn.has{border-color:color-mix(in srgb,var(--b) 45%,transparent)}
.bd-btn.ready{color:#fff;border-color:var(--b);box-shadow:0 0 18px color-mix(in srgb,var(--b) 60%,transparent)}.bd-btn.ready small{color:#fff}
.bd-btn.ready.mine{cursor:pointer;color:#0a0f1c;border-color:#fff;background:linear-gradient(100deg,color-mix(in srgb,var(--b) 78%,#fff),#fff 50%,color-mix(in srgb,var(--b) 78%,#fff));background-size:220% 100%;animation:bdReady 1.1s linear infinite}.bd-btn.ready.mine small{color:#1c2640}.bd-btn.ready.mine>u{background:color-mix(in srgb,var(--b) 40%,transparent)}
@keyframes bdReady{from{background-position:110% 0}to{background-position:-110% 0}}
.bd-btn.run{color:#fff;border-color:#fff;background:color-mix(in srgb,var(--b) 46%,#0b1324)}.bd-btn.run small{color:#fff}
.bd-btn.dim{opacity:.62}.bd-btn.dim .tp-pic{filter:grayscale(1)}
@media(max-height:700px){.bd-btn{min-height:44px}.bd-btn .tp-pic{width:34px}.bd-btn b{font-size:13.5px}body.phase-battle .bd-hud.on{margin-top:6px;gap:6px}}
@media(orientation:landscape) and (min-width:640px) and (max-height:1180px){                        /* beside the arena, above the moves of its side */
  body.phase-battle .bd-hud.on{display:contents!important}body.phase-battle .bd-btn.b{grid-column:1;grid-row:2}body.phase-battle .bd-btn.r{grid-column:3;grid-row:2}body.phase-battle.bd-on .mv-side{margin-top:62px}
}
@media(orientation:landscape) and (min-width:640px) and (max-height:520px){body.phase-battle.bd-on .mv-side{margin-top:50px}}
@media(prefers-reduced-motion:reduce){.tm-pair.linked::before,.bd-btn.ready.mine{animation:none}}`; document.head.appendChild(st);

  /* ---------- 單打 or 雙打: two buttons in place of the list, which stays there for everybody who listens to it ---------- */
  const mode = q('#relayBattleMode'), label = mode?.closest('label');
  if (label) {
    const seg = document.createElement('div'); seg.className = 'tm-mode'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '對戰模式'); seg.innerHTML = '<button type="button" data-m="single"><b>單打</b><small>1 對 1</small></button><button type="button" data-m="relay"><b>雙打</b><small>兩顆組隊・有羈絆</small></button>'; label.appendChild(seg); label.classList.add('tm-label'); mode.tabIndex = -1; mode.setAttribute('aria-hidden', 'true');
    seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (mode.disabled || mode.value === b.dataset.m) return; mode.value = b.dataset.m; mode.dispatchEvent(new Event('change', { bubbles: true })); paintMode(); });
    const paintMode = () => { for (const b of seg.children) { b.setAttribute('aria-pressed', String((b.dataset.m === 'relay') === !!RS.enabled)); b.disabled = mode.disabled; } }; paintMode(); setInterval(paintMode, 400); window.addEventListener('arena-relay-mode', paintMode);
  }

  /* ======================================== the team of a panel ======================================== */
  const own = { p1: null, p2: null };                                        // the numbers of one's own design, so it can take either place
  const keep = id => { const c = cfg[id]; if (c?.preset === 'custom') own[id] = { ...c }; }, select = id => q(`#${id} select[data-k=preset]`), locked = id => !!running || !!select(id)?.disabled;
  const keysOf = id => [cfg[id]?.preset, RS.reserveKeys[teamOf(id)]];
  function lead(id, key) {
    const s = select(id); if (!s || !metaPresets[key]) return; keep(id); const mine = key === 'custom' && own[id]; if (cfg[id].preset !== key) { s.value = key; s.dispatchEvent(new Event('change', { bubbles: true })); if (cfg[id].preset !== key) cfg[id] = { ...metaPresets[key], preset: key }; }
    if (mine) { const { pt, ptOf, ...n } = mine; Object.assign(cfg[id], n, { preset: 'custom' }); }
  }
  function reserve(id, key) { const t = teamOf(id); RS.reserveKeys[t] = key; RS.reserveCfg[t] = key === 'custom' ? { ...(own[id] || metaPresets.custom), preset: 'custom' } : null; }
  // until somebody has put a team together, the top one has already chosen brings a partner it has a bond with
  const chosen = { p1: false, p2: false };
  function suggest(id) { if (chosen[id] || running) return; const a = cfg[id]?.preset, d = BD.LIST.find(d => d.a === a || d.b === a); if (d) reserve(id, d.a === a ? d.b : d.a); }
  function set(id, a, b) {
    if (locked(id)) return; chosen[id] = true; keep(id); if (giant(b)) a = b; const old = keysOf(id)[1]; if (!giant(a) && b && !giant(b)) reserve(id, b); else if (!RS.reserveKeys[teamOf(id)]) reserve(id, old || 'whaleT1'); lead(id, a); renderPanel(id); tell(id);
  }
  const tell = id => { q(`#${id} .tm-box`)?.dispatchEvent(new Event('change', { bubbles: true })); const n = q(id === 'p1' ? '#n1' : '#n2'); if (n && !running && !q('#' + id)?.closest('.side')?.classList.contains('veiled')) n.textContent = cfg[id].name; };      // a room wants to know
  function random(id) { const r = n => floor(Math.random() * n), P = KEYS.filter(k => !giant(k) && k !== 'custom'); if (Math.random() < .7) { const d = BD.LIST.filter(d => d.a !== 'custom' && d.b !== 'custom')[r(BD.LIST.length - 2)] || BD.LIST[0]; Math.random() < .5 ? set(id, d.a, d.b) : set(id, d.b, d.a); } else set(id, P[r(P.length)], P[r(P.length)]); }
  // one other top that would bring a bond, for either place
  function tips(a, b) { const L = []; for (const d of BD.LIST) for (const [place, stay, gone] of [[1, a, b], [0, b, a]]) { const k = d.a === stay ? d.b : d.b === stay ? d.a : ''; if (k && k !== gone) L.push({ d, place, k, stay }); } return L; }

  function drawn(id, key, box) {                                               // with other parts than its own a top looks different: the real model then
    const pt = window.ArenaParts?.now(id, key) || '', A3 = window.Arena3D; if (!box || !pt || !/[a-z]/i.test(pt) || pt === window.ArenaParts?.NONE || !A3?.ok || !window.ArenaModels) return; const base = cfg[id]?.preset === key ? cfg[id] : { ...metaPresets[key], preset: key }, cv = document.createElement('canvas'); cv.width = cv.height = 260;
    try { window.ArenaModels.render(cv.getContext('2d'), { c: { ...base, pt, ptOf: key }, x: 130, y: 124, r: 88, angle: .35, energy: 100, omega: 0, omega0: 50, tilt: .06, precession: 0, index: 0, ixHitFlash: 0 }, { preview: true }); box.appendChild(cv); box.classList.add('drawn'); } catch (_) { }
  }
  const big = c => { const M = window.ArenaMoves, m = M?.M?.[M.setOf(c)?.big]; return m ? `絕招 ${m.name}` : ''; };
  function card(id, n, key) { const c = metaPresets[key]; return `<div class="tm-col"><button type="button" class="tm-slot" data-slot="${n}" aria-haspopup="dialog" aria-label="第 ${n + 1} 棒 ${esc(c.name)}，換一顆" style="--c:${esc(c.primary)}" ${locked(id) ? 'disabled' : ''}><i>第 ${n + 1} 棒</i><span class="tm-pic"><span class="tp-pic" style="${pic(key)}"></span></span><b>${esc(c.name)}</b><small>${esc(TP.TYPES[c.type] || '')}<br>${esc(big(key === 'custom' ? own[id] || c : c))}</small><em>換陀螺</em></button>${window.ArenaPartsUI?.mini(id, key) || ''}</div>`; }
  function render(id) {
    const host = q('#' + id); if (!host) return; keep(id); host.classList.toggle('tm-on', !!RS.enabled); let box = q('.tm-box', host); if (!RS.enabled) { box?.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 'tm-box'; host.prepend(box); } const [a, b] = keysOf(id), solo = giant(a), d = solo ? null : BD.of(a, b), dis = locked(id) ? 'disabled' : ''; box.style.setProperty('--b', d ? css(d) : '#7f8db0');
    const sig = [a, b, solo, dis, window.ArenaParts?.now(id, a), window.ArenaParts?.now(id, b), a === 'custom' || b === 'custom' ? JSON.stringify(own[id]) : ''].join('|'); if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    box.innerHTML = `<div class="tm-head"><b>雙打隊伍</b><button type="button" class="tm-dice" ${dis}>隨機組隊</button><button type="button" class="tm-book" aria-haspopup="dialog">羈絆圖鑑</button></div>` + (solo ? `<div class="tm-pair one"><button type="button" class="tm-slot tm-one" data-slot="0" aria-haspopup="dialog" style="--c:${esc(metaPresets[a].primary)}" ${dis}><span class="tm-pic"><span class="tp-pic" style="${pic(a)}"></span></span><span><i>第 1 棒＋第 2 棒</i><b>${esc(nameOf(a))}</b><small>一顆就是一整隊：體型最大，力量抵得過兩顆，倒下就輸。</small><em>換陀螺</em></span></button></div>` :
      `<div class="tm-pair${d ? ' linked' : ''}">${card(id, 0, a)}${card(id, 1, b)}<button type="button" class="tm-swap" aria-label="交換先後順序" title="交換先後順序" ${dis}>⇄</button></div>` + (d ? `<div class="tm-bond" aria-live="polite"><canvas aria-hidden="true"></canvas><div><em>羈絆・${esc(BD.KINDS[d.kind].name)}</em><strong>${esc(d.name)}</strong><p>${esc(d.text)}</p><p>${esc(`量表集滿後按下按鈕：${BD.KINDS[d.kind].text}`)}</p></div></div>` : (() => { const T = tips(a, b); return `<div class="tm-none"><strong>這兩顆沒有羈絆</strong><p>一樣可以出戰。${T.length ? '換成下面其中一顆，就能發動合體招：' : '到羈絆圖鑑看看有哪些特殊組合。'}</p>${T.length ? `<div class="tm-tips">${T.map(t => `<button type="button" data-place="${t.place}" data-key="${t.k}" style="--b:${css(t.d)}" ${dis}><span class="tp-pic" style="${pic(t.k)}"></span><b>${esc(nameOf(t.k))}</b><small>配${esc(nameOf(t.stay))}・${esc(t.d.name)}</small></button>`).join('')}</div>` : ''}</div>`; })()));
    const pics = qa('.tm-pic', box); drawn(id, a, pics[0]); if (!solo) drawn(id, b, pics[1]); const cv = q('.tm-bond canvas', box); if (cv) play(cv, d, a, b);
  }
  const safe = id => { try { render(id); } catch (e) { console.error(e); } }, prevPanel = renderPanel; renderPanel = function (id) { prevPanel(id); safe(id); };
  document.addEventListener('click', e => {
    const box = e.target.closest?.('.tm-box'), id = box?.closest('#p1,#p2')?.id; if (!id) return; const t = e.target.closest('button'); if (!t || t.disabled) return; const [a, b] = keysOf(id);
    if (t.classList.contains('tm-slot')) pick(id, +t.dataset.slot, t); else if (t.classList.contains('tm-swap')) { swap(id); q(`#${id} .tm-swap`)?.focus({ preventScroll: true }); } else if (t.classList.contains('tm-dice')) { random(id); q(`#${id} .tm-dice`)?.focus({ preventScroll: true }); } else if (t.classList.contains('tm-book')) book(id, t); else if (t.dataset.place) set(id, +t.dataset.place ? a : t.dataset.key, +t.dataset.place ? t.dataset.key : b);
  });
  function swap(id) { const [a, b] = keysOf(id); if (giant(a) || locked(id)) return; keep(id); set(id, b, a); }
  function pick(id, slot, from) {
    if (locked(id)) return; const [a, b] = keysOf(id), solo = giant(a), mate = solo ? '' : slot ? a : b; TP.open(null, from, {
      keys: KEYS, value: slot && !solo ? b : a, title: `選第 ${slot + 1} 棒`, note: mate ? `搭檔：${nameOf(mate)}` : '', mark: k => { const d = mate && BD.of(mate, k); return d ? { name: d.name, css: css(d) } : null; },
      pick: k => { if (slot && !solo) set(id, a, k); else set(id, k, solo && !giant(k) ? RS.reserveKeys[teamOf(id)] : b); setTimeout(() => q(`#${id} .tm-slot[data-slot="${giant(k) ? 0 : slot}"]`)?.focus({ preventScroll: true }), 0); }
    });
  }
  window.addEventListener('arena-relay-mode', e => { if (e.detail?.on && !(window.ArenaOnline?.role?.() === 'guest' || window.ArenaOnline?.role?.() === 'watch')) { suggest('p1'); if ((window.ArenaOnline?.role?.() || 'off') === 'off' && !window.ArenaCPU?.active) suggest('p2'); } safe('p1'); safe('p2'); }); window.addEventListener('arena-phase', e => { if (e.detail?.phase === 'battle') { shut(); TP.close(); } safe('p1'); safe('p2'); });
  setInterval(() => { if (RS.enabled && !document.body.classList.contains('phase-battle')) { safe('p1'); safe('p2'); } }, 700);                                // parts, a new lock, a name

  /* ======================================== a joint move in a small moving picture ========================================
     each: (p 0…1) → a, b (the pair), f (the rival): [x, y, height, size, alpha]; line: the band or the line between the pair; hit: a flash */
  const atlas = new Image(); let askedAtlas = false; const bump = (p, a, w = .06) => max(0, 1 - abs(p - a) / w), s = (p, a, b) => { const k = clamp01((p - a) / (b - a)); return k * k * (3 - 2 * k); }, arc = (p, a, b, h) => { const k = clamp01((p - a) / (b - a)); return 4 * h * k * (1 - k); };
  const inn = (p, x, y, d = .2) => [lerp(x > 150 ? 330 : -30, x, s(p, 0, d)), y, arc(p, 0, d, 34)], out = (p, P, from = .88) => { const k = s(p, from, 1); return k ? [lerp(P[0], P[0] > 150 ? 340 : -40, k), P[1], (P[2] || 0) + arc(p, from, 1, 30), P[3] ?? 1, 1 - k] : P; };
  const DEMO = {
    pincer(p) { const f = [150, 62, arc(p, .62, .86, 44)], g = s(p, .3, .42), r = s(p, .62, .74); return { a: [lerp(62, 115, g) - 30 * r, 62, 0], b: out(p, p < .2 ? inn(p, 238, 62) : [lerp(238, 185, g) + 30 * r, 62, 0]), f, hit: [[132, 62, bump(p, .44, .16)], [168, 62, bump(p, .44, .16)]] }; },
    sling(p) { const q = s(p, .2, .54), a = PI * .6 + q * TAU * 1.42, go = s(p, .54, .70), R = 40; const e = [92 + cos(PI * .6 + TAU * 1.42) * R, 62 + sin(PI * .6 + TAU * 1.42) * R * .8]; return { a: go ? [lerp(e[0], 206, go) - 34 * s(p, .72, .86), lerp(e[1], 62, go), 0] : [92 + cos(a) * R, 62 + sin(a) * R * .8, 0], b: out(p, p < .2 ? inn(p, 92, 62) : [92 - 12 * go, 62, 0]), f: [240 + 34 * s(p, .70, .84), 62, arc(p, .70, .86, 20)], line: go ? 0 : s(p, .18, .24), hit: [[222, 62, bump(p, .71)]] }; },
    tower(p) { const x = 70 + 34 * s(p, .22, .36) + 26 * s(p, .42, .52) + 26 * s(p, .56, .66), leap = p > .70, f = 150 + 26 * s(p, .36, .44) + 26 * s(p, .52, .58) + 24 * s(p, .66, .72); return { a: [x, 66, 0], b: out(p, leap ? [lerp(x, f - 4, s(p, .70, .84)), 64, 15 + arc(p, .70, .84, 40) - 15 * s(p, .78, .84)] : p < .2 ? [lerp(-30, x, s(p, 0, .2)), 66, 15 + arc(p, 0, .2, 34)] : [x, 66, 15]), f: [f, 66, arc(p, .84, .94, 16)], hit: [[f - 18, 66, bump(p, .37)], [f - 18, 66, bump(p, .53)], [f, 66, bump(p, .85)]], over: 1 }; },
    binary(p) { const a = p * TAU * 3.4, c = lerp(60, 196, s(p, .2, .82)), R = 25, up = s(p, .14, .26), f = 150 + 60 * s(p, .40, .74) + 40 * s(p, .76, .86); return { a: [c + cos(a) * R * up, 62 + sin(a) * R * up, 0], b: out(p, p < .2 ? inn(p, c - cos(a) * R, 62 - sin(a) * R * up) : [c - cos(a) * R, 62 - sin(a) * R, 0]), f: [f, 62 + 6 * sin(p * 40) * bump(p, .6, .2), 0], hit: [[f - 20, 62, bump(p, .44)], [f - 20, 62, bump(p, .57)], [f - 20, 62, bump(p, .70)], [f - 20, 62, bump(p, .78)]] }; },
    guard(p) { const k = p * 3 % 1, n = floor(p * 3), a = (n - 1) * .75, x = 112, D = 36, d = D + 42 + 74 * abs(cos((k + .5) * PI)); return { a: [x, 62, 0], b: out(p, p < .16 ? inn(p, x + D, 62, .16) : [x + cos(a) * D, 62 + sin(a) * D, 0], .92), f: [x + cos(a) * min(d, 160), 62 + sin(a) * min(d, 160) * .6, 0], hit: [[x + cos(a) * (D + 18), 62 + sin(a) * (D + 18) * .8, bump(k, .5, .16) * (p > .14 ? 1 : 0)]] }; },
    rally(p) { const T = [.26, .40, .54, .68], L = 110, Rr = 190; let x = 150; const seg = [[.26, .40, L, Rr], [.40, .54, Rr, L], [.54, .68, L, Rr], [.68, .84, Rr, 60]]; x = lerp(150, L, s(p, .18, .26)); for (const [a, b, u, v] of seg) if (p >= a) x = lerp(u, v, s(p, a, b)); return { a: [62 + 24 * max(bump(p, .26), bump(p, .54)), 62, 0], b: out(p, p < .2 ? inn(p, 240, 62) : [240 - 24 * max(bump(p, .40), bump(p, .68)), 62, 0]), f: [x, 62, arc(p, .68, .84, 26)], hit: T.map((t, i) => [i % 2 ? 210 : 92, 62, bump(p, t)]) }; },
    quake(p) { const f = [150, 62, arc(p, .56, .68, 16) + arc(p, .68, .86, 34)]; return { a: [lerp(70, 112, s(p, .24, .54)), 62, arc(p, .24, .56, 62)], b: out(p, p < .2 ? inn(p, 46, 62) : [lerp(46, 190, s(p, .24, .66)), 62, arc(p, .24, .68, 74)]), f, ring: [[112, 62, clamp01((p - .56) / .2)], [190, 62, clamp01((p - .68) / .2)]], hit: [[112, 62, bump(p, .57)], [190, 62, bump(p, .69)]] }; },
    vortex(p) { const a = s(p, .2, .72) * 2.6, k = s(p, .2, .36), w = p * TAU * 4.2, go = s(p, .72, .88); return { a: [150 - cos(a) * 82, 62 - sin(a) * 40, 0], b: out(p, p < .2 ? inn(p, 232, 62) : [150 + cos(a) * 82, 62 + sin(a) * 40, 0]), f: [lerp(150 + cos(w) * 15 * k, 262, go), lerp(62 + sin(w) * 11 * k, 96, go), arc(p, .72, .9, 26)], swirl: k * (1 - go) }; },
    sweep(p) { const x = lerp(52, 214, s(p, .24, .74)), f = max(140, p > .74 ? 226 + 44 * s(p, .74, .88) : x + 12); return { a: [x, 26, 0], b: out(p, p < .2 ? [lerp(-30, 52, s(p, 0, .2)), 98, arc(p, 0, .2, 34)] : [x, 98, 0]), f: [f, 62, arc(p, .74, .9, 26)], line: s(p, .2, .26) * (p < .76 ? 1 : 0), bend: x > 128 ? 1 : 0, hit: [[142, 62, bump(p, .54)], [224, 62, bump(p, .75)]] }; },
    cannon(p) { const q = s(p, .18, .56), a = -PI * .5 + q * q * TAU * 2.25, go = clamp01((p - .56) / .11), R = 42, e = [84 + cos(-PI * .5 + TAU * 2.25) * R, 62 + sin(-PI * .5 + TAU * 2.25) * R * .8]; return { a: [84 - 14 * bump(p, .60, .1), 62, 0], b: out(p, p < .18 ? inn(p, 84, 62 - R * .8, .18) : go ? [lerp(e[0], 218, go) - 40 * s(p, .68, .84), lerp(e[1], 62, go), arc(p, .68, .86, 34)] : [84 + cos(a) * R, 62 + sin(a) * R * .8, 0]), f: [240 + 38 * s(p, .67, .80), 62, arc(p, .67, .84, 22)], orbit: go ? 0 : q, hit: [[222, 62, bump(p, .68)]] }; },
    decoy(p) { const dive = s(p, .22, .32), rise = s(p, .52, .60), hit = s(p, .62, .70); return { a: rise ? [lerp(262, 214, hit), 62, 0, rise] : [84, 62, 0, 1 - dive], b: out(p, p < .22 ? inn(p, 84, 62, .22) : [lerp(84, 128, s(p, .32, .5)), 62, 0]), f: [176 - 34 * s(p, .70, .82), 62, arc(p, .70, .86, 20)], hole: [[84, 62, bump(p, .27, .12)], [262, 62, bump(p, .55, .12)]], hit: [[196, 62, bump(p, .71)]] }; },
    vault(p) { const J = [[.2, .34, 84, 206], [.34, .46, 206, 84], [.46, .60, 84, 206], [.60, .72, 206, 84], [.72, .86, 84, 206]]; let b = p < .2 ? [lerp(-30, 84, s(p, 0, .2)), 62, 16 + arc(p, 0, .2, 34)] : null; if (!b) for (const [u, v, x, y] of J) if (p >= u) b = [lerp(x, y, clamp01((p - u) / (v - u))), 62, 16 + arc(p, u, v, x < y ? 52 : 34)]; return { a: [84, 66, 0], b: out(p, b), f: [212 + 4 * bump(p, .34) + 6 * bump(p, .6), 66, 0], hit: [[210, 62, bump(p, .34)], [210, 62, bump(p, .60)], [210, 62, bump(p, .86)]], over: 1 }; }
  };
  const shows = new Set(); let ticking = false, lastTick = 0;
  function play(cv, d, a, b) { if (!askedAtlas) { askedAtlas = true; atlas.src = TP.SRC; atlas.onload = () => { for (const o of shows) o.still = 0; }; } for (const o of shows) if (o.cv === cv || !o.cv.isConnected) shows.delete(o); shows.add({ cv, d, a, b, t0: performance.now(), still: 0 }); if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  function tick(ts) {
    if (!shows.size) { ticking = false; return; } requestAnimationFrame(tick); if (ts - lastTick < 30 || document.hidden) return; lastTick = ts;
    for (const o of [...shows]) { if (!o.cv.isConnected) { shows.delete(o); continue; } const r = o.cv.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || running) continue; if (calm.matches && o.still) continue; o.still = atlas.complete && atlas.naturalWidth ? 1 : 0; try { demo(o, calm.matches ? .46 : (performance.now() - o.t0) / 3300 % 1, r); } catch (e) { console.error(e); shows.delete(o); } }
  }
  function demo({ cv, d, a, b }, p, r) {
    const dpr = min(2.5, devicePixelRatio || 1), w = floor(r.width * dpr), h = floor(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'), k = min(w / 300, h / 124), t = performance.now() / 1000, C = css(d), D = DEMO[d.kind](p), S0 = 50; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, (w - 300 * k) / 2, (h - 124 * k) / 2); g.lineCap = 'round';
    for (const [x, y, q] of D.ring || []) if (q > 0 && q < 1) { g.strokeStyle = C; g.globalAlpha = 1 - q; g.lineWidth = 4 * (1 - q) + 1; g.beginPath(); g.ellipse(x, y, 14 + 62 * q, 10 + 40 * q, 0, 0, TAU); g.stroke(); } for (const [x, y, q] of D.hole || []) if (q > 0) { g.globalAlpha = 1; g.fillStyle = '#02020a'; g.strokeStyle = C; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 4, 24 * q, 18 * q, 0, 0, TAU); g.fill(); g.stroke(); }
    if (D.swirl) for (const [x, y, R] of [[D.a[0], D.a[1], 36], [D.b[0], D.b[1], 36], [150, 62, 34]]) for (let i = 0; i < 3; i++) { g.globalAlpha = .55 * D.swirl; g.strokeStyle = i % 2 ? '#fff' : C; g.lineWidth = 2.2; g.beginPath(); for (let j = 0; j <= 10; j++) { const q = j / 10, u = t * 6 + i / 3 * TAU - q * 2.4, m = R * (.3 + .7 * q); g[j ? 'lineTo' : 'moveTo'](x + cos(u) * m, y + sin(u) * m * .8); } g.stroke(); }
    if (D.orbit) { g.globalAlpha = .25 + .55 * D.orbit; g.strokeStyle = C; g.lineWidth = 1.6; for (const R of [36, 48]) { g.beginPath(); g.ellipse(D.a[0], 62, R, R * .8, 0, 0, TAU); g.stroke(); } }
    const line = () => { if (!D.line) return; g.globalAlpha = D.line; for (const [lw, c] of [[7, C], [2.4, '#fff']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(D.a[0], D.a[1]); if (D.bend) g.quadraticCurveTo(D.f[0] - 26, 62, D.b[0], D.b[1]); else g.lineTo(D.b[0], D.b[1]); g.stroke(); } g.globalAlpha = 1; };
    const top = (key, P, foe, spin) => { const [x, y, hh = 0, sz = 1, al = 1] = P; if (sz < .03 || al < .02) return; const z = sz * (1 + hh / 150), yy = y - hh * .72; g.globalAlpha = .42 * al; g.fillStyle = '#01030a'; g.beginPath(); g.ellipse(x + hh * .22, y + 7 + hh * .1, S0 * .42 * sz, S0 * .30 * sz, 0, 0, TAU); g.fill(); g.globalAlpha = al; g.save(); g.translate(x, yy); g.scale(z, z);
      if (foe) { g.rotate(-t * 9); g.fillStyle = '#39435c'; g.strokeStyle = '#ff7896'; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 12; i++) { const u = i / 12 * TAU, m = i % 2 ? 14 : 18.5; g[i ? 'lineTo' : 'moveTo'](cos(u) * m, sin(u) * m); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff7896'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); }
      else { const i = TP.keys.indexOf(key); if (atlas.complete && atlas.naturalWidth && i >= 0) { const u = atlas.naturalWidth / TP.COLS; g.rotate(t * 8 * spin); g.imageSmoothingQuality = 'high'; g.drawImage(atlas, i % TP.COLS * u, floor(i / TP.COLS) * u, u, u, -S0 / 2 - 4, -S0 / 2 - 4, S0 + 8, S0 + 8); } else { g.fillStyle = metaPresets[key]?.primary || C; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); } } g.restore(); g.globalAlpha = 1; };
    line(); const L = [[0, () => top(a, D.a, 0, metaPresets[a]?.spin === 'L' ? -1 : 1), D.a], [0, () => top('', D.f, 1), D.f], [1, () => top(b, D.b, 0, metaPresets[b]?.spin === 'L' ? -1 : 1), D.b]]; L.sort((x, y) => (x[2][2] || 0) - (y[2][2] || 0)); for (const o of L) o[1]();
    g.globalCompositeOperation = 'lighter'; for (const [x, y, q] of D.hit || []) if (q > .02) { g.globalAlpha = q; const G = g.createRadialGradient(x, y, 0, x, y, 30); G.addColorStop(0, '#ffffff'); G.addColorStop(.35, C); G.addColorStop(1, C + '00'); g.fillStyle = G; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const u = i / 7 * TAU + x, m = 12 + 20 * (1 - q); g.beginPath(); g.moveTo(x + cos(u) * m, y + sin(u) * m); g.lineTo(x + cos(u) * (m + 11 * q), y + sin(u) * (m + 11 * q)); g.stroke(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  /* ======================================== 羈絆圖鑑 ======================================== */
  let B = null, held = '';
  function book(id, from) {
    if (B) return; const [a, b] = keysOf(id), now = giant(a) ? null : BD.of(a, b), kinds = Object.keys(BD.KINDS); B = { id, from, f: 'all', d: null, now }; const mine = [...new Set([a, b])].filter(k => k !== 'custom' && !giant(k));
    const el = B.el = document.createElement('div'); el.className = 'tp-sheet'; el.innerHTML = `<div class="tp-box" role="dialog" aria-modal="true" aria-label="羈絆圖鑑"><div class="tp-head"><h2>羈絆圖鑑</h2><small>${BD.LIST.length} 組・兩顆相同也算</small><button type="button" class="tp-close" aria-label="關閉">✕</button></div><div class="bk-show" aria-live="polite"></div><div class="tp-chips"><button type="button" data-f="all">全部</button>${mine.map(k => `<button type="button" data-f="k:${k}">${esc(nameOf(k))}</button>`).join('')}${kinds.map(k => `<button type="button" data-f="${k}">${BD.KINDS[k].name}</button>`).join('')}</div><div class="tp-grid bk-grid"></div></div>`;
    document.body.appendChild(el); held = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; el.addEventListener('click', onBook); fill(); showBond(now && now !== BD.TWIN ? now : BD.LIST[0]); q('.tp-close', el).focus();
  }
  const listed = f => BD.LIST.filter(d => f === 'all' || (f.startsWith('k:') ? d.a === f.slice(2) || d.b === f.slice(2) : d.kind === f));
  function fill() { q('.bk-grid', B.el).innerHTML = listed(B.f).map(d => `<button type="button" class="bk-card" data-id="${d.id}" style="--b:${css(d)}" aria-pressed="${B.d === d}"><em>${BD.KINDS[d.kind].name}</em><span aria-hidden="true"><i class="tp-pic" style="${pic(d.a)}"></i><i class="tp-pic" style="${pic(d.b)}"></i></span><b>${esc(d.name)}</b><small>${esc(nameOf(d.a))}＋${esc(nameOf(d.b))}</small></button>`).join(''); for (const c of qa('.tp-chips button', B.el)) c.setAttribute('aria-pressed', String(c.dataset.f === B.f)); }
  function showBond(d) { B.d = d; const box = q('.bk-show', B.el); box.style.setProperty('--b', css(d)); const cur = B.now === d; box.innerHTML = `<canvas aria-hidden="true"></canvas><b>${esc(d.name)}</b><p>${esc(BD.KINDS[d.kind].name)}：${esc(d.text)}</p><button type="button" class="bk-take" ${locked(B.id) || cur ? 'disabled' : ''}>${cur ? '現在的隊伍' : '用這一組'}</button>`; play(q('canvas', box), d, d.a, d.b); for (const c of qa('.bk-card', B.el)) c.setAttribute('aria-pressed', String(c.dataset.id === d.id)); }
  function onBook(e) {
    if (e.target === B.el || e.target.closest('.tp-close')) return shut(); const f = e.target.closest('.tp-chips button'); if (f) { B.f = f.dataset.f; fill(); q('.bk-grid', B.el).scrollTop = 0; const L = listed(B.f); if (L.length && !L.includes(B.d)) showBond(L[0]); return; }
    const c = e.target.closest('.bk-card'); if (c) return showBond(BD.LIST.find(d => d.id === c.dataset.id)); if (e.target.closest('.bk-take')) { const { id, d } = B, [a, b] = keysOf(id); shut(); b === d.a || a === d.b ? set(id, d.b, d.a) : set(id, d.a, d.b); }
  }
  function shut() { if (!B) return; const { el, from, id } = B; B = null; el.remove(); document.documentElement.style.overflow = held; (from?.isConnected ? from : q(`#${id} .tm-book`))?.focus?.({ preventScroll: true }); }
  document.addEventListener('keydown', e => { if (!B) return; if (e.key === 'Escape') { e.preventDefault(); shut(); } else if (e.key === 'Tab') { const L = qa('button:not([disabled])', B.el), i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0]?.focus(); } } }, true);
  window.addEventListener('arena-battle-begin', shut);

  /* ======================================== the button in battle ======================================== */
  const hud = document.createElement('div'); hud.className = 'bd-hud'; hud.innerHTML = ['b', 'r'].map((k, i) => `<button type="button" class="bd-btn ${k}" data-side="${i}"><u></u><i class="tp-pic" aria-hidden="true"></i><span><small></small><b></b></span></button>`).join(''); q('.arena-shell')?.insertAdjacentElement('afterend', hud);
  const sides = qa('.bd-btn', hud).map((el, i) => ({ i, el, was: {}, sent: 0 })), put = (o, k, v, fn) => { if (o.was[k] !== v) { o.was[k] = v; fn(v); } };
  const mineToo = i => { const r = window.ArenaOnline?.role?.() || 'off'; return r === 'off' ? !(window.ArenaCPU?.active && i === 1) : r === 'host' ? i === 0 : r === 'guest' ? i === 1 : false; };
  function side(o) {
    const v = BD.view(o.i), L = RS.lineups[o.i] || [], n = RS.active[o.i] || 0, bench = v ? v.partner : L[1 - n], mine = mineToo(o.i), key = bench?.preset || L[0]?.preset || '', sent = performance.now() - o.sent < 1400;
    const state = !v ? (L.length < 2 || n ? 'dim' : '') : v.spent && !v.run ? 'has dim' : v.run ? 'has run' : v.ready ? 'has ready' + (mine && !v.armed && !sent ? ' mine' : '') : 'has', full = v?.run ? 1 : v && !v.spent ? v.gauge : 0;
    const small = !v ? (L.length < 2 ? '一顆佔兩棒' : n ? '第 1 棒已倒下' : '第 2 棒等待上場') : v.run ? '合體中' : v.spent ? '羈絆已用完' : v.ready ? (v.armed || sent ? '抓準時機…' : mine ? '點我發動！' : '羈絆就緒') : v.old ? '羈絆・最後一次' : `搭檔 ${bench?.name || ''}`, main = v ? v.bond.name : bench?.name || L[0]?.name || '';
    put(o, 'key', key, k => { q('.tp-pic', o.el).style.cssText = pic(k); }); put(o, 'cls', `bd-btn ${o.i ? 'r' : 'b'} ${state}`, c => { o.el.className = c; }); put(o, 'b', v ? css(v.bond) : '#7f8db0', c => o.el.style.setProperty('--b', c)); put(o, 'q', floor(full * 50), k => { q('u', o.el).style.transform = `scaleX(${k / 50})`; }); put(o, 's', small, x => { q('small', o.el).textContent = x; }); put(o, 'm', main, x => { q('span b', o.el).textContent = x; }); put(o, 'd', !state.includes('mine'), x => { o.el.setAttribute('aria-disabled', String(x)); o.el.tabIndex = x ? -1 : 0; });
  }
  function fire(o) { const v = BD.view(o.i); if (!running || paused || !v?.ready || v.armed || !mineToo(o.i) || performance.now() - o.sent < 1400) return; const A = window.ArenaOnline; if (A?.role?.() && A.role() !== 'off') { o.sent = performance.now(); A.bond?.(); } else BD.press(o.i); try { navigator.vibrate?.(14); } catch (_) { } window.ArenaSound?.play?.('tap', { gain: .5 }); side(o); }
  hud.addEventListener('click', e => { const b = e.target.closest('.bd-btn'); if (b) fire(sides[+b.dataset.side]); }); for (const n of ['pointerdown', 'dblclick']) hud.addEventListener(n, e => e.stopPropagation());
  let last = 0; const prev = drawScene; drawScene = function () { prev(); const n = performance.now(); if (n - last < 80) return; last = n; const on = !!RS.enabled && !!RS.lineups[0]?.length && document.body.classList.contains('phase-battle'); if (hud.classList.contains('on') !== on) { hud.classList.toggle('on', on); document.body.classList.toggle('bd-on', on); } if (on) try { sides.forEach(side); } catch (e) { console.error(e); } };

  window.ArenaTeam = { keys: keysOf, set, random, swap, book, tips, DEMO, get bookOpen() { return !!B; } };
  safe('p1'); safe('p2'); document.documentElement.dataset.teamUi = 'v14';
})();
