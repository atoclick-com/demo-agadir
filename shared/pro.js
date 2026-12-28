// Small helpers for the pages, the live opening status, and the opening of photo doors on scroll.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// draw(0..1): while the element crosses the screen, or, if taller, while it is pinned
function onProgress(el, draw) {
  let queued = false;
  const run = () => { queued = false; const r = el.getBoundingClientRect(), vh = innerHeight; draw(r.height > vh * 1.5 ? clamp(-r.top / (r.height - vh)) : clamp((vh - r.top) / (vh + r.height))); };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  run();
}
const status = $('#status');
if (status) { const now = agadirNow(); status.textContent = isOpen(JSON.parse(status.dataset.hours), now.day, now.minutes) ? status.dataset.open : status.dataset.shut; }

// Sentence to complete: the button always carries the sentence as it reads on screen.
if ($('.say')) {
  const link = $('[data-say]'), form = $('.fill'), base = link.href.split('?')[0], input = $('.fill input'), local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = v => (v ? new Intl.DateTimeFormat(document.documentElement.lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(v + 'T12:00')) : '…');
  const update = () => { link.href = `${base}?text=${encodeURIComponent([...form.children].map(x => (x.type === 'date' ? day(x.value) : x.value ?? x.textContent)).join(''))}`; };
  if (input) { input.min = local(new Date()); input.value = local(new Date(Date.now() + 7 * 864e5)); }
  form.addEventListener('input', update); form.addEventListener('submit', e => e.preventDefault()); update();
}
