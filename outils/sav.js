// Appliance repair: the day's visits, parts on order, and a guarantee everyone can check.
const DEVICES = [['wash', ['Lave-linge', 'آلة الغسيل']], ['fridge', ['Réfrigérateur', 'الثلاجة']], ['oven', ['Four ou cuisinière', 'الفرن أو الطباخة']], ['dish', ['Lave-vaisselle', 'غسالة الأواني']], ['water', ['Chauffe-eau', 'سخان الماء']], ['other', ['Autre appareil', 'جهاز آخر']]];
const device = r => `${pick((DEVICES.find(d => d[0] === r.device) || DEVICES[5])[1])}${r.brand ? ` ${r.brand}` : ''}`;
const restOf = r => Math.max(0, r.price - r.paid), end = r => addMonths(r.doneOn, r.months), covered = r => r.step === 'done' && r.months > 0 && end(r) >= today();
const open = () => db.repairs.filter(r => r.step === 'visit').sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
const FIELDS = [
  { k: 'name', l: ['Client', 'الزبون'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'area', l: ['Quartier et adresse', 'الحي والعنوان'] },
  { k: 'device', l: ['Appareil', 'الجهاز'], type: 'select', opts: DEVICES, half: true }, { k: 'brand', l: ['Marque', 'الماركة'], half: true }, { k: 'fault', l: ['Panne décrite', 'العطل كما وصفه'], req: true },
  { k: 'day', l: ['Jour de visite', 'يوم الزيارة'], type: 'date', req: true, half: true }, { k: 'time', l: ['Heure', 'الساعة'], type: 'time', req: true, half: true },
  { k: 'price', l: ['Prix (DH)', 'الثمن (درهم)'], type: 'number', half: true }, { k: 'paid', l: ['Déjà payé (DH)', 'المدفوع (درهم)'], type: 'number', half: true },
];
const check = v => (v.paid > v.price ? L('Le montant payé dépasse le prix.', 'المدفوع أكبر من الثمن.') : put('repairs', v));
const visitText = r => L(`Bonjour ${r.name}, c’est ${SHOP.name}. Notre technicien passe le ${day(r.day)} à ${r.time} pour votre ${device(r).toLowerCase()} (${r.fault}). Si l’heure ne va pas, répondez ici.`, `السلام عليكم ${r.name}، معكم ${SHOP.name}. يمر التقني يوم ${day(r.day)} على الساعة ${r.time} بخصوص ${device(r)} (${r.fault}). إذا لم يناسبكم الوقت أجيبوا هنا.`);
const partText = r => L(`Bonjour ${r.name}, la pièce de votre ${device(r).toLowerCase()} est arrivée (${r.part}). Quel jour peut-on passer ? ${SHOP.name}`, `السلام عليكم ${r.name}، وصلت قطعة ${device(r)} (${r.part}). أي يوم نمر عندكم؟ ${SHOP.name}`);
const cardText = r => L(`Bonjour ${r.name}, votre bon de garantie ${SHOP.name}\nAppareil : ${device(r)}\nRéparation : ${r.work}\nFaite le ${day(r.doneOn)}\nGarantie jusqu’au ${day(end(r), { day: 'numeric', month: 'long', year: 'numeric' })}\nGardez ce message.`, `السلام عليكم ${r.name}، هذا ضمان ${SHOP.name}\nالجهاز: ${device(r)}\nالإصلاح: ${r.work}\nيوم ${day(r.doneOn)}\nالضمان حتى ${day(end(r), { day: 'numeric', month: 'long', year: 'numeric' })}\nاحتفظوا بهذه الرسالة.`);
const row = (r, info, buttons, tag = '', cls = '') => `<div class="item" data-q="${esc([r.name, r.phone, r.area, r.brand].join(' '))}"><h3>${esc(r.name)}<span class="${cls}">${tag}</span></h3><p>${esc(device(r))}${r.area ? `, ${esc(r.area)}` : ''}</p><p>${info}</p><div class="row">${buttons}${act('edit', r.id, L('Modifier', 'تعديل'))}</div></div>`;
const visit = r => row(r, esc(r.fault), `${waBtn(r.phone, visitText(r), L('Confirmer', 'أكّد الموعد'))}${act('done', r.id, L('Réparé', 'تم الإصلاح'))}${act('part', r.id, L('Pièce à commander', 'قطعة للطلب'))}`, `<bdi>${esc(r.time)}</bdi>`);
const finished = r => row(r, `${esc(r.work)}. ${restOf(r) ? `${L('Reste', 'الباقي')} ${dh(restOf(r))}` : L('Payé', 'مدفوع')}`, `${r.months > 0 ? waBtn(r.phone, cardText(r), L('Envoyer la garantie', 'أرسل الضمان')) : ''}${covered(r) ? act('back', r.id, L('Revient en garantie', 'عاد في الضمان')) : ''}${restOf(r) ? act('pay', r.id, L('Paiement', 'دفعة')) : ''}`, covered(r) ? `${L('Garanti jusqu’au', 'مضمون حتى')} ${day(end(r))}` : L('Garantie finie', 'انتهى الضمان'), covered(r) ? '' : 'late');
function tour() {
  const l = open(), parts = db.repairs.filter(r => r.step === 'part');
  return `<div class="row">${act('add', '', L('Nouvelle demande', 'طلب جديد'), 'btn')}</div>${[...new Set(l.map(r => r.day))].map(d => `<h2 class="${d < today() ? 'late' : ''}">${d === today() ? L('Aujourd’hui', 'اليوم') : day(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${l.filter(r => r.day === d).map(visit).join('')}`).join('') || empty('Aucune visite prévue.', 'لا توجد زيارات.')}
${parts.length ? `<h2>${L('Pièces attendues', 'قطع ننتظرها')}</h2>${parts.map(r => row(r, esc(r.part), `${waBtn(r.phone, partText(r), L('La pièce est là', 'وصلت القطعة'))}${act('plan', r.id, L('Fixer la visite', 'حدد الزيارة'))}`)).join('')}` : ''}`;
}
tool({
  seed() {
    const t = today(), r = (id, name, area, dev, brand, fault, d, time, price, x = {}) => ({ id, name, phone: '', area, device: dev, brand, fault, day: addDays(t, d), time, price, paid: 0, step: 'visit', part: '', work: '', doneOn: '', months: 0, ...x });
    return { settings: { months: 3 }, repairs: [r('1', 'Mme Fatima', 'Hay Mohammadi', 'wash', 'LG', L('Ne vide pas l’eau', 'لا تفرغ الماء'), 0, '10:00', 0), r('2', 'M. Brahim', 'Dakhla', 'fridge', 'Samsung', L('Ne refroidit plus', 'لا تبرد'), 0, '15:30', 0), r('3', 'Café Exemple', 'Talborjt', 'dish', '', L('Fuite', 'تسرب ماء'), 1, '09:30', 0),
      r('4', 'Mme Zahra', 'Founty', 'wash', 'Bosch', L('Ne tourne pas', 'لا تدور'), -2, '11:00', 700, { step: 'part', part: L('Pompe', 'مضخة'), paid: 200 }), r('5', 'M. Hassan', 'Salam', 'wash', 'Whirlpool', L('Bruit fort', 'صوت قوي'), -20, '16:00', 450, { step: 'done', work: L('Roulements changés', 'تغيير الرولمان'), doneOn: addDays(t, -20), months: 3, paid: 450 }), r('6', 'Mme Amina', 'Les Amicales', 'oven', '', L('N’allume pas', 'لا يشتعل'), -8, '12:00', 300, { step: 'done', work: L('Thermostat changé', 'تغيير الترموستات'), doneOn: addDays(t, -8), months: 3, paid: 100 })] };
  },
  settings: [{ k: 'months', l: ['Garantie habituelle (mois, 0 = aucune)', 'الضمان المعتاد (شهر، 0 = بدون)'], type: 'number', max: 24, step: 1 }],
  headline() { const n = open().filter(r => r.day === today()).length, o = db.repairs.filter(r => r.step === 'done' && restOf(r)); return [L(`${n} visite${n > 1 ? 's' : ''}`, `الزيارات: ${n}`), L(`aujourd’hui. Reste à encaisser : ${dh(sum(o, restOf))}`, `اليوم. الباقي للتحصيل: ${dh(sum(o, restOf))}`)]; },
  views: [
    { id: 'tour', l: ['Tournée', 'الجولة'], html: tour },
    { id: 'cover', l: ['Garanties', 'الضمانات'], html: () => `<h2>${L('Est-ce encore garanti ?', 'هل ما زال مضمونًا؟')}</h2>${searchBox()}${db.repairs.filter(r => r.step === 'done').sort((a, b) => b.doneOn.localeCompare(a.doneOn)).map(finished).join('') || empty('Aucune réparation terminée.', 'لا توجد إصلاحات منتهية.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle demande', 'طلب جديد'), fields: FIELDS, value: { day: today(), time: '10:00', step: 'visit', part: '', work: '', doneOn: '', months: 0 }, save: check }); },
    edit(id) { const v = byId('repairs', id); openForm({ title: v.name, fields: FIELDS, value: v, save: check, remove: () => drop('repairs', id) }); },
    done(id) { const r = byId('repairs', id); openForm({ title: L('Réparation terminée', 'انتهى الإصلاح'), fields: [{ k: 'work', l: ['Ce qui a été fait', 'ما تم إصلاحه'], req: true }, { k: 'price', l: ['Prix final (DH)', 'الثمن النهائي (درهم)'], type: 'number', req: true, half: true }, { k: 'months', l: ['Garantie (mois)', 'الضمان (شهر)'], type: 'number', max: 24, step: 1, half: true }], value: { price: r.price || '', months: db.settings.months }, save: v => (v.price < r.paid ? L('Le client a déjà payé plus que ce prix.', 'الزبون دفع أكثر من هذا الثمن.') : patch('repairs', id, { ...v, step: 'done', doneOn: today() })) }); },
    part(id) { openForm({ title: L('Pièce à commander', 'قطعة للطلب'), fields: [{ k: 'part', l: ['Quelle pièce ?', 'أي قطعة؟'], req: true }], save: v => patch('repairs', id, { ...v, step: 'part' }) }); },
    plan(id) { openForm({ title: L('Fixer la visite', 'حدد الزيارة'), fields: FIELDS.filter(f => f.k === 'day' || f.k === 'time'), value: { day: today(), time: '10:00' }, save: v => patch('repairs', id, { ...v, step: 'visit' }) }); },
    back(id) { const { id: _, ...r } = byId('repairs', id); openForm({ title: L('Revient en garantie', 'عاد في الضمان'), fields: FIELDS.filter(f => ['fault', 'day', 'time'].includes(f.k)), value: { fault: L('Garantie : ', 'ضمان: ') + r.work, day: today(), time: '10:00' }, save: v => put('repairs', { ...r, ...v, price: 0, paid: 0, step: 'visit', part: '', work: '', doneOn: '', months: 0 }) }); },
    pay(id) { payForm('repairs', id, restOf); },
  },
});
