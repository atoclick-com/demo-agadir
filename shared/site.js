// Language switch, contact block, opening status. Each page calls startSite({...}) once.
// French lives in the HTML ([data-t]); `dict` holds the second language.
const UI = {
  fr: { demo: 'Maquette de démonstration, site non officiel', visit: 'Nous trouver', call: 'Appeler', wa: 'WhatsApp', map: 'Itinéraire', open: 'Ouvert en ce moment', shut: 'Fermé en ce moment', closed: 'Fermé', always: '24h/24', other: 'Français', to: 'à', locale: 'fr-FR' },
  ar: { demo: 'نموذج تجريبي، موقع غير رسمي', visit: 'زورونا', call: 'اتصل', wa: 'واتساب', map: 'الطريق إلينا', open: 'مفتوح الآن', shut: 'مغلق الآن', closed: 'مغلق', always: '24/24', other: 'العربية', to: 'إلى', locale: 'ar-MA' },
  en: { demo: 'Demo mock-up, not the official site', visit: 'Find us', call: 'Call', wa: 'WhatsApp', map: 'Directions', open: 'Open now', shut: 'Closed now', closed: 'Closed', always: '24/7', other: 'English', to: 'to', locale: 'en-GB' },
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function startSite({ tel, mobile = false, address, maps, hours, second, dict, message, onLang }) {
  const intl = '212' + tel.replace(/\s/g, '').slice(1);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(maps)}`;
  document.body.insertAdjacentHTML('afterbegin', '<p class="demo" data-ui="demo"></p>');
  $('.top').innerHTML = `<a href="tel:+${intl}" dir="ltr">${tel}</a><button class="lang" type="button"></button>`;
  $('main').insertAdjacentHTML('beforeend', `<section class="contact" id="contact"><div><h2 data-ui="visit"></h2>
    <a class="bigtel" href="tel:+${intl}" dir="ltr">${tel}</a><p id="address"></p>
    <div class="go">${mobile ? '<a class="btn" data-wa data-ui="wa" target="_blank" rel="noopener"></a>' : ''}<a href="${mapUrl}" target="_blank" rel="noopener" data-ui="map"></a></div></div>
    <div><p class="status" aria-live="polite"></p><table><tbody id="hours"></tbody></table></div></section>`);
  document.body.insertAdjacentHTML('beforeend', `<nav class="mobilebar" aria-label="Contact"><a href="tel:+${intl}" data-ui="call"></a>${mobile ? '<a data-wa data-ui="wa" target="_blank" rel="noopener"></a>' : `<a href="${mapUrl}" target="_blank" rel="noopener" data-ui="map"></a>`}</nav>`);

  const nodes = $$('[data-t]'), first = Object.fromEntries(nodes.map(n => [n.dataset.t, n.textContent]));
  let lang = 'fr';
  const site = {
    get lang() { return lang; },
    // text of the WhatsApp message, refreshed when the visitor changes a choice
    refresh() { $$('[data-wa]').forEach(a => { a.href = `https://wa.me/${intl}?text=${encodeURIComponent(message ? message(lang) : '')}`; }); },
  };
  function setLang(next) {
    lang = next;
    const t = UI[lang], other = lang === 'fr' ? second : 'fr';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    nodes.forEach(n => { n.textContent = (lang === 'fr' ? first : dict)[n.dataset.t]; });
    $$('[data-ui]').forEach(n => { n.textContent = t[n.dataset.ui]; });
    $('.lang').textContent = UI[other].other;
    $('.lang').lang = other;
    $('#address').textContent = address[lang];
    const now = agadirNow();
    $('.status').textContent = isOpen(hours, now.day, now.minutes) ? t.open : t.shut;
    const name = d => new Intl.DateTimeFormat(t.locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 1 + d))); // 1 Nov 2026 is a Sunday
    $('#hours').innerHTML = groupDays(hours).map(({ from, to, slots }) => {
      const text = slots.map(([a, b]) => (a === '00:00' && b === '24:00' ? t.always : `${a} – ${b}`)).join('<br>');
      return `<tr><th scope="row">${name(from)}${from === to ? '' : ` ${t.to} ${name(to)}`}</th><td>${text ? `<span dir="ltr">${text}</span>` : t.closed}</td></tr>`;
    }).join('');
    site.refresh();
    if (onLang) onLang(lang);
  }
  $('.lang').addEventListener('click', () => setLang(lang === 'fr' ? second : 'fr'));
  setLang('fr');
  return site;
}

// Calls draw(progress 0..1) while the element crosses the screen (or, if taller, while it is pinned).
function onProgress(el, draw) {
  let queued = false;
  const run = () => {
    queued = false;
    const r = el.getBoundingClientRect(), vh = innerHeight;
    draw(r.height > vh * 1.5 ? clamp(-r.top / (r.height - vh)) : clamp((vh - r.top) / (vh + r.height)));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  run();
}
