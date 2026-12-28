// Shared shell of the tools: storage on this phone, two languages, forms, WhatsApp links, PDF.
const SHOP = JSON.parse(document.getElementById('shop').textContent);
const KEY = 'atoclick-' + SHOP.slug, LANG_KEY = KEY + '-lang';
const { iso, addDays, addMonths, diff, phone, sum } = Logic;
const today = () => iso(new Date());
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
let lang = read(LANG_KEY) || (/[?&]l=fr/.test(location.search) ? 'fr' : 'ar');
const L = (fr, ar) => (lang === 'ar' ? ar : fr);
const colon = () => L('\u00a0: ', ': ');
const pick = v => (Array.isArray(v) ? L(...v) : v);
const num = n => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\s/g, '\u00a0'); // a plain space would flip 1 600 into 600 1 in Arabic
const dh = n => `${num(n)} ${L('DH', 'درهم')}`;
const day = (d, o = { day: 'numeric', month: 'long' }) => (d ? new Intl.DateTimeFormat(L('fr-FR', 'ar-MA-u-nu-latn'), o).format(new Date(d + 'T12:00')) : '');
const wa = (tel, text) => `https://wa.me/${phone(tel)}?text=${encodeURIComponent(text)}`;
const waBtn = (tel, text, label, act = '') => `<a class="btn" target="_blank" rel="noopener" href="${esc(wa(tel, text))}" ${act}>${label}</a>`;
const waLink = (tel, text, label) => `<a class="link" target="_blank" rel="noopener" href="${esc(wa(tel, text))}">${label}</a>`;
const act = (name, id, label, cls = 'link') => `<button type="button" class="${cls}" data-do="${name}" data-id="${esc(id)}">${label}</button>`;
const days = n => L(`${n} j`, n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يومًا`);
const late = n => (n < 0 ? L(`${-n} j de retard`, `متأخر ${days(-n)}`) : n === 0 ? L('aujourd’hui', 'اليوم') : L(`dans ${n} j`, `بعد ${days(n)}`));
const searchBox = () => `<input class="search" type="search" data-search placeholder="${L('Chercher un nom, un numéro…', 'ابحث بالاسم أو الرقم…')}" aria-label="${L('Chercher', 'بحث')}">`;
const empty = (fr, ar) => `<p class="empty">${L(fr, ar)}</p>`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let def, db, view, ui = {};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('on'), 3500); }
function commit(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { toast(L('Enregistrement impossible : mémoire pleine ou navigation privée.', 'تعذر الحفظ: الذاكرة ممتلئة أو التصفح خاص.')); return false; }
  db = next; render(); return true;
}
const put = (coll, rec) => commit({ ...db, [coll]: rec.id ? db[coll].map(x => (x.id === rec.id ? rec : x)) : [{ ...rec, id: newId() }, ...db[coll]] });
const patch = (coll, id, change) => commit({ ...db, [coll]: db[coll].map(x => (x.id === id ? { ...x, ...change } : x)) });
const drop = (coll, id) => commit({ ...db, [coll]: db[coll].filter(x => x.id !== id) });
const byId = (coll, id) => db[coll].find(x => x.id === id);

function control(f, v) {
  const a = `id="f-${f.k}" name="${f.k}" ${f.req ? 'required' : ''}`;
  if (f.type === 'select') return `<select ${a}>${(typeof f.opts === 'function' ? f.opts() : f.opts).map(([o, l]) => `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(pick(l))}</option>`).join('')}</select>`;
  if (f.type === 'textarea') return `<textarea ${a} rows="3" dir="auto">${esc(v)}</textarea>`;
  if (f.type === 'number') return `<input ${a} type="number" inputmode="decimal" min="${f.min ?? 0}" ${f.max ? `max="${f.max}"` : ''} step="${f.step || 'any'}" value="${esc(v)}" dir="ltr">`;
  return `<input ${a} type="${f.type || 'text'}" value="${esc(v)}" ${f.type && f.type !== 'text' ? 'dir="ltr"' : 'dir="auto"'} maxlength="200">`;
}
const fieldsHtml = (fields, value) => fields.map(f => `<div class="field${f.half ? ' half' : ''}"><label for="f-${f.k}">${pick(f.l)}</label>${control(f, value[f.k] ?? f.def ?? '')}</div>`).join('');
const readForm = (form, fields) => Object.fromEntries(fields.map(f => { const v = form.elements.namedItem(f.k).value.trim(); return [f.k, f.type === 'number' ? Number(v) || 0 : v]; }));
// save(values) may return a message: the form then stays open and shows it.
function openForm({ title, fields, value = {}, save, remove }) {
  const d = $('#dialog');
  d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><div class="fields">${fieldsHtml(fields, value)}</div><p class="error" role="alert"></p>
<div class="row"><button class="btn">${L('Enregistrer', 'حفظ')}</button><button type="button" class="link" data-close>${L('Annuler', 'إلغاء')}</button>${remove ? `<button type="button" class="link danger" data-remove>${L('Supprimer', 'حذف')}</button>` : ''}</div></form>`;
  const form = $('form', d);
  form.onsubmit = e => { e.preventDefault(); const err = save({ ...value, ...readForm(form, fields) }); if (typeof err === 'string') $('.error', d).textContent = err; else if (err !== false) d.close(); };
  $('[data-close]', d).onclick = () => d.close();
  if (remove) $('[data-remove]', d).onclick = () => { if (confirm(L('Supprimer définitivement ?', 'حذف نهائي؟'))) { d.close(); remove(); } };
  d.showModal();
}
// rest(record) is what is still owed. A payment above it is refused.
function payForm(coll, id, rest) {
  const x = byId(coll, id);
  openForm({ title: L(`Paiement de ${x.name}`, `دفعة ${x.name}`), fields: [{ k: 'amount', l: [`Montant reçu (reste ${dh(rest(x))})`, `المبلغ (الباقي ${dh(rest(x))})`], type: 'number', min: 1, req: true }], save: v => (v.amount > rest(x) ? L('Ce montant dépasse le reste.', 'المبلغ أكبر من الباقي.') : patch(coll, id, { paid: x.paid + v.amount })) });
}

