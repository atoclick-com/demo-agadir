// Auto École Belhadj: hours, payments and exams of each student.
const EXAMS = [['', ['Pas encore de date', 'لا يوجد موعد بعد']], ['code', ['Code', 'الكود']], ['drive', ['Conduite', 'السياقة']]];
const examName = s => pick(EXAMS.find(e => e[0] === s.exam)[1]).toLowerCase(), restOf = s => Math.max(0, s.price - s.paid), examIn = s => (s.exam && s.examDay ? diff(today(), s.examDay) : NaN);
const FIELDS = [
  { k: 'name', l: ['Élève', 'التلميذ'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' },
  { k: 'hours', l: ['Heures prévues', 'الساعات المتفق عليها'], type: 'number', min: 1, req: true, half: true }, { k: 'done', l: ['Heures faites', 'الساعات المنجزة'], type: 'number', def: 0, half: true },
  { k: 'price', l: ['Prix total (DH)', 'الثمن الكلي (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Déjà payé (DH)', 'المدفوع (درهم)'], type: 'number', def: 0, half: true },
  { k: 'exam', l: ['Examen', 'الامتحان'], type: 'select', opts: EXAMS, half: true }, { k: 'examDay', l: ['Date de l’examen', 'تاريخ الامتحان'], type: 'date', half: true },
];
const check = v => (v.exam && !v.examDay ? L('Indiquez la date de l’examen.', 'حدد تاريخ الامتحان.') : put('students', v));
const examText = s => L(`Bonjour ${s.name}, votre examen de ${examName(s)} est le ${day(s.examDay, { weekday: 'long', day: 'numeric', month: 'long' })}. Pensez à votre carte nationale et arrivez en avance. Une question avant le jour J ? Répondez ici. ${SHOP.name}`, `السلام عليكم ${s.name}، موعد امتحان ${examName(s)} هو ${day(s.examDay, { weekday: 'long', day: 'numeric', month: 'long' })}. لا تنس البطاقة الوطنية واحضر قبل الوقت. عندك سؤال؟ أجب هنا. ${SHOP.name}`);
const payText = s => L(`Bonjour ${s.name}, il reste ${dh(restOf(s))} à régler pour votre formation. Vous pouvez passer à l’agence quand cela vous arrange. Merci, ${SHOP.name}`, `السلام عليكم ${s.name}، بقي ${dh(restOf(s))} من ثمن التكوين. يمكنك المرور على المدرسة في الوقت الذي يناسبك. شكرًا، ${SHOP.name}`);
const card = s => { const n = examIn(s), cells = Math.min(40, Math.ceil(s.hours)); return `<div class="item" data-q="${esc([s.name, s.phone].join(' '))}"><h3>${esc(s.name)}<span><bdi>${s.done} / ${s.hours} h</bdi></span></h3><div class="bar" aria-hidden="true">${Array.from({ length: cells }, (_, i) => `<i class="${i < (s.done / s.hours) * cells ? 'on' : ''}"></i>`).join('')}</div>
<p>${restOf(s) ? `${L('Reste', 'الباقي')} <b>${dh(restOf(s))}</b>` : L('Tout est payé', 'كل شيء مدفوع')}${n >= 0 ? `. ${L('Examen de', 'امتحان')} ${examName(s)} ${late(n)}` : ''}</p>
<div class="row">${act('hour', s.id, L('+1 heure', '+ ساعة'), 'btn')}${act('pay', s.id, L('Paiement', 'دفعة'))}${act('edit', s.id, L('Modifier', 'تعديل'))}</div>
<div class="row">${n >= 0 ? `<a class="link" target="_blank" rel="noopener" href="${esc(wa(s.phone, examText(s)))}">${L('Rappeler l’examen', 'ذكّره بالامتحان')}</a>` : ''}${restOf(s) ? `<a class="link" target="_blank" rel="noopener" href="${esc(wa(s.phone, payText(s)))}">${L('Rappeler le reste', 'ذكّره بالباقي')}</a>` : ''}</div></div>`; };
tool({
  seed() {
    const t = today(), s = (id, name, done, paid, exam = '', d = 0) => ({ id, name, phone: '', hours: 20, done, price: 3000, paid, exam, examDay: exam ? addDays(t, d) : '' });
    return { settings: { price: 3000, hours: 20 }, students: [s('1', 'Yassine', 18, 2000, 'drive', 3), s('2', 'Imane', 6, 1500, 'code', 6), s('3', 'Hamza', 11, 3000), s('4', 'Sara', 2, 1000)] };
  },
  settings: [{ k: 'price', l: ['Prix habituel (DH)', 'الثمن المعتاد (درهم)'], type: 'number', req: true, half: true }, { k: 'hours', l: ['Heures habituelles', 'الساعات المعتادة'], type: 'number', min: 1, req: true, half: true }],
  headline() { const o = db.students.filter(restOf); return [dh(sum(o, restOf)), L(`restent à encaisser chez ${o.length} élèves`, `باقية للتحصيل عند ${o.length} تلاميذ`)]; },
  views: [
    { id: 'week', l: ['Cette semaine', 'هذا الأسبوع'], html: () => { const e = db.students.filter(s => examIn(s) >= 0 && examIn(s) <= 7).sort((a, b) => examIn(a) - examIn(b)); return `<h2>${L('Examens dans les 7 jours', 'امتحانات خلال 7 أيام')}</h2>${e.map(card).join('') || empty('Aucun examen cette semaine.', 'لا امتحانات هذا الأسبوع.')}`; } },
    { id: 'all', l: ['Élèves', 'التلاميذ'], html: () => `<div class="row">${act('add', '', L('Nouvel élève', 'تلميذ جديد'), 'btn')}</div><h2>${L('Tous les élèves', 'كل التلاميذ')}</h2>${searchBox()}${db.students.map(card).join('') || empty('Ajoutez votre premier élève.', 'أضف أول تلميذ.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvel élève', 'تلميذ جديد'), fields: FIELDS, value: { price: db.settings.price, hours: db.settings.hours }, save: check }); },
    edit(id) { const v = byId('students', id); openForm({ title: v.name, fields: FIELDS, value: v, save: check, remove: () => drop('students', id) }); },
    hour(id) { const s = byId('students', id); if (patch('students', id, { done: s.done + 1 })) toast(L(`${s.name} : ${s.done + 1} h sur ${s.hours}.`, `${s.name}: ${s.done + 1} من ${s.hours} ساعة.`)); },
    pay(id) { const s = byId('students', id); openForm({ title: L(`Paiement de ${s.name}`, `دفعة ${s.name}`), fields: [{ k: 'amount', l: [`Montant reçu (reste ${dh(restOf(s))})`, `المبلغ (الباقي ${dh(restOf(s))})`], type: 'number', min: 1, req: true }], save: v => (v.amount > restOf(s) ? L('Ce montant dépasse le reste.', 'المبلغ أكبر من الباقي.') : patch('students', id, { paid: s.paid + v.amount }))}); },
  },
});
