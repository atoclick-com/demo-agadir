// Cake orders: the day's production, the exact words on the cake, and last year's birthdays.
const PARTY = [['birthday', ['Anniversaire', 'عيد ميلاد']], ['wedding', ['Mariage ou fiançailles', 'زفاف أو خطوبة']], ['other', ['Autre', 'مناسبة أخرى']]];
const flavours = () => db.settings.flavours.split(',').map(s => s.trim()).filter(Boolean);
const shown = () => ui.day || today(), on = d => db.orders.filter(o => o.day === d).sort((a, b) => a.time.localeCompare(b.time)), restOf = o => Math.max(0, o.price - o.paid);
const again = () => db.orders.filter(o => o.party === 'birthday' && !o.asked).map(o => ({ ...o, left: diff(today(), addMonths(o.day, 12)) })).filter(o => o.left >= 0 && o.left <= 21).sort((a, b) => a.left - b.left);
const fields = v => [
  { k: 'name', l: ['Client', 'الزبون'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true },
  { k: 'day', l: ['Pour le', 'ليوم'], type: 'date', req: true, half: true }, { k: 'time', l: ['Heure de retrait', 'ساعة الاستلام'], type: 'time', req: true, half: true },
  { k: 'cake', l: ['Parfum', 'النكهة'], type: 'select', opts: [...new Set([...flavours(), ...(v ? [v.cake] : [])])].map(f => [f, f]), half: true }, { k: 'parts', l: ['Parts', 'عدد الأشخاص'], type: 'number', min: 1, step: 1, req: true, half: true },
  { k: 'words', l: ['Texte sur le gâteau, tel quel', 'ما يُكتب على الكعكة بالضبط'] }, { k: 'care', l: ['Allergie ou demande', 'حساسية أو طلب خاص'] }, { k: 'party', l: ['Occasion', 'المناسبة'], type: 'select', opts: PARTY },
  { k: 'price', l: ['Prix (DH)', 'الثمن (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Acompte reçu (DH)', 'العربون (درهم)'], type: 'number', half: true },
];
const check = v => {
  if (v.paid > v.price) return L('L’acompte dépasse le prix.', 'العربون أكبر من الثمن.');
  if (on(v.day).filter(o => o.id !== v.id).length >= db.settings.max) return L(`Ce jour-là est complet (${db.settings.max} commandes).`, `هذا اليوم ممتلئ (${db.settings.max} طلبات).`);
  return put('orders', v);
};
const sureText = o => L(`Bonjour ${o.name}, votre commande chez ${SHOP.name} :\n${o.cake}, ${o.parts} parts\nPour le ${day(o.day, { weekday: 'long', day: 'numeric', month: 'long' })} à ${o.time}\n${o.words ? `Texte : « ${o.words} »\n` : ''}${o.care ? `À noter : ${o.care}\n` : ''}Reste à payer : ${dh(restOf(o))}\nRelisez bien le texte et répondez « oui ».`, `السلام عليكم ${o.name}، طلبكم عند ${SHOP.name}:\n${o.cake}، لـ ${o.parts} أشخاص\nيوم ${day(o.day, { weekday: 'long', day: 'numeric', month: 'long' })} على الساعة ${o.time}\n${o.words ? `الكتابة: «${o.words}»\n` : ''}${o.care ? `ملاحظة: ${o.care}\n` : ''}الباقي: ${dh(restOf(o))}\nراجعوا الكتابة جيدًا وأجيبوا بـ«نعم».`);
const doneText = o => L(`Bonjour ${o.name}, votre gâteau est prêt ! On vous attend à ${o.time}. ${restOf(o) ? `Reste à payer : ${dh(restOf(o))}. ` : ''}${SHOP.name}`, `السلام عليكم ${o.name}، كعكتكم جاهزة! في انتظاركم على الساعة ${o.time}. ${restOf(o) ? `الباقي: ${dh(restOf(o))}. ` : ''}${SHOP.name}`);
const againText = o => L(`Bonjour ${o.name}, c’est ${SHOP.name}. L’an dernier, nous avons préparé votre gâteau d’anniversaire (${o.cake}, ${o.parts} parts). La date revient le ${day(addMonths(o.day, 12))}. On vous le refait, ou vous voulez changer de parfum ?`, `السلام عليكم ${o.name}، معكم ${SHOP.name}. السنة الماضية حضّرنا لكم كعكة عيد ميلاد (${o.cake}، لـ ${o.parts} أشخاص). الموعد يعود يوم ${day(addMonths(o.day, 12))}. نعيد نفس الكعكة أم تغيرون النكهة؟`);
const kitchen = d => `${SHOP.name}, ${day(d)}\n${on(d).map(o => `${o.time} | ${o.cake} | ${o.parts} ${L('parts', 'أشخاص')}${o.words ? ` | « ${o.words} »` : ''}${o.care ? ` | ${o.care}` : ''}`).join('\n')}`;
const card = o => `<div class="item" data-q="${esc([o.name, o.phone, o.words].join(' '))}"><h3>${esc(o.name)}<span><bdi>${esc(o.time)}</bdi></span></h3><p>${esc(o.cake)}, ${o.parts} ${L('parts', 'أشخاص')}</p>${o.words ? `<p>« <b>${esc(o.words)}</b> »</p>` : ''}${o.care ? `<p class="late">${esc(o.care)}</p>` : ''}<p>${restOf(o) ? `${L('Reste', 'الباقي')} ${dh(restOf(o))}` : L('Payé', 'مدفوع')}</p>
<div class="row">${o.done ? waBtn(o.phone, doneText(o), L('Dire qu’il est prêt', 'أخبره أنها جاهزة')) : waBtn(o.phone, sureText(o), L('Faire relire', 'أرسل للتأكيد'))}${act('done', o.id, o.done ? L('Pas encore prêt', 'ليست جاهزة بعد') : L('Prêt', 'جاهزة'))}${restOf(o) ? act('pay', o.id, L('Paiement', 'دفعة')) : ''}${act('edit', o.id, L('Modifier', 'تعديل'))}</div></div>`;
function dayView() {
  const d = shown(), l = on(d), kinds = [...new Set(l.map(o => o.cake))];
  return `<div class="row">${act('add', '', L('Nouvelle commande', 'طلب جديد'), 'btn')}<input type="date" data-set="day" value="${d}" aria-label="${L('Jour', 'اليوم')}" dir="ltr" style="width:auto"></div>
${l.length ? `<h2>${L('À préparer', 'للتحضير')}</h2>${kinds.map(k => `<p><b>${esc(k)}</b>${colon()}${sum(l.filter(o => o.cake === k), o => o.parts)} ${L('parts', 'أشخاص')}</p>`).join('')}<div class="row">${waBtn(db.settings.kitchen, kitchen(d), L('Envoyer à la cuisine', 'أرسل للمطبخ'))}</div><h2>${L('Les commandes', 'الطلبات')}</h2>${l.map(card).join('')}` : empty('Aucune commande ce jour-là.', 'لا طلبات في هذا اليوم.')}`;
}
tool({
  seed() {
    const t = today(), F = L(['Fraise', 'Chocolat', 'Citron'], ['فراولة', 'شوكولاتة', 'ليمون']), o = (id, name, d, time, f, parts, words, price, paid, party = 'birthday', care = '') => ({ id, name, phone: '', day: addDays(t, d), time, cake: F[f], parts, words, care, party, price, paid, done: false });
    return { settings: { flavours: F.join(', '), max: 8, kitchen: '' }, orders: [o('1', 'Mme Sanae', 0, '17:00', 0, 12, 'Joyeux anniversaire Lina', 360, 150), o('2', 'M. Adil', 0, '18:30', 1, 20, 'Bravo Yassine', 600, 600, 'other', L('Sans noix', 'بدون جوز')), o('3', 'Mme Rim', 0, '19:00', 0, 8, '', 240, 0), o('4', 'Mme Ikram', 2, '16:00', 2, 30, 'Sara & Mehdi', 1200, 500, 'wedding'), { ...o('5', 'Mme Loubna', 0, '17:00', 1, 10, 'Adam 5', 300, 300), day: addDays(addMonths(t, -12), 9) }, { ...o('6', 'M. Reda', 0, '18:00', 0, 15, 'Maman', 450, 450), day: addDays(addMonths(t, -12), 16) }] };
  },
  settings: [{ k: 'flavours', l: ['Parfums, séparés par des virgules', 'النكهات، بينها فاصلة'], req: true }, { k: 'max', l: ['Commandes maximum par jour', 'أقصى عدد طلبات في اليوم'], type: 'number', min: 1, step: 1, req: true }, { k: 'kitchen', l: ['WhatsApp de la cuisine', 'واتساب المطبخ'], type: 'tel' }],
  headline() { const l = on(shown()); return [L(`${l.length} commande${l.length > 1 ? 's' : ''}`, `الطلبات: ${l.length}`), `${day(shown())}. ${L(`Reste à encaisser : ${dh(sum(l, restOf))}`, `الباقي للتحصيل: ${dh(sum(l, restOf))}`)}`]; },
  views: [
    { id: 'day', l: ['Le jour', 'اليوم'], html: dayView },
    { id: 'next', l: ['À venir', 'القادم'], html: () => { const l = [...new Set(db.orders.map(o => o.day))].filter(d => d > today()).sort(); return `<h2>${L('Les prochains jours', 'الأيام القادمة')}</h2>${l.map(d => `<div class="item"><h3>${day(d, { weekday: 'long', day: 'numeric', month: 'long' })}<span><bdi>${on(d).length} / ${db.settings.max}</bdi></span></h3><div class="row">${act('go', d, L('Voir ce jour', 'عرض اليوم'))}</div></div>`).join('') || empty('Aucune commande à venir.', 'لا طلبات قادمة.')}`; } },
    { id: 'again', l: ['Anniversaires', 'أعياد الميلاد'], html: () => `<h2>${L('Ils fêtent bientôt, comme l’an dernier', 'عيد ميلادهم قريب، كالسنة الماضية')}</h2>${again().map(o => `<div class="item"><h3>${esc(o.name)}<span>${late(o.left)}</span></h3><p>${esc(o.cake)}, ${o.parts} ${L('parts', 'أشخاص')}${o.words ? `, « ${esc(o.words)} »` : ''}</p><div class="row">${waBtn(o.phone, againText(o), L('Lui proposer', 'اقترح عليه'), `data-do="asked" data-id="${esc(o.id)}"`)}</div></div>`).join('') || empty('Personne dans les trois semaines. La liste se remplit avec vos commandes d’anniversaire.', 'لا أحد خلال ثلاثة أسابيع. تمتلئ القائمة من طلبات أعياد الميلاد.')}` },
  ],
  actions: {
    add() { if (!flavours().length) { toast(L('Ajoutez d’abord vos parfums dans Réglages.', 'أضف النكهات في الإعدادات أولًا.')); return; } openForm({ title: L('Nouvelle commande', 'طلب جديد'), fields: fields(), value: { day: shown(), time: '17:00', done: false }, save: check }); },
    edit(id) { const v = byId('orders', id); openForm({ title: v.name, fields: fields(v), value: v, save: check, remove: () => drop('orders', id) }); },
    done(id) { patch('orders', id, { done: !byId('orders', id).done }); },
    asked(id) { patch('orders', id, { asked: today() }); },
    pay(id) { payForm('orders', id, restOf); },
    go(d) { view = 'day'; ui = { day: d }; render(); scrollTo(0, 0); },
  },
});
