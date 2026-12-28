// Beauty Lounge by Nona: prepaid packs, and gift cards sent as a picture.
const leftOf = p => p.total - p.used, quiet = p => diff(p.last, today()), sleeping = () => db.packs.filter(p => leftOf(p) > 0 && quiet(p) >= db.settings.quiet);
const PACK = [
  { k: 'name', l: ['Cliente', 'الزبونة'], req: true }, { k: 'phone', l: ['Téléphone', 'الهاتف'], type: 'tel' }, { k: 'service', l: ['Soin : massage, visage, brushing…', 'الخدمة: تدليك، وجه، بروشينغ…'], req: true },
  { k: 'total', l: ['Séances payées', 'الجلسات المدفوعة'], type: 'number', min: 1, max: 50, step: 1, def: 5, req: true, half: true }, { k: 'price', l: ['Prix du forfait (DH)', 'ثمن الباقة (درهم)'], type: 'number', req: true, half: true },
];
const GIFT = [{ k: 'to', l: ['Pour', 'إلى'], req: true }, { k: 'from', l: ['De la part de', 'من طرف'], req: true }, { k: 'what', l: ['Cadeau : un massage, 300 DH…', 'الهدية: تدليك، 300 درهم…'], req: true }, { k: 'price', l: ['Payé (DH)', 'المدفوع (درهم)'], type: 'number', req: true, half: true }, { k: 'until', l: ['Valable jusqu’au', 'صالحة إلى'], type: 'date', req: true, half: true }, { k: 'phone', l: ['Téléphone de l’acheteur', 'هاتف المشتري'], type: 'tel' }];
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
const text = p => L(`Bonjour ${p.name}, il vous reste ${leftOf(p)} séance(s) de ${p.service} chez ${SHOP.name}. On vous garde un moment cette semaine ?`, `السلام عليكم ${p.name}، بقيت لك ${leftOf(p)} جلسات ${p.service} عند ${SHOP.name}. نحجز لك وقتًا هذا الأسبوع؟`);
const card = p => `<div class="item" data-q="${esc([p.name, p.phone, p.service].join(' '))}"><h3>${esc(p.name)}<span><bdi>${leftOf(p)} / ${p.total}</bdi></span></h3><div class="bar" aria-hidden="true">${Array.from({ length: p.total }, (_, i) => `<i class="${i < leftOf(p) ? 'on' : ''}"></i>`).join('')}</div>
<p>${esc(p.service)}. ${quiet(p) ? L(`Dernière visite il y a ${quiet(p)} j`, `آخر زيارة قبل ${days(quiet(p))}`) : L('Venue aujourd’hui', 'زارتنا اليوم')}</p>
<div class="row">${leftOf(p) ? act('use', p.id, L('Séance faite', 'تمت جلسة'), 'btn') + `<a class="link" target="_blank" rel="noopener" href="${esc(wa(p.phone, text(p)))}">${L('L’inviter à revenir', 'ادعها للعودة')}</a>` : act('renew', p.id, L('Renouveler le forfait', 'تجديد الباقة'), 'btn')}${act('edit', p.id, L('Modifier', 'تعديل'))}</div></div>`;
const giftState = g => (g.used ? L(`utilisée le ${day(g.used)}`, `استُعملت يوم ${day(g.used)}`) : g.until < today() ? L('expirée', 'منتهية') : L(`valable jusqu’au ${day(g.until)}`, `صالحة إلى ${day(g.until)}`));
const giftCard = g => `<div class="item" data-q="${esc([g.to, g.from, g.code].join(' '))}"><h3>${esc(g.to)}<span dir="ltr">${esc(g.code)}</span></h3><p>${esc(g.what)}, ${L('de la part de', 'من طرف')} ${esc(g.from)}. ${giftState(g)}</p><div class="row">${g.used ? '' : act('image', g.id, L('Envoyer la carte', 'أرسل البطاقة'), 'btn') + act('redeem', g.id, L('Carte utilisée', 'استُعملت'))}${act('editGift', g.id, L('Modifier', 'تعديل'))}</div></div>`;
tool({
  seed() {
    const t = today(), p = (id, name, service, total, used, price, days) => ({ id, name, phone: '', service, total, used, price, last: addDays(t, -days) });
    return { settings: { quiet: 30 }, packs: [p('1', 'Mme Exemple', L('massage', 'تدليك'), 5, 2, 1500, 41), p('2', 'Leïla', L('soin du visage', 'عناية بالوجه'), 5, 1, 1250, 8), p('3', 'Nadia', L('brushing', 'بروشينغ'), 10, 6, 700, 33)], gifts: [{ id: 'g1', to: 'Meryem', from: 'Karim', what: L('Un massage d’une heure', 'تدليك لمدة ساعة'), price: 350, until: addMonths(t, 6), phone: '', code: 'EXEMPL', used: '' }] };
  },
  settings: [{ k: 'quiet', l: ['Rappeler après combien de jours sans visite ?', 'التذكير بعد كم يوم دون زيارة؟'], type: 'number', min: 1, step: 1, req: true }],
  headline() { return [dh(sum(db.packs, p => p.price) + sum(db.gifts, g => g.price)), L(`payés d’avance. ${sum(db.packs, leftOf)} séances restent à faire`, `مدفوعة مسبقًا. بقيت ${sum(db.packs, leftOf)} جلسة`)]; },
  views: [
    { id: 'packs', l: ['Forfaits', 'الباقات'], html: () => `<div class="row">${act('add', '', L('Vendre un forfait', 'بيع باقة'), 'btn')}</div><h2>${L('Forfaits', 'الباقات')}</h2>${searchBox()}${db.packs.map(card).join('') || empty('Aucun forfait vendu.', 'لا توجد باقات بعد.')}` },
    { id: 'quiet', l: ['Absentes', 'الغائبات'], html: () => `<h2>${L('Elles ont payé et ne viennent plus', 'دفعن ولم يعدن')}</h2>${sleeping().map(card).join('') || empty('Tout le monde est venu récemment.', 'الجميع زارنا مؤخرًا.')}` },
    { id: 'gifts', l: ['Cadeaux', 'الهدايا'], html: () => `<div class="row">${act('gift', '', L('Nouvelle carte cadeau', 'بطاقة هدية جديدة'), 'btn')}</div><h2>${L('Cartes cadeaux', 'بطاقات الهدايا')}</h2>${searchBox()}${db.gifts.map(giftCard).join('') || empty('Aucune carte vendue.', 'لا توجد بطاقات.')}` },
  ],
  actions: {
    add() { openForm({ title: L('Nouveau forfait', 'باقة جديدة'), fields: PACK, save: v => put('packs', { ...v, used: 0, last: today() }) }); },
    edit(id) { const v = byId('packs', id); openForm({ title: v.name, fields: PACK, value: v, save: x => (x.total < x.used ? L(`${x.used} séances sont déjà faites.`, `تمت ${x.used} جلسات بالفعل.`) : put('packs', x)), remove: () => drop('packs', id) }); },
    use(id) { const p = byId('packs', id); if (leftOf(p) > 0 && patch('packs', id, { used: p.used + 1, last: today() })) toast(L(`Il reste ${leftOf(p) - 1} séance(s) à ${p.name}.`, `بقيت ${leftOf(p) - 1} جلسات لـ ${p.name}.`)); },
    renew(id) { const { id: _, ...p } = byId('packs', id); openForm({ title: L('Renouveler', 'تجديد'), fields: PACK, value: p, save: v => put('packs', { ...v, used: 0, last: today() }) }); },
    gift() { openForm({ title: L('Carte cadeau', 'بطاقة هدية'), fields: GIFT, value: { until: addMonths(today(), 6) }, save: v => put('gifts', { ...v, code: code(), used: '' }) }); },
    editGift(id) { const v = byId('gifts', id); openForm({ title: v.to, fields: GIFT, value: v, save: x => put('gifts', x), remove: () => drop('gifts', id) }); },
    redeem(id) { const g = byId('gifts', id); if (confirm(g.until < today() ? L('Cette carte est expirée. L’accepter quand même ?', 'هذه البطاقة منتهية. قبولها رغم ذلك؟') : L(`Utiliser la carte ${g.code} ?`, `استعمال البطاقة ${g.code}؟`))) patch('gifts', id, { used: today() }); },
    async image(id) {
      const g = byId('gifts', id), c = await paper(1080, 1350, p => {
        p.fill(0, 0, 1080, 1350, css('--dark')); p.fill(60, 60, 960, 1230, css('--bg')); p.fill(60, 60, 960, 230, css('--btn'));
        const ink = css('--ink'); p.write(SHOP.name, 540, 195, { size: 58, weight: 700, font: '--display', mid: true, color: ink });
        let y = p.write(L('Un cadeau pour', 'هدية إلى'), 540, 410, { size: 40, mid: true, color: ink }); y = p.write(g.to, 540, y + 55, { size: 104, weight: 700, font: '--display', mid: true, max: 880, color: ink });
        y = p.write(g.what, 540, y + 20, { size: 50, weight: 700, mid: true, max: 860, color: ink }); p.write(L(`De la part de ${g.from}`, `من طرف ${g.from}`), 540, y + 25, { size: 38, mid: true, max: 860, color: ink });
        p.write(g.code, 540, 1080, { size: 62, weight: 700, mid: true, color: ink, dir: 'ltr' }); p.write(giftState(g), 540, 1145, { size: 30, mid: true, color: ink }); p.write(SHOP.tel, 540, 1225, { size: 34, weight: 700, mid: true, color: ink, dir: 'ltr' });
      });
      return shareFile(await blobOf(c, 'image/png'), `cadeau-${g.code}.png`);
    },
  },
});
