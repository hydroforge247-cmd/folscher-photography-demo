import { WORK } from './data.js';
import { LiquidReveal } from './liquid-reveal.js';
import { makeTray } from './tray.js';
import { makeBg } from './bg.js';
import { sunTimes, hhmm } from './sun.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const src = p => (window.IMG && IMG[p]) || p; // the one-file demo swaps paths for data URIs here
const PHONE = '27606446670', wa = t => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;
const fmt = n => n.toLocaleString('en-ZA').replace(/\s/g, ',');
const ease = t => .5 - .5 * Math.cos(Math.PI * t);
// (user rule, 30 Nov) full motion even when the phone says "remove animations": most visitors never chose it, and the motion tells the story
const reduce = false;
const raf = () => new Promise(r => requestAnimationFrame(r));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tween = (ms, f) => new Promise(ok => { const t0 = performance.now(); (function s(now) { const k = Math.min(1, (now - t0) / ms); f(k); k < 1 ? requestAnimationFrame(s) : ok(); })(t0); });

$$('[data-wa]').forEach(a => a.href = wa(a.dataset.wa));

/* ---------- aperture: six blades on one canvas (loader + nav) ---------- */
const sh = $('#shutter'), sg = sh.getContext('2d');
function sizeShutter() { const d = Math.min(devicePixelRatio, 1.5); sh.width = innerWidth * d; sh.height = innerHeight * d; sg.setTransform(d, 0, 0, d, 0, 0); }
function aperture(open) { // 0 closed, 1 fully open
  const w = innerWidth, h = innerHeight, R = Math.hypot(w, h), r = open * R * .62, tw = (1 - open) * .7, cx = w / 2, cy = h / 2, t30 = Math.tan(Math.PI / 6);
  sg.clearRect(0, 0, w, h); if (open >= 1) return;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + tw; sg.save(); sg.translate(cx, cy); sg.rotate(a);
    const gr = sg.createLinearGradient(r, 0, r + R * .5, 0); gr.addColorStop(0, '#2b241f'); gr.addColorStop(.08, '#14100d'); gr.addColorStop(1, '#0a0807');
    sg.fillStyle = gr; sg.beginPath(); sg.moveTo(r, -r * t30); sg.lineTo(r, R * 2); sg.lineTo(R * 2, R * 2); sg.lineTo(R * 2, -r * t30); sg.closePath(); sg.fill();
    sg.strokeStyle = 'rgba(229,154,74,.35)'; sg.lineWidth = 1.2; sg.beginPath(); sg.moveTo(r, -r * t30); sg.lineTo(r, R * 2); sg.stroke();
    sg.restore();
  }
}
async function shutter(from, to, ms) { sh.style.display = 'block'; await tween(ms, k => aperture(from + (to - from) * ease(k))); if (to >= 1) sh.style.display = 'none'; }

/* ---------- living background ---------- */
try { makeBg($('#bg'), $$('main > section, .foot')); } catch (e) { document.documentElement.classList.add('nogl'); }

