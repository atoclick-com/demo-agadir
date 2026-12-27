// Prima Bois' WhatsApp number, e.g. '2126XXXXXXXX'. Empty: the visitor picks the chat.
const WHATSAPP_NUMBER = '';

const $ = id => document.getElementById(id);
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('static', still);
root.style.setProperty('--grain', makeGrain(false));
root.style.setProperty('--grain-h', makeGrain(true));

const clamp = v => Math.min(1, Math.max(0, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/* ---------- Gate: squares stepping down to planks, like the real one ---------- */
function leafSvg(steps) {
  const C = 60, rows = 11, w = steps.length * C, h = rows * C;
  const cells = steps.map((n, c) => {
    const x = c * C;
    const squares = Array.from({ length: n }, (_, r) =>
      `<rect x="${x + 6}" y="${r * C + 6}" width="48" height="48" fill="#3B3A49"/><path d="M${x + 6} ${r * C + 54}h48v-48" fill="none" stroke="#77758A" stroke-width="3"/>`).join('');
    const y = n * C + 6;
    return `${squares}<rect x="${x + 6}" y="${y}" width="48" height="${h - y - 8}" fill="#525163"/><path d="M${x + 54} ${y}V${h - 8}" stroke="#77758A" stroke-width="3"/><path d="M${x + 7} ${y}V${h - 8}" stroke="#343341" stroke-width="3"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><rect width="${w}" height="${h}" fill="#4A495A"/>${cells}</svg>`;
}
const leafA = document.querySelector('.leaf-a'), leafB = document.querySelector('.leaf-b');
leafA.innerHTML = leafSvg([5, 4, 3, 3, 2, 1]);
leafB.innerHTML = leafSvg([1, 2, 3, 3, 4, 5]);

/* ---------- Scroll journey ---------- */
const journey = $('journey'), gate = $('gate'), wall = $('wall'), hero = $('hero');
const stage = journey.querySelector('.stage');
const steps = [...journey.querySelectorAll('.steps li')];
const planks = [...document.querySelectorAll('.plank')];
const unit = still ? null : createKitchen($('journeyView'));
let slot, intro = still ? 1 : 0;

function measure() {
  const s = $('gateSlot').getBoundingClientRect(), o = stage.getBoundingClientRect();
  slot = { x: s.left - o.left, y: s.top - o.top, w: s.width, h: s.height };
  gate.style.width = `${slot.w}px`;
  gate.style.height = `${slot.h}px`;
}

function drawGate(p) {
  const vw = stage.clientWidth, vh = still ? innerHeight : stage.clientHeight;
  const go = ease(span(p, 0.05, 0.2));
  const k = mix(1, Math.max(vw / slot.w, vh / slot.h) * 1.15, go);
  const w = slot.w * k, h = slot.h * k;
  const x = mix(slot.x + slot.w / 2, vw / 2, go) - w / 2;
  const y = mix(slot.y + slot.h / 2, vh / 2, go) - h / 2;
  const angle = mix(ease(intro) * 24, 104, ease(span(p, 0, 0.15)));

  gate.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  gate.style.opacity = 1 - span(p, 0.16, 0.2);
  gate.style.visibility = wall.style.visibility = p >= 0.2 ? 'hidden' : 'visible';
  leafA.style.transform = `rotateY(${angle}deg)`;
  leafB.style.transform = `rotateY(${-angle}deg)`;
  wall.style.clipPath = `polygon(evenodd,-9px -9px,calc(100% + 9px) -9px,calc(100% + 9px) calc(100% + 9px),-9px calc(100% + 9px),-9px -9px,${x}px ${y}px,${x + w}px ${y}px,${x + w}px ${y + h}px,${x}px ${y + h}px,${x}px ${y}px)`;

  const out = span(p, 0.03, 0.11);
  hero.style.opacity = 1 - out;
  hero.style.visibility = out === 1 ? 'hidden' : 'visible';
}

function drawUnit(p) {
  const apart = p < 0.62 ? span(p, 0.42, 0.56) : 1 - span(p, 0.68, 0.86);
  const solid = span(p, 0.42, 0.52);
  unit.scene.style.setProperty('--solid', solid);
  unit.scene.style.setProperty('--plan', 1 - solid);
  unit.pose({
    explode: apart, drawer: ease(span(p, 0.88, 0.95)),
    yaw: mix(-52, 24, span(p, 0.1, 1)) * (root.dir === 'rtl' ? -1 : 1),
    zoom: mix(mix(0.86, 1, solid), 0.78, ease(apart)),
  });
  [[0.2, 0.4], [0.45, 0.66], [0.71, 1.1]].forEach(([a, b], i) => {
    const on = Math.min(span(p, a, a + 0.03), 1 - span(p, b, b + 0.03));
    steps[i].style.opacity = on;
    steps[i].style.visibility = on ? 'visible' : 'hidden';
  });
}

function draw() {
  const r = journey.getBoundingClientRect();
  const p = still ? 0 : clamp(-r.top / (r.height - innerHeight));
  if (r.bottom > 0) {
    drawGate(p);
    if (unit) drawUnit(p);
  }
  if (still) return;
  planks.forEach((el, i) => {
    const t = 1 - ease(clamp((innerHeight - el.offsetTop + scrollY) / (innerHeight * 0.55)));
    const side = (i % 2 ? 1 : -1) * (root.dir === 'rtl' ? -1 : 1);
    el.style.transform = `translateX(${side * t * 70}%)`;
  });
}
let queued = false;
function requestDraw() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
}

/* ---------- Configurator ---------- */
const view = $('configView');
const choice = { finish: 'pearl', yaw: -28 };
let preview, lang = 'fr';

function renderPreview(drop) {
  preview = createKitchen(view, { widthCm: Number($('width').value), uppers: $('uppers').checked, finish: choice.finish, drop });
  preview.pose({ yaw: choice.yaw });
  updateMessage();
}
function updateMessage() {
  const t = TEXT[lang], width = $('width').value;
  $('widthOut').value = `${width} cm`;
  $('send').href = whatsappUrl(WHATSAPP_NUMBER, t.message(t.finishes[choice.finish], width, $('uppers').checked));
}
function renderSwatches() {
  $('swatches').innerHTML = Object.entries(FINISHES).map(([id, f]) =>
    `<label class="swatch"><input type="radio" name="finish" value="${id}" ${id === choice.finish ? 'checked' : ''}><i style="--col:${f.front};--tex:${f.grain ? 'var(--grain)' : 'none'}"></i>${TEXT[lang].finishes[id]}</label>`).join('');
}
$('form').addEventListener('input', e => {
  if (e.target.name === 'finish') choice.finish = e.target.value;
  renderPreview(e.target.name !== 'finish');
});
$('form').addEventListener('submit', e => e.preventDefault());
view.addEventListener('pointerdown', e => view.setPointerCapture(e.pointerId));
view.addEventListener('pointermove', e => {
  if (!view.hasPointerCapture(e.pointerId)) return;
  choice.yaw = Math.min(60, Math.max(-60, choice.yaw + e.movementX * 0.35));
  preview.pose({ yaw: choice.yaw });
});

/* ---------- Language and opening status ---------- */
const nodes = [...document.querySelectorAll('[data-i18n]')];
const FR = Object.fromEntries(nodes.map(n => [n.dataset.i18n, n.textContent]));

function setLang(next) {
  lang = next;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  nodes.forEach(n => { n.textContent = (lang === 'ar' ? AR : FR)[n.dataset.i18n]; });
  $('lang').textContent = TEXT[lang].other;
  $('lang').lang = lang === 'ar' ? 'fr' : 'ar';
  const now = agadirNow();
  $('status').textContent = isOpen(now.day, now.minutes) ? TEXT[lang].open : TEXT[lang].shut;
  renderSwatches();
  updateMessage();
  measure();
  draw();
}
$('lang').addEventListener('click', () => setLang(lang === 'fr' ? 'ar' : 'fr'));

function refresh() { measure(); draw(); preview.pose({ yaw: choice.yaw }); }
addEventListener('scroll', requestDraw, { passive: true });
addEventListener('resize', refresh);
document.fonts.ready.then(refresh);

renderPreview(false);
setLang('fr');

if (!still) {
  const start = performance.now();
  requestAnimationFrame(function open(t) {
    intro = clamp((t - start - 350) / 1500);
    draw();
    if (intro < 1) requestAnimationFrame(open);
  });
}
