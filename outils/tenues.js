// Negafa: which outfit is free on which date, so one takchita is never promised to two brides.
const SLOTS = ['o1', 'o2', 'o3', 'o4', 'o5'], worn = w => SLOTS.map(k => w[k]).filter(Boolean);
const outfit = id => (byId('outfits', id) || { name: '?' }).name, restOf = w => Math.max(0, w.price - w.paid), until = w => diff(today(), w.day);
const next = () => db.weddings.filter(w => until(w) >= 0).sort((a, b) => a.day.localeCompare(b.day)), shown = () => ui.day || today();
const taken = (o, d, except) => Logic.outfitTaken(db.weddings.map(w => ({ id: w.id, day: w.day, outfits: worn(w) })), o, d, db.settings.gap, except);
const fields = () => [
  { k: 'name', l: ['Mariée', 'العروس'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'day', l: ['Date', 'التاريخ'], type: 'date', req: true, half: true }, { k: 'place', l: ['Salle ou adresse', 'القاعة أو العنوان'], half: true },
  ...SLOTS.map((k, i) => ({ k, l: [`Tenue ${i + 1}`, `اللباس ${i + 1}`], type: 'select', opts: [['', ['Aucune', 'بدون']], ...db.outfits.map(o => [o.id, o.name])], half: i > 0 })),
  { k: 'note', l: ['Taille, bijoux, ammariya', 'المقاس، المجوهرات، العمارية'], type: 'textarea' }, { k: 'price', l: ['Prix total (DH)', 'الثمن الكلي (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Avance reçue (DH)', 'العربون (درهم)'], type: 'number', half: true },
];
const check = v => {
  const l = worn(v); if (new Set(l).size < l.length) return L('La même tenue est choisie deux fois.', 'اخترت نفس اللباس مرتين.');
  if (v.paid > v.price) return L('L’avance dépasse le prix.', 'العربون أكبر من الثمن.');
  const hit = l.map(o => [o, taken(o, v.day, v.id)]).find(x => x[1]);
  if (hit) { const w = byId('weddings', hit[1].id); return L(`« ${outfit(hit[0])} » est déjà prise par ${w.name}, le ${day(w.day)}.`, `«${outfit(hit[0])}» محجوز لـ ${w.name} يوم ${day(w.day)}.`); }
  return put('weddings', v);
};
const text = w => L(`Bonjour ${w.name}, tout est noté chez ${SHOP.name} pour votre grand jour, ${day(w.day, { weekday: 'long', day: 'numeric', month: 'long' })}.\nVos tenues :\n${worn(w).map(o => `- ${outfit(o)}`).join('\n')}\n${w.note ? `${w.note}\n` : ''}Reste à payer : ${dh(restOf(w))}\nVous voulez changer quelque chose ? Écrivez-nous.`, `السلام عليكم ${w.name}، كل شيء مسجل عند ${SHOP.name} ليومكم الكبير، ${day(w.day, { weekday: 'long', day: 'numeric', month: 'long' })}.\nألبستكم:\n${worn(w).map(o => `- ${outfit(o)}`).join('\n')}\n${w.note ? `${w.note}\n` : ''}الباقي: ${dh(restOf(w))}\nتريدون تغيير شيء؟ راسلونا.`);
const card = w => `<div class="item" data-q="${esc([w.name, w.phone, w.place].join(' '))}"><h3>${esc(w.name)}<span>${late(until(w))}</span></h3><p>${day(w.day, { weekday: 'long', day: 'numeric', month: 'long' })}${w.place ? `, ${esc(w.place)}` : ''}</p><p>${worn(w).map(o => esc(outfit(o))).join(', ') || L('Tenues à choisir', 'لم تختر الألبسة بعد')}</p>${w.note ? `<p>${esc(w.note)}</p>` : ''}<p>${restOf(w) ? `${L('Reste', 'الباقي')} <b>${dh(restOf(w))}</b>` : L('Tout est payé', 'كل شيء مدفوع')}</p>
<div class="row">${waBtn(w.phone, text(w), L('Lui confirmer', 'أكّدي لها'))}${restOf(w) ? act('pay', w.id, L('Paiement', 'دفعة')) : ''}${act('edit', w.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), N = L(['Takchita verte', 'Lebssa Fassia', 'Caftan rouge', 'Tenue soussia', 'Robe blanche', 'Takchita dorée'], ['تكشيطة خضراء', 'لبسة فاسية', 'قفطان أحمر', 'لبسة سوسية', 'فستان أبيض', 'تكشيطة ذهبية']);
    const w = (id, name, d, o, price, paid, note = '') => ({ id, name, phone: '', day: addDays(t, d), place: L('Salle Exemple', 'قاعة مثال'), ...Object.fromEntries(SLOTS.map((k, i) => [k, o[i] || ''])), price, paid, note });
    return { settings: { gap: 2 }, weddings: [w('w1', 'Salma', 4, ['1', '2', '5'], 6000, 3000, L('Taille 38', 'المقاس 38')), w('w2', 'Hajar', 5, ['3', '4'], 4500, 1000), w('w3', 'Imane', 19, ['1', '3', '4', '6'], 8000, 2000)], outfits: N.map((name, i) => ({ id: String(i + 1), name })) };
  },
  settings: [{ k: 'gap', l: ['Jours entre deux sorties d’une tenue', 'الأيام بين خروجين لنفس اللباس'], type: 'number', max: 30, step: 1 }],
  headline() { const l = next(); return [dh(sum(l, restOf)), L(`à encaisser. Mariages à venir : ${l.length}`, `للتحصيل. الأعراس القادمة: ${l.length}`)]; },
  views: [
    { id: 'next', l: ['Mariages', 'الأعراس'], html: () => `<div class="row">${act('add', '', L('Nouvelle mariée', 'عروس جديدة'), 'btn')}</div><h2>${L('Les prochains mariages', 'الأعراس القادمة')}</h2>${searchBox()}${next().map(card).join('') || empty('Aucun mariage prévu.', 'لا أعراس قادمة.')}` },
    { id: 'free', l: ['Libre le…', 'المتاح يوم…'], html: () => `<h2>${L('Elle demande une date', 'تسأل عن تاريخ')}</h2><input type="date" data-set="day" value="${shown()}" aria-label="${L('Date', 'التاريخ')}" dir="ltr">${db.outfits.map(o => { const b = taken(o.id, shown()); return `<div class="item"><h3>${esc(o.name)}<span class="${b ? 'late' : ''}">${b ? L('Prise', 'محجوز') : L('Libre', 'متاح')}</span></h3>${b ? `<p>${esc(byId('weddings', b.id).name)}, ${day(b.day)}</p>` : ''}</div>`; }).join('') || empty('Ajoutez d’abord vos tenues.', 'أضيفي الألبسة أولًا.')}` },
    { id: 'rack', l: ['Tenues', 'الألبسة'], html: () => `<div class="row">${act('addOutfit', '', L('Ajouter une tenue', 'إضافة لباس'), 'btn')}</div><h2>${L('Vos tenues', 'ألبستكم')}</h2>${db.outfits.map(o => `<div class="item"><h3>${esc(o.name)}<span>${L('sorties', 'مرات الخروج')}${colon()}${db.weddings.filter(w => worn(w).includes(o.id)).length}</span></h3><div class="row">${act('editOutfit', o.id, L('Modifier', 'تعديل'))}</div></div>`).join('') || empty('Ajoutez votre première tenue.', 'أضيفي أول لباس.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle mariée', 'عروس جديدة'), fields: fields(), value: { day: shown() }, save: check }); },
    edit(id) { const v = byId('weddings', id); openForm({ title: v.name, fields: fields(), value: v, save: check, remove: () => drop('weddings', id) }); },
    addOutfit() { openForm({ title: L('Nouvelle tenue', 'لباس جديد'), fields: [{ k: 'name', l: ['Nom de la tenue', 'اسم اللباس'], req: true }], save: v => put('outfits', v) }); },
    editOutfit(id) { const v = byId('outfits', id); openForm({ title: v.name, fields: [{ k: 'name', l: ['Nom de la tenue', 'اسم اللباس'], req: true }], value: v, save: x => put('outfits', x), remove: () => (next().some(w => worn(w).includes(id)) ? toast(L('Cette tenue est réservée pour un mariage à venir.', 'هذا اللباس محجوز لعرس قادم.')) : drop('outfits', id)) }); },
    pay(id) { payForm('weddings', id, restOf); },
  },
});
