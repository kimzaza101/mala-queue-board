// Shared by the control screen (index.html), the queue board (board.html) and test.js.
const SAUCE_PRICE = 10;
const STICK_PRICE = 10;   // every skewer costs the same; price is stored in baht as sticks x this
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

// Turns one spoken or typed Thai sentence into order fields. Whatever is left over is the name.
// A number means skewers ("12 ไม้" or just "12") unless it is followed by บาท.
// shortcut: numbers must arrive as digits; upgrade if the recognizer starts spelling them out.
function parseVoice(text) {
  let t = ` ${text} `;
  const f = {};
  let q = null;
  const take = (re, fn) => { const m = t.match(re); if (m) { t = t.replace(re, ' '); fn(m); } return m; };
  take(/คิว\s*(?:ที่)?\s*(\d+)/, m => q = Number(m[1]));
  take(/น้ำจิ้ม\s*(\d+)\s*(?:ถ้วย)?/, m => f.sauce = Number(m[1]));
  take(/ชาบู/, () => f.type = 'shabu') || take(/ปิ้งย่าง|ปิ้ง|ย่าง/, () => f.type = 'grill');
  take(/ไม่เผ็ด/, () => f.spice = 'none') ||
    take(/เผ็ด\s*(น้อย|กลาง|มาก)/, m => f.spice = { น้อย: 'low', กลาง: 'mid', มาก: 'high' }[m[1]]);
  take(/ยังไม่(?:ได้)?จ่าย|ค้างจ่าย/, () => f.pay = null) ||
    take(/เงินสด|จ่ายสด/, () => f.pay = 'cash') ||
    take(/โอน|สแกน/, () => f.pay = 'transfer') ||
    take(/โครงการรัฐ|โครงการ|คนละครึ่ง/, () => f.pay = 'gov');
  take(/กำลังทำ/, () => f.status = 'cook') ||
    take(/รับ(?:ของ)?แล้ว/, () => f.status = 'picked') ||
    take(/เสร็จ(?:แล้ว)?/, () => f.status = 'done') ||
    take(/รอทำ/, () => f.status = 'wait');
  take(/(\d+)\s*ไม้/, m => f.price = Number(m[1]) * STICK_PRICE) ||
    take(/(\d+)\s*บาท/, m => f.price = Number(m[1])) ||
    take(/(\d+)/, m => f.price = Number(m[1]) * STICK_PRICE);
  const name = t.replace(/จ่ายแล้ว|จ่าย|แล้ว|บาท|ถ้วย|ครับ|ค่ะ/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  return { q, f, name };
}

// "คิว 5 ..." updates that order; anything else opens a new one.
function applyVoice(state, text) {
  const { q, f, name } = parseVoice(text);
  let o;
  if (q != null) {
    o = state.orders.find(x => x.q === q);
    if (!o) return { error: `ไม่พบคิว ${q}` };
  } else {
    if (!name && !Object.keys(f).length) return { error: 'ฟังไม่ออก ลองพูดใหม่' };
    o = addOrder(state);
    o.name = name;
  }
  if (f.type) setType(o, f.type);
  for (const k of ['spice', 'pay', 'status', 'price', 'sauce']) if (k in f) o[k] = f[k];
  if (o.type === 'shabu') o.spice = null;
  return { order: o };
}

const todayKey =() => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, local time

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

const clock = t => new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

function ticketHTML(o) {
  const mins = Math.floor((Date.now() - o.t) / 60000);
  const waiting = o.status === 'wait' || o.status === 'cook';
  return `<article class="ticket ${o.type} ${o.pay ? 'paid' : 'unpaid'} st-${o.status}" style="--tilt:${(o.q * 7) % 5 - 2}">
    <i class="clip"></i>
    <p class="time${waiting && mins >= 15 ? ' late' : ''}"><span>${clock(o.t)} น.</span>${waiting ? `<span>รอ ${mins} นาที</span>` : ''}</p>
    <header><span class="no"><small>เลขที่</small>${qno(o.q)}</span><span class="type">${TYPE[o.type]}</span></header>
    <p class="name">${esc(o.name) || '<span class="blank">ยังไม่ใส่ชื่อ</span>'}</p>
    <p class="detail">${o.price ? `<span class="sticks">${o.price / STICK_PRICE} ไม้</span>` : ''}${spiceHTML(o)}${o.sauce ? `<span class="sauce">น้ำจิ้ม ${o.sauce} ถ้วย</span>` : ''}</p>
    <p class="note">${esc(o.note)}</p>
    <p class="status">${STATUS[o.status]}</p>
    <footer><span class="payline">${o.pay ? PAY[o.pay] : 'ยังไม่จ่าย'}</span><span class="amt">${baht(total(o))}</span></footer>
    ${o.pay ? `<span class="stamp">จ่ายแล้ว</span>` : ''}
  </article>`;
}

if (typeof module !== 'undefined') module.exports = { total, isActive, summarize, addOrder, setType, newDay, parseVoice, applyVoice };
