// Control screen (bottom touch display).
const $ = id => document.getElementById(id);
let state = loadState();
let sel = null;          // id of the bill open in the pad
let showDone = false;    // show bills that already left the rail

const current = () => state.orders.find(o => o.id === sel);
const commit = () => { persist(); render(); };

// Cloud mirror: this laptop stays the source of truth and pushes each changed day when it can.
// Names and notes are left out of what is sent.
const cloudCfg = () => { try { return JSON.parse(localStorage.getItem('mala.cloud')); } catch { return null; } };
const dirty = new Set(JSON.parse(localStorage.getItem('mala.dirty') || '[]'));
const saveDirty = () => localStorage.setItem('mala.dirty', JSON.stringify([...dirty]));
let syncTimer, syncing = false, cloudNote = '';

function persist() {
  saveState(state);
  dirty.add(state.day); saveDirty();
  clearTimeout(syncTimer); syncTimer = setTimeout(syncCloud, 3000);
}
// A day can be closed and reopened on the same date, so its orders may sit in several places.
const ordersOf = day => [...state.history.filter(h => h.day === day).flatMap(h => h.orders),
                         ...(state.day === day ? state.orders : [])];

async function syncCloud() {
  const c = cloudCfg();
  if (!c || syncing || !dirty.size) return;
  syncing = true;
  try {
    for (const day of [...dirty]) {
      dirty.delete(day);   // removed first: an edit made during the upload marks the day dirty again
      const orders = ordersOf(day).map(({ id, q, t, type, spice, price, sauce, pay, status }) =>
        ({ id, q, t, type, spice, price, sauce, pay, status }));
      const r = await fetch(c.url + '/api/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ day, orders }),
      }).catch(() => null);
      if (!r || !r.ok) { dirty.add(day); throw new Error(r ? String(r.status) : 'offline'); }
    }
    cloudNote = `ส่งขึ้นคลาวด์ล่าสุด ${clock(Date.now())} น.`;
  } catch (e) {
    cloudNote = e.message === '401' ? 'รหัสร้านไม่ถูกต้อง เลิกเชื่อมแล้ววางลิงก์ร้านใหม่' : 'ยังส่งขึ้นคลาวด์ไม่ได้ จะลองใหม่เอง';
  }
  saveDirty(); syncing = false; renderCloud();
}
addEventListener('online', syncCloud);
setInterval(syncCloud, 60000);

function renderCloud() {
  const c = cloudCfg();
  $('cloudBox').innerHTML = c
    ? `<p>${cloudNote || (dirty.size ? 'มีข้อมูลรอส่งขึ้นคลาวด์' : 'ข้อมูลขึ้นคลาวด์ครบแล้ว')}</p>
       <a href="${esc(c.url)}/#${encodeURIComponent(c.key)}" target="_blank" rel="noopener">เปิดหน้าสรุปออนไลน์</a>
       <button type="button" data-cloud="off">เลิกเชื่อม</button>`
    : `<input id="cloudLink" type="password" autocomplete="off" placeholder="วางลิงก์ร้านเพื่อเชื่อมคลาวด์" aria-label="ลิงก์ร้าน">
       <button type="button" data-cloud="on">เชื่อม</button>`;
}
$('cloudBox').onclick = e => {
  const act = e.target.dataset.cloud;
  if (act === 'off') { localStorage.removeItem('mala.cloud'); cloudNote = ''; }
  if (act === 'on') {
    let u; try { u = new URL($('cloudLink').value.trim()); } catch {}
    if (!u || u.protocol !== 'https:' && u.hostname !== 'localhost' || u.hash.length < 2) { $('cloudLink').value = ''; $('cloudLink').placeholder = 'ลิงก์ไม่ถูก ต้องเป็นลิงก์ร้านแบบเต็ม'; return; }
    localStorage.setItem('mala.cloud', JSON.stringify({ url: u.origin, key: decodeURIComponent(u.hash.slice(1)) }));
    for (const d of [state.day, ...state.history.map(h => h.day)]) dirty.add(d);   // send everything already on this laptop
    saveDirty(); syncCloud();
  }
  if (act) renderCloud();
};

