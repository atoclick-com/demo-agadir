// French static text lives in index.html; this file holds Arabic plus the strings JS builds.
const AR = {
  demo: 'نموذج تجريبي، موقع غير رسمي',
  sub: 'نجارة صناعية في أكادير',
  lead: 'مطابخ وأثاث وقطع على المقاس. ورشة واحدة للدراسة والتصنيع والتركيب.',
  cta: 'صمّم مطبخك',
  s1t: 'الدراسة', s1p: 'مقاساتك وأفكارك، ثم التصميم. لا نقطع شيئًا قبل ذلك.',
  s2t: 'التصنيع', s2p: 'الهياكل والواجهات وسطح العمل: كل قطعة تخرج من الورشة في زنقة النخيل.',
  s3t: 'التركيب', s3p: 'كل قطعة تأخذ مكانها الصحيح في بيتك.',
  wt: 'ما يخرج من الورشة',
  w1t: 'مطابخ مجهزة', w1p: 'خزائن سفلية وعلوية وأعمدة، على مقاس مطبخك.',
  w2t: 'صالونات مغربية', w2p: 'أسطح من خشب الزان، مقطوعة على مقاسك بالضبط.',
  w3t: 'أثاث وديكور', w3p: 'للبيت، نصممه معك.',
  w4t: 'قطعة واحدة أو سلسلة', w4p: 'نسخة فريدة، أو عدة قطع متطابقة.',
  ct: 'صمّم مطبخك', cp: 'صورة أولية لنبدأ الحديث. اسحب المطبخ لتديره.',
  cf: 'اللون والخشب', cw: 'عرض الحائط', cu: 'مع خزائن علوية',
  cs: 'أرسل عبر واتساب', cn: 'الألوان أمثلة فقط، ويتم تأكيدها مع الورشة.',
  rq: 'ياسر أ.، تقييم على Google',
  rs: 'زبون آخر يحكي عن أسطح من خشب الزان لصالون مغربي: طلبها يوم الجمعة، وكانت جاهزة صباح الثلاثاء.',
  rl: '4,9 من 5، شاهد 49 تقييمًا على Google',
  kt: 'زوروا الورشة', ka: '21 زنقة النخيل، أكادير 80000',
  h1: 'من الاثنين إلى الجمعة', h2: 'السبت', h3: 'الأحد', closed: 'مغلق',
  mb1: 'اتصل', mb2: 'مطبخي',
};

const TEXT = {
  fr: {
    open: 'Ouvert en ce moment', shut: 'Fermé en ce moment', other: 'العربية',
    finishes: { pearl: 'Laqué perle', beech: 'Hêtre', oak: 'Chêne', walnut: 'Noyer' },
    message: (finish, width, uppers) =>
      `Bonjour Prima Bois, je voudrais un devis pour une cuisine.\nLargeur : ${width} cm\nFinition : ${finish}\nMeubles hauts : ${uppers ? 'oui' : 'non'}`,
  },
  ar: {
    open: 'مفتوح الآن', shut: 'مغلق الآن', other: 'Français',
    finishes: { pearl: 'لاكيه لؤلؤي', beech: 'زان', oak: 'بلوط', walnut: 'جوز' },
    message: (finish, width, uppers) =>
      `السلام عليكم Prima Bois، أريد عرض ثمن لمطبخ.\nالعرض: ${width} سم\nاللون: ${finish}\nخزائن علوية: ${uppers ? 'نعم' : 'لا'}`,
  },
};
