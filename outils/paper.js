// Draws documents on a canvas (Arabic included), then wraps them as a one-page A4 PDF or a PNG.
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
async function paper(w, h, draw) {
  await document.fonts.ready;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), rtl = lang === 'ar';
  const X = x => (rtl ? w - x : x);
  const fill = (x, y, ww, hh, color) => { g.fillStyle = color; g.fillRect(rtl ? w - x - ww : x, y, ww, hh); };
  // Returns the y under the text. end: align to the far side. max: wrap width.
  const write = (s, x, y, { size = 26, weight = 400, color = '#1b1b1b', end = false, mid = false, max = 0, font = '--body', dir } = {}) => {
    g.font = `${weight} ${size}px ${css(font)}`; g.fillStyle = color; g.direction = dir || (rtl ? 'rtl' : 'ltr');
    g.textAlign = mid ? 'center' : rtl !== end ? 'right' : 'left'; g.textBaseline = 'alphabetic';
    const lines = String(s).split('\n').flatMap(p => { if (!max) return [p]; const out = ['']; for (const word of p.split(' ')) { const t = (out[out.length - 1] + ' ' + word).trim(); if (g.measureText(t).width > max && out[out.length - 1]) out.push(word); else out[out.length - 1] = t; } return out; });
    lines.forEach((l, i) => g.fillText(l, X(x), y + i * size * 1.45)); return y + lines.length * size * 1.45;
  };
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  draw({ g, fill, write, w, h });
  if (db.demo) { g.save(); g.translate(w / 2, h * .62); g.rotate(-.35); g.globalAlpha = .13; g.font = `800 ${w / 6}px ${css('--body')}`; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(L('EXEMPLE', 'مثال'), 0, 0); g.restore(); }
  return c;
}
const blobOf = (c, type) => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('canvas'))), type, .93));
function pdfOf(jpg, w, h) {
  const enc = new TextEncoder(), parts = [], at = []; let n = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; };
  const obj = (i, s) => { at[i] = n; add(`${i} 0 obj\n`); add(s); };
  const page = 'q 595 0 0 842 0 0 cm /I Do Q';
  add('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>\nendobj\n');
  obj(4, `<</Length ${page.length}>>\nstream\n${page}\nendstream\nendobj\n`);
  obj(5, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); add(jpg); add('\nendstream\nendobj\n');
  const xref = n; add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(i => String(at[i]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
// A4 with the shop's header; draw gets the first free y.
async function a4(name, title, draw) {
  const c = await paper(1240, 1754, p => {
    p.fill(0, 0, 1240, 250, css('--dark'));
    p.write(SHOP.name, 90, 125, { size: 58, weight: 700, color: css('--light'), font: '--display' });
    p.write(`${pick(SHOP.address)}`, 90, 185, { size: 25, color: css('--light') });
    p.write(SHOP.tel, 1150, 125, { size: 34, weight: 700, color: css('--light'), end: true, dir: 'ltr' });
    p.write(title, 90, 345, { size: 46, weight: 700, font: '--display' });
    p.write(day(today(), { day: 'numeric', month: 'long', year: 'numeric' }), 1150, 345, { size: 26, end: true });
    draw(p, 410);
  });
  return shareFile(pdfOf(new Uint8Array(await (await blobOf(c, 'image/jpeg')).arrayBuffer()), 1240, 1754), name);
}
