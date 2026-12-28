// Luxury Design: one project, three prices side by side, then the payments to collect.
const KINDS = [['kitchen', ['Cuisine', 'مطبخ']], ['dressing', ['Dressing', 'دريسينغ']], ['tv', ['Meuble TV', 'أثاث التلفاز']]];
const TIERS = [['a', ['Essentiel', 'أساسي']], ['b', ['Confort', 'مريح']], ['c', ['Signature', 'فاخر']]];
const kindName = p => pick(KINDS.find(k => k[0] === p.kind)[1]), tierName = t => pick(TIERS.find(x => x[0] === t)[1]);
const FIELDS = [
  { k: 'client', l: ['Client', 'الزبون'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' }, { k: 'kind', l: ['Projet', 'المشروع'], type: 'select', opts: KINDS, half: true }, { k: 'meters', l: ['Mètres linéaires', 'الأمتار الطولية'], type: 'number', min: .1, req: true, half: true },
  { k: 'extra', l: ['En plus : îlot, électroménager… (DH)', 'إضافات: جزيرة، أجهزة… (درهم)'], type: 'number', def: 0 }, { k: 'note', l: ['Ce que le client veut', 'ما يريده الزبون'], type: 'textarea' },
];
const total = (p, t) => Math.round((p.meters * db.settings[p.kind + '_' + t] + (Number(p.extra) || 0)) / 50) * 50;
const parts = () => { const a = Math.min(100, db.settings.first), b = Math.min(100 - a, db.settings.second); return [a, b, 100 - a - b]; };
// The amounts are fixed when the client signs: later price changes do not touch a sold project.
const dues = p => p.pay || [], restOf = p => sum(dues(p).filter(x => !x.paid), x => x.amount);
const STEP = [['À la commande', 'عند الطلب'], ['Avant la pose', 'قبل التركيب'], ['À la livraison', 'عند التسليم']];
const offerText = p => L(`Bonjour ${p.client}, voici trois façons de réaliser votre projet (${kindName(p)}, ${p.meters} m) :\n${TIERS.map(([t]) => `- ${tierName(t)} : ${dh(total(p, t))}\n  ${db.settings['text_' + t]}`).join('\n')}\nLaquelle vous ressemble ?\n${SHOP.name}`,
  `السلام عليكم ${p.client}، هذه ثلاث طرق لإنجاز مشروعكم (${kindName(p)}، ${p.meters} م):\n${TIERS.map(([t]) => `- ${tierName(t)}: ${dh(total(p, t))}\n  ${db.settings['text_' + t]}`).join('\n')}\nأيها يناسبكم؟\n${SHOP.name}`);
const payText = p => { const n = dues(p).find(x => !x.paid); return n ? L(`Bonjour ${p.client}, votre projet avance. Le prochain versement (${pick(STEP[n.step]).toLowerCase()}) est de ${dh(n.amount)}. Reste total : ${dh(restOf(p))}. Merci, ${SHOP.name}`, `السلام عليكم ${p.client}، مشروعكم يتقدم. الدفعة القادمة (${pick(STEP[n.step])}) هي ${dh(n.amount)}. الباقي الكلي: ${dh(restOf(p))}. شكرًا، ${SHOP.name}`) : ''; };
const card = p => `<div class="item" data-q="${esc([p.client, p.phone].join(' '))}"><h3>${esc(p.client)}<span>${p.tier ? tierName(p.tier) : L('à décider', 'ينتظر القرار')}</span></h3><p>${kindName(p)}, <bdi>${p.meters} m</bdi></p>${p.note ? `<p>${esc(p.note)}</p>` : ''}
${p.tier ? dues(p).map(x => `<div class="row"><span>${pick(STEP[x.step])} : <b>${dh(x.amount)}</b></span>${act('paid', `${p.id}:${x.step}`, x.paid ? L('Payé. Annuler', 'مدفوع. تراجع') : L('Marquer payé', 'تم الدفع'))}</div>`).join('') + (restOf(p) ? `<div class="row">${waBtn(p.phone, payText(p), L('Rappeler le versement', 'ذكّره بالدفعة'))}</div>` : '')
    : `<div class="three">${TIERS.map(([t]) => `<button type="button" data-do="choose" data-id="${esc(p.id)}:${t}">${tierName(t)}<b>${dh(total(p, t))}</b></button>`).join('')}</div><p>${L('Touchez le choix du client pour créer l’échéancier.', 'اضغط على اختيار الزبون لإنشاء جدول الدفعات.')}</p>
<div class="row">${act('pdf', p.id, L('Les 3 choix en PDF', 'الاختيارات الثلاثة PDF'), 'btn')}${waBtn(p.phone, offerText(p), 'WhatsApp')}</div>`}<div class="row">${act('edit', p.id, L('Modifier', 'تعديل'))}</div></div>`;
const rate = (k, t) => ({ k: `${k}_${t}`, l: KINDS.find(x => x[0] === k)[1].map((n, i) => `${n}, ${TIERS.find(x => x[0] === t)[1][i]} (${['DH/m', 'درهم/م'][i]})`), type: 'number', req: true });
tool({
  seed() {
    const text = { text_a: L('Mélaminé, poignées simples', 'ميلامين، مقابض بسيطة'), text_b: L('Façades laquées, fermeture douce', 'واجهات مطلية، إغلاق هادئ'), text_c: L('Bois et pierre, lumière intégrée', 'خشب وحجر، إضاءة مدمجة') };
    const p = (id, client, kind, meters, extra, note, tier = '', pay = null) => ({ id, client, phone: '', kind, meters, extra, note, tier, pay });
    return { settings: { kitchen_a: 2500, kitchen_b: 4000, kitchen_c: 6500, dressing_a: 1800, dressing_b: 2800, dressing_c: 4500, tv_a: 1500, tv_b: 2500, tv_c: 4000, first: 40, second: 40, ...text },
      projects: [p('1', 'Mme Exemple', 'kitchen', 4.2, 3000, L('Façades sombres, îlot', 'واجهات داكنة وجزيرة')), p('2', 'M. Exemple', 'dressing', 3, 0, '', 'b', [{ step: 0, amount: 3360, paid: true }, { step: 1, amount: 3360, paid: false }, { step: 2, amount: 1680, paid: false }])] };
  },
  settings: [...KINDS.flatMap(([k]) => TIERS.map(([t]) => rate(k, t))), ...TIERS.map(([t, n]) => ({ k: 'text_' + t, l: n.map((x, i) => `${x}: ${['ce qui est compris', 'ما يشمله'][i]}`), req: true })), { k: 'first', l: ['Versement à la commande (%)', 'الدفعة عند الطلب (%)'], type: 'number', max: 100, req: true, half: true }, { k: 'second', l: ['Avant la pose (%)', 'قبل التركيب (%)'], type: 'number', max: 100, req: true, half: true }],
  headline() { const w = db.projects.filter(p => !p.tier); return [dh(sum(db.projects, restOf)), L(`à encaisser. ${w.length} projet${w.length > 1 ? 's attendent' : ' attend'} un choix`, `للتحصيل. مشاريع تنتظر الاختيار: ${w.length}`)]; },
  views: [
    { id: 'open', l: ['Projets', 'المشاريع'], html: () => `<div class="row">${act('add', '', L('Nouveau projet', 'مشروع جديد'), 'btn')}</div><h2>${L('En attente du client', 'في انتظار الزبون')}</h2>${db.projects.filter(p => !p.tier).map(card).join('') || empty('Aucun projet en attente.', 'لا يوجد مشروع في الانتظار.')}` },
    { id: 'pay', l: ['À encaisser', 'للتحصيل'], html: () => `<h2>${L('Projets vendus', 'مشاريع مباعة')}</h2>${searchBox()}${db.projects.filter(p => p.tier).map(card).join('') || empty('Aucun projet vendu pour l’instant.', 'لا يوجد مشروع مباع بعد.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouveau projet', 'مشروع جديد'), fields: FIELDS, save: v => put('projects', { ...v, tier: '', pay: null }) }); },
    edit(id) { const v = byId('projects', id); openForm({ title: v.client, fields: FIELDS, value: v, save: x => put('projects', x), remove: () => drop('projects', id) }); },
    choose(x) { const [id, t] = x.split(':'), p = byId('projects', id); if (!confirm(L(`${p.client} choisit ${tierName(t)} à ${dh(total(p, t))} ?`, `${p.client} اختار ${tierName(t)} بثمن ${dh(total(p, t))}؟`))) return; if (patch('projects', id, { tier: t, pay: Logic.split(total(p, t), parts()).map((amount, step) => ({ step, amount, paid: false })).filter(d => d.amount > 0) })) { view = 'pay'; render(); } },
    paid(x) { const [id, step] = x.split(':'); patch('projects', id, { pay: byId('projects', id).pay.map(d => (String(d.step) === step ? { ...d, paid: !d.paid } : d)) }); },
    pdf(id) {
      const p = byId('projects', id);
      return a4(`projet-${SHOP.slug}-${today()}.pdf`, kindName(p) + L(' : trois choix', ': ثلاثة اختيارات'), (d, y0) => {
        let y = d.write(`${p.client}, ${p.meters} m`, 90, y0 + 10, { size: 30, max: 1050 }); if (p.note) y = d.write(p.note, 90, y + 5, { size: 25, max: 1050, color: '#444' }); y += 20;
        TIERS.forEach(([t], i) => { const x = 90 + i * 360, strong = i === 1; d.fill(x, y, 340, 640, css(strong ? '--dark' : '--bg')); const color = css(strong ? '--light' : '--ink');
          d.write(tierName(t), x + 28, y + 75, { size: 40, weight: 700, font: '--display', color }); d.write(dh(total(p, t)), x + 28, y + 150, { size: 40, weight: 700, color }); d.write(db.settings['text_' + t], x + 28, y + 225, { size: 25, max: 285, color }); });
        const a = parts(); d.write(L(`Paiement : ${a[0]} % à la commande, ${a[1]} % avant la pose, ${a[2]} % à la livraison.`, `الدفع: ${a[0]}% عند الطلب، ${a[1]}% قبل التركيب، ${a[2]}% عند التسليم.`), 90, y + 720, { size: 26, max: 1050 });
      });
    },
  },
});
