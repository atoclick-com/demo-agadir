// Garages: quote agreed in writing before the work, and the date of the next service.
const STEPS = [['wait', ['Accord attendu', 'ننتظر موافقته']], ['work', ['En réparation', 'في الإصلاح']], ['ready', ['Prête', 'جاهزة للتسليم']], ['out', ['Rendue', 'سُلّمت']]];
const NEXT = { wait: ['work', ['Il est d’accord', 'وافق الزبون']], work: ['ready', ['C’est réparé', 'تم الإصلاح']], ready: ['out', ['Voiture rendue', 'سُلّمت السيارة']] };
const restOf = j => Math.max(0, j.price - j.paid), inside = () => db.jobs.filter(j => j.step !== 'out');
const carOf = j => (j.plate || j.name + j.car).replace(/\s/g, '').toLowerCase();
const due = j => addMonths(j.out, j.every), left = j => diff(today(), due(j));
// Only the last visit of each car counts, and a car already in the workshop is not called.
const toCall = () => db.jobs.filter(j => j.step === 'out' && j.every > 0 && left(j) <= 15 && !db.jobs.some(o => o !== j && carOf(o) === carOf(j) && (o.step !== 'out' || o.out > j.out))).sort((a, b) => left(a) - left(b));
const FIELDS = [
  { k: 'name', l: ['Client', 'الزبون'], req: true, half: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel', half: true },
  { k: 'car', l: ['Voiture', 'السيارة'], req: true, half: true }, { k: 'plate', l: ['Matricule', 'الترقيم'], half: true },
  { k: 'work', l: ['Travail à faire, une ligne par travail', 'الأشغال، كل واحد في سطر'], type: 'textarea', req: true },
  { k: 'price', l: ['Total annoncé (DH)', 'الثمن المتفق عليه (درهم)'], type: 'number', req: true, half: true }, { k: 'paid', l: ['Déjà payé (DH)', 'المدفوع (درهم)'], type: 'number', def: 0, half: true },
  { k: 'ready', l: ['Prête le', 'جاهزة يوم'], type: 'date', req: true, half: true }, { k: 'every', l: ['Rappel après (mois, 0 = non)', 'تذكير بعد (شهر، 0 = لا)'], type: 'number', max: 36, step: 1, half: true },
];
const check = v => (v.paid > v.price ? L('Le montant payé dépasse le total.', 'المدفوع أكبر من الثمن.') : put('jobs', v));
const quoteText = j => L(`Bonjour ${j.name}, c’est ${SHOP.name}. Pour votre ${j.car} :\n${j.work}\nTotal : ${dh(j.price)}. Prête le ${day(j.ready)}.\nRépondez « oui » et on commence. Si un autre travail s’ajoute, on vous demande avant.`, `السلام عليكم ${j.name}، معكم ${SHOP.name}. بخصوص سيارتكم ${j.car}:\n${j.work}\nالمجموع: ${dh(j.price)}. جاهزة يوم ${day(j.ready)}.\nأجيبوا بـ«نعم» ونبدأ. وإذا ظهر عمل آخر نسألكم قبل أن نقوم به.`);
const readyText = j => L(`Bonjour ${j.name}, votre ${j.car} est prête. ${restOf(j) ? `Reste à payer : ${dh(restOf(j))}, comme convenu.` : 'Tout est réglé.'} À tout de suite, ${SHOP.name}`, `السلام عليكم ${j.name}، سيارتكم ${j.car} جاهزة. ${restOf(j) ? `الباقي: ${dh(restOf(j))} كما اتفقنا.` : 'كل شيء مدفوع.'} في انتظاركم، ${SHOP.name}`);
const callText = j => L(`Bonjour ${j.name}, c’est ${SHOP.name}. Votre ${j.car} est passée chez nous le ${day(j.out)}. C’est le bon moment pour la vidange et un contrôle rapide. Quel jour vous arrange ?`, `السلام عليكم ${j.name}، معكم ${SHOP.name}. سيارتكم ${j.car} كانت عندنا يوم ${day(j.out)}. حان وقت تغيير الزيت ومراقبة سريعة. أي يوم يناسبكم؟`);
const card = j => { const n = NEXT[j.step], d = diff(today(), j.ready); return `<div class="item" data-q="${esc([j.name, j.phone, j.car, j.plate].join(' '))}"><h3>${esc(j.car)}<span class="${j.step !== 'out' && d < 0 ? 'late' : ''}">${j.step === 'out' ? day(j.out) : late(d)}</span></h3>
<p>${esc(j.name)}${j.plate ? `, <bdi>${esc(j.plate)}</bdi>` : ''}</p><p>${esc(j.work).replace(/\n/g, '<br>')}</p><p><b>${dh(j.price)}</b>${restOf(j) ? `. ${L('Reste', 'الباقي')} ${dh(restOf(j))}` : `. ${L('Payé', 'مدفوع')}`}</p>
<div class="row">${j.step === 'wait' ? waBtn(j.phone, quoteText(j), L('Envoyer le devis', 'أرسل الثمن')) : j.step === 'ready' ? waBtn(j.phone, readyText(j), L('Dire qu’elle est prête', 'أخبره أنها جاهزة')) : ''}${n ? act('go', j.id, pick(n[1])) : ''}${j.step === 'work' ? act('more', j.id, L('Travail en plus', 'عمل إضافي')) : ''}${restOf(j) ? act('pay', j.id, L('Paiement', 'دفعة')) : ''}${act('edit', j.id, L('Modifier', 'تعديل'))}</div></div>`; };
const recall = j => `<div class="item"><h3>${esc(j.car)}<span class="${left(j) < 0 ? 'late' : ''}">${late(left(j))}</span></h3><p>${esc(j.name)}. ${L('Dernier passage le', 'آخر زيارة يوم')} ${day(j.out)}</p><div class="row">${waBtn(j.phone, callText(j), L('L’inviter', 'ادعُه'))}${act('edit', j.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), j = (id, name, car, plate, work, price, paid, step, d, out = '') => ({ id, name, phone: '', car, plate, work, price, paid, step, ready: addDays(t, d), every: 6, out });
    return { settings: { every: 6 }, jobs: [j('1', 'M. Karim', 'Dacia Logan', '1234 A 33', L('Disques et plaquettes avant\nVidange', 'أقراص وصفائح الفرامل الأمامية\nتغيير الزيت'), 1450, 0, 'wait', 1), j('2', 'Mme Naima', 'Renault Clio', '5678 B 33', L('Courroie de distribution', 'سير التوزيع'), 2100, 1000, 'work', 0), j('3', 'M. Said', 'Peugeot 208', '9012 D 33', L('Diagnostic, capteur ABS', 'فحص، حساس ABS'), 650, 0, 'ready', 0),
      j('4', 'Mme Houda', 'Hyundai i10', '3456 E 33', L('Vidange', 'تغيير الزيت'), 400, 400, 'out', -185, addDays(t, -186)), j('5', 'M. Omar', 'Dacia Duster', '7890 H 33', L('Vidange et filtres', 'تغيير الزيت والمصافي'), 550, 550, 'out', -174, addDays(t, -174))] };
  },
  settings: [{ k: 'every', l: ['Rappel habituel après (mois)', 'التذكير المعتاد بعد (شهر)'], type: 'number', min: 1, max: 36, step: 1, req: true }],
  headline() { const l = inside(), w = l.filter(j => j.step === 'wait').length; return [dh(sum(l, restOf)), L(`à encaisser sur ${l.length} voitures à l’atelier. Accord attendu : ${w}`, `للتحصيل من السيارات الموجودة (${l.length}). في انتظار الموافقة: ${w}`)]; },
  views: [
    { id: 'shop', l: ['Atelier', 'الورشة'], html: () => `<div class="row">${act('add', '', L('Nouvelle voiture', 'سيارة جديدة'), 'btn')}</div>${STEPS.slice(0, 3).map(([k, l]) => { const x = inside().filter(j => j.step === k); return x.length ? `<h2>${pick(l)}</h2>${x.map(card).join('')}` : ''; }).join('') || empty('L’atelier est vide.', 'الورشة فارغة.')}` },
    { id: 'call', l: ['À rappeler', 'للتذكير'], html: () => `<h2>${L('Leur révision approche', 'حان وقت مراقبتها')}</h2>${toCall().map(recall).join('') || empty('Personne à rappeler aujourd’hui.', 'لا أحد لتذكيره اليوم.')}` },
    { id: 'all', l: ['Historique', 'السجل'], html: () => `<h2>${L('Toutes les voitures', 'كل السيارات')}</h2>${searchBox()}${db.jobs.map(card).join('') || empty('Ajoutez votre première voiture.', 'أضف أول سيارة.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouvelle voiture', 'سيارة جديدة'), fields: FIELDS, value: { ready: today(), every: db.settings.every, step: 'wait', out: '' }, save: check }); },
    edit(id) { const v = byId('jobs', id); openForm({ title: v.car, fields: FIELDS, value: v, save: check, remove: () => drop('jobs', id) }); },
    go(id) { const step = NEXT[byId('jobs', id).step][0]; patch('jobs', id, { step, ...(step === 'out' ? { out: today() } : {}) }); },
    more(id) { const j = byId('jobs', id); openForm({ title: L('Travail en plus', 'عمل إضافي'), fields: [{ k: 'extra', l: ['Ce qu’on a trouvé', 'ما وجدناه'], req: true }, { k: 'amount', l: ['Montant en plus (DH)', 'المبلغ الإضافي (درهم)'], type: 'number', min: 1, req: true }], save: v => { if (patch('jobs', id, { work: `${j.work}\n${v.extra}`, price: j.price + v.amount, step: 'wait' })) toast(L('Envoyez le nouveau total et attendez son accord.', 'أرسل الثمن الجديد وانتظر موافقته.')); } }); },
    pay(id) { payForm('jobs', id, restOf); },
  },
});
