// Pure rules, no DOM. Check: node logic.test.js
const HOURS = { 1: [480, 1080], 2: [480, 1080], 3: [480, 1080], 4: [480, 1080], 5: [480, 1080], 6: [480, 780] };

// day: 0 = Sunday; minutes since midnight, Agadir time
function isOpen(day, minutes) {
  const slot = HOURS[day];
  return Boolean(slot) && minutes >= slot[0] && minutes < slot[1];
}

function agadirNow(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date).map(p => [p.type, p.value]));
  return {
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// number: international digits, or '' to let the visitor pick the chat
function whatsappUrl(number, text) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

if (typeof module !== 'undefined') module.exports = { isOpen, agadirNow, whatsappUrl };
