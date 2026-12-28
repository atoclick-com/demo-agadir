// Clim Am: who is due for a cleaning, and the message to send them.
const TYPES = [['split', ['Split mural', 'مكيف جداري']], ['gainable', ['Gainable', 'مكيف مخفي']], ['cassette', ['Cassette', 'كاسيت']], ['armoire', ['Armoire', 'خزانة']]];
const typeName = c => pick((TYPES.find(t => t[0] === c.type) || TYPES[0])[1]);
const due = c => addMonths(c.last, Number(c.every) || 6), left = c => diff(today(), due(c));
const toCall = () => db.clients.filter(c => left(c) <= 15).sort((a, b) => left(a) - left(b));
const FIELDS = [
  { k: 'name', l: ['Nom', 'الاسم'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'area', l: ['Quartier', 'الحي'], half: true },
  { k: 'type', l: ['Appareil', 'نوع المكيف'], type: 'select', opts: TYPES, half: true }, { k: 'count', l: ['Nombre', 'العدد'], type: 'number', min: 1, step: 1, def: 1, req: true, half: true },
  { k: 'last', l: ['Dernier entretien ou pose', 'آخر صيانة أو تركيب'], type: 'date', req: true, half: true }, { k: 'every', l: ['Tous les (mois)', 'كل (شهر)'], type: 'number', min: 1, max: 36, step: 1, def: 6, req: true, half: true },
  { k: 'note', l: ['Note : marque, gaz, accès', 'ملاحظة: الماركة، الغاز، المكان'], type: 'textarea' },
];
const message = c => L(`Bonjour ${c.name}, c’est ${SHOP.name}. Le dernier entretien de votre climatisation date du ${day(c.last)}. Un nettoyage maintenant évite les mauvaises odeurs et la panne en pleine chaleur. Quel jour vous arrange ?`,
  `السلام عليكم ${c.name}، معكم ${SHOP.name}. آخر صيانة لمكيفكم كانت يوم ${day(c.last)}. التنظيف الآن يجنّبكم الروائح والأعطال وقت الحر. أي يوم يناسبكم؟`);
const card = c => `<div class="item" data-q="${esc([c.name, c.phone, c.area].join(' '))}"><h3>${esc(c.name)}<span class="${left(c) < 0 ? 'late' : ''}">${late(left(c))}</span></h3>
<p>${c.count} × ${typeName(c)}${c.area ? `, ${esc(c.area)}` : ''}</p>${c.note ? `<p>${esc(c.note)}</p>` : ''}${c.asked ? `<p>${L('Message envoyé le', 'أُرسلت الرسالة يوم')} ${day(c.asked)}</p>` : ''}
<div class="row">${waBtn(c.phone, message(c), L('Lui écrire', 'راسله'), `data-do="asked" data-id="${esc(c.id)}"`)}${act('done', c.id, L('Entretien fait', 'تمت الصيانة'))}${act('edit', c.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), c = (id, name, area, type, count, months, plus, note = '') => ({ id, name, phone: '', area, type, count, last: addDays(addMonths(t, -months), plus), every: 6, note });
    return { settings: { price: 200 }, clients: [c('1', 'Mme Salma', 'Founty', 'split', 3, 8, 0), c('2', 'Café Exemple', 'Talborjt', 'cassette', 2, 7, 4, 'Passer avant 10 h'), c('3', 'M. Youssef', 'Hay Mohammadi', 'split', 1, 6, 0), c('4', 'Mme Khadija', 'Dakhla', 'split', 2, 6, 9), c('5', 'Bureau Exemple', 'Centre', 'gainable', 1, 2, 0)] };
  },
  settings: [{ k: 'price', l: ['Prix moyen d’un entretien, par appareil (DH)', 'متوسط ثمن الصيانة لكل جهاز (درهم)'], type: 'number', req: true }],
  headline() { const n = toCall(); return [dh(sum(n, c => c.count) * db.settings.price), L(`à proposer maintenant : ${n.length} clients dont l’entretien est dû`, `يمكن عرضها الآن: ${n.length} زبائن حان وقت صيانتهم`)]; },
  views: [
    { id: 'call', l: ['À rappeler', 'للاتصال'], html: () => `<h2>${L('Leur clim vous attend', 'مكيفاتهم تنتظرك')}</h2>${toCall().map(card).join('') || empty('Personne à rappeler aujourd’hui.', 'لا أحد للاتصال به اليوم.')}` },
    { id: 'all', l: ['Clients', 'الزبائن'], html: () => `<div class="row">${act('add', '', L('Ajouter un client', 'إضافة زبون'), 'btn')}</div><h2>${L('Tous les clients', 'كل الزبائن')}</h2>${searchBox()}${db.clients.map(card).join('') || empty('Ajoutez votre premier client.', 'أضف أول زبون.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouveau client', 'زبون جديد'), fields: FIELDS, value: { last: today() }, save: v => put('clients', v) }); },
    edit(id) { openForm({ title: byId('clients', id).name, fields: FIELDS, value: byId('clients', id), save: v => put('clients', v), remove: () => drop('clients', id) }); },
    done(id) { const c = byId('clients', id); if (patch('clients', id, { last: today(), asked: '' })) toast(L(`Noté. Prochain rappel : ${day(addMonths(today(), Number(c.every) || 6))}.`, `تم. التذكير القادم: ${day(addMonths(today(), Number(c.every) || 6))}.`)); },
    asked(id) { patch('clients', id, { asked: today() }); },
  },
});
