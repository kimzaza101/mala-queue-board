// Run: node test.js
const assert = require('node:assert');
const { total, isActive, summarize, addOrder, setType, newDay, applyVoice } = require('./shared.js');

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

// voice: new order, then updates by queue number
const v = { day: 'd', next: 1, orders: [], history: [] };
const o1 = applyVoice(v, 'พี่ต้น ปิ้งย่าง เผ็ดกลาง 120 บาท โอนแล้ว').order;
assert.deepEqual([o1.q, o1.name, o1.type, o1.spice, o1.price, o1.pay, o1.sauce],
                 [1, 'พี่ต้น', 'grill', 'mid', 120, 'transfer', 0]);
const o2 = applyVoice(v, 'น้องมายด์ ชาบู 90 บาท น้ำจิ้ม 2 ถ้วย').order;
assert.deepEqual([o2.q, o2.name, o2.type, o2.spice, o2.price, o2.pay, o2.sauce],
                 [2, 'น้องมายด์', 'shabu', null, 90, null, 2]);
applyVoice(v, 'คิว 2 จ่ายแล้ว เงินสด');
applyVoice(v, 'คิวที่ 2 เสร็จแล้ว');
assert.deepEqual([o2.pay, o2.status, o2.name, v.orders.length], ['cash', 'done', 'น้องมายด์', 2]);
applyVoice(v, 'คิว 1 ยังไม่จ่าย'); assert.equal(o1.pay, null);
applyVoice(v, 'คิว 1 15 ไม้'); assert.equal(o1.price, 150);   // skewers x 10
applyVoice(v, 'คิว 1 8'); assert.equal(o1.price, 80);          // a bare number is skewers too
assert.equal(applyVoice(v, 'คิว 9 เสร็จ').error, 'ไม่พบคิว 9');
assert.ok(applyVoice(v, '  ').error);
assert.equal(v.orders.length, 2);

newDay(state, '2026-11-12');
assert.deepEqual([state.orders.length, state.next, state.history.length], [0, 1, 1]);
console.log('ok');
