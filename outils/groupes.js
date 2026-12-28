// Training centre: who owes which month, and who was absent today.
const feeOf = s => (byId('groups', s.group) || { fee: 0 }).fee, groupName = s => (byId('groups', s.group) || { name: L('Sans groupe', 'بدون مجموعة') }).name;
const months = s => Logic.monthsDue(s.next, today()), owed = s => months(s) * feeOf(s), away = s => (s.absent || []).includes(today());
const lateOnes = () => db.students.filter(s => months(s) > 0).sort((a, b) => a.next.localeCompare(b.next)), current = () => (byId('groups', ui.group) || db.groups[0] || {}).id;
const FIELDS = () => [
  { k: 'name', l: ['Élève', 'التلميذ'], req: true, half: true }, { k: 'phone', l: ['Téléphone (élève ou parent)', 'الهاتف (التلميذ أو ولي الأمر)'], type: 'tel', half: true },
  { k: 'group', l: ['Groupe', 'المجموعة'], type: 'select', opts: db.groups.map(g => [g.id, g.name]) }, { k: 'next', l: ['Prochain paiement le', 'الدفعة القادمة يوم'], type: 'date', req: true },
];
const GROUP = [{ k: 'name', l: ['Nom du groupe', 'اسم المجموعة'], req: true }, { k: 'when', l: ['Jours et heure', 'الأيام والساعة'], half: true }, { k: 'fee', l: ['Prix par mois (DH)', 'الثمن في الشهر (درهم)'], type: 'number', min: 1, req: true, half: true }];
const payText = s => L(`Bonjour, c’est ${SHOP.name}. Pour ${s.name} (${groupName(s)}), le paiement du ${day(s.next)} est en attente : ${dh(owed(s))}. Vous pouvez passer au centre quand cela vous arrange. ${db.settings.note || 'Merci.'}`, `السلام عليكم، معكم ${SHOP.name}. بخصوص ${s.name} (${groupName(s)})، دفعة يوم ${day(s.next)} لم تصل بعد: ${dh(owed(s))}. يمكنكم المرور على المركز في الوقت المناسب لكم. ${db.settings.note || 'شكرًا.'}`);
const awayText = s => L(`Bonjour, ${s.name} n’était pas au cours aujourd’hui (${groupName(s)}). Tout va bien ? On peut lui garder le support du cours. ${SHOP.name}`, `السلام عليكم، ${s.name} لم يحضر حصة اليوم (${groupName(s)}). هل كل شيء بخير؟ يمكننا الاحتفاظ له بدرس اليوم. ${SHOP.name}`);
const money = s => `<div class="item" data-q="${esc([s.name, s.phone].join(' '))}"><h3>${esc(s.name)}<span class="late">${dh(owed(s))}</span></h3><p>${esc(groupName(s))}. ${L('Mois dus', 'أشهر غير مدفوعة')}${colon()}${months(s)}</p><div class="row">${waBtn(s.phone, payText(s), L('Rappeler', 'ذكّره'))}${act('paid', s.id, L('Un mois payé', 'دفع شهرًا'))}${act('edit', s.id, L('Modifier', 'تعديل'))}</div></div>`;
const seat = s => `<div class="item"><h3>${esc(s.name)}<span class="${away(s) ? 'late' : ''}">${away(s) ? L('Absent aujourd’hui', 'غائب اليوم') : months(s) ? L('Paiement en retard', 'دفعة متأخرة') : L('À jour', 'مؤدّى')}</span></h3><p>${L('Absences', 'الغيابات')}${colon()}${(s.absent || []).length}</p><div class="row">${act('away', s.id, away(s) ? L('Finalement présent', 'حضر فعلًا') : L('Absent', 'غائب'))}${away(s) ? waLink(s.phone, awayText(s), L('Prévenir', 'أخبر الأسرة')) : ''}${act('edit', s.id, L('Modifier', 'تعديل'))}</div></div>`;
function lesson() {
  const id = current(); if (!id) return `<div class="row">${act('addGroup', '', L('Créer un groupe', 'إنشاء مجموعة'), 'btn')}</div>${empty('Commencez par un groupe.', 'ابدأ بمجموعة.')}`;
  const g = byId('groups', id), l = db.students.filter(s => s.group === id);
  return `<select data-set="group" aria-label="${L('Groupe', 'المجموعة')}">${db.groups.map(x => `<option value="${esc(x.id)}" ${x.id === id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><p>${esc(g.when)}. ${L('Élèves', 'التلاميذ')}${colon()}${l.length}. ${L('Présents', 'الحاضرون')}${colon()}${l.filter(s => !away(s)).length}</p><div class="row">${act('add', id, L('Ajouter un élève', 'إضافة تلميذ'), 'btn')}</div>${l.map(seat).join('') || empty('Ce groupe est vide.', 'هذه المجموعة فارغة.')}`;
}
tool({
  seed() {
    const t = today(), s = (id, name, group, d, ab = []) => ({ id, name, phone: '', group, next: addDays(t, d), absent: ab.map(n => addDays(t, -n)) });
    return { settings: { note: '' }, groups: [{ id: 'g1', name: L('Anglais débutant', 'الإنجليزية مبتدئ'), when: L('Lundi et mercredi, 18 h', 'الإثنين والأربعاء، 18:00'), fee: 300 }, { id: 'g2', name: L('Informatique', 'الإعلاميات'), when: L('Samedi, 10 h', 'السبت، 10:00'), fee: 400 }], students: [s('1', 'Yasmine', 'g1', -4, [7]), s('2', 'Anas', 'g1', -36, [2, 9]), s('3', 'Doha', 'g1', 12), s('4', 'Ilyas', 'g2', -1), s('5', 'Kawtar', 'g2', 20)] };
  },
  settings: [{ k: 'note', l: ['Phrase ajoutée à la fin des rappels', 'جملة تُضاف في آخر رسائل التذكير'] }],
  headline() { const l = lateOnes(); return [dh(sum(l, owed)), L(`de mensualités en attente. Élèves : ${l.length}`, `أقساط لم تُدفع. عدد التلاميذ: ${l.length}`)]; },
  views: [
    { id: 'pay', l: ['Paiements', 'الدفعات'], html: () => `<h2>${L('Mois à encaisser', 'أشهر للتحصيل')}</h2>${lateOnes().map(money).join('') || empty('Tout le monde est à jour.', 'الجميع أدّى ما عليه.')}` },
    { id: 'class', l: ['Présence', 'الحضور'], html: lesson },
    { id: 'groups', l: ['Groupes', 'المجموعات'], html: () => `<div class="row">${act('addGroup', '', L('Nouveau groupe', 'مجموعة جديدة'), 'btn')}</div><h2>${L('Vos groupes', 'مجموعاتكم')}</h2>${db.groups.map(g => { const n = db.students.filter(s => s.group === g.id).length; return `<div class="item"><h3>${esc(g.name)}<span>${L('élèves', 'التلاميذ')}${colon()}${n}</span></h3><p>${esc(g.when)}</p><p>${L('Par mois', 'في الشهر')}${colon()}${dh(n * g.fee)}</p><div class="row">${act('editGroup', g.id, L('Modifier', 'تعديل'))}</div></div>`; }).join('') || empty('Aucun groupe.', 'لا مجموعات.')}` },
  ],
  actions: {
    add(group) { openForm({ title: L('Nouvel élève', 'تلميذ جديد'), fields: FIELDS(), value: { group, next: today(), absent: [] }, save: v => put('students', v) }); },
    edit(id) { const v = byId('students', id); openForm({ title: v.name, fields: FIELDS(), value: v, save: x => put('students', x), remove: () => drop('students', id) }); },
    paid(id) { const s = byId('students', id), next = addMonths(s.next, 1); if (patch('students', id, { next })) toast(L(`Noté. Prochain paiement : ${day(next)}.`, `تم. الدفعة القادمة: ${day(next)}.`)); },
    away(id) { const s = byId('students', id), l = s.absent || []; patch('students', id, { absent: away(s) ? l.filter(d => d !== today()) : [...l, today()] }); },
    addGroup() { openForm({ title: L('Nouveau groupe', 'مجموعة جديدة'), fields: GROUP, save: v => put('groups', v) }); },
    editGroup(id) { const v = byId('groups', id); openForm({ title: v.name, fields: GROUP, value: v, save: x => put('groups', x), remove: () => (db.students.some(s => s.group === id) ? toast(L('Déplacez d’abord les élèves de ce groupe.', 'انقل تلاميذ هذه المجموعة أولًا.')) : drop('groups', id)) }); },
  },
});