function tabHTML(o) {
  return `<button type="button" class="tab ${o.type} ${o.pay ? 'paid' : 'unpaid'}" data-id="${o.id}" aria-pressed="${o.id === sel}">
    <b>${qno(o.q)}</b>
    <span class="tname">${esc(o.name) || '—'}</span>
    <span class="tdetail">${TYPE[o.type]}${o.type === 'grill' ? ' · ' + (o.spice ? SPICE[o.spice] : 'เผ็ด ?') : ''}${o.sauce ? ` · จิ้ม ${o.sauce}` : ''}</span>
    <span class="tstatus st-${o.status}">${STATUS[o.status]}</span>
    <span class="tpay">${o.pay ? PAY[o.pay] : 'ยังไม่จ่าย'} ${baht(total(o))}</span>
  </button>`;
}

function render() {
  const gone = state.orders.filter(o => !isActive(o));
  const list = state.orders.filter(o => showDone ? !isActive(o) : isActive(o));
  $('tabs').innerHTML = list.map(tabHTML).join('') ||
    `<p class="none">${showDone ? 'ยังไม่มีบิลที่จบแล้ว' : 'ไม่มีคิวค้าง'}</p>`;
  $('toggleDone').textContent = showDone ? 'กลับไปคิวค้าง' : `จบแล้ว ${gone.length}`;
  $('toggleDone').setAttribute('aria-pressed', showDone);

  const o = current();
  $('pad').hidden = !o;
  $('empty').hidden = !!o;
  if (!o) return;
  $('pad').className = `pad ${o.type}`;
  $('f-q').textContent = qno(o.q);
  $('f-sauce').textContent = o.sauce;
  $('f-total').textContent = baht(total(o));
  $('spiceSeg').classList.toggle('off', o.type !== 'grill');
  $('spiceSeg').classList.toggle('ask', o.type === 'grill' && !o.spice);
  for (const b of $('pad').querySelectorAll('[data-k]')) {
    b.setAttribute('aria-pressed', (o[b.dataset.k] ?? '') === b.dataset.v);
    b.disabled = b.dataset.k === 'spice' && o.type !== 'grill';
  }
}

