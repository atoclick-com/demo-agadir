// Photo studio: shoots, the date each client was promised the photos, and what is left to pay before delivery.
const TYPES = [['portrait', ['Portrait', 'بورتريه']], ['product', ['Produits', 'منتجات']], ['family', ['Famille', 'عائلة']], ['event', ['Événement', 'مناسبة']], ['class', ['Atelier photo', 'ورشة تصوير']]];
const typeName = s => pick((TYPES.find(t => t[0] === s.type) || TYPES[0])[1]), restOf = s => Math.max(0, s.price - s.paid);
const booked = () => db.shoots.filter(s => s.step === 'booked').sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)), editing = () => db.shoots.filter(s => s.step === 'edit').sort((a, b) => a.due.localeCompare(b.due));
const FIELDS = [
  { k: 'name', l: ['Client', 'الزبون'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'type', l: ['Séance', 'نوع الحصة'], type: 'select', opts: TYPES, half: true }, { k: 'place', l: ['Lieu', 'المكان'], half: true },
  { k: 'day', l: ['Date', 'التاريخ'], type: 'date', req: true, half: true }, { k: 'time', l: ['Heure', 'الساعة'], type: 'time', req: true, half: true }, { k: 'note', l: ['Idées, tenues, nombre de photos', 'أفكار، ملابس، عدد الصور'], type: 'textarea' },
  { k: 'price', l: ['Prix (DH)', 'الثمن (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Acompte reçu (DH)', 'العربون (درهم)'], type: 'number', half: true },
];
const check = v => { const o = v.step === 'booked' && db.shoots.find(s => s.id !== v.id && s.step === 'booked' && s.day === v.day && s.time === v.time); return v.paid > v.price ? L('L’acompte dépasse le prix.', 'العربون أكبر من الثمن.') : o ? L(`${o.name} a déjà cette heure.`, `هذه الساعة محجوزة لـ ${o.name}.`) : put('shoots', v); };
const bookText = s => L(`Bonjour ${s.name}, votre séance ${typeName(s).toLowerCase()} est notée : ${day(s.day, { weekday: 'long', day: 'numeric', month: 'long' })} à ${s.time}${s.place ? `, ${s.place}` : ''}.\n${s.note ? `${s.note}\n` : ''}Reste à payer : ${dh(restOf(s))}. À bientôt, ${SHOP.name}`, `السلام عليكم ${s.name}، حصة ${typeName(s)} مسجلة: ${day(s.day, { weekday: 'long', day: 'numeric', month: 'long' })} على الساعة ${s.time}${s.place ? `، ${s.place}` : ''}.\n${s.note ? `${s.note}\n` : ''}الباقي: ${dh(restOf(s))}. إلى اللقاء، ${SHOP.name}`);
const payText = s => L(`Bonjour ${s.name}, vos photos sont prêtes et on a hâte de vous les montrer. Il reste ${dh(restOf(s))} à régler, puis je vous envoie le lien. ${SHOP.name}`, `السلام عليكم ${s.name}، صوركم جاهزة ونتشوق لتروها. بقي ${dh(restOf(s))}، ثم أرسل لكم الرابط. ${SHOP.name}`);
const linkText = s => L(`Bonjour ${s.name}, voici vos photos : ${s.link}\nPensez à les télécharger. Si elles vous plaisent, un avis Google nous aide beaucoup. ${SHOP.name}`, `السلام عليكم ${s.name}، هذه صوركم: ${s.link}\nلا تنسوا تحميلها. إذا أعجبتكم، تقييم على Google يساعدنا كثيرًا. ${SHOP.name}`);
const row = (s, tag, cls, buttons) => `<div class="item" data-q="${esc([s.name, s.phone].join(' '))}"><h3>${esc(s.name)}<span class="${cls}">${tag}</span></h3><p>${typeName(s)}${s.place ? `, ${esc(s.place)}` : ''}</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}<p>${restOf(s) ? `${L('Reste', 'الباقي')} <b>${dh(restOf(s))}</b>` : L('Tout est payé', 'كل شيء مدفوع')}</p><div class="row">${buttons}${restOf(s) ? act('pay', s.id, L('Paiement', 'دفعة')) : ''}${act('edit', s.id, L('Modifier', 'تعديل'))}</div></div>`;
const shoot = s => row(s, `${day(s.day)}, <bdi>${esc(s.time)}</bdi>`, s.day < today() ? 'late' : '', `${waBtn(s.phone, bookText(s), L('Confirmer', 'أكّد الموعد'))}${act('shot', s.id, L('Photos prises', 'تم التصوير'))}`);
const deliver = s => { const n = diff(today(), s.due); return row(s, late(n), n < 0 ? 'late' : '', `${restOf(s) ? waBtn(s.phone, payText(s), L('Demander le reste', 'اطلب الباقي')) : ''}${act('out', s.id, L('Livrer', 'تسليم'), restOf(s) ? 'link' : 'btn')}`); };
const past = s => row(s, `${L('Livré le', 'سُلّمت يوم')} ${day(s.outOn)}`, '', waBtn(s.phone, linkText(s), L('Envoyer le lien', 'أرسل الرابط')));
tool({
  seed() {
    const t = today(), s = (id, name, type, d, time, price, paid, step, x = {}) => ({ id, name, phone: '', type, place: L('Studio', 'الاستوديو'), day: addDays(t, d), time, note: '', price, paid, step, due: '', link: '', outOn: '', ...x });
    return { settings: { days: 7 }, shoots: [s('1', 'Mme Ghita', 'portrait', 0, '15:00', 500, 200, 'booked', { note: L('2 tenues, 10 photos', 'لباسان، 10 صور') }), s('2', 'Boutique Exemple', 'product', 1, '11:00', 1200, 0, 'booked', { note: L('20 produits, fond blanc', '20 منتجًا، خلفية بيضاء') }), s('3', 'Famille Exemple', 'family', -9, '16:00', 800, 400, 'edit', { due: addDays(t, -2) }), s('4', 'M. Amine', 'portrait', -3, '12:00', 400, 400, 'edit', { due: addDays(t, 4) }), s('5', 'Café Exemple', 'product', -15, '14:00', 900, 900, 'out', { outOn: addDays(t, -6), link: 'https://exemple.ma/photos' })] };
  },
  settings: [{ k: 'days', l: ['Délai de livraison habituel (jours)', 'مدة التسليم المعتادة (يوم)'], type: 'number', min: 1, max: 90, step: 1, req: true }],
  headline() { const l = editing(); return [L(`${l.length} à livrer`, `للتسليم: ${l.length}`), L(`Reste à encaisser : ${dh(sum(db.shoots, restOf))}`, `الباقي للتحصيل: ${dh(sum(db.shoots, restOf))}`)]; },
  views: [
    { id: 'plan', l: ['Séances', 'الحصص'], html: () => `<div class="row">${act('add', '', L('Nouvelle séance', 'حصة جديدة'), 'btn')}</div><h2>${L('Prochaines séances', 'الحصص القادمة')}</h2>${booked().map(shoot).join('') || empty('Aucune séance prévue.', 'لا توجد حصص.')}` },
    { id: 'due', l: ['À livrer', 'للتسليم'], html: () => `<h2>${L('Ils attendent leurs photos', 'ينتظرون صورهم')}</h2>${editing().map(deliver).join('') || empty('Tout est livré.', 'كل الصور سُلّمت.')}` },
    { id: 'out', l: ['Livrées', 'المسلَّمة'], html: () => `<h2>${L('Séances livrées', 'حصص سُلّمت')}</h2>${searchBox()}${db.shoots.filter(s => s.step === 'out').map(past).join('') || empty('Rien pour l’instant.', 'لا شيء حاليًا.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle séance', 'حصة جديدة'), fields: FIELDS, value: { day: today(), time: '11:00', step: 'booked', due: '', link: '', outOn: '' }, save: check }); },
    edit(id) { const v = byId('shoots', id); openForm({ title: v.name, fields: FIELDS, value: v, save: check, remove: () => drop('shoots', id) }); },
    shot(id) { const due = addDays(today(), db.settings.days); if (patch('shoots', id, { step: 'edit', due })) toast(L(`Photos promises pour le ${day(due)}.`, `موعد تسليم الصور: ${day(due)}.`)); },
    out(id) { openForm({ title: L('Livrer les photos', 'تسليم الصور'), fields: [{ k: 'link', l: ['Lien des photos (Drive, WeTransfer…)', 'رابط الصور (Drive أو WeTransfer…)'], type: 'url', req: true }], save: v => { if (patch('shoots', id, { ...v, step: 'out', outOn: today() })) { view = 'out'; render(); } } }); },
    pay(id) { payForm('shoots', id, restOf); },
  },
});
