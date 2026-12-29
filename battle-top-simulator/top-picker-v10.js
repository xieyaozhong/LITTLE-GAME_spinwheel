/* Top picker V10 — choose a top by its picture.
   Under the model of each panel there is a button that opens a sheet with every top: picture, name, type and what makes
   it special, with filters for the new ones and for each type. Tapping a card sets the ordinary 競技預設 list and lets it
   tell everybody, so rooms, relay teams and saved choices work exactly as with the list itself.
   The pictures are one file, tops-atlas-v10.webp: this game's own models, drawn once by ArenaTopPicker.atlas().
   A team of two (team-ui-v14.js) opens the same sheet for one of its places: open(null, from, {keys, value, title, note, mark(key), pick(key)});
   `mark` tells which tops have a bond with the partner: they come first and have a filter of their own.
   Interface only. */
(() => {
  const KEYS = ['bouncyPudding', 'grumpyPuffer', 'inkOctopus', 'moonRabbit', 'steamExpress', 'lionDance', 'festivalRockets', 'shadowNinja', 'starSaucer', 'springBoxer', 'polarMagnet', 'silkMatron', 'ricochetArmadillo', 'burrowDrill', 'amberScorpion', 'lotusBloom', 'thunderDrum', 'corsairHelm', 'moonGate', 'fortuneWheel', 'shark', 'wizard', 'aero', 'dran', 'cobalt', 'silver', 'meteor', 'phoenixT1', 'tyrannoT1', 'knightT1', 'whaleT1', 'golemT1', 'rodBreaker', 'woodenSage', 'twinNova', 'skyPouncer', 'mirageChameleon', 'enchantressSiren', 'bloodrageBerserker', 'omniObserver', 'taijiMysticWheel', 'sevenfoldSwordSovereign', 'chronoClockEmperor', 'worldpressColossus', 'custom'];
  const COLS = 7, ROWS = Math.ceil(KEYS.length / COLS), SRC = 'tops-atlas-v10.webp?v=4', TYPES = { attack: '攻擊型', defense: '防禦型', stamina: '持久型', balance: '平衡型' }, FILTERS = [['all', '全部'], ['new', '新登場'], ['attack', '攻擊'], ['defense', '防禦'], ['stamina', '持久'], ['balance', '平衡']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])), isNew = c => c?.tier === 'NEW', picture = key => { const i = KEYS.indexOf(key); return i < 0 ? '' : `background-image:url(${SRC});background-position:${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%`; };
  const css = document.createElement('style'); css.textContent = `
.tp-pic{display:block;aspect-ratio:1;background-size:${COLS * 100}% ${ROWS * 100}%;background-repeat:no-repeat}
.tp-open{display:flex;align-items:center;gap:10px;width:100%;margin:12px 0 2px;padding:8px 14px 8px 8px;min-height:54px;border-radius:14px;border:1px solid #6fd8ff55;background:linear-gradient(120deg,#5fd4ff24,#b06cff24);color:#f4f7ff;font:inherit;font-size:15px;font-weight:800;letter-spacing:.02em;text-transform:none;text-align:left;cursor:pointer}
.tp-open:active{transform:scale(.99)}.tp-open[disabled]{opacity:.45;cursor:default}
.tp-open>span{display:flex;flex-wrap:wrap;flex:0 1 104px;min-width:44px;height:40px;overflow:hidden}.tp-open .tp-pic{flex:none;width:40px;margin-right:-8px;filter:drop-shadow(0 2px 4px #000a)}
.tp-open>b{flex:1 0 auto;white-space:nowrap}.tp-open>em{flex:none;font-style:normal;font-size:12px;font-weight:900;padding:4px 9px;border-radius:99px;background:#7dffc0;color:#04251a;white-space:nowrap}
.tp-sheet{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:flex-end;justify-content:center;background:#02050dcc;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.tp-box{display:flex;flex-direction:column;width:min(980px,100%);max-height:min(92vh,92dvh);border-radius:22px 22px 0 0;border:1px solid #ffffff1f;border-bottom:0;background:linear-gradient(180deg,#131c30,#0a101f);box-shadow:0 -20px 60px #000a;color:#eef3ff;animation:tpUp .22s ease-out}
@keyframes tpUp{from{transform:translateY(40px);opacity:0}}
.tp-head{display:flex;align-items:center;gap:10px;padding:16px 16px 8px}.tp-head h2{margin:0;font-size:19px;font-weight:900}.tp-head small{color:#93a3bf;font-size:13px}
.tp-close{margin-left:auto;width:42px;height:42px;padding:0;border-radius:12px;border:1px solid #ffffff22;background:#ffffff10;color:#fff;font-size:20px;line-height:1;cursor:pointer}
.tp-chips{display:flex;flex:none;gap:7px;padding:4px 16px 12px;overflow-x:auto;scrollbar-width:none}.tp-chips::-webkit-scrollbar{display:none}
.tp-chips button{flex:none;min-height:36px;padding:0 14px;letter-spacing:0;border-radius:99px;border:1px solid #ffffff22;background:#ffffff0d;color:#c5d2ea;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.tp-chips button[aria-pressed=true]{border-color:transparent;background:#5fd4ff;color:#04121c}
.tp-grid{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:9px;padding:2px 14px calc(18px + env(safe-area-inset-bottom,0px));overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.tp-card{position:relative;display:block;min-width:0;min-height:0;letter-spacing:0;text-transform:none;padding:4px 6px 10px;border-radius:15px;border:1px solid #ffffff17;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--c) 34%,transparent),transparent 62%),#ffffff08;color:#f2f6ff;font:inherit;text-align:center;cursor:pointer}
.tp-card:active{transform:scale(.97)}.tp-card b{display:block;margin-top:-2px;font-size:14px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-card small{display:block;margin-top:3px;font-size:11.5px;line-height:1.35;color:#9fb0cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-card i.n{position:absolute;left:7px;top:7px;padding:2px 7px;border-radius:99px;background:#7dffc0;color:#04251a;font-size:10.5px;font-style:normal;font-weight:900}
.tp-card[aria-current=true]{border-color:#5fd4ff;box-shadow:inset 0 0 0 1px #5fd4ff}
.tp-card:focus-visible,.tp-chips button:focus-visible,.tp-close:focus-visible,.tp-open:focus-visible{outline:3px solid #ffd277;outline-offset:2px}
.tp-card[disabled]{opacity:.35;cursor:default}
.tp-card.bonded{border-color:color-mix(in srgb,var(--b) 62%,transparent);box-shadow:inset 0 -26px 26px -22px var(--b)}.tp-card.bonded small{color:var(--b);font-weight:900}
.tp-card i.l{position:absolute;right:6px;top:6px;display:flex;align-items:center;gap:3px;padding:2px 7px 2px 5px;border-radius:99px;background:var(--b);color:#0a0f1c;font-size:10.5px;font-style:normal;font-weight:900}.tp-card i.l::before{content:"";width:13px;height:8px;background:radial-gradient(circle at 4px 4px,transparent 2px,#0a0f1c 2.2px 3.8px,transparent 4px),radial-gradient(circle at 9px 4px,transparent 2px,#0a0f1c 2.2px 3.8px,transparent 4px)}
.tp-card i.l~i.n{top:30px}
@media(min-width:700px){.tp-sheet{align-items:center}.tp-box{max-height:86vh;border-radius:22px;border-bottom:1px solid #ffffff1f}.tp-grid{grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:11px;padding:4px 18px 20px}.tp-card b{font-size:15px}.tp-card small{font-size:12.5px}}
@media(prefers-reduced-motion:reduce){.tp-box{animation:none}}`; document.head.appendChild(css);

  let sheet = null, target = null, opener = null, filter = 'all', held = '';
  const special = c => { const M = window.ArenaMoves; return M?.TRAITS?.[c.shape]?.name || M?.M?.[M.setOf?.(c)?.big]?.name || c.combo || ''; };
  function cards() {
    const now = target?.value, bond = o => target.opts?.mark?.(o.value) || null; return [...(target?.options || [])].map(o => ({ o, c: metaPresets[o.value], b: bond(o) })).filter(({ o, c, b }) => c && !o.hidden && (filter === 'all' || filter === 'bond' && b || (filter === 'new' ? isNew(c) : c.type === filter && o.value !== 'custom'))).sort((a, b) => (!!b.b - !!a.b) || (isNew(b.c) - isNew(a.c)) || (KEYS.indexOf(a.o.value) - KEYS.indexOf(b.o.value)))
      .map(({ o, c, b }) => `<button type="button" class="tp-card${b ? ' bonded' : ''}" data-key="${esc(o.value)}" style="--c:${esc(c.primary)}${b ? `;--b:${esc(b.css)}` : ''}" ${o.disabled ? 'disabled' : ''} ${o.value === now ? 'aria-current="true"' : ''}>${b ? '<i class="l">羈絆</i>' : ''}${isNew(c) ? '<i class="n">新</i>' : ''}<span class="tp-pic" style="${picture(o.value)}"></span><b>${esc(c.name)}</b><small>${esc(b ? b.name : o.value === 'custom' ? '自由調整能力' : c.relayDoubleSlot ? '一顆佔兩棒' : `${TYPES[c.type] || ''}・${special(c)}`)}</small></button>`).join('');
  }
  function fill() { sheet.querySelector('.tp-grid').innerHTML = cards(); sheet.querySelectorAll('.tp-chips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filter))); }
  function open(select, from, opts) {
    if (opts) select = { options: opts.keys.map(value => ({ value })), value: opts.value, opts }; if (!select || select.disabled || sheet) return; target = select; opener = from; filter = 'all'; sheet = document.createElement('div'); sheet.className = 'tp-sheet';
    sheet.innerHTML = `<div class="tp-box" role="dialog" aria-modal="true" aria-label="${esc(opts?.title || '選陀螺')}"><div class="tp-head"><h2>${esc(opts?.title || '選陀螺')}</h2><small>${esc(opts?.note || `${select.options.length - 1} 顆`)}</small><button type="button" class="tp-close" aria-label="關閉">✕</button></div><div class="tp-chips">${(opts?.mark && opts.keys.some(k => opts.mark(k)) ? [FILTERS[0], ['bond', '有羈絆'], ...FILTERS.slice(1)] : FILTERS).map(([k, n]) => `<button type="button" data-f="${k}">${n}</button>`).join('')}</div><div class="tp-grid"></div></div>`;
    document.body.appendChild(sheet); held = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; fill(); const cur = sheet.querySelector('[aria-current]'); if (cur && !(opts?.mark && !cur.classList.contains('bonded'))) { cur.scrollIntoView({ block: 'center' }); cur.focus({ preventScroll: true }); } else sheet.querySelector('.tp-close').focus();
  }
  function close() { if (!sheet) return; sheet.remove(); sheet = null; document.documentElement.style.overflow = held; const id = opener?.closest('#p1,#p2')?.id; (opener?.isConnected ? opener : id && document.querySelector(`#${id} .tp-open`))?.focus?.({ preventScroll: true }); opener = target = null; }
  function choose(key) { const s = target; if (s?.opts) { close(); return void s.opts.pick(key); } const id = s?.closest('#p1,#p2')?.id; close(); if (!s || s.disabled) return; s.value = key; s.dispatchEvent(new Event('change', { bubbles: true })); if (id) document.querySelector(`#${id} .tp-open`)?.focus?.({ preventScroll: true }); }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.tp-open'); if (b) { e.preventDefault(); return open(b.closest('#p1,#p2')?.querySelector('select[data-k=preset]'), b); } if (!sheet) return;
    if (e.target === sheet || e.target.closest('.tp-close')) return close(); const f = e.target.closest('.tp-chips button'); if (f) { filter = f.dataset.f; fill(); sheet.querySelector('.tp-grid').scrollTop = 0; return; } const c = e.target.closest('.tp-card'); if (c && !c.disabled) choose(c.dataset.key);
  });
  document.addEventListener('keydown', e => { if (!sheet) return; if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...sheet.querySelectorAll('button:not([disabled])')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0]?.focus(); } } }, true);
  // a battle that starts (the other player pressed the button) puts the sheet away
  window.addEventListener('arena-battle-begin', close);

  /* the button in each panel */
  function button(id) {
    const host = document.querySelector('#' + id), sel = host?.querySelector('select[data-k=preset]'), row = sel?.closest('.row'); if (!row) return; let b = host.querySelector('.tp-open'); const list = [...sel.options].filter(o => metaPresets[o.value] && o.value !== 'custom'), fresh = list.filter(o => isNew(metaPresets[o.value])).length;
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'tp-open'; b.setAttribute('aria-haspopup', 'dialog'); row.insertAdjacentElement('beforebegin', b); } b.disabled = sel.disabled; const off = id === 'p2' ? 5 : 0, show = KEYS.slice(off, off + 3); b.innerHTML = `<span aria-hidden="true">${show.map(k => `<i class="tp-pic" style="${picture(k)}"></i>`).join('')}</span><b>看圖選陀螺</b>${fresh ? `<em>新 ${fresh} 顆</em>` : ''}`;
  }
  const safe = id => { try { button(id); } catch (e) { console.error(e); } }, prev = renderPanel; renderPanel = function (id) { prev(id); safe(id); }; safe('p1'); safe('p2');
  const sync = () => { for (const id of ['p1', 'p2']) { const b = document.querySelector(`#${id} .tp-open`), s = document.querySelector(`#${id} select[data-k=preset]`); if (b && s && b.disabled !== s.disabled) b.disabled = s.disabled; } }; setInterval(sync, 700);

  /* the picture file, drawn by the game itself (only used when the models change) */
  async function atlas(size = 176) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = COLS * size; cv.height = ROWS * size; for (const [i, k] of KEYS.entries()) { const c = { ...metaPresets[k], preset: k }, r = window.ArenaForge.tile({ c, angle: .35, precession: 0, energy: 100 }, { size: size * 2, inc: .62, fine: true, time: 1.3, chip: .2, state: { c, energy: 100 } }); if (r) { g.imageSmoothingQuality = 'high'; g.drawImage(r.canvas, r.sx, r.sy, r.s, r.s, (i % COLS) * size, Math.floor(i / COLS) * size, size, size); } await new Promise(q => setTimeout(q, 0)); } return cv;
  }
  const later = window.requestIdleCallback || (f => setTimeout(f, 2500)); addEventListener('load', () => setTimeout(() => later(() => { new Image().src = SRC; }), 1500));           // there for the first tap, and for playing offline
  window.ArenaTopPicker = { open, close, atlas, picture, special, TYPES, SRC, COLS, ROWS, keys: KEYS, get isOpen() { return !!sheet; } };
})();