function settingsView() {
  return `<h2>${L('Réglages', 'الإعدادات')}</h2><form id="settings"><div class="fields">${fieldsHtml(def.settings, db.settings)}</div><button class="btn">${L('Enregistrer', 'حفظ')}</button></form>
<h2>${L('Vos données', 'بياناتك')}</h2><p>${L('Tout reste sur ce téléphone. Personne d’autre n’y a accès, AtoClick non plus. Gardez une copie chaque semaine.', 'كل شيء يبقى على هذا الهاتف، ولا أحد يطّلع عليه، ولا حتى AtoClick. احفظ نسخة كل أسبوع.')}</p>
<div class="row">${act('backup', '', L('Garder une copie', 'حفظ نسخة'), 'btn')}<label class="link">${L('Reprendre une copie', 'استرجاع نسخة')}<input type="file" id="restore" accept=".json,application/json" hidden></label></div>
<div class="row">${act('wipe', '', L('Tout effacer et commencer avec mes clients', 'مسح الكل والبدء بزبائني'), 'link danger')}</div>`;
}
function render() {
  const views = [...def.views, { id: 'settings', l: ['Réglages', 'الإعدادات'], html: settingsView }];
  const v = views.find(x => x.id === view) || views[0]; view = v.id;
  document.documentElement.lang = lang; document.documentElement.dir = L('ltr', 'rtl');
  const [big, small] = def.headline();
  $('#head').innerHTML = `<div class="top"><b dir="ltr">${esc(SHOP.name)}</b><button type="button" class="link" data-do="lang">${L('العربية', 'Français')}</button></div><p class="big">${big}</p><p>${small}</p>`;
  $('#demo').hidden = !db.demo;
  $('#demo').innerHTML = `${L('Exemple : noms et prix inventés.', 'مثال: الأسماء والأثمنة غير حقيقية.')} ${act('wipe', '', L('Commencer avec les miens', 'ابدأ ببياناتي'))}`;
  $('#main').innerHTML = v.html();
  $('#tabs').innerHTML = views.map(x => `<button type="button" data-tab="${x.id}" ${x.id === view ? 'aria-current="page"' : ''}>${pick(x.l)}</button>`).join('');
}
async function shareFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast(L('Fichier enregistré dans vos téléchargements.', 'حُفظ الملف في التنزيلات.'));
}
const colls = () => Object.keys(def.seed()).filter(k => k !== 'settings');
function validBackup(x) { return x && typeof x === 'object' && x.settings && typeof x.settings === 'object' && colls().every(k => Array.isArray(x[k]) && x[k].every(r => r && typeof r === 'object' && typeof r.id === 'string')); }
const common = {
  lang() { lang = L('ar', 'fr'); if (!read(KEY)) db = { ...def.seed(), demo: true }; try { localStorage.setItem(LANG_KEY, lang); } catch { /* the choice just will not be remembered */ } render(); },
  backup() { shareFile(new Blob([JSON.stringify({ ...db, tool: SHOP.slug })], { type: 'application/json' }), `${SHOP.slug}-${today()}.json`); },
  wipe() { if (confirm(L('Effacer la liste affichée et partir de zéro ? Vos réglages restent.', 'مسح القائمة الحالية والبدء من الصفر؟ تبقى الإعدادات.'))) { ui = {}; view = def.views[0].id; commit({ settings: db.settings, demo: false, ...Object.fromEntries(colls().map(k => [k, []])) }); } },
};
function tool(d) {
  def = d;
  const raw = read(KEY); let saved = null;
  if (raw) try { saved = JSON.parse(raw); } catch { try { localStorage.setItem(KEY + '-illisible', raw); } catch { /* nothing more can be saved */ } }
  const seed = def.seed();
  db = validBackup(saved) ? { ...saved, settings: { ...seed.settings, ...saved.settings } } : { ...seed, demo: true };
  render();
}
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]'); if (tab) { view = tab.dataset.tab; ui = {}; render(); scrollTo(0, 0); return; }
  const b = e.target.closest('[data-do]'); if (!b) return;
  const run = (def.actions || {})[b.dataset.do] || common[b.dataset.do];
  if (b.tagName === 'A') setTimeout(() => run(b.dataset.id), 300); else run(b.dataset.id, b);
});
document.addEventListener('input', e => {
  if (e.target.matches('[data-search]')) { const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('[data-q]').forEach(x => { x.hidden = !x.dataset.q.toLowerCase().includes(q); }); }
});
document.addEventListener('change', async e => {
  if (e.target.dataset.set) { ui = { ...ui, [e.target.dataset.set]: e.target.value }; render(); }
  if (e.target.id === 'restore' && e.target.files[0]) {
    try {
      const { tool: from, ...x } = JSON.parse(await e.target.files[0].text());
      if (from !== SHOP.slug || !validBackup(x)) throw new Error('format');
      if (confirm(L('Remplacer la liste actuelle par cette copie ?', 'استبدال القائمة الحالية بهذه النسخة؟'))) commit(x);
    } catch { toast(L('Ce fichier n’est pas une copie de cet outil.', 'هذا الملف ليس نسخة من هذه الأداة.')); }
    e.target.value = '';
  }
});
document.addEventListener('submit', e => { if (e.target.id === 'settings') { e.preventDefault(); if (commit({ ...db, settings: { ...db.settings, ...readForm(e.target, def.settings) } })) toast(L('Réglages enregistrés.', 'حُفظت الإعدادات.')); } });
if ('serviceWorker' in navigator) {
  // The first visit loads before the worker is ready: ask for the same files again so they are kept for offline use.
  navigator.serviceWorker.addEventListener('controllerchange', () => [location.href.split('#')[0], ...performance.getEntriesByType('resource').map(r => r.name)].forEach(u => fetch(u).catch(() => { /* kept on a later visit */ })), { once: true });
  navigator.serviceWorker.register('sw.js').catch(() => { /* works online without it */ });
}
