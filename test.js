// Run: node test.js
const assert = require('node:assert');
const { total, isActive, summarize, addOrder, setType, newDay } = require('./shared.js');

const state = { day: '2026-11-11', next: 1, orders: [], history: [] };
const a = addOrder(state);            // grilled, 120, cash
a.price = 120; a.pay = 'cash';
const b = addOrder(state);            // shabu, 90 + 2 cups, unpaid
setType(b, 'shabu'); b.price = 90; b.sauce += 1;

assert.equal(b.q, 2);
assert.equal(b.sauce, 2);
assert.equal(total(b), 110);
setType(b, 'grill'); assert.equal(b.sauce, 1);   // switching back removes the free cup
setType(b, 'shabu');

const s = summarize(state.orders);
assert.deepEqual([s.count, s.total, s.unpaid, s.unpaidCount, s.sauce], [2, 230, 110, 1, 2]);
assert.deepEqual(s.pay, { cash: 120, transfer: 0, gov: 0 });
assert.deepEqual(s.type, { grill: 1, shabu: 1 });

a.status = 'picked'; b.status = 'picked';
assert.equal(isActive(a), false);     // picked and paid: leaves the rail
assert.equal(isActive(b), true);      // picked but unpaid: stays

newDay(state, '2026-11-12');
assert.deepEqual([state.orders.length, state.next, state.history.length], [0, 1, 1]);
console.log('ok');
