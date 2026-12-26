/* Parts menu V13 — take a top to pieces and put other parts on it (rules in parts-v13.js, models in parts-forge-v13.js).
   Under 看圖選陀螺 there is a button that opens the workbench. 拆解: the top floats apart, a tap on a piece or on its name chooses
   which one to change, and the new part flies in and snaps into place. 試打: the real physics in a small bowl of its own, against
   a grey practice top; what a part does is written where it happens. Below: all parts with pictures, and what changes against
   the top's own ones, partly measured by letting it run alone.
   What is chosen is kept for every top. Online it goes along with one's own top; the other side sees it when the battle starts. */
(() => {
  const P = window.ArenaParts; if (!P) return;
  const { min, max, sin, cos, abs, exp, PI, hypot, floor, ceil, round } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = k => (k = clamp(k, 0, 1)) * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const q = (s, r = document) => r.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const SRC = 'parts-atlas-v13.webp?v=2', COLS = 6, ROWS = 6, ORDER = P.SLOTS.flatMap(s => Object.keys(P.SLOT[s].of).map(k => s + ':' + k)), TONE = window.ArenaPartForge?.TONE || {}, GREY = '#9fb0cc', toneOf = (slot, id) => TONE[slot]?.[id] || GREY;
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), coarse = matchMedia('(pointer:coarse)').matches, A3 = () => window.Arena3D, solid = () => { const A = A3(); return !!(A && window.ArenaPartForge && A.boot() && !A.state.lost); };
  const still = fn => { const A = A3(), off = A?.state.off; if (A) A.state.off = false; try { return fn(); } finally { if (A) A.state.off = off; } };       // where battles are drawn flat, a few still models are cheap enough all the same
  const sound = (n, o) => { try { window.ArenaSound?.play?.(n, { hit: true, ...o }); } catch (_) { } };

  const css = document.createElement('style'); css.textContent = `
.pt-pic{display:block;aspect-ratio:1;background-repeat:no-repeat;background-position:center;background-size:contain}
.pt-open{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0 2px;padding:8px 14px 8px 8px;min-height:54px;border-radius:14px;border:1px solid #ffb86b55;background:linear-gradient(120deg,#ffb02e22,#ff5a4a1f);color:#f4f7ff;font:inherit;font-size:15px;font-weight:800;letter-spacing:.02em;text-transform:none;text-align:left;cursor:pointer}
.pt-open:active{transform:scale(.99)}.pt-open[disabled]{opacity:.45;cursor:default}
.pt-open>span{display:flex;flex:none;height:40px}.pt-open .pt-pic{flex:none;width:40px;margin-right:-8px;filter:drop-shadow(0 2px 4px #000a)}.pt-open .pt-pic:last-child{margin-right:0}
.pt-open>b{flex:1 1 auto;min-width:0;line-height:1.25}.pt-open>b small{display:-webkit-box;overflow:hidden;font-size:12px;font-weight:700;line-height:1.35;color:#b9c6de;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.pt-open>em{flex:none;font-style:normal;font-size:12px;font-weight:900;padding:4px 9px;border-radius:99px;background:#ffb02e;color:#2b1500;white-space:nowrap}
.pt-mini{display:flex;align-items:center;gap:5px;margin:7px 0 0;padding:4px 10px 4px 4px;min-height:36px;border-radius:10px;border:1px solid #ffb86b55;background:#ffb02e1c;color:#f4f7ff;font:inherit;font-size:12.5px;font-weight:800;letter-spacing:0;text-transform:none;cursor:pointer}
.pt-mini .pt-pic{width:26px;margin-right:-6px}.pt-mini .pt-pic:last-of-type{margin-right:2px}
.v .pt-d{margin-left:6px;font-style:normal;font-size:.82em;font-weight:900;color:#7dffc0}.v .pt-d[data-d=down]{color:#ff9aa8}
.pt-box{width:min(1060px,100%);height:min(94vh,94dvh);max-height:none}
.pt-box .tp-head{padding:12px 14px 8px 16px}.pt-box .tp-head small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pt-body{flex:1;display:flex;flex-direction:column;min-height:0}
.pt-stage{position:relative;flex:none;height:clamp(196px,33vh,310px);height:clamp(196px,33dvh,310px);margin:0 12px;border-radius:18px;border:1px solid #ffffff14;background:radial-gradient(circle at 36% 46%,#2a4568,#101a30 58%,#0a1122);overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.pt-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.pt-view{position:absolute;right:8px;top:8px;display:flex;padding:3px;border-radius:12px;background:#050a16cc;border:1px solid #ffffff1c}
.pt-view button{min-height:34px;padding:0 13px;border:0;border-radius:9px;background:none;color:#b9c6de;font:inherit;font-size:13px;font-weight:800;letter-spacing:0;cursor:pointer}.pt-view button[aria-pressed=true]{background:#5fd4ff;color:#04121c}
.pt-tag{position:absolute;right:8px;top:0;display:flex;flex-direction:column;justify-content:center;width:112px;min-height:44px;padding:4px 10px;border-radius:12px;border:1px solid #ffffff22;border-left:4px solid var(--c);background:#070d1bd9;color:#f2f6ff;font:inherit;letter-spacing:0;text-align:left;text-transform:none;cursor:pointer;transform:translateY(-50%)}
.pt-tag small{font-size:11px;line-height:1.25;color:#9fb0cc}.pt-tag b{overflow:hidden;font-size:14px;font-weight:900;line-height:1.3;text-overflow:ellipsis;white-space:nowrap}.pt-tag[aria-pressed=true]{border-color:var(--c);box-shadow:0 0 16px color-mix(in srgb,var(--c) 45%,transparent)}.pt-stage.spar .pt-tag{display:none}
.pt-side{flex:1;min-height:0;padding:10px 14px 16px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.pt-now{min-height:66px;margin:0 2px 10px}.pt-now b{font-size:17px;font-weight:900;color:#fff}.pt-now b::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:var(--c);vertical-align:1px}.pt-now i{display:inline-block;margin:0 0 0 7px;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--c) 26%,#0d1424);color:#fff;font-size:11.5px;font-style:normal;font-weight:800;vertical-align:2px}.pt-now p{margin:4px 0 0;font-size:14px;line-height:1.55;color:#cbd7ec}
.pt-tabs{display:flex;gap:7px;margin-bottom:9px}.pt-tabs button{flex:1 1 0;min-width:0;min-height:42px;padding:4px 8px;border-radius:12px;border:1px solid #ffffff1c;background:#ffffff0a;color:#c5d2ea;font:inherit;font-size:14px;font-weight:900;letter-spacing:0;cursor:pointer}.pt-tabs em{display:inline-block;margin-left:5px;min-width:18px;padding:0 5px;box-sizing:border-box;border-radius:99px;background:#ffb02e;color:#2b1500;font-size:11.5px;font-style:normal;font-weight:900;line-height:18px;vertical-align:1px}.pt-tabs button[aria-selected=true]{border-color:transparent;background:#5fd4ff;color:#04121c}
.pt-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px}
.pt-card{position:relative;min-width:0;min-height:0;padding:2px 3px 7px;border-radius:14px;border:1px solid #ffffff17;background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--c) 32%,transparent),transparent 66%),#ffffff08;color:#f2f6ff;font:inherit;letter-spacing:0;text-align:center;text-transform:none;cursor:pointer}
.pt-card:active{transform:scale(.97)}.pt-card .pt-pic{width:100%;max-width:92px;margin:0 auto -9px;filter:drop-shadow(0 3px 5px #0009)}.pt-card b{display:block;overflow:hidden;font-size:13.5px;font-weight:900;line-height:1.3;text-overflow:ellipsis;white-space:nowrap}
.pt-card small{display:block;overflow:hidden;font-size:11px;font-weight:700;line-height:1.35;color:#a9b9d6;text-overflow:clip;white-space:nowrap}.pt-card em{position:absolute;left:5px;top:5px;padding:1px 6px;border-radius:99px;background:#ffb02e;color:#2b1500;font-size:11px;font-style:normal;font-weight:900;line-height:1.45}
.pt-card[aria-pressed=true]{border-color:var(--c);box-shadow:inset 0 0 0 1px var(--c),0 0 14px color-mix(in srgb,var(--c) 34%,transparent)}.pt-card[aria-pressed=true]::after{content:"✓";position:absolute;right:5px;top:5px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--c);color:#06101c;font-size:12px;font-weight:900}
.pt-diff{margin-top:14px;padding:11px 12px 12px;border-radius:15px;border:1px solid #ffffff14;background:#ffffff07}.pt-diff h3{margin:0 0 8px;font-size:13.5px;font-weight:900;color:#e8f0ff;letter-spacing:0}
.pt-diff dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;margin:0}.pt-diff dl>div{display:grid;grid-template-columns:auto 1fr;align-items:baseline;min-width:0}.pt-diff dt{font-size:12.5px;color:#9fb0cc;white-space:nowrap}.pt-diff dd{margin:0;text-align:right;font-size:13px;font-weight:800;color:#f2f6ff;white-space:nowrap}.pt-diff dd s{color:#8494b0;font-weight:600;text-decoration:none}.pt-diff dd em{font-style:normal}.pt-diff .up em{color:#7dffc0}.pt-diff .down em{color:#ff9aa8}
.pt-bar{position:relative;grid-column:1/-1;height:6px;margin-top:4px;border-radius:9px;background:#ffffff14;overflow:hidden}.pt-bar i{position:absolute;inset:0 auto 0 0;border-radius:9px;background:#5fd4ff}.pt-bar u{position:absolute;top:0;bottom:0;background:#7dffc0}.down .pt-bar u{background:repeating-linear-gradient(90deg,#ff9aa8 0 3px,transparent 3px 5px)}
.pt-foot{display:flex;flex:none;gap:9px;padding:10px 14px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #ffffff14}.pt-foot button{flex:1 1 0;min-height:48px;padding:0 10px;border-radius:14px;border:1px solid #ffffff22;background:#ffffff10;color:#eef3ff;font:inherit;font-size:14.5px;font-weight:900;letter-spacing:0;white-space:nowrap;cursor:pointer}.pt-foot button[disabled]{opacity:.4;cursor:default}.pt-foot .pt-done{flex:1.5 1 0;border-color:transparent;background:linear-gradient(100deg,#ffc35a,#ff6a4a);color:#250a00}
.pt-box button:focus-visible,.pt-open:focus-visible,.pt-mini:focus-visible{outline:3px solid #ffd277;outline-offset:2px}
@media(min-width:760px),(orientation:landscape) and (max-height:520px){.pt-body{flex-direction:row}.pt-stage{flex:1 1 44%;height:auto;margin:0 0 14px 16px}.pt-side{flex:1 1 56%;padding:4px 18px 16px}.pt-tag{right:12px}}
@media(min-width:760px){.pt-box{height:min(740px,88vh)}.pt-cards{grid-template-columns:repeat(auto-fill,minmax(94px,1fr));gap:9px}.pt-card b{font-size:14.5px}.pt-card small{font-size:12px}.pt-now p{font-size:15px}.pt-tag{width:132px;min-height:50px}.pt-tag b{font-size:15.5px}.pt-tag small{font-size:12px}}
@media(orientation:landscape) and (max-height:520px){.pt-box{height:100dvh;border-radius:0}.pt-box .tp-head{padding:6px 14px}.pt-foot{padding:7px 14px}.pt-foot button{min-height:42px}.pt-stage{margin:0 0 8px max(12px,env(safe-area-inset-left,0px))}}`; document.head.appendChild(css);

  /* ---------- pictures ---------- */
  const PLAIN = { ring: "<ellipse cx='50' cy='50' rx='41' ry='24' stroke-dasharray='8 6'/><ellipse cx='50' cy='50' rx='21' ry='12' stroke-dasharray='5 5'/>", lock: "<ellipse cx='50' cy='44' rx='30' ry='15'/><path d='M20 44v10c0 8 13 15 30 15s30-7 30-15V44M12 52l8-3M88 52l-8-3M50 78v-9'/>", tip: "<ellipse cx='50' cy='32' rx='33' ry='12'/><path d='M27 40l6 22 17 20 17-20 6-22'/>" };
  const own = new Map();
  function ownPicture(slot, c) {
    const key = slot === 'ring' ? 'ring' : [slot, c.combo, c.shape === 'wooden', c.primary, c.secondary, c.metal].join('|'); let u = own.get(key); if (u) return u;
    if (slot !== 'ring' && solid()) try { still(() => {
      const S = 184, j = window.ArenaPartForge.job(slot, '', c, { size: S, inc: slot === 'tip' ? 1.9 : 1.04, angle: slot === 'tip' ? .5 : .85, half: slot === 'tip' ? .335 : .54 }); if (!j || !A3().draw([j])) return;
      const cv = document.createElement('canvas'); cv.width = cv.height = S; cv.getContext('2d').drawImage(A3().canvas, j.tx, j.ty, S, S, 0, 0, S, S); u = `url(${cv.toDataURL('image/png')})`;
    }); } catch (e) { console.error(e); }
    if (!u) return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none' stroke='#93a3bf' stroke-width='3.4' stroke-linecap='round'>${PLAIN[slot]}</svg>`)}")`.replace(/'/g, '%27');
    if (own.size > 60) own.clear(); own.set(key, u); return u;
  }
  const picture = (slot, id, c) => { const i = ORDER.indexOf(slot + ':' + id); return i < 0 ? `background-image:${ownPicture(slot, c || {}).replace(/"/g, '&quot;')}` : `background-image:url(${SRC});background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${(i % COLS) / (COLS - 1) * 100}% ${floor(i / COLS) / (ROWS - 1) * 100}%`; };
  const open4 = c => P.SLOTS.filter(s => P.may(c, s)), trio = (c, code) => { const k = P.read(code) || {}; return open4(c).map(s => `<i class="pt-pic" style="${picture(s, k[s] || '', c)}"></i>`).join(''); };
  const words = code => { const k = P.read(code); return k ? P.SLOTS.filter(s => k[s]).map(s => P.SLOT[s].of[k[s]].name).join('・') : ''; };
  const conf = (id, key) => cfg[id]?.preset === key ? cfg[id] : metaPresets[key] ? { ...metaPresets[key], preset: key } : null;

  /* ---------- the buttons that lead here ---------- */
  const LOT = '2'; let known = false, tried = new Set(); try { known = localStorage.getItem('spinarena.partsSeen') === LOT; tried = new Set(JSON.parse(localStorage.getItem('spinarena.partsTried') || '[]')); } catch (_) { }      // the second lot of parts: 「新」 until it has been looked at
  const fresh = (slot, id) => !!P.SLOT[slot].of[id]?.fresh && !tried.has(id); function touch(id) { if (tried.has(id)) return; tried.add(id); try { localStorage.setItem('spinarena.partsTried', JSON.stringify([...tried])); } catch (_) { } }
  function button(id) {
    const host = q('#' + id), tp = q('.tp-open', host), c = cfg[id]; if (!tp || !c) return; let b = q('.pt-open', host); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'pt-open'; b.setAttribute('aria-haspopup', 'dialog'); tp.insertAdjacentElement('afterend', b); }
    const L = open4(c), code = P.now(id), w = words(code); b.disabled = tp.disabled || !L.length; b.innerHTML = `<span aria-hidden="true">${trio(c, code)}</span><b>換零件<small>${esc(!L.length ? '一體成形，沒有零件可以換' : w || (L.length === 1 ? '木陀螺只能換軸尖' : '配重環・棘輪・軸尖'))}</small></b>${!known && L.length ? '<em>新零件</em>' : ''}`; marks(id); title(host, c, code);
  }
  // the line that says what the top is put together from: 鯊魚鱗・3-48 齒輪軸＋重鋼環
  function title(host, c, code) { const el = q('.combo-box strong', host), k = P.read(code); if (!el) return; const s = P.fit({ ...c, pt: code }).combo || '', num = s.match(/\d+\s*-\s*\d+/)?.[0] || ''; el.textContent = `${c.name}・${k?.tip ? `${num} ${P.TIP[k.tip].name}`.trim() : s}${k?.ring ? '＋' + P.RING[k.ring].name : ''}`; }
  // for the cards of a team of two (team-ui-v14.js)
  const mini = (id, key) => { const c = conf(id, key); return c && open4(c).length ? `<button type="button" class="pt-mini" data-key="${esc(key)}" aria-haspopup="dialog" ${q(`#${id} .tp-open`)?.disabled ? 'disabled' : ''}>${trio(c, P.now(id, key))}換零件</button>` : ''; };
  // beside the sliders: what the parts add to the blades' own numbers
  function marks(id) { const c = cfg[id], f = P.fit(c); for (const s of ['a', 'd', 's', 'w', 'b']) { const v = q('#' + id + s); if (!v) continue; q('.pt-d', v)?.remove(); const d = f === c ? 0 : f[s] - (+c[s] || 0); if (d) { const m = document.createElement('em'); m.className = 'pt-d'; m.dataset.d = d > 0 ? 'up' : 'down'; m.textContent = `${d > 0 ? '+' : '−'}${abs(d)}`; v.appendChild(m); } } }
  const safe = id => { try { button(id); } catch (e) { console.error(e); } }, prevPanel = renderPanel; renderPanel = function (id) { prevPanel(id); safe(id); };
  for (const id of ['p1', 'p2']) q('#' + id)?.addEventListener('input', e => { if (e.target.dataset?.k) setTimeout(() => safe(id), 0); });
  setInterval(() => { for (const id of ['p1', 'p2']) { const b = q(`#${id} .pt-open`), t = q(`#${id} .tp-open`); if (b && t && open4(cfg[id]).length && b.disabled !== t.disabled) b.disabled = t.disabled; for (const m of document.querySelectorAll(`#${id} .pt-mini`)) if (t && m.disabled !== t.disabled) m.disabled = t.disabled; } }, 700);

  /* ======================================== the workbench ======================================== */
  let S = null, held = '';
  const kit = () => P.read(S.code) || { ring: '', lock: '', tip: '' }, STOCK = { ring: ['不加環', '維持這顆陀螺原本的外圈和重量。'], lock: ['原廠棘輪', '這顆陀螺本來的棘輪，高度和咬合力都照原本的設計。'], tip: ['原廠軸尖', '照這顆陀螺原本的方式跑動。'] };
  const info = (slot, id) => id ? P.SLOT[slot].of[id] : { name: STOCK[slot][0], text: STOCK[slot][1], tags: [] };
  function open(id, key, from) {
    if (S || running) return; const c = conf(id, key), slots = open4(c); if (!c || !slots.length) return;
    S = { id, key, from, slots, slot: slots[0], code: P.now(id, key), view: 'parts', t0: performance.now(), last: 0, a: .5, v: .5, swap: {}, y: {}, drag: null }; if (!known) { known = true; try { localStorage.setItem('spinarena.partsSeen', LOT); } catch (_) { } }
    const el = S.el = document.createElement('div'); el.className = 'tp-sheet pt-sheet'; el.innerHTML = `<div class="tp-box pt-box" role="dialog" aria-modal="true" aria-label="換零件"><div class="tp-head"><h2>換零件</h2><small>${esc(c.name)}</small><button type="button" class="tp-close" aria-label="關閉">✕</button></div>
<div class="pt-body"><div class="pt-stage"><canvas aria-hidden="true"></canvas><div class="pt-view"><button type="button" data-v="parts">拆解</button><button type="button" data-v="spar">試打</button></div>${slots.map(s => `<button type="button" class="pt-tag" data-slot="${s}"></button>`).join('')}</div>
<div class="pt-side"><div class="pt-now" aria-live="polite"></div>${slots.length > 1 ? `<div class="pt-tabs" role="tablist">${slots.map(s => `<button type="button" role="tab" data-slot="${s}">${P.SLOT[s].name}</button>`).join('')}</div>` : ''}<div class="pt-cards"></div><div class="pt-diff"></div></div></div>
<div class="pt-foot"><button type="button" class="pt-reset">全部還原</button><button type="button" class="pt-dice">隨機搭配</button><button type="button" class="pt-done">完成</button></div></div>`;
    document.body.appendChild(el); S.cv = q('canvas', el); S.stage = q('.pt-stage', el); S.img = S.img || Object.assign(new Image(), { src: SRC }); held = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; view('parts'); fill(true); q('.pt-done', el).focus({ preventScroll: true }); requestAnimationFrame(tick);
  }
  function close(now = false) {
    if (!S || (S.closing && !now)) return; if (!now && !calm.matches && S.view === 'parts') { S.closing = performance.now(); return; }
    const { el, from, id, key } = S; S = null; el.remove(); document.documentElement.style.overflow = held; (from?.isConnected ? from : [...document.querySelectorAll(`#${id} .pt-mini`)].find(b => b.dataset.key === key) || q(`#${id} .pt-open`))?.focus?.({ preventScroll: true });
  }
  function view(v) { S.view = v; S.stage.classList.toggle('spar', v === 'spar'); for (const b of S.el.querySelectorAll('.pt-view button')) b.setAttribute('aria-pressed', String(b.dataset.v === v)); S.spar = null; S.t0 = min(S.t0, performance.now() - (v === 'parts' && S.shown ? 99999 : 0)); }
  const shelf = slot => { const L = Object.keys(P.SLOT[slot].of), n = id => P.SLOT[slot].of[id].fresh ? 0 : 1; return L.sort((a, b) => n(a) - n(b)); };      // the latest parts lie on top
  function counts() { for (const b of S.el.querySelectorAll('.pt-tabs button')) { const n = shelf(b.dataset.slot).filter(id => fresh(b.dataset.slot, id)).length, h = P.SLOT[b.dataset.slot].name + (n ? `<em>${n}</em>` : ''); if (b._h !== h) { b._h = h; b.innerHTML = h; b.setAttribute('aria-label', P.SLOT[b.dataset.slot].name + (n ? `，${n} 個新零件` : '')); } } }
  function fill(cards) {
    const c = conf(S.id, S.key), k = kit(), id = k[S.slot] || '', n = info(S.slot, id); if (!c) return close(true);
    const now = q('.pt-now', S.el); now.style.setProperty('--c', toneOf(S.slot, id)); now.innerHTML = `<b>${esc(n.name)}</b>${n.tags.map(t => `<i>${esc(t)}</i>`).join('')}<p>${esc(n.text)}</p>`;
    for (const b of S.el.querySelectorAll('.pt-tabs button')) b.setAttribute('aria-selected', String(b.dataset.slot === S.slot));
    for (const b of S.el.querySelectorAll('.pt-tag')) { const s = b.dataset.slot; b.setAttribute('aria-pressed', String(s === S.slot)); b.style.setProperty('--c', toneOf(s, k[s])); b.innerHTML = `<small>${P.SLOT[s].name}</small><b>${esc(info(s, k[s]).name)}</b>`; }
    const box = q('.pt-cards', S.el); if (cards) box.innerHTML = ['', ...shelf(S.slot)].map(x => `<button type="button" class="pt-card" data-id="${x}" style="--c:${toneOf(S.slot, x)}"><span class="pt-pic" style="${picture(S.slot, x, c)}"></span><b>${esc(info(S.slot, x).name)}</b><small>${esc(info(S.slot, x).tags[0] || '照原本的設計')}</small>${fresh(S.slot, x) ? '<em>新</em>' : ''}</button>`).join('');
    for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.id === id)); q('.pt-reset', S.el).disabled = !P.read(S.code); counts(); diff();
  }
  function choose(slot) { if (!S.slots.includes(slot)) return; const same = S.slot === slot; S.slot = slot; fill(!same); if (!same) { q('.pt-side', S.el).scrollTop = 0; sound('pttick', { gain: .35 }); } }
  function put(parts) {
    const k = kit(); if (S.view === 'parts' && solid()) for (const s of S.slots) if (parts[s]) still(() => window.ArenaPartForge.model(s, parts[s])); const t = performance.now(); let n = 0;      // the model is made first, so the part flies in without a hitch
     for (const s of S.slots) if (s in parts && (k[s] || '') !== parts[s]) { S.swap[s] = { was: k[s] || '', t: t + n++ * 110 }; k[s] = parts[s]; } if (!n) return;
    S.code = P.change(S.id, S.key, P.code(k)); sound('ptslide', { gain: .4 }); if (S.view === 'spar' || calm.matches) { S.swap = {}; sound('ptsnap', { gain: .6, delay: .05 }); } S.spar = null; fill(false); tell();
  }
  function dice() { const k = kit(), o = {}; for (const s of S.slots) if (S.slots.length === 1 || Math.random() < .88) { const L = Object.keys(P.SLOT[s].of).filter(x => x !== k[s]); o[s] = L[floor(Math.random() * L.length)]; } return Object.keys(o).length ? o : { tip: k.tip === 'gear' ? 'flat' : 'gear' }; }
  /* everybody who wants to know: the panel's picture and numbers, and the room if there is one */
  function tell() { const { id, key } = S; safe(id); for (const b of document.querySelectorAll(`#${id} .pt-mini`)) { const c = conf(id, b.dataset.key); if (c) b.innerHTML = trio(c, P.now(id, b.dataset.key)) + '換零件'; } const b = q(`#${id} .pt-open`); for (const n of ['input', 'change']) b?.dispatchEvent(new Event(n, { bubbles: true })); }

  document.addEventListener('click', e => {
    const b = e.target.closest?.('.pt-open,.pt-mini'); if (b && !S) { const id = b.closest('#p1,#p2')?.id; if (id && !b.disabled) { e.preventDefault(); open(id, b.dataset.key || cfg[id].preset, b); } return; } if (!S || S.closing) return; const t = e.target;
    if (t === S.el || t.closest('.tp-close,.pt-done')) return close(); const slot = t.closest('.pt-tag,.pt-tabs button'); if (slot) return choose(slot.dataset.slot); const v = t.closest('.pt-view button'); if (v) return view(v.dataset.v);
    const card = t.closest('.pt-card'); if (card) { touch(card.dataset.id); q('em', card)?.remove(); counts(); return put({ [S.slot]: card.dataset.id }); } if (t.closest('.pt-reset')) return put({ ring: '', lock: '', tip: '' }); if (t.closest('.pt-dice')) return put(dice());
  });
  window.addEventListener('keydown', e => { if (!S) return; if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...S.el.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent), i = L.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0]?.focus(); } } e.stopPropagation(); }, true);
  window.addEventListener('arena-battle-begin', () => close(true));
  // a finger on the picture turns the top; a tap on a piece chooses it
  document.addEventListener('pointerdown', e => { if (S && e.target === S.cv && S.view === 'parts') { S.drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), v: 0 }; } });
  document.addEventListener('pointermove', e => { const d = S?.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, n = performance.now(); S.a += dx * .013; d.v = lerp(d.v, dx * 13 / max(1, n - d.t), .4); d.x = e.clientX; d.t = n; });
  const drop = e => { const d = S?.drag; if (!d || d.id !== e.pointerId) return; S.drag = null; S.v = clamp(d.v, -14, 14); if (e.type === 'pointerup' && hypot(e.clientX - d.x0, e.clientY - d.y0) < 9) { const y = e.clientY - S.cv.getBoundingClientRect().top, hit = S.slots.map(s => [abs((S.y[s] ?? 1e9) - y), s]).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < 46) choose(hit[1]); } }; document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);

  function tick(ts) {
    if (!S) return; requestAnimationFrame(tick); if (document.hidden || ts - S.last < (coarse ? 30 : 15)) return; const dt = clamp((ts - S.last) / 1000, 0, .05); S.last = ts;
    if (S.closing && performance.now() - S.closing > 430) { sound('ptlock', { gain: .8, echo: .3 }); return close(true); }
    const cv = S.cv, w = cv.clientWidth, h = cv.clientHeight; if (w && h) { const d = min(2.25, devicePixelRatio || 1), W2 = round(w * d), H2 = round(h * d); if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); try { still(() => S.view === 'spar' ? bout(g, w, h, d, dt) : pieces(g, w, h, d, dt)); } catch (e) { if (!S.failed) { S.failed = true; console.error(e); } } }
    measuring();
  }

  /* ---------- 拆解: the top in pieces ---------- */
  const flat = (g, c, x, y, r, a) => { const M = window.ArenaModels; try { (M.flat || M.render)(g, { c, x, y, r, angle: a, energy: 100, omega: 0, omega0: 50, tilt: .02, precession: 0, index: 0, ixHitFlash: 0 }, { preview: true }); } catch (_) { } };       // without 3D graphics
  const ORDERED = ['tip', 'lock', 'ring', 'blade'], INC = { blade: .96, ring: 1.02, lock: 1.10, tip: 1.80 }, GAP = { blade: 1.04, ring: .16, lock: -.50, tip: -1.16 }, MAG = { ring: 1, lock: 1.26, tip: 1.55, blade: 1 }, MID = { blade: .42, ring: .24, lock: .26, tip: .095 };
  function pieces(g, w, h, d, dt) {
    const F = window.ArenaPartForge, now = performance.now(), c = conf(S.id, S.key), k = kit(), three = solid(); if (!c) return; S.shown = true; if (!S.drag) { S.v += ((c.spin === 'L' ? -1 : 1) * .5 - S.v) * (1 - exp(-dt * 1.6)); S.a += S.v * dt; }
    const e = calm.matches ? 1 : S.closing ? 1 - smooth((now - S.closing) / 330) : smooth((now - S.t0 - 90) / 560), U = min(h / 3.62, w * (w > 380 ? .27 : .235)), cx = min(w * .37, w - 150 - U * 1.05), cy = h * .548, up = F?.rise(k.lock) || 0, wide = F?.wide?.(c) || 1, P2 = [];
    const place = (p, inc) => cy - ((MID[p] - .36 + (p === 'blade' || p === 'ring' ? up * (1 - e) : 0)) * sin(inc) + GAP[p] * e) * U, tile = half => clamp(ceil(half * 2 * U * d / 8) * 8, 64, 720);
    for (const p of ORDERED) {
      const inc = lerp(.86, INC[p], e), y = place(p, inc); if (p !== 'blade') S.y[p] = y;
      if (p === 'blade') { const m = three && window.ArenaForge.modelFor({ c: S.blade || (S.blade = { ...c, pt: '', ptOnly: 'blade' }) }, true), half = m?.half || 1.42; if (m) P2.push({ p, x: 0, y, a: 1, half, j: window.ArenaForge.jobOf({ c: S.blade, angle: S.a, precession: 0 }, { size: tile(half), inc, half, fine: true, time: now / 1000, chip: S.a, fx: {} }) }); else P2.push({ p, x: 0, y, a: 1 }); continue; }
      const s = S.swap[p], age = s ? (now - s.t) / 1000 : 9, on = S.slot === p && !S.closing ? .34 + .16 * sin(now / 260) : 0; if (s && age > .24 && !s.said) { s.said = 1; sound('ptsnap', { gain: .7, rate: p === 'ring' ? .82 : p === 'lock' ? 1 : 1.2 }); } if (s && age > .8) delete S.swap[p];
      const add = (id, x, dy, a, lit) => { if (a <= .02 || (p === 'ring' && !id)) return; const half = F ? F.VIEW[p].half : 1, zoom = (p === 'ring' ? wide : 1) * lerp(1, MAG[p], e), j = three ? F.job(p, id, c, { size: tile(half * zoom), inc, angle: S.a, free: S.a * .22, half, lit, demo: calm.matches ? undefined : (now - S.t0) / 1000 }) : null; P2.push({ p, id, x, y: y + dy, a, half: half * zoom, j }); };
      if (s && age < .22) add(s.was, -1.9 * U * age * age / .0484, 0, 1 - age / .22, 0); const q0 = out(age / .20), q1 = clamp((age - .16) / .08, 0, 1); add(k[p] || '', (1 - q0) * 2.1 * U, -(1 - q1 * q1) * .26 * U, clamp(age / .10, 0, 1), on + (age > .24 ? max(0, .8 - age) * 1.6 : 0));
      if (p === 'ring' && !k.ring && e > .4 && S.slots.includes('ring')) P2.push({ p, ghost: 1, y, x: 0, a: (e - .4) / .6 * clamp(age * 4, 0, 1), inc });
    }
    // the axle they all sit on, and a light under the piece that is being changed
    g.save(); g.globalAlpha = e * .5; g.strokeStyle = '#8fb4e6'; g.lineWidth = 1.4; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(cx, S.y.tip ?? cy); g.lineTo(cx, place('blade', INC.blade)); g.stroke(); g.restore();
    const col = toneOf(S.slot, k[S.slot]), sy = S.y[S.slot]; if (sy && e > .3 && !S.closing) { const r = U * (S.slot === 'ring' ? 1.5 : S.slot === 'lock' ? 1.1 : .9), gl = g.createRadialGradient(0, 0, 0, 0, 0, r); gl.addColorStop(0, col + '66'); gl.addColorStop(1, col + '00'); g.save(); g.globalAlpha = (e - .3) / .7; g.translate(cx, sy); g.scale(1, .5); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
    const jobs = P2.filter(o => o.j).map(o => o.j), drawn = jobs.length && A3().draw(jobs); g.imageSmoothingQuality = 'high';
    for (const o of P2) {
      g.save(); g.globalAlpha = clamp(o.a, 0, 1);
      if (o.ghost) { g.translate(cx, o.y); g.strokeStyle = S.slot === 'ring' ? '#cfe2ff' : '#7f93b5'; g.lineWidth = 1.6; g.setLineDash([6, 6]); for (const r of [.93, .52]) { g.beginPath(); g.ellipse(0, 0, r * U, r * U * cos(o.inc), 0, 0, TAU); g.stroke(); } }
      else if (o.j && drawn) { const q2 = o.half * U; g.drawImage(A3().canvas, o.j.tx, o.j.ty, o.j.size, o.j.size, cx + o.x - q2, o.y - q2, q2 * 2, q2 * 2); }
      else if (o.p === 'blade') { g.translate(cx, o.y); g.scale(1, .62); flat(g, { ...c, pt: '' }, 0, 0, U * .92, S.a); }
      else if (!o.id) { const L = o.p === 'lock', a = (L ? .56 : .34) * U; g.translate(cx, o.y); g.strokeStyle = '#93a3bf'; g.fillStyle = '#1a2538'; g.lineWidth = 2; g.beginPath(); if (L) g.ellipse(0, a * .30, a, a * .46, 0, 0, TAU); else { g.moveTo(-a, 0); g.lineTo(-a * .35, a * 1.1); g.lineTo(a * .35, a * 1.1); g.lineTo(a, 0); } g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, 0, a, a * .46, 0, 0, TAU); g.fill(); g.stroke(); }
      else { const i = ORDER.indexOf(o.p + ':' + o.id), z = U * (o.p === 'ring' ? 2 : o.p === 'lock' ? 1.25 : .95); if (i >= 0 && S.img.complete && S.img.naturalWidth) { const T = S.img.naturalWidth / COLS; g.drawImage(S.img, (i % COLS) * T, floor(i / COLS) * T, T, T, cx + o.x - z / 2, o.y - z / 2, z, z); } }
      g.restore();
    }
    // names beside the pieces
    const tagW = w > 480 ? 132 : 112, x1 = w - (w > 480 ? 12 : 8) - tagW, H1 = w > 480 ? 53 : 47, at = {}; let low = h - H1 / 2 - 5; for (const s of ['tip', 'lock', 'ring']) if (S.y[s] !== undefined) { at[s] = min(low, max(50 + H1 / 2, S.y[s] + (s === 'ring' ? -6 : s === 'tip' ? 4 : 0))); low = at[s] - H1; }      // they never lie on top of each other
    for (const b of S.el.querySelectorAll('.pt-tag')) { const s = b.dataset.slot, y = at[s], o = String(e > .55 ? 1 : 0); if (b._y !== round(y)) { b._y = round(y); b.style.top = b._y + 'px'; } if (b.style.opacity !== o) b.style.opacity = o; const r = (s === 'ring' ? .98 * wide : s === 'lock' ? .66 : .48) * U; g.save(); g.globalAlpha = e * (S.slot === s ? 1 : .5); g.strokeStyle = toneOf(s, k[s]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx + r + 5, S.y[s]); g.lineTo(x1 - 16, S.y[s]); g.lineTo(x1, y); g.stroke(); g.restore(); }
  }

  /* ---------- 試打: the same physics as in the arena, on borrowed globals ----------
     Everything the fixed step reads or writes is put back before anybody else runs; nothing of it reaches a battle. */
  const DT = 1 / 120, NAMES = { skid: '抓地煞車', leap: '起跳', stomp: '重踏震開', steal: '搶到轉速', press: '從上壓制', scoop: '掀起對手', offset: '偏心重擊', roll: '攻擊滑開', bump: '吸收衝擊', saw: '鋸齒刮削', dash: '咬住軌道',
    tuck: '重錘收回', slosh: '液體推回轉速', plate: '護甲擋下', bare: '卸甲變輕', pull: '吸住對手', hook: '勾住甩開', lower: '降下底盤', unwind: '發條放開', valve: '洩壓自救', punch: '活塞反擊', eddy: '隔空減速', stick: '吸住地面', cling: '推不動', pop: '被拔起來', ignite: '點火猛衝', fine: '伸出細尖' }, BY = { skid: 'rubber', leap: 'spring', stomp: 'spring', steal: 'clutch', press: 'tall', scoop: 'low', offset: 'offset', roll: 'roller', bump: 'bumper', saw: 'saw', dash: 'gear', tuck: 'swing', slosh: 'fluid', plate: 'armor', bare: 'armor', pull: 'magnet', hook: 'hook', lower: 'jack', unwind: 'wind', valve: 'valve', punch: 'piston', eddy: 'eddy', stick: 'cup', cling: 'cup', pop: 'cup', ignite: 'flint', fine: 'shift' }, REST = { pull: 5, eddy: 5, slosh: 3, stick: 3 }, slotOf = id => P.SLOTS.find(n => P.SLOT[n].of[id]) || 'tip'; let runs = 1;
  function borrow(s, fn) {
    const keep = [tops, time, particles, waves, shake, flash], nat = Math.random, log = addLog, Q = window.ArenaFXQueue, n0 = Q?.length || 0, tellAll = Object.getOwnPropertyDescriptor(window, 'dispatchEvent');
    tops = s.tops; time = s.time; particles = []; waves = []; window.ArenaFXQueue = s.fx; addLog = () => { }; Math.random = () => (s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0) / 4294967296; window.dispatchEvent = () => true;
    try { return fn(); } finally { s.tops = tops; s.time = time;[tops, time, particles, waves, shake, flash] = keep; Math.random = nat; addLog = log; window.ArenaFXQueue = Q; if (Q && Q.length > n0) s.fx.push(...Q.splice(n0)); if (tellAll) Object.defineProperty(window, 'dispatchEvent', tellAll); else delete window.dispatchEvent; }
  }
  function launch(s, list) { borrow(s, () => { const keep = { ...launchSelections }; launchSelections.p1 = launchSelections.p2 = 'standard'; try { tops = list.map((c, i) => new Top(i, { ...c, launchPoint: 'standard' })); } finally { Object.assign(launchSelections, keep); } }); return s; }
  function step(s) { time += DT; const L = [...tops], w0 = L.map(t => t.omega); for (const t of L) t.update(DT, L.find(o => o !== t && !o.out && !o.burst && (o.index ? 1 : 0) !== (t.index ? 1 : 0)) || null); for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) collide(tops[i], tops[j]); L.forEach((t, i) => window.ArenaBalance?.settle(t, w0[i])); window.ArenaDanger?.step(DT, L, w0); particles.length = waves.length = 0; }
  const dummy = () => ({ ...metaPresets.custom, preset: 'custom', name: '練習陀螺', primary: '#8893a8', secondary: '#465066', accent: '#dfe6f2', metal: '#aab4c6', pt: '', ptOf: '' });
  function bout(g, w, h, d, dt) {
    let s = S.spar; if (!s) { s = S.spar = launch({ tops: [], time: 0, fx: [], seed: (runs++ * 2654435 + 91) >>> 0, trail: [], say: [], spark: [], acc: 0, end: 0 }, [{ ...conf(S.id, S.key), pt: S.code, ptOf: S.key }, dummy()]); s.me = s.tops[0]; }
    s.acc = min(.12, s.acc + dt); const n = floor(s.acc / DT); s.acc -= n * DT; if (n && !s.end) borrow(s, () => { for (let i = 0; i < n; i++) { step(s); if ((s.n = (s.n || 0) + 1) % 3 === 0) s.trail.push([s.me.x, s.me.y, s.me.wtH || 0]); } }); s.age = (s.age || 0) + dt;
    const me = s.me, R = (outerR + 13), z = min(w, h) / 2 / R, cx = w > h * 1.12 ? h / 2 + 6 : w / 2, cy = h / 2, X = x => cx + (x - W / 2) * z, Y = y => cy + (y - H / 2) * z, col = kit().tip ? toneOf('tip', kit().tip) : conf(S.id, S.key).primary;
    for (const e of s.fx.splice(0)) {
      if (e.type === 'hit') { const k = clamp((e.impact || 60) / 260, .2, 1.2); s.spark.push({ x: e.x, y: e.y, t: 0, k }); sound('metal', { gain: .08 + .20 * k, rate: 1.15, gap: .05 }); }
      const k = e.a !== me ? '' : e.type === 'parts' ? e.k : e.type === 'dash' && kit().tip === 'gear' ? 'dash' : '', word = NAMES[k]; if (k === 'punch') window.ArenaPartForge?.poke(me); if (word && !(s.last ||= {})[k] || word && s.age - s.last[k] > (REST[k] || 1.2)) { s.last[k] = s.age; s.say.push({ word, x: e.x ?? me.x, y: (e.y ?? me.y) - s.say.filter(o => o.t < .5).length * 34, t: 0, col: toneOf(slotOf(BY[k]), BY[k]) }); if (e.type === 'parts') sound('pttick', { gain: .25 }); }
    }
    if (!s.end) { if (s.trail.length > 170) s.trail.splice(0, s.trail.length - 170); if (s.tops.some(t => t.out || t.burst || abs(t.omega) < 5) || s.time > 26) s.end = s.age; } else if (s.age - s.end > 1.3) { S.spar = null; return; }
    // the bowl, once per size
    const key = w + 'x' + h + 'x' + d; if (S.bowlKey !== key) { S.bowlKey = key; const b = S.bowl = document.createElement('canvas'); b.width = round(w * d); b.height = round(h * d); const o = b.getContext('2d'); o.scale(d, d); const r1 = outerR * z, gr = o.createRadialGradient(cx - r1 * .2, cy - r1 * .25, r1 * .05, cx, cy, r1); gr.addColorStop(0, '#4d6a92'); gr.addColorStop(.62, '#253a5a'); gr.addColorStop(1, '#16233c'); o.fillStyle = '#0a1122'; o.beginPath(); o.arc(cx, cy, r1 + 6, 0, TAU); o.fill(); o.fillStyle = gr; o.beginPath(); o.arc(cx, cy, r1, 0, TAU); o.fill(); for (const [r, a, l] of [[outerR, .55, 2.5], [outerR * .845, .30, 3.5], [innerR, .22, 1.2], [innerR * .5, .10, 1]]) { o.strokeStyle = `rgba(190,215,255,${a})`; o.lineWidth = l; o.beginPath(); o.arc(cx, cy, r * z, 0, TAU); o.stroke(); } } g.drawImage(S.bowl, 0, 0, w, h);
    g.lineCap = 'round'; for (let i = 1; i < s.trail.length; i++) { const a = s.trail[i - 1], b = s.trail[i], u = i / s.trail.length; if (hypot(b[0] - a[0], b[1] - a[1]) > 90) continue; g.globalAlpha = u * (b[2] > 2 ? .40 : .85); g.strokeStyle = b[2] > 2 ? '#ffffff' : col; g.lineWidth = .8 + 2.4 * u; g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke(); } g.globalAlpha = 1;
    const big = clamp(2.05 - z, 1.25, 1.75), list = s.tops.filter(t => !t.out && !t.burst), jobs = []; if (solid()) for (const t of list) { const m = window.ArenaForge.modelFor(t, false), r = t.r * z * big; if (m) jobs.push([t, r, window.ArenaForge.jobOf(t, { size: clamp(ceil(r * 2 * m.half * d * 1.3 / 8) * 8, 48, 320), inc: .38, half: m.half, fine: false, span: clamp(t.omega * dt * .4, -1.2, 1.2), maxK: 4, lean: clamp((t.tilt || 0) * .8, 0, .42), time: s.time, fx: {} })]); }
    const ok = jobs.length && jobs.every(j => j[2]) && A3().draw(jobs.map(j => j[2]));
    for (const t of list) { const r = t.r * z * big, H0 = (t.wtH || 0) * z; if (t === me) { g.save(); g.globalAlpha = .75; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(X(t.x), Y(t.y), r * 1.32, 0, TAU); g.stroke(); g.restore(); } g.fillStyle = 'rgba(2,6,14,.45)'; g.beginPath(); g.ellipse(X(t.x) + H0 * .35 + 1, Y(t.y) + H0 * .5 + r * .22, r * 1.02, r * .92, 0, 0, TAU); g.fill(); const j = ok && jobs.find(o => o[0] === t); if (j) { const e = r * j[2].view.half * (1 + H0 / 140); g.drawImage(A3().canvas, j[2].tx, j[2].ty, j[2].size, j[2].size, X(t.x) - e, Y(t.y) - H0 * .55 - e, e * 2, e * 2); } else { g.save(); flat(g, t.c, X(t.x), Y(t.y) - H0 * .55, r, t.angle || 0); g.restore(); } }
    s.spark = s.spark.filter(o => (o.t += dt) < .24); for (const o of s.spark) { const u = o.t / .24; g.save(); g.translate(X(o.x), Y(o.y)); g.globalAlpha = 1 - u; g.strokeStyle = '#fff3c4'; g.lineWidth = 2.4 * (1 - u) + .6; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + o.x, r = (5 + 24 * o.k * out(u)); g.beginPath(); g.moveTo(cos(a) * r * .5, sin(a) * r * .5); g.lineTo(cos(a) * r, sin(a) * r); g.stroke(); } g.restore(); }
    s.say = s.say.filter(o => (o.t += dt) < 1.5); g.textAlign = 'center'; g.font = `900 ${w > 480 ? 17 : 14}px system-ui,sans-serif`; g.lineJoin = 'round'; for (const o of s.say) { if (o.t > 1.1) continue; const u = o.t / 1.1, x = clamp(X(o.x), 48, w - 48), y = clamp(Y(o.y) - 20 - 24 * out(u), 20, h - 8); g.globalAlpha = min(1, (1 - u) * 3); g.lineWidth = 4; g.strokeStyle = '#050a16'; g.strokeText(o.word, x, y); g.fillStyle = o.col; g.fillText(o.word, x, y); } g.globalAlpha = 1;
    const spin = clamp(abs(me.omega) / (me.omega0 || 50), 0, 1); g.textAlign = 'right'; g.font = '800 13px system-ui,sans-serif'; g.fillStyle = '#e8f0ff'; g.fillText(me.out ? '出界' : me.burst ? '爆裂' : `轉速 ${round(spin * 100)}%`, w - 11, h - 29); g.font = '700 12px system-ui,sans-serif'; g.fillStyle = '#8f9db6'; g.fillText('灰色：練習陀螺', w - 11, h - 12);
  }

  /* ---------- 和原廠比: the numbers, and what the top does when it runs alone ---------- */
  const known2 = new Map(), keyOf = code => [S.key, code, ...['a', 'd', 's', 'w', 'b'].map(k => conf(S.id, S.key)[k])].join('|'); let job = null;
  function measuring() {      // a few milliseconds of every picture
    if (!S) return; if (!job || job.dead) { const want = [P.NONE, S.code].map(c => [c, keyOf(c)]).find(([, k]) => !known2.has(k)); if (!want || performance.now() - (S.changed || 0) < 260) return; const s = launch({ tops: [], time: 0, fx: [], seed: 12345 }, [{ ...conf(S.id, S.key), pt: want[0], ptOf: S.key }]), t = s.tops[0]; t.ptN = 0; const v = hypot(t.vx, t.vy); t.vx = v * .62; t.vy = v * -.85 * (t.omega < 0 ? -1 : 1); job = { s, t, key: want[1], n: 0, dist: 0 }; }
    const t = job.t, t0 = performance.now(); borrow(job.s, () => { while (performance.now() - t0 < 4) for (let i = 0; i < 40; i++) { step(job.s); job.s.fx.length = 0; job.n++; if (job.n <= 3600) job.dist += hypot(t.vx, t.vy) * DT; if (job.n === 3600) { job.speed = job.dist / 30; job.rides = t.ctRides || 0; } if (abs(t.omega) < 3.8 || t.out || job.n > 120 * 170) { job.done = 1; return; } } });
    if (job.done) { if (known2.size > 200) known2.clear(); known2.set(job.key, { stop: job.n / 120, speed: job.speed ?? job.dist / max(1, job.n / 120), rides: job.rides ?? t.ctRides ?? 0 }); job = null; diff(); }
  }
  function diff() {
    const c = conf(S.id, S.key), f = P.fit({ ...c, pt: S.code }), box = q('.pt-diff', S.el), any = !!P.read(S.code), A = known2.get(keyOf(P.NONE)), B = known2.get(keyOf(S.code)); if (S.lastCode !== S.code) { S.lastCode = S.code; S.changed = performance.now(); if (job && job.key !== keyOf(P.NONE)) job = null; }
    const cell = (n, a, b, unit, bar, wait) => { const d = b - a, cls = !any || !d || abs(d) < (bar ? .5 : .05 * a) ? '' : d > 0 ? 'up' : 'down'; const lo = min(a, b, 100), hi = min(100, max(a, b)); return `<div class="${cls}"><dt>${n}</dt><dd>${wait ? '測試中…' : cls ? `<s>${a}</s> → <em>${b}</em>${unit}` : `${a}${unit}`}</dd>${bar ? `<span class="pt-bar"><i style="width:${lo}%"></i>${cls ? `<u style="left:${lo}%;width:${hi - lo}%"></u>` : ''}</span>` : ''}</div>`; };
    const N = { a: '攻擊', d: '防禦', s: '耐力', w: '重量', b: '爆裂抗性' }, w1 = !A || !B; box.innerHTML = `<h3>${any ? '和原廠比' : '原廠數值'}</h3><dl>${Object.keys(N).map(k => cell(N[k], round(+c[k] || 0), round(f[k] ?? c[k]), '', true)).join('')}${cell('單獨能轉', round(A?.stop || 0), round(B?.stop || 0), ' 秒', false, w1)}${cell('平均跑速', round(A?.speed || 0), round(B?.speed || 0), '', false, w1)}${cell('半分鐘上軌道', A?.rides || 0, B?.rides || 0, ' 次', false, w1)}</dl>`;
  }

  safe('p1'); safe('p2'); const later = window.requestIdleCallback || (f => setTimeout(f, 2500)); addEventListener('load', () => setTimeout(() => later(() => { new Image().src = SRC; }), 1800));
  window.ArenaPartsUI = { open, close, picture, mini, words, info, toneOf, borrow, get isOpen() { return !!S; }, get state() { return S; } };
})();
