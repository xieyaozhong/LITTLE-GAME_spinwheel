/* Own mark V17 — in a match (a person over the net or the computer) one always sees which top is one's own:
     at the start the light closes in on it and both tops carry a name; a second top that comes in gets the same welcome;
     after that a small flag 「你」 stays over it, a ring in the colour of the side lies under it, its edges shine a little more;
     the plates, the speeds, the score and the results say 「你」 and 「對手」 instead of blue and red.
   Two players on one device and spectators see the arena as before. Picture only: nothing here touches the battle. */
(() => {
  const root = document.documentElement; if (root.dataset.ownMark) return; root.dataset.ownMark = 'v17';
  const { sin, cos, min, max, hypot, PI, atan2 } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const CSS = ['#35c4ff', '#ff4f78'], INK = ['#032338', '#3a0312'], calm = matchMedia('(prefers-reduced-motion: reduce)'), q = s => document.querySelector(s);
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0), alive = t => !!t && !t.out && !t.burst;
  /* 0 = the blue side is mine, 1 = the red one, -1 = nobody's in particular */
  const side = () => { const r = window.ArenaOnline?.role?.() || 'off'; return r === 'host' ? 0 : r === 'guest' ? 1 : r === 'off' && window.ArenaCPU?.active ? 0 : -1; };
  let me = -1; const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const Q = () => window.ArenaModels, high = t => Q()?.heightOf?.(t) || 0, rise = t => Q()?.riseAt ? Q().riseAt(t, high(t)) : high(t) * .6;
  const hidden = t => !!(t.phaseInvisible || t.skyJumpGhost || t.mvGhost && (t.mvSink || 0) > .5);

  /* ---------------------------------------- who has just come in, or is suddenly somewhere else ---------------------------------------- */
  const known = new WeakMap(); let shown = [];                                 // shown: tops that carry their long name for a while
  function watch(ms) {
    if (!running) { shown = []; return; }
    for (const t of tops) { let k = known.get(t); if (!k) { known.set(t, k = { at: ms, x: t.x, y: t.y, pulse: -1e9, first: !t.splitPart || t.splitPart !== 'β', nth: t.relayOrder || 0 }); k.pulse = k.first ? ms + (time < .4 ? 260 : 60) : ms; } if (hypot(t.x - k.x, t.y - k.y) > 105 && ms - k.pulse > 900) k.pulse = ms; k.x = t.x; k.y = t.y; }
  }
  const LONG = 2700, CLOSE = 950;

  /* ---------------------------------------- under it ---------------------------------------- */
  function floorRing(ms) {
    for (const t of tops) {
      if (teamOf(t) !== me || !alive(t) || hidden(t) || t.dgRim > 0) continue; const c = CSS[me], h = clamp(1 - high(t) / 190, .35, 1), R = t.r * 1.40, a = (calm.matches ? 0 : ms / 1000 * .9), beat = calm.matches ? 0 : .5 + .5 * sin(ms / 260);
      const g = ctx.createRadialGradient(t.x, t.y, t.r * .8, t.x, t.y, R * 1.28); g.addColorStop(0, rgba(c, 0)); g.addColorStop(.62, rgba(c, .34 * h)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, R * 1.28, 0, TAU); ctx.fill();
      ctx.lineCap = 'butt'; ctx.strokeStyle = `rgba(2,6,16,${.55 * h})`; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.arc(t.x, t.y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgba(c, (.82 + .18 * beat) * h); ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(t.x, t.y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${.9 * h})`; ctx.lineWidth = 3.2;
      for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; ctx.beginPath(); ctx.arc(t.x, t.y, R, b, b + .34); ctx.stroke(); }
    }
  }
  const V5 = window.ArenaSkillFx5; if (V5?.floor) { const f0 = V5.floor; V5.floor = function () { f0.apply(this, arguments); if (me < 0 || !tops.length) return; try { ctx.save(); floorRing(performance.now()); ctx.restore(); } catch (e) { console.error(e); } }; }

  /* ---------------------------------------- over it, in the picture on the screen ---------------------------------------- */
  const FONT = 'system-ui,"Noto Sans TC",sans-serif', round = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  function flag(t, text, c, ink, k, size, al, soft) {                          // a little plate with a point that shows on the top; k = arena units for one pixel of the screen
    const cam = window.ArenaCamera, up = rise(t), [x0, y0, z] = cam ? cam.toScreen(t.x, t.y - up) : [t.x, t.y - up, 1], r = t.r * z * (Q()?.scaleAt ? Q().scaleAt(t, high(t)) : 1), fs = size * k; ctx.font = `900 ${fs}px ${FONT}`; const w = ctx.measureText(text).width + fs * 1.05, h = fs * 1.55, tip = fs * .5, bob = calm.matches ? 0 : sin(performance.now() / 240) * 1.8 * k;
    let y = y0 - r * 1.12 - tip - h - 5 * k + bob, down = 1; if (y < 4 * k || y < 92 * k && x0 > W - 96 * k) { y = y0 + r * 1.12 + tip + 6 * k - bob; down = -1; } const x = clamp(x0, w / 2 + 5 * k, W - w / 2 - 5 * k); y = clamp(y, 4 * k, H - h - 4 * k); const px = clamp(x0, x - w / 2 + tip * 1.4, x + w / 2 - tip * 1.4), yb = down > 0 ? y + h : y;
    ctx.save(); ctx.globalAlpha *= al; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 7 * k; round(x - w / 2, y, w, h, h * .42); ctx.fillStyle = c; ctx.fill(); ctx.beginPath(); ctx.moveTo(px - tip * .95, yb - down * 1); ctx.lineTo(px, yb + down * tip * 1.15); ctx.lineTo(px + tip * .95, yb - down * 1); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    if (!soft) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.7 * k; ctx.beginPath(); const x1 = x - w / 2, x2 = x + w / 2, R = h * .42, yt = down > 0 ? y : y + h, s = down; ctx.moveTo(px - tip * .95, yb); ctx.lineTo(x1 + R, yb); ctx.arcTo(x1, yb, x1, yb - s * R, R); ctx.lineTo(x1, yt + s * R); ctx.arcTo(x1, yt, x1 + R, yt, R); ctx.lineTo(x2 - R, yt); ctx.arcTo(x2, yt, x2, yt + s * R, R); ctx.lineTo(x2, yb - s * R); ctx.arcTo(x2, yb, x2 - R, yb, R); ctx.lineTo(px + tip * .95, yb); ctx.lineTo(px, yb + s * tip * 1.15); ctx.closePath(); ctx.stroke(); }
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + h * .54); ctx.restore();
  }
  // the light closes in: what is not mine goes darker, rings run together on my top
  function closeIn(t, age, k) {
    const p = clamp(age / CLOSE, 0, 1), cam = window.ArenaCamera, [x, y, z] = cam ? cam.toScreen(t.x, t.y - rise(t)) : [t.x, t.y, 1], r = t.r * z, c = CSS[me], first = time < 2.2; ctx.save();
    if (first && !calm.matches) { const o = .52 * smooth(age / 160) * (1 - smooth((age - CLOSE * .75) / (CLOSE * .7))); if (o > .01) { const g = ctx.createRadialGradient(x, y, r * 1.7, x, y, r * 1.7 + W * .42); g.addColorStop(0, 'rgba(1,3,10,0)'); g.addColorStop(1, `rgba(1,3,10,${o})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
    if (p < 1) for (let i = 0; i < 2; i++) { const u = clamp(p * 1.25 - i * .25, 0, 1), e = 1 - Math.pow(1 - u, 3); if (u <= 0 || u >= 1) continue; const R = lerp(r * (first ? 6 : 3.6), r * 1.4, e); ctx.strokeStyle = i ? `rgba(255,255,255,${.95 * smooth(u * 4)})` : rgba(c, smooth(u * 4)); ctx.lineWidth = lerp(2, 5, e) * k; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); if (!i) for (let j = 0; j < 4; j++) { const a = j * PI / 2 + PI / 4, m = R + 9 * k, w = 8 * k; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + cos(a) * m, y + sin(a) * m); ctx.lineTo(x + cos(a) * (m + w * 1.4) - sin(a) * w * .8, y + sin(a) * (m + w * 1.4) + cos(a) * w * .8); ctx.lineTo(x + cos(a) * (m + w * 1.4) + sin(a) * w * .8, y + sin(a) * (m + w * 1.4) - cos(a) * w * .8); ctx.closePath(); ctx.fill(); } }
    ctx.restore();
  }
  function over(ms) {
    const k = W / (cv.getBoundingClientRect().width || W), big = W / k > 520 ? 1.18 : 1; watch(ms); if (!running) return;
    for (const t of tops) { if (!alive(t)) continue; const n = known.get(t); if (!n) continue; const age = ms - n.pulse, own = teamOf(t) === me; if (own && !hidden(t) && age >= 0 && age < CLOSE * 1.6) closeIn(t, age, k); }
    for (const t of tops) {
      if (!alive(t) || t.dgRim > 0 || (t.bbAge ?? 1) < .12) continue; const n = known.get(t); if (!n) continue; const own = teamOf(t) === me, age = ms - n.at, long = n.first && age < LONG, name = String(t.c?.name || '').slice(0, 8), grow = smooth(age / 220);
      if (own) flag(t, long ? `你・${n.nth ? '第 2 棒・' : ''}${name}` : '你', CSS[me], INK[me], k, (long ? 14.5 : 13) * big, grow * (hidden(t) ? .6 : 1));
      else if (long && !hidden(t)) flag(t, `對手・${name}`, 'rgba(14,18,32,.88)', '#ffd3dc', k, 12 * big, .95 * grow * (1 - smooth((age - LONG + 350) / 350)), true);
    }
    // a partner that has jumped in for a joint move is on my side, too
    const R = window.ArenaBonds?.state?.run; if (R?.g && R.ph !== 'out' && R.team === me) flag(R.g, '夥伴', CSS[me], INK[me], k, 11 * big, .92, true);
  }
  const O = window.ArenaOverlay; if (O?.draw) { const d0 = O.draw; O.draw = function (ms) { if (me >= 0 && tops.length) { try { ctx.save(); over(performance.now()); ctx.restore(); } catch (e) { console.error(e); } } return d0.apply(this, arguments); }; }

  /* ---------------------------------------- names, speeds, score, results ---------------------------------------- */
  const style = document.createElement('style'); style.textContent = `
    body.own-0,body.own-1{--own:#35c4ff;--own-ink:#032338}body.own-1{--own:#ff4f78;--own-ink:#3a0312}
    body.own-0 #n1::before,body.own-1 #n2::before,body.own-0 #n2::before,body.own-1 #n1::before{display:inline-block;margin-right:6px;padding:2px 7px 3px;border-radius:8px;font-size:.78em;line-height:1.25;font-weight:900;letter-spacing:.02em;vertical-align:1px}
    body.own-0 #n1::before,body.own-1 #n2::before{content:"你";background:var(--own);color:var(--own-ink);box-shadow:0 0 0 1.5px #fff,0 0 14px var(--own)}
    body.own-0 #n2::before,body.own-1 #n1::before{content:"對手";background:#ffffff14;color:#c3cce0;box-shadow:inset 0 0 0 1px #ffffff2e}
    body.own-0 #n1,body.own-1 #n2{padding:3px 3px;color:#fff}body.own-0 #n2,body.own-1 #n1{padding:3px 3px;color:#c9d2e6}
    body.own-0 .hud>div:first-child .bar,body.own-1 .hud>div:last-child .bar{box-shadow:0 0 0 1.5px var(--own),0 0 14px color-mix(in srgb,var(--own) 55%,transparent)}
    body.own-0 .telemetry-side.blue .telemetry-label,body.own-1 .telemetry-side.red .telemetry-label{color:var(--own)!important;opacity:1!important;letter-spacing:.04em;font-size:11px!important;font-weight:900}
    body.own-0 .telemetry-side.red .telemetry-label,body.own-1 .telemetry-side.blue .telemetry-label{color:#aab4ca!important;letter-spacing:.04em;font-size:10px!important}
    body.own-0 .score b:first-of-type,body.own-1 .score b:last-of-type{box-shadow:0 0 0 1.5px var(--own),0 0 14px color-mix(in srgb,var(--own) 40%,transparent)}
    body.own-0 .rt-head .b::before,body.own-1 .rt-head .r::before{content:"你・";color:var(--own)}body.own-0 .result-score .b em,body.own-1 .result-score .r em{color:var(--own)}`; document.head.appendChild(style);
  // words that say blue and red where only "you" and "the rival" matter
  const words = [['.telemetry-side.blue .telemetry-label', 0, '你的轉速', '對手轉速'], ['.telemetry-side.red .telemetry-label', 1, '你的轉速', '對手轉速'], ['.result-score .b em', 0, '你', '對手'], ['.result-score .r em', 1, '你', '對手']], was = new Map();
  function label() {
    for (const [sel, team, mineText, foeText] of words) { const e = q(sel); if (!e) continue; if (!was.has(sel)) was.set(sel, e.textContent); const w = me < 0 ? was.get(sel) : me === team ? mineText : foeText; if (e.textContent !== w) e.textContent = w; }
    [...document.querySelectorAll('.score > b')].slice(0, 2).forEach((b, i) => { const n = b.firstChild; if (n?.nodeType !== 3) return; const w = (me < 0 ? ['藍方', '紅方'][i] : me === i ? '你' : '對手') + ' '; if (n.nodeValue !== w) n.nodeValue = w; });
  }
  function look() { const m = side(); if (m !== me) { me = m; document.body.classList.toggle('own-0', m === 0); document.body.classList.toggle('own-1', m === 1); } label(); }
  look(); setInterval(look, 400); for (const e of ['arena-phase', 'arena-relay-mode']) window.addEventListener(e, () => setTimeout(look, 0));
  window.ArenaOwn = { get side() { return me; }, is: t => me >= 0 && teamOf(t) === me, look };
})();
