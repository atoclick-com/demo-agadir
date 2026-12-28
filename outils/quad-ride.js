// Agadir Quad & Ride: the day's rides by time slot, without promising the same quad twice.
const LANGS = [['en', ['Anglais', 'الإنجليزية']], ['fr', ['Français', 'الفرنسية']]];
const slots = () => db.settings.times.split(',').map(s => s.trim()).filter(s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s));
const shown = () => ui.day || today(), rides = d => db.rides.filter(r => r.day === d).sort((a, b) => a.time.localeCompare(b.time));
const rest = r => Math.max(0, r.price - r.deposit);
const fields = v => [
  { k: 'name', l: ['Nom', 'الاسم'], req: true }, { k: 'phone', l: ['WhatsApp, avec l’indicatif (+33…)', 'واتساب مع رمز الدولة (+33…)'], type: 'tel' },
  { k: 'day', l: ['Date', 'التاريخ'], type: 'date', req: true, half: true }, { k: 'time', l: ['Départ', 'الانطلاق'], type: 'select', half: true, opts: [...new Set([...slots(), ...(v ? [v.time] : [])])].map(s => [s, s]) },
  { k: 'quads', l: ['Quads', 'عدد الكوادات'], type: 'number', min: 1, step: 1, def: 1, req: true, half: true }, { k: 'people', l: ['Personnes', 'عدد الأشخاص'], type: 'number', min: 1, step: 1, def: 2, req: true, half: true },
  { k: 'hotel', l: ['Hôtel ou lieu de prise en charge', 'الفندق أو مكان الالتقاء'] }, { k: 'price', l: ['Prix total (DH)', 'الثمن الكلي (درهم)'], type: 'number', req: true, half: true }, { k: 'deposit', l: ['Acompte reçu (DH)', 'العربون (درهم)'], type: 'number', half: true },
  { k: 'msg', l: ['Langue du client', 'لغة الزبون'], type: 'select', opts: LANGS },
];
const long = (d, l) => new Intl.DateTimeFormat(l === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00'));
const confirmText = r => (r.msg === 'fr'
  ? `Bonjour ${r.name}, votre sortie quad est confirmée !\n${long(r.day, 'fr')} à ${r.time}\n${r.quads} quad(s), ${r.people} personne(s)\n${r.hotel ? `Prise en charge : ${r.hotel}\n` : ''}Reste à payer sur place : ${num(rest(r))} DH\nPrévoyez des chaussures fermées et des lunettes. À bientôt, ${SHOP.name}`
  : `Hi ${r.name}, your quad ride is confirmed!\n${long(r.day, 'en')} at ${r.time}\n${r.quads} quad(s), ${r.people} person(s)\n${r.hotel ? `Pick-up: ${r.hotel}\n` : ''}Left to pay on the day: ${num(rest(r))} MAD\nPlease wear closed shoes and bring sunglasses. See you soon, ${SHOP.name}`);
const reviewText = r => (r.msg === 'fr' ? `Bonjour ${r.name}, merci d’avoir roulé avec nous ! Si vous avez une minute, votre avis Google nous aide beaucoup : ${db.settings.review}` : `Hi ${r.name}, thanks for riding with us! If you have a minute, a Google review really helps: ${db.settings.review}`);
const driver = d => `${SHOP.name}, ${day(d)}\n${rides(d).map(r => `${r.time} | ${r.hotel || L('sur place', 'في المكان')} | ${r.name}, ${r.people} ${L('pers.', 'أشخاص')}, ${r.quads} quad | ${r.phone || '-'} | ${L('reste', 'الباقي')} ${num(rest(r))} DH`).join('\n')}`;
const card = r => `<div class="item"><h3>${esc(r.name)}<span>${L(`${r.quads} quad${r.quads > 1 ? 's' : ''}`, `الكوادات: ${r.quads}`)}</span></h3><p>${r.people} ${L('pers.', 'أشخاص')}${r.hotel ? `, ${esc(r.hotel)}` : ''}. ${L('Reste', 'الباقي')} ${dh(rest(r))}</p>
<div class="row">${r.day < today() && db.settings.review ? waBtn(r.phone, reviewText(r), L('Demander un avis', 'اطلب تقييمًا')) : waBtn(r.phone, confirmText(r), L('Confirmer', 'أكّد له'))}${act('edit', r.id, L('Modifier', 'تعديل'))}</div></div>`;
function dayView() {
  const d = shown(), list = rides(d), fleet = db.settings.fleet, times = [...new Set([...slots(), ...list.map(r => r.time)])].sort();
  return `<div class="row">${act('add', '', L('Nouvelle réservation', 'حجز جديد'), 'btn')}<input type="date" data-set="day" value="${d}" aria-label="${L('Jour', 'اليوم')}" dir="ltr" style="width:auto"></div>
${times.map(t => { const n = Logic.quadsLeft(list, d, t, fleet); return `<h2><bdi>${t}</bdi>${L(' : ', ': ')}${n > 0 ? L(`${n} quad${n > 1 ? 's libres' : ' libre'}`, `المتاح ${n}`) : L('complet', 'ممتلئ')}</h2><div class="bar" aria-hidden="true">${Array.from({ length: Math.min(fleet, 40) }, (_, i) => `<i class="${i < fleet - n ? 'on' : ''}"></i>`).join('')}</div>${list.filter(r => r.time === t).map(card).join('')}`; }).join('')}
${list.length ? `<h2>${L('Le chauffeur', 'السائق')}</h2><p>${L('Tous les hôtels, heures et restes à payer, en un message.', 'كل الفنادق والساعات والباقي في رسالة واحدة.')}</p><div class="row">${waBtn(db.settings.driver, driver(d), L('Envoyer la tournée', 'أرسل الجولة'))}</div>` : ''}`;
}
const check = v => { const n = Logic.quadsLeft(db.rides, v.day, v.time, db.settings.fleet, v.id); return v.quads > n ? L(`Il ne reste que ${n} quads à ${v.time} ce jour-là.`, `لم يبق إلا ${n} كوادات على الساعة ${v.time} في ذلك اليوم.`) : v.deposit > v.price ? L('L’acompte dépasse le prix.', 'العربون أكبر من الثمن.') : put('rides', v); };
tool({
  seed() {
    const t = today(), r = (id, d, time, name, quads, people, hotel, deposit, msg) => ({ id, day: addDays(t, d), time, name, phone: '', quads, people, hotel, price: quads * 300, deposit, msg });
    return { settings: { fleet: 10, times: '09:00, 15:00, 17:00', unit: 300, driver: '', review: '' }, rides: [r('1', 0, '09:00', 'Emma', 2, 4, 'Hôtel Exemple 1', 200, 'en'), r('2', 0, '09:00', 'Famille Martin', 3, 5, 'Hôtel Exemple 2', 300, 'fr'), r('3', 0, '15:00', 'Oliver', 4, 4, 'Riad Exemple', 0, 'en'), r('4', 0, '17:00', 'Groupe Exemple', 10, 14, 'Hôtel Exemple 1', 1000, 'en'), r('5', 1, '09:00', 'Julie', 1, 2, 'Taghazout', 100, 'fr')] };
  },
  settings: [{ k: 'fleet', l: ['Quads disponibles', 'عدد الكوادات'], type: 'number', min: 1, max: 200, step: 1, req: true, half: true }, { k: 'unit', l: ['Prix par quad (DH)', 'ثمن الكواد (درهم)'], type: 'number', req: true, half: true }, { k: 'times', l: ['Départs, séparés par des virgules', 'ساعات الانطلاق، بينها فاصلة'], req: true }, { k: 'driver', l: ['WhatsApp du chauffeur', 'واتساب السائق'], type: 'tel' }, { k: 'review', l: ['Lien de vos avis Google', 'رابط تقييمات Google'], type: 'url' }],
  headline() { const l = rides(shown()); return [`${sum(l, r => r.people)} ${L('personnes', 'شخصًا')}`, `${day(shown())}. ${L(`Encore ${dh(sum(l, rest))} à encaisser`, `بقي ${dh(sum(l, rest))} للتحصيل`)}`]; },
  views: [{ id: 'day', l: ['Le jour', 'اليوم'], html: dayView }, { id: 'next', l: ['À venir', 'القادم'], html: () => { const l = [...new Set(db.rides.map(r => r.day))].filter(d => d >= today()).sort(); return `<h2>${L('Les prochains jours', 'الأيام القادمة')}</h2>${l.map(d => `<div class="item"><h3>${day(d, { weekday: 'long', day: 'numeric', month: 'long' })}<span>${sum(rides(d), r => r.people)} ${L('pers.', 'أشخاص')}</span></h3><div class="row">${act('go', d, L('Voir ce jour', 'عرض اليوم'))}</div></div>`).join('') || empty('Aucune sortie prévue.', 'لا توجد خرجات.')}`; } }],
  actions: {
    add() { if (!slots().length) { toast(L('Ajoutez d’abord vos heures de départ dans Réglages.', 'أضف ساعات الانطلاق في الإعدادات أولًا.')); return; } openForm({ title: L('Nouvelle réservation', 'حجز جديد'), fields: fields(), value: { day: shown(), price: db.settings.unit }, save: check }); },
    edit(id) { const v = byId('rides', id); openForm({ title: v.name, fields: fields(v), value: v, save: check, remove: () => drop('rides', id) }); },
    go(d) { view = 'day'; ui = { day: d }; render(); scrollTo(0, 0); },
  },
});