// Inputs are filled only when another bill is opened, so typing is never overwritten.
function open(id) {
  sel = id;
  const o = current();
  if (o) {
    $('f-name').value = o.name;
    $('f-price').value = o.price ? o.price / STICK_PRICE : '';
    $('f-note').value = o.note;
  }
  resetDel();
  render();
  document.querySelector('.tab[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

$('new').onclick = () => {
  showDone = false;
  const o = addOrder(state);
  persist();
  open(o.id);
  $('f-name').focus();
};

$('tabs').onclick = e => { const t = e.target.closest('.tab'); if (t) open(t.dataset.id); };
$('toggleDone').onclick = () => { showDone = !showDone; render(); };

$('pad').oninput = e => {
  const o = current(); if (!o) return;
  if (e.target.name === 'price') {
    e.target.value = e.target.value.replace(/\D/g, '');
    o.price = (Number(e.target.value) || 0) * STICK_PRICE;
  } else o[e.target.name] = e.target.value;
  commit();
};
$('pad').onsubmit = e => e.preventDefault();
$('f-name').onkeydown = e => { if (e.key === 'Enter') $('f-price').focus(); };
$('f-price').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

$('pad').onclick = e => {
  const o = current(); if (!o) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sauce) o.sauce = Math.max(0, o.sauce + Number(b.dataset.sauce));
  else if (b.dataset.stick) {
    o.price = Math.max(0, o.price + Number(b.dataset.stick) * STICK_PRICE);
    $('f-price').value = o.price ? o.price / STICK_PRICE : '';
  }
  else if (b.dataset.k === 'type') setType(o, b.dataset.v);
  else if (b.dataset.k) o[b.dataset.k] = b.dataset.v || null;
  else return;
  commit();
  if (!isActive(o) && !showDone) open(null);   // bill finished: clear the pad
};

// Delete asks for a second touch instead of a popup.
let delArmed;
function resetDel() { clearTimeout(delArmed); delArmed = null; $('del').classList.remove('armed'); $('del').lastElementChild.textContent = 'ลบ'; }
$('del').onclick = () => {
  if (!delArmed) {
    $('del').classList.add('armed');
    $('del').lastElementChild.textContent = 'แตะอีกครั้ง';
    delArmed = setTimeout(resetDel, 3000);
    return;
  }
  state.orders = state.orders.filter(o => o.id !== sel);
  persist();
  open(null);
};

// Voice: one touch (or the space bar), one sentence. The parser lives in shared.js.
function say(msg, err = false) { $('heard').textContent = msg; $('heard').classList.toggle('err', err); }
function handleVoice(text) {
  const r = applyVoice(state, text);
  if (r.error) return say(`${r.error} · ได้ยินว่า “${text}”`, true);
  persist();
  showDone = false;
  open(isActive(r.order) ? r.order.id : null);
  say(`คิว ${qno(r.order.q)} · “${text}”`);
}
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec, listening = false;
function toggleMic() {
  if (!Rec) return say('เบราว์เซอร์นี้ฟังเสียงไม่ได้ ใช้ Chrome', true);
  if (listening) return rec.stop();
  rec = new Rec();
  rec.lang = 'th-TH';
  rec.interimResults = true;
  rec.onstart = () => { listening = true; $('mic').setAttribute('aria-pressed', true); say('กำลังฟัง…'); };
  rec.onresult = e => {
    const r = e.results[e.results.length - 1];
    r.isFinal ? handleVoice(r[0].transcript.trim()) : say(r[0].transcript);
  };
  rec.onerror = e => say({ 'not-allowed': 'ไมค์ถูกปิดกั้น กดรูปกุญแจข้างที่อยู่เว็บเพื่ออนุญาต', network: 'ไม่มีเน็ต ฟังเสียงไม่ได้',
                           'no-speech': 'ไม่ได้ยินเสียง ลองใหม่' }[e.error] || `ไมค์มีปัญหา (${e.error})`, true);
  rec.onend = () => { listening = false; $('mic').setAttribute('aria-pressed', false); };
  rec.start();
}
$('mic').onclick = toggleMic;
addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || e.target.closest('input, button, dialog')) return;
  e.preventDefault();
  toggleMic();
});

$('openBoard').onclick = () => window.open('board.html?stay', 'mala-board');

function renderSummary() {
  const s = summarize(state.orders);
  $('s-day').textContent = new Date(state.day).toLocaleDateString('th-TH', { dateStyle: 'long' });
  const row = (k, v, cls = '') => `<tr class="${cls}"><th>${k}</th><td>${v}</td></tr>`;
  $('s-body').innerHTML = `<table>
    ${row('จำนวนคิว', `${s.count} คิว`)}
    ${row('ปิ้งย่าง / ชาบู', `${s.type.grill} / ${s.type.shabu}`)}
    ${row('น้ำจิ้มที่ขาย', `${s.sauce} ถ้วย`)}
    ${row('เงินสด', baht(s.pay.cash))}
    ${row('โอน', baht(s.pay.transfer))}
    ${row('โครงการรัฐ', baht(s.pay.gov))}
    ${row('ยังไม่จ่าย', `${baht(s.unpaid)} (${s.unpaidCount} คิว)`, s.unpaid ? 'warn' : '')}
    ${row('ยอดรวมทั้งวัน', baht(s.total), 'grand')}
  </table>`;
}
let dayArmed = false;
$('openSummary').onclick = () => {
  dayArmed = false;
  $('newDay').textContent = 'ปิดวัน เริ่มวันใหม่';
  renderSummary();
  renderCloud();
  $('summary').showModal();
};
$('closeSummary').onclick = () => $('summary').close();
$('newDay').onclick = () => {
  if (!dayArmed) { dayArmed = true; $('newDay').textContent = 'แตะอีกครั้งเพื่อล้างคิววันนี้'; return; }
  newDay(state, todayKey());
  persist();
  $('summary').close();
  open(null);
};

open(state.orders.filter(isActive).at(-1)?.id ?? null);
