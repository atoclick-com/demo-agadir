// Gym: whose membership is ending, and a yes or no at the door.
const PLANS = [['1', ['1 mois', 'شهر']], ['3', ['3 mois', '3 أشهر']], ['12', ['1 an', 'سنة']]];
const left = m => diff(today(), m.until), price = m => db.settings['p' + m.plan] || 0, planName = m => pick((PLANS.find(p => p[0] === m.plan) || PLANS[0])[1]);
const toCall = () => db.members.filter(m => left(m) <= 7 && left(m) >= -45).sort((a, b) => left(a) - left(b));
const NAME = [{ k: 'name', l: ['Nom', 'الاسم'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' }], PLAN = { k: 'plan', l: ['Formule', 'الاشتراك'], type: 'select', opts: () => PLANS.map(([k, l]) => [k, `${pick(l)}, ${dh(db.settings['p' + k])}`]) };
const text = m => (left(m) >= 0
  ? L(`Salut ${m.name}, ton abonnement chez ${SHOP.name} se termine ${left(m) ? `le ${day(m.until)}` : 'aujourd’hui'}. Tu peux le renouveler à l’accueil pour ne pas couper ton rythme. On t’attend !`, `سلام ${m.name}، اشتراكك في ${SHOP.name} ينتهي ${left(m) ? `يوم ${day(m.until)}` : 'اليوم'}. يمكنك تجديده في الاستقبال حتى لا يتوقف تمرينك. نحن في انتظارك!`)
  : L(`Salut ${m.name}, on ne t’a pas vu depuis la fin de ton abonnement, le ${day(m.until)}. Une séance pour reprendre doucement cette semaine ? Dis-nous quel jour. ${SHOP.name}`, `سلام ${m.name}، لم نرك منذ نهاية اشتراكك يوم ${day(m.until)}. ما رأيك في حصة هذا الأسبوع لتعود بهدوء؟ قل لنا أي يوم. ${SHOP.name}`));
const tag = m => (left(m) < 0 ? L(`Fini le ${day(m.until)}`, `انتهى يوم ${day(m.until)}`) : L(`OK jusqu’au ${day(m.until)}`, `ساري حتى ${day(m.until)}`));
const card = m => `<div class="item" data-q="${esc([m.name, m.phone].join(' '))}"><h3>${esc(m.name)}<span class="${left(m) < 0 ? 'late' : ''}">${tag(m)}</span></h3><p>${planName(m)}${m.asked ? `. ${L('Message le', 'رسالة يوم')} ${day(m.asked)}` : ''}</p><div class="row">${left(m) <= 7 ? waBtn(m.phone, text(m), L('Lui écrire', 'راسله'), `data-do="asked" data-id="${esc(m.id)}"`) : ''}${act('renew', m.id, L('Renouveler', 'تجديد'))}${act('edit', m.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), m = (id, name, d, plan) => ({ id, name, phone: '', until: addDays(t, d), plan, asked: '' });
    return { settings: { p1: 200, p3: 540, p12: 1900 }, members: [m('1', 'Mehdi', 2, '1'), m('2', 'Ayoub', -3, '3'), m('3', 'Nabil', -12, '1'), m('4', 'Chaimae', 6, '3'), m('5', 'Othmane', 21, '1'), m('6', 'Zineb', 140, '12'), m('7', 'Walid', -30, '1')] };
  },
  settings: PLANS.map(([k, [f, a]]) => ({ k: 'p' + k, l: [`Prix ${f} (DH)`, `ثمن ${a} (درهم)`], type: 'number', min: 1, req: true, half: k !== '1' })),
  headline() { const l = toCall(); return [dh(sum(l, price)), L(`de renouvellements possibles. À contacter : ${l.length}`, `تجديدات ممكنة. للاتصال بهم: ${l.length}`)]; },
  views: [
    { id: 'call', l: ['À relancer', 'للتذكير'], html: () => { const l = toCall(), a = l.filter(m => left(m) < 0), b = l.filter(m => left(m) >= 0); return `${b.length ? `<h2>${L('Se termine cette semaine', 'ينتهي هذا الأسبوع')}</h2>${b.map(card).join('')}` : ''}${a.length ? `<h2>${L('Terminé, pas renouvelé', 'انتهى ولم يُجدَّد')}</h2>${a.map(card).join('')}` : ''}` || empty('Personne à relancer aujourd’hui.', 'لا أحد لتذكيره اليوم.'); } },
    { id: 'door', l: ['À l’entrée', 'عند الباب'], html: () => `<div class="row">${act('add', '', L('Nouvel abonné', 'مشترك جديد'), 'btn')}</div><h2>${L('Son abonnement est-il valable ?', 'هل اشتراكه ساري؟')}</h2>${searchBox()}${[...db.members].sort((a, b) => a.name.localeCompare(b.name)).map(card).join('') || empty('Ajoutez votre premier abonné.', 'أضف أول مشترك.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvel abonné', 'مشترك جديد'), fields: [...NAME, PLAN, { k: 'from', l: ['Commence le', 'يبدأ يوم'], type: 'date', req: true }], value: { from: today() }, save: ({ from, ...v }) => put('members', { ...v, asked: '', until: addMonths(from, Number(v.plan)) }) }); },
    edit(id) { const v = byId('members', id); openForm({ title: v.name, fields: [...NAME, { k: 'until', l: ['Valable jusqu’au', 'ساري حتى'], type: 'date', req: true }], value: v, save: x => put('members', x), remove: () => drop('members', id) }); },
    renew(id) { const m = byId('members', id); openForm({ title: L(`Renouveler ${m.name}`, `تجديد ${m.name}`), fields: [PLAN], value: { plan: m.plan }, save: v => { const until = addMonths(left(m) > 0 ? m.until : today(), Number(v.plan)); if (patch('members', id, { ...v, until, asked: '' })) toast(L(`Valable jusqu’au ${day(until)}.`, `ساري حتى ${day(until)}.`)); } }); },
    asked(id) { patch('members', id, { asked: today() }); },
  },
});