/* ---------- night: the safelight ---------- */
const saHour = () => +new Intl.DateTimeFormat('en-ZA', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Johannesburg' }).format(new Date());
function setSafe(on) { document.documentElement.classList.toggle('safe', on); $('#safelight').setAttribute('aria-pressed', on); }
const stored = localStorage.getItem('fp-safe'); setSafe(stored ? stored === '1' : (saHour() >= 18 || saHour() < 6));
// film perforations: still at rest; they wind one way (either scroll direction) only while the page is scrolling
{
  let last = scrollY, reel = 0, queued = 0;
  addEventListener('scroll', () => {
    reel += Math.abs(scrollY - last) * .25; last = scrollY;
    queued ||= requestAnimationFrame(() => { queued = 0; for (const s of document.querySelectorAll('section.paper')) s.style.setProperty('--reel', (reel % 18).toFixed(2) + 'px'); });
  }, { passive: true });
}

// (11 Dec, user) the camera's own flash switches day and night: its window lights first, the burst blooms out of it, the new light is there when it fades
let flashing = false;
const cam = $('#safelight'), camPart = c => cam.querySelector('.cam-' + c);
if (reduce) cam.classList.add('still');
cam.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !reduce) cam.classList.add('charge'); });
cam.addEventListener('pointercancel', () => cam.classList.remove('charge'));
cam.addEventListener('click', async () => {
  const on = !document.documentElement.classList.contains('safe'), swap = () => { setSafe(on); localStorage.setItem('fp-safe', on ? '1' : '0'); };
  if (reduce) return swap();
  if (flashing) return; flashing = true;
  const fire = camPart('fire'), halo = camPart('halo'), led = camPart('led'), wait = ms => new Promise(r => setTimeout(r, ms));
  [fire, halo, led].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  fire.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: 60, easing: 'ease-in', fill: 'forwards' });
  halo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: 80, fill: 'forwards' });
  led.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 80, delay: 60, fill: 'forwards' }); // the charge empties into the tube
  await wait(130);
  const w = camPart('fire').getBoundingClientRect(), x = w.left + w.width / 2, y = w.top + w.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), S = R / 62 * 1.08; // 240 px disc, bright out to 52% of its radius
  const b = document.body.appendChild(document.createElement('div'));
  b.setAttribute('aria-hidden', 'true');
  b.style.cssText = `position:fixed;left:${x - 120}px;top:${y - 120}px;width:240px;height:240px;border-radius:50%;z-index:100;pointer-events:none;will-change:transform,opacity;background:radial-gradient(closest-side,#fff 0,#fff 28%,rgba(255,252,247,.97) 52%,rgba(255,246,234,0) 100%)`;
  await b.animate([{ transform: 'scale(.06)', opacity: .8 }, { transform: `scale(${S})`, opacity: .97 }], { duration: 240, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'forwards' }).finished;
  swap();
  await wait(80); // the page behind repaints under the flash
  fire.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'forwards' });
  halo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
  led.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: .35 }], { duration: 1800, easing: 'ease-in', fill: 'forwards' }); // recharging, ready again
  await b.animate([{ opacity: .97 }, { opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).finished;
  b.remove(); cam.classList.remove('charge'); flashing = false;
  setTimeout(() => led.getAnimations().forEach(a => a.cancel()), 1800);
});

/* ---------- hero: the print develops; a finger stirs the negative back ---------- */
const print = $('#print'), phoneHero = matchMedia('(max-width: 760px)').matches;
const heroLoad = Promise.all([$('#heroPos'), $('.neg')].map(i => i.decode?.().catch(() => { }) ?? Promise.resolve()));
let liquid;
const liquidReady = new Promise(ok => {
  try {
    const blank = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    liquid = new LiquidReveal($('#liquid'), { back: src(phoneHero ? 'img/hero-p-neg.webp' : 'img/hero-neg.webp'), front: blank, pop: blank, sparks: 0, glow: .3, edge: [.9, .6, .29], rect: () => [0, 0, print.clientWidth, print.clientHeight], host: print });
    liquid.follow(print);
    const w = setInterval(() => { if (liquid.ready) { clearInterval(w); ok(); } }, 50); setTimeout(ok, 4000);
  } catch (e) { ok(); }
});

/* ---------- loader: frame counter to 36, then the aperture opens ---------- */
const filmReady = new Promise(ok => window.__filmOk = ok);
const jobs = [document.fonts.ready, heroLoad, liquidReady, filmReady];
let done = 0, shown = 0; jobs.forEach(j => j.then(() => done++));
const t0 = performance.now(), main = $('main');
if (!reduce) main.classList.add('tilt');
(async function load() {
  sizeShutter();
  while (true) {
    const el = performance.now() - t0, want = Math.min(done / jobs.length, el / 1600);
    shown += (want - shown) * .12; if (want >= 1 && shown > .985) shown = 1;
    const f = Math.round(shown * 36); $('#ldNum').textContent = String(f).padStart(2, '0'); $('#ldPct').textContent = Math.round(shown * 100);
    if (shown >= 1 || el > 9000) break; await raf();
  }
  aperture(0); sh.style.display = 'block'; $('#loader').remove(); // blades closed under the loader, so nothing flashes
  await raf(); await raf();
  main.classList.add('untilt'); main.classList.remove('tilt');
  print.classList.add('dev');
  await shutter(0, 1, reduce ? 10 : 1000);
  main.classList.remove('untilt');
})();

