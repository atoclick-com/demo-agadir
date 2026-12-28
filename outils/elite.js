// Élite by NK: the hair file of each client, and when her next treatment is due.
const SERVICES = [['smooth', ['Lissage', 'تمليس']], ['protein', ['Soin protéiné', 'علاج بالبروتين']], ['color', ['Couleur', 'صباغة']], ['cut', ['Coupe', 'قص']], ['style', ['Brushing', 'بروشينغ']]];
const LENGTHS = [['short', ['Courts', 'قصير']], ['mid', ['Mi-longs', 'متوسط']], ['long', ['Longs', 'طويل']]];
const name = (list, k) => pick((list.find(x => x[0] === k) || list[0])[1]);
// The next date comes from the latest visit of each service; styling has no reminder.
const nextOf = c => SERVICES.filter(([k]) => k !== 'style').flatMap(([k]) => { const v = c.visits.filter(x => x.service === k).sort((a, b) => b.day.localeCompare(a.day))[0]; return v ? [{ ...v, due: addDays(v.day, db.settings[k] * 7) }] : []; }).sort((a, b) => a.due.localeCompare(b.due))[0];
const wait = c => { const n = nextOf(c); return n ? diff(today(), n.due) : NaN; }, ready = () => db.clients.filter(c => wait(c) <= 7).sort((a, b) => wait(a) - wait(b));
const FIELDS = [{ k: 'name', l: ['Cliente', 'الزبونة'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true }, { k: 'length', l: ['Longueur', 'الطول'], type: 'select', opts: LENGTHS, half: true }, { k: 'note', l: ['Ses préférences', 'ما تفضله'], type: 'textarea' }];
const VISIT = [{ k: 'service', l: ['Prestation', 'الخدمة'], type: 'select', opts: SERVICES, half: true }, { k: 'day', l: ['Date', 'التاريخ'], type: 'date', req: true, half: true }, { k: 'formula', l: ['Produit, formule, temps de pose', 'المنتج، الخلطة، مدة الوضع'], type: 'textarea' }, { k: 'price', l: ['Prix payé (DH)', 'الثمن المدفوع (درهم)'], type: 'number', req: true }];
const visitDays = { day: 'numeric', month: 'short', year: 'numeric' };
const text = c => { const n = nextOf(c), s = name(SERVICES, n.service).toLowerCase(); return L(`Bonjour ${c.name}, votre dernier passage pour « ${s} » date du ${day(n.day)}. C’est le bon moment pour y revenir, et nous avons gardé votre formule. Quel jour vous arrange ? ${SHOP.name}`, `السلام عليكم ${c.name}، آخر ${s} لك كان يوم ${day(n.day)}. هذا هو الوقت المناسب للعودة، وقد احتفظنا بخلطتك. أي يوم يناسبك؟ ${SHOP.name}`); };
const card = c => { const n = nextOf(c), list = [...c.visits].sort((a, b) => b.day.localeCompare(a.day)), shown = ui.open === c.id ? list : list.filter(v => (n ? v.service === n.service : true)).slice(0, 1); return `<div class="item" data-q="${esc([c.name, c.phone].join(' '))}"><h3>${esc(c.name)}<span class="${wait(c) < 0 ? 'late' : ''}">${n ? `${name(SERVICES, n.service)} ${late(wait(c))}` : ''}</span></h3><p>${name(LENGTHS, c.length)}${c.note ? `. ${esc(c.note)}` : ''}</p>
${shown.map(v => `<p><b>${name(SERVICES, v.service)}</b>, ${day(v.day, visitDays)}, ${dh(v.price)}${v.formula ? `<br>${esc(v.formula)}` : ''}</p>`).join('')}${list.length > 1 ? act('open', c.id, ui.open === c.id ? L('Réduire', 'إخفاء') : L(`Voir les ${list.length} visites`, `عرض الزيارات (${list.length})`)) : ''}
<div class="row">${n && wait(c) <= 7 ? waBtn(c.phone, text(c), L('L’inviter', 'ادعيها')) : ''}${act('visit', c.id, L('Nouvelle visite', 'زيارة جديدة'))}${act('edit', c.id, L('Modifier', 'تعديل'))}</div></div>`; };
const week = (k, fr, ar) => ({ k, l: [`${fr} (semaines)`, `${ar} (أسابيع)`], type: 'number', min: 1, step: 1, req: true, half: true });
tool({
  seed() {
    const t = today(), v = (service, days, formula, price) => ({ service, day: addDays(t, -days), formula, price }), c = (id, n, length, note, visits) => ({ id, name: n, phone: '', length, note, visits });
    return { settings: { smooth: 16, protein: 6, color: 6, cut: 10 }, clients: [
      c('1', 'Mme Exemple', 'long', L('Pas trop lisse aux pointes', 'لا تريد الأطراف ملساء جدًا'), [v('smooth', 120, L('Produit exemple, pose 40 min', 'منتج مثال، 40 دقيقة'), 900), v('style', 30, '', 100)]), c('2', 'Dounia', 'mid', '', [v('color', 45, L('Formule exemple : 6.1 + 7.0', 'خلطة مثال: 6.1 + 7.0'), 400)]),
      c('3', 'Rania', 'short', L('Préfère le soir', 'تفضل المساء'), [v('cut', 66, '', 150)]), c('4', 'Hind', 'long', '', [v('protein', 12, L('Produit exemple, pose 25 min', 'منتج مثال، 25 دقيقة'), 350)])] };
  },
  settings: [week('smooth', 'Lissage', 'تمليس'), week('protein', 'Soin protéiné', 'البروتين'), week('color', 'Couleur', 'الصباغة'), week('cut', 'Coupe', 'القص')],
  headline() { const r = ready(); return [`${r.length} ${L('clientes', 'زبونات')}`, L(`à inviter. Leur dernier passage valait ${dh(sum(r, c => nextOf(c).price))}`, `للدعوة. زيارتهن الأخيرة كانت بقيمة ${dh(sum(r, c => nextOf(c).price))}`)]; },
  views: [
    { id: 'back', l: ['À inviter', 'للدعوة'], html: () => `<h2>${L('C’est le moment pour elles', 'حان وقتهن')}</h2>${ready().map(card).join('') || empty('Personne à inviter cette semaine.', 'لا أحد للدعوة هذا الأسبوع.')}` },
    { id: 'all', l: ['Fiches', 'الملفات'], html: () => `<div class="row">${act('add', '', L('Nouvelle fiche', 'ملف جديد'), 'btn')}</div><h2>${L('Toutes les clientes', 'كل الزبونات')}</h2>${searchBox()}${db.clients.map(card).join('') || empty('Créez votre première fiche.', 'أنشئي أول ملف.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle fiche', 'ملف جديد'), fields: FIELDS, save: v => put('clients', { ...v, visits: [] }) }); },
    edit(id) { const v = byId('clients', id); openForm({ title: v.name, fields: FIELDS, value: v, save: x => put('clients', x), remove: () => drop('clients', id) }); },
    visit(id) { const c = byId('clients', id); openForm({ title: L(`Visite de ${c.name}`, `زيارة ${c.name}`), fields: VISIT, value: { day: today() }, save: v => (v.day > today() ? L('La date est dans le futur.', 'التاريخ في المستقبل.') : patch('clients', id, { visits: [v, ...c.visits] })) }); },
    open(id) { ui = { open: ui.open === id ? '' : id }; render(); },
  },
});
