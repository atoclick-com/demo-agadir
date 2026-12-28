// BaoliBeauty: who is ready to come back, and a loyalty card that needs no paper.
const wait = c => diff(today(), addDays(c.last, db.settings.back)), ready = () => db.clients.filter(c => wait(c) <= 0).sort((a, b) => wait(a) - wait(b));
const goal = () => Math.max(2, Math.min(20, db.settings.goal)), won = c => c.stamps >= goal();
const FIELDS = [{ k: 'name', l: ['Cliente', 'الزبونة'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' }, { k: 'last', l: ['Dernière visite', 'آخر زيارة'], type: 'date', req: true, half: true }, { k: 'stamps', l: ['Visites sur la carte', 'زيارات البطاقة'], type: 'number', step: 1, max: 20, def: 1, half: true }, { k: 'taste', l: ['Ses goûts : forme, couleur, référence du vernis', 'ذوقها: الشكل، اللون، رقم الطلاء'], type: 'textarea' }];
const dots = c => '●'.repeat(Math.min(c.stamps, goal())) + '○'.repeat(Math.max(0, goal() - c.stamps));
const text = c => L(`Bonjour ${c.name}, votre dernière manucure date du ${day(c.last)}. Envie d’une nouvelle couleur ?\nVotre carte : ${dots(c)}\n${won(c) ? `Votre cadeau vous attend : ${db.settings.gift}` : `Encore ${goal() - c.stamps} visite(s) avant votre cadeau : ${db.settings.gift}`}\n${SHOP.name}`,
  `السلام عليكم ${c.name}، آخر مانيكير لك كان يوم ${day(c.last)}. ما رأيك في لون جديد؟\nبطاقتك: ${dots(c)}\n${won(c) ? `هديتك في انتظارك: ${db.settings.gift}` : `بقيت ${goal() - c.stamps} زيارات للهدية: ${db.settings.gift}`}\n${SHOP.name}`);
const card = c => `<div class="item" data-q="${esc([c.name, c.phone, c.taste].join(' '))}"><h3>${esc(c.name)}<span>${wait(c) <= 0 ? L(`${diff(c.last, today())} j sans visite`, `${days(diff(c.last, today()))} دون زيارة`) : late(wait(c))}</span></h3><div class="bar" role="img" aria-label="${c.stamps} / ${goal()}">${Array.from({ length: goal() }, (_, i) => `<i class="${i < c.stamps ? 'on' : ''}"></i>`).join('')}</div>${c.taste ? `<p>${esc(c.taste)}</p>` : ''}${c.asked ? `<p>${L('Invitée le', 'دُعيت يوم')} ${day(c.asked)}</p>` : ''}
<div class="row">${waBtn(c.phone, text(c), L('L’inviter', 'ادعها'), `data-do="asked" data-id="${esc(c.id)}"`)}${won(c) ? act('gift', c.id, L('Cadeau offert', 'قدمت الهدية')) : act('visit', c.id, L('Venue aujourd’hui', 'زارتنا اليوم'))}${act('edit', c.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), c = (id, name, days, stamps, taste) => ({ id, name, phone: '', last: addDays(t, -days), stamps, taste });
    return { settings: { back: 21, goal: 8, price: 150, gift: L('une pose de vernis offerte', 'طلاء أظافر مجاني') }, clients: [c('1', 'Hajar', 34, 7, L('Amande, rouge grenade', 'شكل اللوز، أحمر رماني')), c('2', 'Mme Exemple', 27, 3, L('Court, nude rosé', 'قصير، وردي طبيعي')), c('3', 'Sofia', 22, 8, L('Carré, bleu nuit', 'مربع، أزرق ليلي')), c('4', 'Ghita', 9, 2, '')] };
  },
  settings: [{ k: 'back', l: ['Une cliente revient après (jours)', 'تعود الزبونة بعد (أيام)'], type: 'number', min: 1, step: 1, req: true, half: true }, { k: 'price', l: ['Prix moyen d’une visite (DH)', 'متوسط ثمن الزيارة (درهم)'], type: 'number', req: true, half: true }, { k: 'goal', l: ['Visites pour un cadeau', 'زيارات للحصول على هدية'], type: 'number', min: 2, max: 20, step: 1, req: true, half: true }, { k: 'gift', l: ['Le cadeau', 'الهدية'], req: true }],
  headline() { const r = ready(); return [`${r.length} ${L('clientes', 'زبونات')}`, L(`prêtes à revenir. Si toutes disent oui : ${dh(r.length * db.settings.price)}`, `حان وقت عودتهن. إذا وافقن كلهن: ${dh(r.length * db.settings.price)}`)]; },
  views: [
    { id: 'back', l: ['À inviter', 'للدعوة'], html: () => `<h2>${L('Leur vernis a fait son temps', 'حان وقت لون جديد')}</h2>${ready().map(card).join('') || empty('Personne à inviter aujourd’hui.', 'لا أحد للدعوة اليوم.')}` },
    { id: 'all', l: ['Clientes', 'الزبونات'], html: () => `<div class="row">${act('add', '', L('Ajouter une cliente', 'إضافة زبونة'), 'btn')}</div><h2>${L('Toutes les clientes', 'كل الزبونات')}</h2>${searchBox()}${db.clients.map(card).join('') || empty('Ajoutez votre première cliente.', 'أضيفي أول زبونة.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle cliente', 'زبونة جديدة'), fields: FIELDS, value: { last: today() }, save: v => put('clients', v) }); },
    edit(id) { const v = byId('clients', id); openForm({ title: v.name, fields: FIELDS, value: v, save: x => put('clients', x), remove: () => drop('clients', id) }); },
    asked(id) { patch('clients', id, { asked: today() }); },
    visit(id) { const c = byId('clients', id); if (patch('clients', id, { last: today(), stamps: c.stamps + 1, asked: '' })) toast(c.stamps + 1 >= goal() ? L(`Carte complète ! Cadeau pour ${c.name}.`, `اكتملت البطاقة! هدية لـ ${c.name}.`) : L(`${c.stamps + 1} visites sur ${goal()}.`, `${c.stamps + 1} زيارات من ${goal()}.`)); },
    gift(id) { patch('clients', id, { stamps: 0, last: today(), asked: '' }); },
  },
});