/* ---------- nav: close the aperture, jump while closed, open ---------- */
let busy = false;
async function go(hash) {
  const t = $(hash); if (!t || busy) return; busy = true;
  if (reduce) { t.scrollIntoView(); busy = false; return; }
  sizeShutter(); await shutter(1, 0, 520);
  scrollTo(0, t.getBoundingClientRect().top + scrollY - (hash === '#hero' ? 200 : 60)); await raf(); await raf();
  await shutter(0, 1, 820); busy = false;
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const h = a.getAttribute('href'); if (h.length < 2) return; e.preventDefault(); if (menu.classList.contains('open')) closeMenu(); go(h); history.replaceState(null, '', h); }));

/* ---------- phone menu: opens as a hexagonal aperture from the button ---------- */
const menu = $('#menu'), mb = $('#menuBtn');
function hex(r) { const b = mb.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return `polygon(${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 + Math.PI / 6 + (r ? 0 : .5); return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`; }).join(',')})`; }
async function openMenu() { menu.style.setProperty('--clip0', hex(0)); menu.style.setProperty('--clip1', hex(Math.hypot(innerWidth, innerHeight) * 1.2)); menu.hidden = false; await raf(); await raf(); menu.classList.add('open'); mb.setAttribute('aria-expanded', 'true'); }
function closeMenu() { menu.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 640); }
mb.addEventListener('click', () => menu.classList.contains('open') ? closeMenu() : openMenu());
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu(); });

/* ---------- buttons: light leak from the pointer, magnetic lean, flash on click ---------- */
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
$$('.btn').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.style.setProperty('--mx', x + 'px'); b.style.setProperty('--my', y + 'px'); if (fine && !reduce) b.style.transform = `translate(${(x - r.width / 2) * .12}px,${(y - r.height / 2) * .2}px)`; });
  b.addEventListener('pointerenter', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); });
  b.addEventListener('pointerleave', () => b.style.transform = '');
  b.addEventListener('click', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--fx', e.clientX - r.left + 'px'); b.style.setProperty('--fy', e.clientY - r.top + 'px'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); });
});

/* ---------- phone bar: only after the hero ---------- */
new IntersectionObserver(([e]) => $('#phonebar').classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('#hero'));

/* ---------- the developing tray (signature) ---------- */
const roll = $('#roll'), caps = $$('#rollCaps li'), bar = $('#rollBar');
// tray rect inside the pinned canvas: right of the words on a laptop, under the heading on a phone
const trayLayout = (w, h) => { if (w >= 1024) { const tw = Math.min(w * .5, (h - 70) * 1.5), th = Math.min(h - 70, tw / 1.42); return [w - tw - Math.max(40, w * .05), (h - th) / 2 + 6, tw, th]; }
  const c = $('#tray').getBoundingClientRect(), r = $('#traySlot').getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.width, r.height]; };
let tray = null; document.fonts.ready.then(() => dispatchEvent(new Event('resize')));
makeTray($('#tray'), src('img/tray.webp'), trayLayout).then(t => { tray = t; roll.classList.add('live'); onScroll(); window.__filmOk(); })
  .catch(e => { console.warn('tray', e); roll.classList.add('nofilm'); window.__filmOk(); });
let capOn = -1;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function onScroll() {
  const r = roll.getBoundingClientRect(), span = roll.offsetHeight - innerHeight + 60, p = clamp(-r.top / span);
  // 0-.1 blank paper, .1-.62 develops, .66-.82 lights on, then a hold to read
  tray?.set(ease(clamp((p - .1) / .52)), ease(clamp((p - .66) / .16))); bar.style.transform = `scaleX(${p})`;
  const i = p < .22 ? 0 : p < .66 ? 1 : 2;
  if (i !== capOn) { caps.forEach((c, k) => c.classList.toggle('on', k === i)); capOn = i; roll.classList.toggle('lit', i === 2); } // only the latest caption shows
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

function pill(group) { const p = $('.pill', group), b = $('[aria-selected=true]', group); if (!b) return; p.style.width = b.offsetWidth + 'px'; p.style.height = b.offsetHeight + 'px'; p.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; }
function chips(group, cb) { group.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', group).forEach(x => x.setAttribute('aria-selected', x === b)); pill(group); cb(b); }); pill(group); addEventListener('resize', () => pill(group)); document.fonts.ready.then(() => pill(group)); }

/* ---------- the drying line: his prints pegged on a wire; it drifts, you drag or swipe, prints swing ---------- */
const line = $('#line'), track = $('#track');
let drawn = [], lefts = [], filter = 'all', list = [], X = 0, VX = 0, setW = 1, items = [], ang = [], angV = [], lineOn = false, drag = null, suppress = false, lastW = 0;
const PH = () => document.documentElement.clientWidth < 761 ? 250 : document.documentElement.clientWidth < 1024 ? 300 : 310;
function renderLine() {
  list = WORK.filter(w => filter === 'all' || w.cat === filter);
  const h = PH(), gap = Math.round(h * .14), ws = list.map(w => Math.round(h * w.w / w.h)), one = ws.reduce((a, w) => a + w + 16 + gap, 0);
  const reps = Math.max(2, Math.ceil(2 * innerWidth / one) + 1), out = []; // clones make the line endless
  for (let r = 0; r < reps; r++) list.forEach((w, i) => out.push(`<button class="print" type="button" data-i="${i}"${r ? ' tabindex="-1" aria-hidden="true"' : ''} aria-label="Open photo: ${w.title}" style="width:${ws[i] + 16}px;margin-right:${gap}px;animation-delay:${Math.min(i, 8) * 60}ms"><span class="peg" aria-hidden="true"></span><img src="${src(`img/${w.id}.webp`)}" alt="${r ? '' : w.story}" loading="lazy" decoding="async" draggable="false" width="${w.w}" height="${w.h}"><span class="cap">${String(WORK.indexOf(w) + 1).padStart(2, '0')} &middot; ${w.title}</span></button>`));
  line.style.setProperty('--ph', h + 'px'); track.innerHTML = out.join(''); items = $$('.print', track); ang = items.map(() => 0); angV = items.map(() => 0); drawn = items.map(() => 1e9); lefts = items.map(e => [e.offsetLeft, e.offsetWidth]); setW = one; X = ((X % setW) + setW) % setW;
  $('#lineCount').textContent = `${list.length} prints`; lastW = innerWidth;
}
chips($('#workChips'), b => { filter = b.dataset.f; X = 0; renderLine(); });
renderLine(); addEventListener('resize', () => { if (innerWidth !== lastW) renderLine(); });
new IntersectionObserver(([e]) => lineOn = e.isIntersecting).observe(line);
let lt = performance.now();
(function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - lt) / 1000); lt = now; if (!lineOn || !V.hidden) return;
  if (!drag) { VX += ((reduce ? 0 : 24) - VX) * (1 - Math.pow(.06, dt)); X += VX * dt; } // a fling slows back to the slow drift
  X = ((X % setW) + setW) % setW; track.style.transform = `translate3d(${-X.toFixed(1)}px,0,0)`;
  const want = Math.max(-16, Math.min(16, -VX * .028)); // the prints trail behind the movement
  for (let i = 0; i < items.length; i++) {
    const k = 34 + (i % 3) * 9, idle = reduce ? 0 : Math.sin(now / 900 + i * 1.7) * .5;
    angV[i] += ((want + idle) - ang[i]) * k * dt - angV[i] * 4.2 * dt; ang[i] += angV[i] * dt;
    const x = lefts[i][0] - X; // only touch the prints on screen, and only when the angle really changed
    if (x + lefts[i][1] > -80 && x < innerWidth + 80 && Math.abs(ang[i] - drawn[i]) > .02) { items[i].style.transform = `rotate(${ang[i].toFixed(2)}deg)`; drawn[i] = ang[i]; }
  }
})(lt); // lineOn is false on this first call, so V is not read before it exists
line.addEventListener('pointerdown', e => { drag = { x: e.clientX, x0: X, id: e.pointerId, lx: e.clientX, lt: performance.now(), moved: 0 }; VX = 0; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, t = performance.now();
  if (Math.abs(dx) > 6 && !drag.cap) { drag.cap = 1; try { line.setPointerCapture(e.pointerId); } catch (_) { } }
  VX += (-(e.clientX - drag.lx) / Math.max(8, t - drag.lt) * 1000 - VX) * .5; drag.lx = e.clientX; drag.lt = t;
  X = drag.x0 - dx; drag.moved = Math.max(drag.moved, Math.abs(dx));
});
addEventListener('pointerup', () => { if (drag) { suppress = drag.moved > 6; drag = null; } });
addEventListener('pointercancel', () => { drag = null; }); // the page took the gesture to scroll

// viewer: the print grows out of the line and goes back to its peg on close
const V = $('#viewer'), fig = $('#vFig'), vImg = $('#vImg'); let cur = 0, from = null;
function fill(i) { cur = (i + list.length) % list.length; const w = list[cur]; vImg.src = src(`img/${w.id}.webp`); vImg.width = w.w; vImg.height = w.h; vImg.alt = w.story; $('#vTitle').textContent = w.title; $('#vStory').textContent = w.story; $('#vNum').textContent = `PRINT ${String(WORK.indexOf(w) + 1).padStart(2, '0')} · ${cur + 1} / ${list.length}`; }
function flip(el, rect, back) { const r = el.getBoundingClientRect(), s = Math.min(rect.width / r.width, rect.height / r.height); const a = [{ transform: `translate(${rect.left - r.left}px,${rect.top - r.top}px) scale(${s})`, opacity: .4 }, { transform: 'none', opacity: 1 }]; return el.animate(back ? a.reverse() : a, { duration: reduce ? 1 : 520, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'both' }).finished; }
track.addEventListener('click', async e => {
  const f = e.target.closest('.print'); if (suppress) { suppress = false; return; } if (!f || V.classList.contains('open')) return;
  from = f; fill(+f.dataset.i); V.hidden = false; await vImg.decode().catch(() => { });
  V.classList.add('open'); document.body.style.overflow = 'hidden'; flip(fig, $('img', f).getBoundingClientRect()); $('.v-close', V).focus({ preventScroll: true });
});
const onScreen = el => { const r = el.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; };
async function closeV() { if (!V.classList.contains('open')) return; V.classList.remove('open'); const f = items.find(el => +el.dataset.i === cur && onScreen(el)) || from; await flip(fig, $('img', f).getBoundingClientRect(), true); fig.getAnimations().forEach(a => a.cancel()); V.hidden = true; document.body.style.overflow = ''; f.focus({ preventScroll: true }); }
$$('[data-close]', V).forEach(b => b.addEventListener('click', closeV));
$('#vPrev').addEventListener('click', () => fill(cur - 1)); $('#vNext').addEventListener('click', () => fill(cur + 1));
addEventListener('keydown', e => { if (V.hidden) return; if (e.key === 'Escape') closeV(); if (e.key === 'ArrowLeft') fill(cur - 1); if (e.key === 'ArrowRight') fill(cur + 1); });
let sx = null; V.addEventListener('pointerdown', e => sx = e.clientX); V.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) fill(cur + (e.clientX < sx ? 1 : -1)); sx = null; });

/* ---------- session builder: his real prices -> WhatsApp ---------- */
const S = { type: 'family', len: 60, people: 4, km: 15, extras: [], far: false, trail: '4 km', wsP: 2, wsH: 1 };
const PHOTO = { family: 'picnic', wedding: 'just-married', hike: 'hike', workshop: 'rings' };
const opts = $('#opts');
const seg = (k, vals, lab) => `<div class="opt"><span class="lab">${lab}</span><div class="seg" data-k="${k}">${vals.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${S[k] == v}">${t}</button>`).join('')}</div></div>`;
const step = (k, min, max, lab) => `<div class="opt"><span class="lab">${lab}</span><div class="step" data-k="${k}" data-min="${min}" data-max="${max}"><button type="button" data-d="-1" aria-label="Less">&minus;</button><b>${S[k]}</b><button type="button" data-d="1" aria-label="More">+</button></div></div>`;
function drawOpts() {
  const t = S.type;
  opts.innerHTML = t === 'family' ? seg('len', [[30, '30 min · R950'], [60, '60 min · R1,750']], 'Session length') + step('people', 1, 15, 'People in the photo') +
    `<div class="opt"><label for="km">Distance from Vereeniging <output id="kmOut">${S.km} km</output></label><input id="km" type="range" min="0" max="120" step="5" value="${S.km}"></div><p class="b-incl">First 20 km included, then R5 per km. Up to 5 people included, then R70 each.</p>`
    : t === 'wedding' ? `<p class="b-incl">Standard package: all the day's activities, up to 8 hours. USB drive with the full-resolution edited photos, an online gallery, and a free 30-minute couple session before the wedding.</p><div class="opt"><span class="lab">Add (Tiaan prices these for you)</span><ul class="ticklist">${['Extra hours', 'Engagement session', 'Photobook', 'Canvas prints'].map(x => `<li><label><input type="checkbox" value="${x}" ${S.extras.includes(x) ? 'checked' : ''}>${x}</label></li>`).join('')}<li><label><input type="checkbox" id="far" ${S.far ? 'checked' : ''}>Wedding outside Gauteng</label></li></ul></div>`
    : t === 'hike' ? seg('trail', [['4 km', '4 km trail'], ['12 km', '12 km trail']], 'Trail') + `<p class="b-incl">A Saturday morning in Suikerbosrand: photos of your hike, park entry for 4 people and a vehicle, and a small picnic basket.</p>`
    : step('wsP', 1, 8, 'People (max 8)') + step('wsH', 1, 4, 'Hours') + `<p class="b-incl">Learn to use your camera with Tiaan. From 60 minutes; the price per person drops as the group grows, and he confirms it.</p>`;
}
opts.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const box = b.parentElement, k = box.dataset.k;
  if (box.classList.contains('seg')) { S[k] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); }
  if (box.classList.contains('step')) { S[k] = Math.min(+box.dataset.max, Math.max(+box.dataset.min, S[k] + +b.dataset.d)); $('b', box).textContent = S[k]; }
  price();
});
opts.addEventListener('input', e => { if (e.target.id === 'km') { S.km = +e.target.value; $('#kmOut').textContent = S.km + ' km'; } price(); });
opts.addEventListener('change', e => { if (e.target.type === 'checkbox') { if (e.target.id === 'far') S.far = e.target.checked; else S.extras = $$('.ticklist input:not(#far):checked', opts).map(x => x.value); price(); } });
function calc() {
  const t = S.type;
  if (t === 'family') { const base = S.len === 30 ? 950 : 1750, ex = Math.max(0, S.people - 5), tr = Math.max(0, S.km - 20); return { what: `Family session, ${S.len} min`, n: base + ex * 70 + tr * 5, lines: [[`${S.len} min session`, base], ...(ex ? [[`${ex} extra ${ex > 1 ? 'people' : 'person'} × R70`, ex * 70]] : []), ...(tr ? [[`Travel ${tr} km × R5`, tr * 5]] : [])], msg: `a ${S.len} min family session for ${S.people} people, about ${S.km} km from Vereeniging` }; }
  if (t === 'wedding') return { what: 'Wedding, standard package', n: 12500, lines: [['Up to 8 hours + USB + gallery', 12500], ...S.extras.map(x => [x, 'quote']), ...(S.far ? [['Outside Gauteng travel', 'quote']] : [])], msg: `the standard wedding package${S.extras.length ? ' plus ' + S.extras.join(', ').toLowerCase() : ''}${S.far ? ', outside Gauteng' : ''}` };
  if (t === 'hike') return { what: `Suikerbosrand hike, ${S.trail}`, n: 2500, range: 'to R4,000', lines: [['Hike & photo session', 'R2,500 – R4,000']], msg: `the Suikerbosrand hike & photo session (${S.trail} trail)` };
  const n = 450 * S.wsP * S.wsH; return { what: `Photo workshop, ${S.wsP} ${S.wsP > 1 ? 'people' : 'person'}`, n, range: S.wsP > 1 ? 'or less, group rate' : '', lines: [[`${S.wsP} × ${S.wsH} h × R450`, n]], msg: `a photo workshop for ${S.wsP} ${S.wsP > 1 ? 'people' : 'person'}, ${S.wsH} hour${S.wsH > 1 ? 's' : ''}` };
}
function rollDigits(el, str) { // frame-counter digits that roll to the new value
  if (el.dataset.v === str) return; const keep = el.dataset.v?.length === str.length; el.dataset.v = str;
  if (!keep) el.innerHTML = [...str].map(c => /\d/.test(c) ? `<span class="d"><span style="transform:translateY(0)">${[...'0123456789'].map(n => `<i>${n}</i>`).join('')}</span></span>` : `<span>${c}</span>`).join('');
  // each wheel is as wide as the digit it shows (Bodoni's 1 is narrow), so 1,750 reads as one number, not spaced-out slots
  requestAnimationFrame(() => [...el.children].forEach((d, i) => { if (d.classList.contains('d')) { d.style.width = d.firstChild.children[str[i]].offsetWidth + 'px'; d.firstChild.style.transform = `translateY(${-str[i] * 1.05}em)`; } }));
}
function price() {
  const c = calc(); $('#bWhat').textContent = c.what; rollDigits($('#bPrice'), fmt(c.n)); $('#bPrice').setAttribute('aria-label', 'R' + fmt(c.n)); $('#bRange').textContent = c.range || '';
  $('#bLines').innerHTML = c.lines.map(([a, b]) => `<li><span>${a}</span><span>${typeof b === 'number' ? 'R' + fmt(b) : b === 'quote' ? 'Tiaan quotes' : b}</span></li>`).join('');
  $('#bSend').href = wa(`Hi Tiaan, I saw your website. I'm interested in ${c.msg}. The site shows R${fmt(c.n)}${c.range ? ' ' + c.range : ''}. Is my date open?`);
}
const bPhoto = $('#bPhoto');
chips($('#typeChips'), b => { S.type = b.dataset.t; drawOpts(); price(); bPhoto.classList.add('swap'); setTimeout(() => { bPhoto.src = src(`img/${PHOTO[S.type]}.webp`); bPhoto.onload = () => bPhoto.classList.remove('swap'); }, 250); });
bPhoto.src = src('img/picnic.webp'); drawOpts(); price();
document.fonts.ready.then(() => { $('#bPrice').dataset.v = ''; price(); }); // re-measure the wheels in Bodoni, not the fallback font

