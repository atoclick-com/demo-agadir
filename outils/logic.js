// Pure rules shared by the tools. Dates are local ISO strings (YYYY-MM-DD), sizes are in cm.
const Logic = (() => {
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = at(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
  const diff = (a, b) => Math.round((at(b) - at(a)) / 864e5);
  // 06 12 34 56 78 -> 212612345678, +33 6… and 0033 6… -> 336…
  const phone = p => { const raw = String(p || '').trim(), n = raw.replace(/\D/g, ''); return raw.startsWith('+') ? n : n.startsWith('00') ? n.slice(2) : /^0\d{9}$/.test(n) ? '212' + n.slice(1) : n; };
  const sum = (list, f) => list.reduce((t, x) => t + (Number(f(x)) || 0), 0);
  // Surface of one cabinet: sides, top and bottom, shelves, fronts. The thin back panel is not counted.
  const surface = l => (2 * l.h * l.d + 2 * l.w * l.d + l.shelves * l.w * l.d + (l.doors > 0 ? l.w * l.h : 0)) / 1e4;
  // shortcut: sheets are counted by surface plus waste, not by a cutting plan; add one if the workshop needs exact cuts
  const quote = (lines, s) => {
    const sheet = (s.sheetW * s.sheetH) / 1e4, waste = 1 + s.waste / 100;
    const priced = lines.map(l => {
      if (l.free) return { ...l, sheets: 0, other: 0, total: l.qty * l.price };
      const sheets = (surface(l) * l.qty * waste) / sheet, other = l.qty * (l.doors * s.hardware + l.hours * s.hour);
      return { ...l, sheets, other, total: Math.ceil(((sheets * s.sheetPrice + other) * (1 + s.margin / 100)) / 10) * 10 };
    });
    const sheets = Math.ceil(sum(priced, l => l.sheets) - 1e-9), total = sum(priced, l => l.total), cost = sheets * s.sheetPrice + sum(priced, l => l.other);
    return { lines: priced, sheets, total, cost, free: sum(priced.filter(l => l.free), l => l.total) };
  };
  const quadsLeft = (rides, day, time, fleet, except) => fleet - sum(rides.filter(r => r.day === day && r.time === time && r.id !== except), r => r.quads);
  // The booking that keeps an outfit busy on that day, counting the days it needs to come back and be cleaned.
  const outfitTaken = (bookings, outfit, day, gap, except) => bookings.find(b => b.id !== except && b.outfits.includes(outfit) && Math.abs(diff(b.day, day)) <= gap);
  // Monthly fees that should have been paid by today, the next one being due on `next`.
  const monthsDue = (next, today) => { let n = 0; while (addMonths(next, n) <= today) n++; return n; };
  // Splits a total by percentages; the last part takes the rounding.
  const split = (total, parts) => parts.map((p, i) => (i < parts.length - 1 ? Math.round((total * p) / 100) : total - sum(parts.slice(0, -1), q => Math.round((total * q) / 100))));
  return { iso, addDays, addMonths, diff, phone, sum, surface, quote, quadsLeft, outfitTaken, monthsDue, split };
})();
if (typeof module !== 'undefined') module.exports = Logic;
