// Opening rules, no DOM. hours: { day 0-6 (0 = Sunday): [[open, close], ...] in "HH:MM" }
// Check: node shared/logic.test.js
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

function isOpen(hours, day, minutes) {
  return (hours[day] || []).some(([a, b]) => minutes >= toMin(a) && minutes < toMin(b));
}

// Monday-first runs of days that share the same slots: [{ from, to, slots }]
function groupDays(hours) {
  return [1, 2, 3, 4, 5, 6, 0].reduce((rows, day) => {
    const slots = hours[day] || [], last = rows[rows.length - 1];
    return last && JSON.stringify(last.slots) === JSON.stringify(slots)
      ? [...rows.slice(0, -1), { ...last, to: day }]
      : [...rows, { from: day, to: day, slots }];
  }, []);
}

function agadirNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date).map(x => [x.type, x.value]));
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), minutes: Number(p.hour) * 60 + Number(p.minute) };
}

if (typeof module !== 'undefined') module.exports = { isOpen, groupDays, agadirNow };
