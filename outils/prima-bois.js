// Prima Bois: a quote from the measurements, with the sheets to buy and the margin kept for the owner.
const PRESETS = [
  ['bas', ['Caisson bas', 'خزانة سفلية'], { w: 60, h: 72, d: 58, shelves: 1, doors: 1, hours: 2 }], ['haut', ['Caisson haut', 'خزانة علوية'], { w: 60, h: 72, d: 33, shelves: 1, doors: 1, hours: 1.5 }],
  ['colonne', ['Colonne', 'عمود'], { w: 60, h: 210, d: 58, shelves: 4, doors: 2, hours: 3 }], ['placard', ['Placard', 'بلاكار'], { w: 180, h: 250, d: 60, shelves: 5, doors: 3, hours: 8 }],
  ['biblio', ['Bibliothèque', 'مكتبة'], { w: 120, h: 200, d: 30, shelves: 5, doors: 0, hours: 5 }],
];
const cm = (k, fr, ar, extra = {}) => ({ k, l: [fr, ar], type: 'number', min: 1, req: true, half: true, ...extra });
const LINE = [{ k: 'label', l: ['Nom sur le devis', 'الاسم في الديفي'], req: true }, cm('qty', 'Quantité', 'العدد', { step: 1 }), cm('w', 'Largeur (cm)', 'العرض (سم)'), cm('h', 'Hauteur (cm)', 'العلو (سم)'), cm('d', 'Profondeur (cm)', 'العمق (سم)'), cm('shelves', 'Étagères', 'الرفوف', { min: 0, step: 1 }), cm('doors', 'Portes', 'الأبواب', { min: 0, step: 1 }), cm('hours', 'Heures par pièce', 'ساعات العمل للقطعة', { min: 0 })];
const FREE = [{ k: 'label', l: ['Désignation : porte, plan de travail, pose…', 'التسمية: باب، بلان، تركيب…'], req: true }, cm('qty', 'Quantité', 'العدد', { min: .01 }), cm('price', 'Prix de vente (DH)', 'ثمن البيع (درهم)', { min: 0 })];
const CLIENT = [{ k: 'client', l: ['Client', 'الزبون'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' }, { k: 'project', l: ['Projet', 'المشروع'] }];
const STATUS = { draft: ['À envoyer', 'لم يُرسل'], sent: ['Envoyé', 'أُرسل'], won: ['Accepté', 'مقبول'] };
const calc = q => Logic.quote(q.lines, db.settings);
const line = (n, x) => ({ id: String(n), label: L(...PRESETS.find(p => p[0] === x)[1]), qty: 1, ...PRESETS.find(p => p[0] === x)[2] });
const setLines = (id, f) => patch('quotes', id, { lines: f(byId('quotes', id).lines) });
const detail = l => (l.free ? '' : `${l.w} × ${l.h} × ${l.d} cm`);
const list = () => `<div class="row">${act('add', '', L('Nouveau devis', 'ديفي جديد'), 'btn')}</div><h2>${L('Devis', 'الديفيات')}</h2>${searchBox()}${db.quotes.map(q => `<div class="item" data-q="${esc([q.client, q.phone, q.project].join(' '))}"><h3>${esc(q.client)}<span>${dh(calc(q).total)}</span></h3><p>${esc(q.project)}${q.project ? ', ' : ''}${pick(STATUS[q.status])}</p><div class="row">${act('open', q.id, L('Ouvrir', 'فتح'))}</div></div>`).join('') || empty('Aucun devis. Le premier prend deux minutes.', 'لا يوجد ديفي بعد. الأول يأخذ دقيقتين.')}`;
const message = q => { const c = calc(q); return L(`Bonjour ${q.client}, voici votre devis ${SHOP.name}${q.project ? ` pour ${q.project}` : ''} :\n${c.lines.map(l => `- ${l.qty} × ${l.label} : ${dh(l.total)}`).join('\n')}\nTotal : ${dh(c.total)}\nAcompte à la commande : ${dh(c.total * db.settings.deposit / 100)}\nValable ${db.settings.valid} jours.`,
  `السلام عليكم ${q.client}، هذا الديفي من ${SHOP.name}${q.project ? ` لمشروع ${q.project}` : ''}:\n${c.lines.map(l => `- ${l.qty} × ${l.label}: ${dh(l.total)}`).join('\n')}\nالمجموع: ${dh(c.total)}\nالتسبيق عند الطلب: ${dh(c.total * db.settings.deposit / 100)}\nصالح لمدة ${db.settings.valid} يومًا.`); };
function one(q) {
  const c = calc(q);
  return `<div class="row">${act('close', '', L('Tous les devis', 'كل الديفيات'))}${act('client', q.id, L('Modifier le client', 'تعديل الزبون'))}</div><h2>${esc(q.client)}</h2><p>${esc(q.project)}</p>
${c.lines.map(l => `<div class="item"><h3>${l.qty} × ${esc(l.label)}<span>${dh(l.total)}</span></h3><p><bdi>${detail(l)}</bdi></p><div class="row">${act('line', l.id, L('Modifier', 'تعديل'))}</div></div>`).join('') || empty('Ajoutez un meuble.', 'أضف قطعة.')}
<h2>${L('Ajouter', 'إضافة')}</h2><div class="row">${PRESETS.map(p => act('preset', p[0], pick(p[1]))).join('')}${act('free', '', L('Autre ligne', 'سطر آخر'))}</div>
<div class="sum"><p><span>${L('Total client', 'مجموع الزبون')}</span><span>${dh(c.total)}</span></p><p><span>${L('Acompte', 'التسبيق')} ${db.settings.deposit} %</span><span>${dh(c.total * db.settings.deposit / 100)}</span></p></div>
<h2>${L('Pour vous seulement', 'لك وحدك')}</h2><p>${L(`Panneaux à acheter : ${c.sheets}. Il vous reste environ ${dh(c.total - c.cost)} après matière, quincaillerie et heures.`, `الألواح التي تشتريها: ${c.sheets}. يبقى لك تقريبًا ${dh(c.total - c.cost)} بعد المواد والإكسسوارات وساعات العمل.`)}${c.free ? ` ${L(`Dont ${dh(c.free)} de lignes libres, sans leur coût.`, `منها ${dh(c.free)} أسطر حرة لم تُحسب تكلفتها.`)}` : ''}</p>
<p>${L('Calcul par surface, avec la perte. Vérifiez votre plan de coupe avant d’acheter.', 'الحساب بالمساحة مع نسبة الضياع. راجع مخطط القطع قبل الشراء.')}</p>
<div class="row">${act('pdf', q.id, L('Envoyer en PDF', 'إرسال PDF'), 'btn')}${waBtn(q.phone, message(q), 'WhatsApp', `data-do="sent" data-id="${esc(q.id)}"`)}</div><div class="row">${act('won', q.id, L('Accepté', 'قبله الزبون'))}${act('remove', q.id, L('Supprimer', 'حذف'), 'link danger')}</div>`;
}
tool({
  seed() { return { settings: { sheetPrice: 650, sheetW: 280, sheetH: 207, waste: 15, hardware: 150, hour: 80, margin: 40, deposit: 50, valid: 15 },
    quotes: [{ id: '1', client: 'Mme Exemple', phone: '', project: L('Cuisine 3 m', 'مطبخ 3 أمتار'), status: 'draft', lines: [{ ...line(1, 'bas'), qty: 5 }, { ...line(2, 'haut'), qty: 4 }, line(3, 'colonne'), { id: '4', free: true, label: L('Plan de travail, au mètre', 'بلان دو ترافاي بالمتر'), qty: 3, price: 900 }] }, { id: '2', client: 'M. Exemple', phone: '', project: L('Placard chambre', 'بلاكار غرفة'), status: 'sent', lines: [line(1, 'placard')] }] }; },
  settings: [{ k: 'sheetPrice', l: ['Prix d’un panneau (DH)', 'ثمن اللوح (درهم)'], type: 'number', req: true }, cm('sheetW', 'Panneau, largeur (cm)', 'عرض اللوح (سم)'), cm('sheetH', 'Panneau, hauteur (cm)', 'علو اللوح (سم)'), cm('waste', 'Perte (%)', 'الضياع (%)', { min: 0, max: 100 }), cm('hardware', 'Quincaillerie par porte (DH)', 'الإكسسوارات لكل باب (درهم)', { min: 0 }), cm('hour', 'Heure de travail (DH)', 'ساعة العمل (درهم)', { min: 0 }), cm('margin', 'Marge (%)', 'الربح (%)', { min: 0 }), cm('deposit', 'Acompte (%)', 'التسبيق (%)', { min: 0, max: 100 }), cm('valid', 'Validité (jours)', 'الصلاحية (أيام)', { step: 1 })],
  headline() { const w = db.quotes.filter(q => q.status !== 'won'); return [dh(sum(w, q => calc(q).total)), L(`de devis à transformer en commandes (${w.length})`, `ديفيات تنتظر أن تصبح طلبات (${w.length})`)]; },
  views: [{ id: 'quotes', l: ['Devis', 'الديفيات'], html: () => { const q = ui.open && byId('quotes', ui.open); return q ? one(q) : list(); } }],
  actions: {
    add() { openForm({ title: L('Nouveau devis', 'ديفي جديد'), fields: CLIENT, save: v => { if (!put('quotes', { ...v, status: 'draft', lines: [] })) return false; ui = { open: db.quotes[0].id }; render(); } }); },
    open(id) { ui = { open: id }; render(); scrollTo(0, 0); }, close() { ui = {}; render(); },
    client(id) { openForm({ title: L('Client', 'الزبون'), fields: CLIENT, value: byId('quotes', id), save: v => put('quotes', v) }); },
    preset(k) { const p = PRESETS.find(x => x[0] === k); openForm({ title: pick(p[1]), fields: LINE, value: { label: pick(p[1]), qty: 1, ...p[2] }, save: v => setLines(ui.open, ls => [...ls, { ...v, id: newId() }]) }); },
    free() { openForm({ title: L('Autre ligne', 'سطر آخر'), fields: FREE, value: { qty: 1 }, save: v => setLines(ui.open, ls => [...ls, { ...v, free: true, id: newId() }]) }); },
    line(id) { const q = ui.open, l = byId('quotes', q).lines.find(x => x.id === id); openForm({ title: l.label, fields: l.free ? FREE : LINE, value: l, save: v => setLines(q, ls => ls.map(x => (x.id === id ? v : x))), remove: () => setLines(q, ls => ls.filter(x => x.id !== id)) }); },
    sent(id) { if (byId('quotes', id).status === 'draft') patch('quotes', id, { status: 'sent' }); }, won(id) { patch('quotes', id, { status: 'won' }); },
    remove(id) { if (confirm(L('Supprimer ce devis ?', 'حذف هذا الديفي؟'))) { ui = {}; drop('quotes', id); } },
    async pdf(id) {
      const q = byId('quotes', id), c = calc(q);
      if (!c.lines.length) { toast(L('Ajoutez d’abord un meuble.', 'أضف قطعة أولًا.')); return; }
      if (c.lines.length > 14) { toast(L('14 lignes au maximum sur une page. Regroupez les pièces identiques.', 'الحد الأقصى 14 سطرًا في الصفحة. اجمع القطع المتشابهة.')); return; }
      await a4(`devis-${SHOP.slug}-${today()}.pdf`, L('Devis', 'ديفي'), (p, y0) => {
        let y = p.write(`${q.client}${q.project ? `, ${q.project}` : ''}`, 90, y0 + 10, { size: 30, max: 1050 }) + 40;
        p.fill(90, y - 38, 1060, 4, css('--dark'));
        c.lines.forEach(l => { p.write(`${l.qty} × ${l.label}`, 90, y + 12, { size: 28, weight: 600, max: 780 }); p.write(dh(l.total), 1150, y + 12, { size: 28, weight: 600, end: true }); if (!l.free) p.write(detail(l), 90, y + 46, { size: 21, color: '#555', dir: 'ltr' }); y += 72; });
        p.fill(90, y - 10, 1060, 110, css('--btn')); p.write(L('Total', 'المجموع'), 120, y + 60, { size: 38, weight: 700, color: css('--btn-ink') }); p.write(dh(c.total), 1120, y + 60, { size: 42, weight: 700, end: true, color: css('--btn-ink') });
        p.write(L(`Acompte à la commande : ${dh(c.total * db.settings.deposit / 100)}. Devis valable ${db.settings.valid} jours.`, `التسبيق عند الطلب: ${dh(c.total * db.settings.deposit / 100)}. الديفي صالح لمدة ${db.settings.valid} يومًا.`), 90, y + 160, { size: 25, max: 1050 });
      });
      if (q.status === 'draft') patch('quotes', id, { status: 'sent' });
    },
  },
});
