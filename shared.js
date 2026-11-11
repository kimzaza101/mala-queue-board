// Shared by the control screen (index.html), the queue board (board.html) and test.js.
const SAUCE_PRICE = 10;
const TYPE = { grill: 'ปิ้งย่าง', shabu: 'ชาบู' };
const SPICE = { none: 'ไม่เผ็ด', low: 'เผ็ดน้อย', mid: 'เผ็ดกลาง', high: 'เผ็ดมาก' };
const SPICE_LEVEL = { none: 0, low: 1, mid: 2, high: 3 };
const PAY = { cash: 'เงินสด', transfer: 'โอน', gov: 'โครงการรัฐ' };
const STATUS = { wait: 'รอทำ', cook: 'กำลังทำ', done: 'เสร็จแล้ว', picked: 'รับแล้ว' };
const STORE_KEY = 'mala.v1';

const total = o => (Number(o.price) || 0) + o.sauce * SAUCE_PRICE;
// An order leaves the rail only when it is both picked up and paid.
const isActive = o => !(o.status === 'picked' && o.pay);

function summarize(orders) {
  const s = { count: orders.length, total: 0, unpaid: 0, unpaidCount: 0, sauce: 0,
              pay: { cash: 0, transfer: 0, gov: 0 }, type: { grill: 0, shabu: 0 } };
  for (const o of orders) {
    const t = total(o);
    s.total += t;
    s.sauce += o.sauce;
    s.type[o.type]++;
    if (o.pay) s.pay[o.pay] += t; else { s.unpaid += t; s.unpaidCount++; }
  }
  return s;
}

function addOrder(state) {
  const o = { id: Date.now().toString(36) + state.next, q: state.next++, name: '', type: 'grill',
              spice: null, price: 0, sauce: 0, pay: null, status: 'wait', note: '', t: Date.now() };
  state.orders.push(o);
  return o;
}

// Shabu always comes with one sauce cup, so switching type moves the count by one.
function setType(o, type) {
  if (o.type === type) return;
  o.type = type;
  if (type === 'shabu') { o.sauce += 1; o.spice = null; }
  else o.sauce = Math.max(0, o.sauce - 1);
}

function newDay(state, today) {
  if (state.orders.length) state.history.push({ day: state.day, orders: state.orders });
  state.orders = [];
  state.next = 1;
  state.day = today;
}

const todayKey = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, local time

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Array.isArray(s.orders)) return s;
  } catch {}
  return { day: todayKey(), next: 1, orders: [], history: [] };
}
const saveState = s => localStorage.setItem(STORE_KEY, JSON.stringify(s));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const baht = n => '฿' + n.toLocaleString('th-TH');
const qno = n => String(n).padStart(2, '0');

const CHILI = on => `<svg class="chili${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6c1-2 3-3 5-2M14 7c4 0 6 3 5 7-1 5-6 8-14 7 5-2 6-5 6-9 0-3 1-5 3-5z"/></svg>`;

function spiceHTML(o) {
  if (o.type !== 'grill') return '';
  if (!o.spice) return '<span class="spice ask">เผ็ดแค่ไหน ?</span>';
  const n = SPICE_LEVEL[o.spice];
  return `<span class="spice">${[1, 2, 3].map(i => CHILI(i <= n)).join('')}${SPICE[o.spice]}</span>`;
}

function ticketHTML(o) {
  return `<article class="ticket ${o.type} ${o.pay ? 'paid' : 'unpaid'} st-${o.status}" style="--tilt:${(o.q * 7) % 5 - 2}">
    <i class="clip"></i>
    <header><span class="no"><small>เลขที่</small>${qno(o.q)}</span><span class="type">${TYPE[o.type]}</span></header>
    <p class="name">${esc(o.name) || '<span class="blank">ยังไม่ใส่ชื่อ</span>'}</p>
    <p class="detail">${spiceHTML(o)}${o.sauce ? `<span class="sauce">น้ำจิ้ม ${o.sauce} ถ้วย</span>` : ''}</p>
    <p class="note">${esc(o.note)}</p>
    <p class="status">${STATUS[o.status]}</p>
    <footer><span class="payline">${o.pay ? PAY[o.pay] : 'ยังไม่จ่าย'}</span><span class="amt">${baht(total(o))}</span></footer>
    ${o.pay ? `<span class="stamp">จ่ายแล้ว</span>` : ''}
  </article>`;
}

if (typeof module !== 'undefined') module.exports = { total, isActive, summarize, addOrder, setType, newDay };