/* ---------- reviews: the print backs settle into place when seen ---------- */
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { $('.backs').classList.add('on'); o.disconnect(); } }, { threshold: .25 }).observe($('.backs'));

/* ---------- hours: today + open now (SA time) ---------- */
const now = new Date(), part = k => new Intl.DateTimeFormat('en-ZA', { [k]: k === 'weekday' ? 'short' : 'numeric', hourCycle: 'h23', timeZone: 'Africa/Johannesburg' }).format(now);
const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(part('weekday')), mins = +part('hour') * 60 + +part('minute');
$$('.hours tr').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(day))));
const H = day === 0 ? null : day === 6 ? [480, 1020] : [450, 1080];
$('#openNow').textContent = H && mins >= H[0] && mins < H[1] ? `Open now · until ${day === 6 ? '17:00' : '18:00'}` : 'Closed now · WhatsApp any time';


/* ---------- golden hour today, worked out for Vereeniging in SA time ---------- */
{
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()), v = k => +parts.find(x => x.type === k).value;
  const [g, s] = sunTimes(v('year'), v('month'), v('day')), now = v('hour') * 60 + v('minute'), a = s - 150, b = s + 30, bar = $('.g-bar');
  $('#gStart').textContent = hhmm(g); $('#gEnd').textContent = hhmm(s);
  bar.style.setProperty('--g0', ((g - a) / (b - a) * 100).toFixed(1) + '%'); bar.style.setProperty('--g1', ((s - a) / (b - a) * 100).toFixed(1) + '%');
  if (now > a && now < b) { $('#gNow').hidden = false; $('#gNow').style.left = ((now - a) / (b - a) * 100).toFixed(1) + '%'; }
}
