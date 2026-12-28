// Caterers: one signed sheet per party, so the plates chosen are the plates served.
const TYPES = [['wedding', ['Mariage', 'زفاف']], ['engaged', ['Fiançailles', 'خطوبة']], ['baby', ['Baptême', 'عقيقة']], ['work', ['Entreprise', 'شركة']], ['other', ['Autre fête', 'مناسبة أخرى']]];
const typeName = e => pick((TYPES.find(t => t[0] === e.type) || TYPES[4])[1]), restOf = e => Math.max(0, e.price - e.paid), until = e => diff(today(), e.day);
const sure = () => db.parties.filter(e => e.step === 'ok' && until(e) >= 0).sort((a, b) => a.day.localeCompare(b.day)), quotes = () => db.parties.filter(e => e.step === 'quote' && until(e) >= 0).sort((a, b) => a.asked.localeCompare(b.asked));
const plates = e => e.menu.split('\n').map(s => s.trim()).filter(Boolean), long = d => day(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const FIELDS = [
  { k: 'name', l: ['Client', 'الزبون'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'type', l: ['Fête', 'المناسبة'], type: 'select', opts: TYPES, half: true }, { k: 'guests', l: ['Invités', 'عدد الضيوف'], type: 'number', min: 1, step: 1, req: true, half: true },
  { k: 'day', l: ['Date', 'التاريخ'], type: 'date', req: true, half: true }, { k: 'place', l: ['Lieu', 'المكان'], half: true }, { k: 'menu', l: ['Menu choisi, un plat par ligne', 'الأطباق المختارة، كل طبق في سطر'], type: 'textarea', req: true },
  { k: 'price', l: ['Prix total (DH)', 'الثمن الكلي (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Avance reçue (DH)', 'العربون (درهم)'], type: 'number', half: true },
];
const full = (d, id) => db.parties.filter(e => e.step === 'ok' && e.day === d && e.id !== id).length >= db.settings.max;
const fullText = d => L(`Le ${day(d)} est déjà complet (${db.settings.max} fête(s)).`, `يوم ${day(d)} ممتلئ (${db.settings.max}).`);
const check = v => (v.paid > v.price ? L('L’avance dépasse le prix.', 'العربون أكبر من الثمن.') : v.step === 'ok' && full(v.day, v.id) ? fullText(v.day) : put('parties', v));
const quoteText = e => L(`Bonjour ${e.name}, merci de votre visite chez ${SHOP.name}. Pour votre fête du ${long(e.day)}, ${e.guests} invités :\n${plates(e).map(p => `- ${p}`).join('\n')}\nTotal : ${dh(e.price)}. La date vous est réservée dès l’avance reçue. On la bloque ?`, `السلام عليكم ${e.name}، شكرًا على زيارتكم لـ ${SHOP.name}. بخصوص حفلكم يوم ${long(e.day)}، ${e.guests} ضيف:\n${plates(e).map(p => `- ${p}`).join('\n')}\nالمجموع: ${dh(e.price)}. نحجز لكم التاريخ عند دفع العربون. هل نؤكده؟`);
const payText = e => L(`Bonjour ${e.name}, votre fête approche : ${long(e.day)}. Il reste ${dh(restOf(e))} à régler. Le menu est-il toujours le même ?\n${plates(e).map(p => `- ${p}`).join('\n')}\n${SHOP.name}`, `السلام عليكم ${e.name}، اقترب موعد حفلكم: ${long(e.day)}. الباقي ${dh(restOf(e))}. هل الأطباق ما زالت كما هي؟\n${plates(e).map(p => `- ${p}`).join('\n')}\n${SHOP.name}`);
const team = e => `${SHOP.name}\n${long(e.day)}\n${typeName(e)}, ${e.guests} ${L('invités', 'ضيف')}\n${e.place || '-'}\n\n${plates(e).map((p, i) => `${i + 1}. ${p}`).join('\n')}`;
const body = e => `<h3>${esc(e.name)}<span>${late(until(e))}</span></h3><p>${typeName(e)}, ${day(e.day, { weekday: 'long', day: 'numeric', month: 'long' })}. ${num(e.guests)} ${L('invités', 'ضيف')}</p><p>${plates(e).map(esc).join(', ')}</p>`;
const party = e => `<div class="item" data-q="${esc([e.name, e.phone, e.place].join(' '))}">${body(e)}<p>${restOf(e) ? `${L('Reste', 'الباقي')} <b>${dh(restOf(e))}</b>` : L('Tout est payé', 'كل شيء مدفوع')}</p><div class="row">${act('sheet', e.id, L('Fiche à signer', 'ورقة للتوقيع'), 'btn')}${act('edit', e.id, L('Modifier', 'تعديل'))}</div><div class="row">${waLink(e.phone, payText(e), L('Rappel au client', 'ذكّر الزبون'))}${waLink(db.settings.chef, team(e), L('Menu à la cuisine', 'الأطباق للمطبخ'))}${restOf(e) ? act('pay', e.id, L('Paiement', 'دفعة')) : ''}</div></div>`;
const quote = e => `<div class="item">${body(e)}<p>${dh(e.price)}. ${L('Devis du', 'عرض يوم')} ${day(e.asked)}</p><div class="row">${waBtn(e.phone, quoteText(e), L('Relancer', 'راسله'))}${act('ok', e.id, L('Avance reçue', 'دفع العربون'))}${act('edit', e.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), M = L(['Pastilla aux fruits de mer', 'Méchoui', 'Poulet aux olives', 'Fruits de saison'], ['بسطيلة بفواكه البحر', 'مشوي', 'دجاج بالزيتون', 'فواكه الموسم']);
    const e = (id, name, type, d, guests, menu, price, paid, step, ago) => ({ id, name, phone: '', type, day: addDays(t, d), guests, place: L('Salle Exemple', 'قاعة مثال'), menu: menu.map(i => M[i]).join('\n'), price, paid, step, asked: addDays(t, -ago) });
    return { settings: { max: 1, chef: '' }, parties: [e('1', 'Famille Exemple', 'wedding', 5, 250, [0, 1, 3], 45000, 20000, 'ok', 60), e('2', 'M. Rachid', 'baby', 12, 80, [2, 3], 14000, 7000, 'ok', 20), e('3', 'Mme Meryem', 'engaged', 26, 120, [0, 2, 3], 22000, 0, 'quote', 6), e('4', 'Société Exemple', 'work', 40, 60, [2, 3], 9000, 0, 'quote', 2)] };
  },
  settings: [{ k: 'max', l: ['Fêtes maximum le même jour', 'أقصى عدد حفلات في اليوم'], type: 'number', min: 1, step: 1, req: true }, { k: 'chef', l: ['WhatsApp de la cuisine', 'واتساب المطبخ'], type: 'tel' }],
  headline() { const l = sure(); return [dh(sum(l, restOf)), L(`à encaisser. Fêtes confirmées : ${l.length}. Devis en attente : ${quotes().length}`, `للتحصيل. حفلات مؤكدة: ${l.length}. عروض تنتظر الجواب: ${quotes().length}`)]; },
  views: [
    { id: 'sure', l: ['Fêtes', 'الحفلات'], html: () => `<div class="row">${act('add', '', L('Nouveau devis', 'عرض جديد'), 'btn')}</div><h2>${L('Prochaines fêtes', 'الحفلات القادمة')}</h2>${searchBox()}${sure().map(party).join('') || empty('Aucune fête confirmée.', 'لا حفلات مؤكدة.')}` },
    { id: 'quote', l: ['Devis', 'العروض'], html: () => `<h2>${L('Ils n’ont pas encore répondu', 'لم يجيبوا بعد')}</h2>${quotes().map(quote).join('') || empty('Aucun devis en attente.', 'لا عروض في الانتظار.')}` },
    { id: 'past', l: ['Passées', 'السابقة'], html: () => `<h2>${L('Fêtes passées', 'الحفلات السابقة')}</h2>${db.parties.filter(e => until(e) < 0).sort((a, b) => b.day.localeCompare(a.day)).map(e => `<div class="item"><h3>${esc(e.name)}<span>${day(e.day)}</span></h3><p>${plates(e).map(esc).join(', ')}</p><p>${dh(e.price)}${restOf(e) && e.step === 'ok' ? `. <b class="late">${L('Reste', 'الباقي')} ${dh(restOf(e))}</b>` : ''}</p><div class="row">${restOf(e) && e.step === 'ok' ? act('pay', e.id, L('Paiement', 'دفعة')) : ''}${act('edit', e.id, L('Modifier', 'تعديل'))}</div></div>`).join('') || empty('Rien pour l’instant.', 'لا شيء حاليًا.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouveau devis', 'عرض جديد'), fields: FIELDS, value: { step: 'quote', asked: today() }, save: v => (full(v.day) ? fullText(v.day) : check(v)) }); },
    edit(id) { const v = byId('parties', id); openForm({ title: v.name, fields: FIELDS, value: v, save: check, remove: () => drop('parties', id) }); },
    ok(id) { const e = byId('parties', id); openForm({ title: L(`Avance de ${e.name}`, `عربون ${e.name}`), fields: [{ k: 'amount', l: ['Avance reçue (DH)', 'العربون المدفوع (درهم)'], type: 'number', min: 1, req: true }], save: v => (full(e.day, id) ? fullText(e.day) : v.amount > restOf(e) ? L('Ce montant dépasse le reste.', 'المبلغ أكبر من الباقي.') : patch('parties', id, { paid: e.paid + v.amount, step: 'ok' })) }); },
    pay(id) { payForm('parties', id, restOf); },
    async sheet(id) {
      const e = byId('parties', id);
      await a4(`fete-${e.day}.pdf`, L('Fiche de la fête', 'ورقة الحفل'), (p, y0) => {
        let y = y0 + 20;
        [[L('Client', 'الزبون'), e.name], [L('Fête', 'المناسبة'), typeName(e)], [L('Date', 'التاريخ'), long(e.day)], [L('Lieu', 'المكان'), e.place || '-'], [L('Invités', 'الضيوف'), num(e.guests)]].forEach(([k, v]) => { p.write(k, 90, y, { size: 28 }); y = p.write(v, 330, y, { size: 30, weight: 700, max: 800 }) + 14; });
        y = p.write(L('Menu choisi', 'الأطباق المختارة'), 90, y + 40, { size: 40, weight: 700, font: '--display' }) + 14;
        const l = plates(e), size = l.length > 12 ? 22 : 30; l.forEach((x, i) => { y = p.write(`${i + 1}.  ${x}`, 90, y, { size, max: 1050 }) + 6; });
        y = Math.max(y + 30, 1190); p.fill(90, y - 45, 1060, 3, css('--dark'));
        [[L('Total', 'المجموع'), e.price], [L('Avance reçue', 'العربون المدفوع'), e.paid], [L('Reste à payer', 'الباقي'), restOf(e)]].forEach(([k, v]) => { p.write(k, 90, y, { size: 30 }); p.write(dh(v), 1150, y, { size: 32, weight: 700, end: true }); y += 52; });
        p.write(L('Tout changement de menu se note ici et se signe des deux côtés.', 'كل تغيير في الأطباق يُكتب هنا ويوقعه الطرفان.'), 90, y + 20, { size: 24 });
        p.write(L('Signature du client', 'توقيع الزبون'), 90, y + 95, { size: 24, weight: 700 }); p.write(SHOP.name, 1150, y + 95, { size: 24, weight: 700, end: true });
      });
    },
  },
});
