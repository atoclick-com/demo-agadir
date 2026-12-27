const assert = require('node:assert');
const { isOpen, agadirNow, whatsappUrl } = require('./logic.js');

assert(isOpen(1, 480) && !isOpen(1, 479) && !isOpen(1, 1080));
assert(isOpen(6, 779) && !isOpen(6, 780));
assert(!isOpen(0, 600));
assert.strictEqual(agadirNow(new Date('2026-12-27T12:00:00Z')).day, 0);
assert.strictEqual(whatsappUrl('', 'a & b'), 'https://wa.me/?text=a%20%26%20b');
console.log('ok');
