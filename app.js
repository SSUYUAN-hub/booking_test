// 轉介預約頁：依《巧巧預約文件 Rev. 1.3》串接 API。
// 網址參數：ref = 轉介代碼（送出時帶 referral_code，origin 固定為 H）；data = 門市代碼（與官網 reservation.asp 相同）。
(() => {
'use strict';
const CFG = window.APP_CONFIG || {};
const $ = s => document.querySelector(s);
const form = $('#booking-form');

const SYMPTOMS = [['A','變形腳'],['B','足底不適'],['C','不耐久站'],['D','走路內八'],['E','膝蓋不適'],['F','前掌不適'],['H','足跟不適'],['I','足弓扁平'],['J','姆趾歪斜'],['K','長短腳'],['L','足跟歪斜'],['N','其他']];
const STEP_NAMES = ['服務','日期','時段','資料','困擾','確認'];
const TOTAL = STEP_NAMES.length;

const params = new URLSearchParams(location.search);
const refRaw = (params.get('ref') || '').trim();
const refCode = /^[A-Za-z0-9_-]{1,10}$/.test(refRaw) ? refRaw : '';
const refInvalid = refRaw !== '' && !refCode;
const urlStore = (params.get('data') || '').trim();

const state = { stores: [], services: [], store: null, service: null, staff: null, slots: new Map(), date: '', time: '', step: 1, result: null, submitting: false };

// ---------- 共用工具：日期採台灣時區，格式化欄位與錯誤提示
const pad = n => String(n).padStart(2, '0');
const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const displayDate = key => { const [y, m, d] = key.split('-'); return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`; };
const twToday = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const v = t => Number(p.find(x => x.type === t).value); return new Date(v('year'), v('month') - 1, v('day')); };
const parseKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const setError = msg => { $('#form-error').textContent = msg || ''; return false; };
const placeholder = text => { const p = document.createElement('p'); p.className = 'time-placeholder'; p.textContent = text; return p; };
// 格式整理只處理可辨識的電話分隔符，不任意移除其他錯誤字元。
function normalizePhone(value) {
  return String(value).replace(/[０-９]/g, ch => String(ch.charCodeAt(0) - 0xFF10)).replace(/[\s()（）\-－]/g, '');
}
function validName(value) {
  return value.length <= 50 && /^(?=.*[\p{Script=Han}\p{Script=Latin}])[\p{Script=Han}\p{Script=Latin}\p{M} ·・.'’\-]+$/u.test(value);
}
function validBirthday(value, today) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= today && dateKey(parseKey(value)) === value;
}
form.elements.phone.addEventListener('blur', () => { form.elements.phone.value = normalizePhone(form.elements.phone.value); });
form.elements.customerName.addEventListener('blur', () => { form.elements.customerName.value = form.elements.customerName.value.trim(); });
// 僅在本頁記憶體保留資料；不寫入網址、localStorage 或 sessionStorage。
let hasEdits = false;
form.addEventListener('input', () => { hasEdits = true; });
form.addEventListener('change', () => { hasEdits = true; });
form.addEventListener('click', event => { if (event.target.closest('#calendar button,#times button')) hasEdits = true; });
window.addEventListener('beforeunload', event => {
  if ((hasEdits || state.submitting) && !state.result) { event.preventDefault(); event.returnValue = ''; }
});

async function api(path, { query, body } = {}) {
  // 展示版完全使用記憶體資料，不呼叫 API、不保存個資。
  const stores = [{store_code: 1, store_name: '台北示範門市', is_line: 1, is_show: 1}, {store_code: 2, store_name: '台中示範門市', is_line: 1, is_show: 1}];
  const services = [['adult','成人初評 (15歲以上)'],['child','兒童初評 (3–14歲)'],['review','複評']].map(([service_id,service_name]) => ({service_id,service_name,service_staffs:[{staff_id:'demo1',staff_name:'示範足評師一'},{staff_id:'demo2',staff_name:'示範足評師二'}]}));
  if (path === 'get_stores') return stores;
  if (path === 'get_store_service') return services;
  if (path === 'get_reserve_times') {
    const times = [], start = twToday();
    for (let i = 0; i < 45; i++) { const day = new Date(start); day.setDate(day.getDate() + i); if (day.getDay() !== 0) for (const time of ['10:00','11:00','14:00','15:00','16:00']) times.push(`${dateKey(day)} ${time}`); }
    return times;
  }
  if (path === 'add_reserve') return {reserve_code:'DEMO-ONLY',store_name:stores.find(s => s.store_code === body.store_code)?.store_name || '示範門市',reserve_type:services.find(s => s.service_id === body.service_id)?.service_name || '示範評估',reserve_time:body.reserve_time};
  throw new Error('展示版不提供此操作');
}

function radioOption(name, value, title, checked) {
  const label = document.createElement('label'); label.className = 'option';
  const input = document.createElement('input'); input.type = 'radio'; input.name = name; input.value = value; input.checked = !!checked;
  const span = document.createElement('span'); const strong = document.createElement('strong'); strong.textContent = title;
  span.append(strong); label.append(input, span); return label;
}

// ---------- 頁首與推薦碼：解析網址，只展示推薦來源，不把前端判斷當授權
if (CFG.ENV_LABEL) { $('#env-label').textContent = CFG.ENV_LABEL; $('#env-label').hidden = false; }
$('#ref-code').textContent = refCode || '—';
if (refInvalid) { $('#ref-title').textContent = '推薦連結無效'; $('#ref-description').textContent = '推薦碼格式不正確，請向推薦人取得正確的 QR Code。'; }
else if (refCode) { $('#ref-title').textContent = '親友推薦預約'; $('#ref-description').textContent = `你是透過推薦連結進入（代碼 ${refCode}），請選擇方便的門市預約。`; }
else { $('#ref-title').textContent = '線上預約'; $('#ref-description').textContent = '未帶推薦碼，將以一般預約送出。'; }

// ---------- 表單初始化：足部困擾、生日選擇器與步驟列
SYMPTOMS.forEach(([code, text]) => { const label = document.createElement('label'); const input = document.createElement('input'); input.type = 'checkbox'; input.name = 'concerns'; input.value = code; label.append(input, document.createTextNode(text)); $('#concerns').append(label); });
const todayKey = dateKey(twToday());
form.elements.birthday.max = todayKey; form.elements.birthday.min = '1900-01-01';
// 出生日期彈出月曆，保留 API 的 YYYY-MM-DD 欄位。
const birthInput = form.elements.birthday;
const birthGroup = document.createElement('fieldset');
birthGroup.className = 'birthday-field';
birthGroup.innerHTML = '<legend>出生日期 <em>*</em></legend><button type="button" class="birthday-open" aria-haspopup="dialog">請選擇出生日期</button>';
birthInput.closest('label').replaceWith(birthGroup);
birthInput.type = 'hidden'; birthGroup.append(birthInput);
const birthOpen = birthGroup.querySelector('button');
const birthDialog = document.createElement('dialog');
birthDialog.className = 'birthday-dialog';
birthDialog.setAttribute('aria-label', '選擇出生日期');
birthDialog.innerHTML = '<div class="birthday-heading"><strong>選擇出生日期</strong><button type="button" aria-label="關閉日期選單">×</button></div><div class="birthday-toolbar"><button type="button" aria-label="上一個月">‹</button><select aria-label="出生年份"></select><select aria-label="出生月份"></select><button type="button" aria-label="下一個月">›</button></div><div class="birthday-week" aria-hidden="true"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div><div class="birthday-days"></div><button type="button" class="birthday-clear">清除日期</button>';
document.body.append(birthDialog);
const [birthYear, birthMonth] = birthDialog.querySelectorAll('select');
const [birthPrev, birthNext] = birthDialog.querySelectorAll('.birthday-toolbar button');
const birthDays = birthDialog.querySelector('.birthday-days');
const birthToday = twToday();
for (let y = birthToday.getFullYear(); y >= 1900; y--) birthYear.add(new Option(`${y} 年`, y));
for (let m = 1; m <= 12; m++) birthMonth.add(new Option(`${m} 月`, m));
function renderBirthday() {
  const y = Number(birthYear.value), m = Number(birthMonth.value);
  const lastMonth = y === birthToday.getFullYear() ? birthToday.getMonth() + 1 : 12;
  [...birthMonth.options].forEach(option => option.disabled = Number(option.value) > lastMonth);
  if (m > lastMonth) { birthMonth.value = String(lastMonth); return renderBirthday(); }
  birthPrev.disabled = y === 1900 && m === 1;
  birthNext.disabled = y === birthToday.getFullYear() && m === lastMonth;
  birthDays.replaceChildren();
  for (let i = 0; i < new Date(y, m - 1, 1).getDay(); i++) birthDays.append(document.createElement('span'));
  for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
    const key = `${y}-${pad(m)}-${pad(d)}`;
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = d;
    button.disabled = key > dateKey(birthToday);
    button.setAttribute('aria-label', displayDate(key));
    button.setAttribute('aria-pressed', String(key === birthInput.value));
    button.onclick = () => { birthInput.value = key; birthOpen.textContent = key; birthDialog.close(); };
    birthDays.append(button);
  }
}
birthOpen.onclick = () => {
  const date = birthInput.value ? parseKey(birthInput.value) : birthToday;
  birthYear.value = String(date.getFullYear()); birthMonth.value = String(date.getMonth() + 1);
  renderBirthday(); birthDialog.showModal(); birthYear.focus();
};
[birthYear, birthMonth].forEach(select => select.onchange = renderBirthday);
function moveBirthMonth(offset) {
  const date = new Date(Number(birthYear.value), Number(birthMonth.value) - 1 + offset, 1);
  birthYear.value = String(date.getFullYear()); birthMonth.value = String(date.getMonth() + 1); renderBirthday();
}
birthPrev.onclick = () => moveBirthMonth(-1); birthNext.onclick = () => moveBirthMonth(1);
birthDialog.querySelector('.birthday-heading button').onclick = () => birthDialog.close();
birthDialog.querySelector('.birthday-clear').onclick = () => { birthInput.value = ''; birthOpen.textContent = '請選擇出生日期'; birthDialog.close(); };
birthDialog.addEventListener('click', event => { const r = birthDialog.getBoundingClientRect(); if (event.target === birthDialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) birthDialog.close(); });
birthDialog.addEventListener('close', () => birthOpen.focus({ preventScroll: true }));
form.addEventListener('reset', () => { birthOpen.textContent = '請選擇出生日期'; });
$('.steps').innerHTML = STEP_NAMES.map((s, i) => `<li><b>${i + 1}</b><span>${s}</span></li>`).join('');
// ---------- 第一步：門市 → 服務 → 人員；上游變更時清空相依選項
async function loadStores() {
  try {
    const stores = await api('get_stores');
    state.stores = (Array.isArray(stores) ? stores : []).filter(s => Number(s.is_line) === 1);
  } catch (e) { $('#store-name').textContent = '門市載入失敗'; return setError(`門市載入失敗：${e.message}`); }
  if (urlStore) {
    const store = state.stores.find(s => String(s.store_code) === urlStore);
    if (store) { $('#store-name').textContent = store.store_name; selectStore(store); return; }
    setError(`網址指定的門市（${urlStore}）不存在，請改為手動選擇。`);
  }
  const visible = state.stores.filter(s => Number(s.is_show) === 1);
  const select = $('#store-select');
  select.replaceChildren(new Option(visible.length ? '請選擇門市' : '目前沒有開放預約的門市', ''));
  // 依門市名稱前兩字分區，由北到南排列
  const REGIONS = ['宜蘭', '基隆', '台北', '新北', '桃園', '新竹', '苗栗', '台中', '彰化', '南投', '雲林', '嘉義', '台南', '高雄', '屏東', '花蓮', '台東', '澎湖', '金門'];
  // 門市名稱沒有縣市開頭時，用關鍵字判斷
  const ALIASES = [['林口', '桃園'], ['龜山', '桃園'], ['觀光', '宜蘭'], ['羅東', '宜蘭']];
  const regionOf = s => {
    const name = String(s.store_name).replace(/臺/g, '台'); const r = name.slice(0, 2);
    if (REGIONS.includes(r)) return r;
    const alias = ALIASES.find(([k]) => name.includes(k)); return alias ? alias[1] : '其他';
  };
  const groups = new Map();
  visible.forEach(s => { const r = regionOf(s); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); });
  [...groups.keys()].sort((a, b) => (REGIONS.indexOf(a) + 1 || 99) - (REGIONS.indexOf(b) + 1 || 99)).forEach(r => {
    const og = document.createElement('optgroup'); og.label = r;
    groups.get(r).forEach(s => og.append(new Option(s.store_name, String(s.store_code))));
    select.append(og);
  });
  $('#store-name').hidden = true; select.hidden = false;
  select.onchange = () => { setError(''); const s = state.stores.find(x => String(x.store_code) === select.value); if (s) selectStore(s); else resetFrom('store'); };
}

function resetFrom(level) {
  if (level === 'store') { state.store = null; state.services = []; $('#service-options').replaceChildren(placeholder('請先選擇門市')); }
  if (level === 'store' || level === 'service') { state.service = null; $('#staff-options').replaceChildren(placeholder('請先選擇服務')); }
  state.staff = null; state.slots = new Map(); state.date = ''; state.time = '';
}

async function selectStore(store) {
  resetFrom('store'); state.store = store;
  $('#service-options').replaceChildren(placeholder('載入服務中…'));
  try {
    const services = await api('get_store_service', { query: { store_code: store.store_code } });
    if (state.store !== store) return;
    state.services = Array.isArray(services) ? services : [];
  } catch (e) { $('#service-options').replaceChildren(placeholder('服務載入失敗')); return setError(`服務載入失敗：${e.message}`); }
  if (!state.services.length) { $('#service-options').replaceChildren(placeholder('此門市目前沒有開放線上預約的服務')); return; }
  $('#service-options').replaceChildren(...state.services.map(s => radioOption('service', s.service_id, s.service_name)));
}

$('#service-options').addEventListener('change', e => {
  if (e.target.name !== 'service') return;
  resetFrom('service'); setError('');
  state.service = state.services.find(s => s.service_id === e.target.value) || null;
  const staffs = state.service?.service_staffs || [];
  $('#staff-options').replaceChildren(...(staffs.length ? staffs.map(s => radioOption('staff', s.staff_id, s.staff_name)) : [placeholder('此服務目前沒有可預約的人員')]));
});

$('#staff-options').addEventListener('change', async e => {
  if (e.target.name !== 'staff') return;
  setError(''); state.date = ''; state.time = ''; state.slots = new Map();
  const staff = state.service.service_staffs.find(s => s.staff_id === e.target.value);
  state.staff = staff;
  try {
    const times = await api('get_reserve_times', { method: 'POST', body: { store_code: Number(state.store.store_code), service_id: state.service.service_id, staff_id: staff.staff_id } });
    if (state.staff !== staff) return;
    (Array.isArray(times) ? times : []).forEach(t => { const [d, hm] = String(t).split(' '); if (!d || !hm) return; if (!state.slots.has(d)) state.slots.set(d, []); state.slots.get(d).push(hm.slice(0, 5)); });
    state.slots.forEach(list => list.sort());
    if (!state.slots.size) setError('這位足評師近期沒有可預約的時段，請改選其他人員。');
  } catch (err) { setError(`時段載入失敗：${err.message}`); }
  month = null; renderCalendar();
});

// ---------- 第二步：依當日 45 天範圍與可用時段產生日曆
let month = null;
function slotRange() { const start = twToday(); const end = new Date(start); end.setDate(end.getDate() + 44); return { start, end }; }
function renderCalendar() {
  const { start, end } = slotRange();
  const first = new Date(start.getFullYear(), start.getMonth(), 1), last = new Date(end.getFullYear(), end.getMonth(), 1);
  if (!month) month = state.slots.size ? (() => { const k = [...state.slots.keys()].sort()[0]; const d = parseKey(k); return new Date(d.getFullYear(), d.getMonth(), 1); })() : first;
  if (month < first) month = first; if (month > last) month = last;
  $('.calendar-key').textContent = `可預約45天內(${dateKey(end)}前)`;
  $('#month-label').textContent = `${month.getFullYear()} 年 ${month.getMonth() + 1} 月`;
  $('#prev-month').disabled = month <= first; $('#next-month').disabled = month >= last;
  const cal = $('#calendar'); cal.replaceChildren();
  for (let i = 0; i < month.getDay(); i++) cal.append(document.createElement('span'));
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let i = 1; i <= count; i++) {
    const key = dateKey(new Date(month.getFullYear(), month.getMonth(), i));
    const b = document.createElement('button'); b.type = 'button'; b.textContent = i;
    b.disabled = key < dateKey(start) || key > dateKey(end) || !state.slots.has(key); b.setAttribute('aria-label', displayDate(key)); b.setAttribute('aria-pressed', String(key === state.date));
    b.onclick = () => { state.date = key; state.time = ''; setError(''); renderCalendar(); renderTimes(); };
    cal.append(b);
  }
}
$('#prev-month').onclick = () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); renderCalendar(); };
$('#next-month').onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); renderCalendar(); };

// ---------- step 3: times
function renderTimes() {
  $('#date-caption').textContent = state.date ? displayDate(state.date) : '請先選擇日期';
  const box = $('#times'); box.replaceChildren();
  const list = state.slots.get(state.date) || [];
  if (!list.length) { box.append(placeholder('選好日期後，查看可預約時段')); return; }
  list.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(t === state.time)); b.onclick = () => { state.time = t; setError(''); renderTimes(); }; box.append(b); });
}

// ---------- payload / review
function customer() {
  const d = new FormData(form);
  return {
    name: String(d.get('customerName') || '').trim(), gender: d.get('gender') || '', birthday: d.get('birthday') || '',
    phone: normalizePhone(d.get('phone') || ''), email: String(d.get('email') || '').trim(),
    problems: d.getAll('concerns'),
  };
}
function payload() {
  const c = customer();
  const p = {
    store_code: Number(state.store.store_code), staff_id: state.staff.staff_id, service_id: state.service.service_id,
    reserve_time: `${state.date} ${state.time}:00`, reserve_name: c.name, reserve_phone: c.phone,
    gender: c.gender, birthday: c.birthday, problem: c.problems.join(','),
  };
  if (c.email) p.reserve_email = c.email;
  if (refCode) { p.origin = CFG.REFERRAL_ORIGIN || 'H'; p.referral_code = refCode; }
  return p;
}
// 確認摘要以 textContent 放入使用者文字，避免將輸入解讀為 HTML。
function renderReview() {
  const c = customer();
  const names = Object.fromEntries(SYMPTOMS);
  const rows = [
    ['門市', state.store.store_name], ['服務／人員', `${state.service.service_name} · ${state.staff.staff_name}`],
    ['日期／時段', `${displayDate(state.date)} ${state.time}`], ['姓名／性別', `${c.name} / ${c.gender === 'M' ? '男' : '女'}`],
    ['生日／電話', `${c.birthday} / ${c.phone}`], ['Email', c.email || '未填寫'],
    ['足部困擾', c.problems.length ? c.problems.map(x => names[x]).join('、') : '未填寫'],
    ['推薦碼', refCode ? `${refCode}（來源：推薦）` : '無'],
  ];
  $('#review').replaceChildren(...rows.map(([k, v]) => { const row = document.createElement('div'); row.className = 'review-row'; const a = document.createElement('span'), b = document.createElement('strong'); a.textContent = k; b.textContent = v; row.append(a, b); return row; }));
}

// ---------- 步驟導覽與驗證：切換面板、保留填寫資料、送出前檢查
function go(n) {
  state.step = n;
  for (let i = 1; i <= TOTAL; i++) $(`#screen-${i}`).hidden = i !== n;
  document.querySelectorAll('.steps li').forEach((li, i) => { li.classList.toggle('active', i === n - 1); li.classList.toggle('done', i < n - 1); if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('#back').hidden = n === 1; $('#page-count').textContent = `${n} / ${TOTAL}`;
  $('#next').textContent = n === TOTAL ? '送出預約' : '下一步';
  setError('');
  if (n === 2) renderCalendar();
  if (n === 3) renderTimes();
  if (n === TOTAL) renderReview();
  $(`#screen-title-${n}`).focus({ preventScroll: true });
}
$('#back').onclick = () => go(state.step - 1);

function validate(step) {
  if (refInvalid) return setError('推薦連結無效，請重新掃描正確的 QR Code。');
  if (step === 1) {
    if (!state.store) return setError('請選擇門市。');
    if (!state.service) return setError('請選擇評估服務。');
    if (!state.staff) return setError('請選擇服務人員。');
    if (!state.slots.size) return setError('這位足評師近期沒有可預約的時段，請改選其他人員。');
  }
  if (step === 2) {
    if (!state.date) return setError('請先選擇預約日期。');
    const { start, end } = slotRange();
    if (state.date < dateKey(start) || state.date > dateKey(end) || !state.slots.has(state.date)) return setError('日期已不在可預約範圍，請重新選擇。');
  }
  if (step === 3) {
    if (!state.time || !(state.slots.get(state.date) || []).includes(state.time)) return setError('請選擇有效的預約時段。');
    if (new Date(`${state.date}T${state.time}:00+08:00`).getTime() <= Date.now()) return setError('此時段已過，請重新選擇日期與時段。');
  }
  if (step === 4) {
    const c = customer();
    if (!c.name) { form.elements.customerName.focus(); return setError('請填寫姓名。'); }
    if (!validName(c.name)) { form.elements.customerName.focus(); return setError('姓名限 50 字內的中文或英文字母，可含空格、中間點、連字號或撇號。'); }
    if (!['M', 'F'].includes(c.gender)) return setError('請選擇性別。');
    if (!validBirthday(c.birthday, dateKey(twToday()))) { birthOpen.focus(); return setError('請填寫有效的出生日期。'); }
    if (!/^(09\d{8}|0[2-8]\d{7,8})$/.test(c.phone)) { form.elements.phone.focus(); return setError('請填寫有效的台灣手機或市話。'); }
    if (c.email && (c.email.length > 100 || !form.elements.email.validity.valid)) { form.elements.email.focus(); return setError('Email 格式不正確。'); }
  }
  if (step === 5 && customer().problems.some(code => !SYMPTOMS.some(([known]) => known === code))) return setError('足部困擾選項無效，請重新選擇。');
  if (step === TOTAL && !form.elements.consent.checked) return setError('請勾選資料使用同意事項。');
  return true;
}

// 最後一步才送出；submitting 防止連點造成重複請求。
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (state.submitting) return;
  if (state.step === TOTAL) {
    // 重新跑所有步驟，包含跨日失效的日期；錯誤仍顯示於原本位置。
    for (let n = 1; n <= TOTAL; n++) {
      if (!validate(n)) { const message = $('#form-error').textContent; go(n); setError(message); return; }
    }
  }
  if (!validate(state.step)) return;
  if (state.step < TOTAL) { go(state.step + 1); return; }
  if (state.submitting) return;
  state.submitting = true; $('#back').disabled = true; $('#next').disabled = true; $('#next').textContent = '送出中…';
  try {
    const data = await api('add_reserve', { method: 'POST', body: payload() });
    state.result = { code: data.reserve_code, phone: customer().phone };
    form.hidden = true; $('.steps').hidden = true; $('#success').hidden = false;
    $('#success-summary').textContent = `${data.store_name} · ${data.reserve_type}｜${data.reserve_time.slice(0, 16)}`;
    $('#success-code').textContent = `展示代碼：${data.reserve_code}${refCode ? `｜推薦碼：${refCode}` : ''}`;
    $('#cancel-test').hidden = !CFG.SHOW_CANCEL_BUTTON;
    $('#success h2').focus({ preventScroll: true });
  } catch (e) {
    setError(e.api ? `預約未完成：${e.message}` : '目前無法確認送出結果，資料已保留。請先聯絡門市確認，避免重複預約。');
  } finally {
    state.submitting = false; $('#back').disabled = false; $('#next').disabled = false; if (!form.hidden) $('#next').textContent = '送出預約';
  }
});

$('#cancel-test').onclick = async () => {
  if (!state.result) return;
  const btn = $('#cancel-test'); btn.disabled = true;
  try { await api('cancel_reserve', { query: { reserve_code: state.result.code, phone: state.result.phone } }); $('#success-code').textContent += '｜已取消'; btn.hidden = true; }
  catch (e) { $('#success-code').textContent += `｜取消失敗：${e.message}`; btn.disabled = false; }
};
$('#restart').onclick = () => location.reload();

// ---------- 預約說明彈窗：關閉後將焦點還給開啟按鈕
const dlg = document.createElement('dialog'); dlg.className = 'instructions-dialog'; dlg.setAttribute('aria-labelledby', 'instructions-title');
dlg.innerHTML = '<div class="dialog-heading"><h2 id="instructions-title">完整預約說明</h2><button type="button" class="dialog-close" aria-label="關閉預約說明" autofocus>×</button></div><div class="dialog-content"><ol><li>為提供完整的專業評估服務，Dr.Foot 足部評估採預約制。</li><li>實際可預約日期與時段依門市安排。</li><li>單次評估費用：初評 3 歲以上未滿 15 歲 $300，15 歲以上 $500；複評 $200。</li><li>評估約需 30–50 分鐘，請預留充足時間。</li><li>請穿寬鬆衣褲；長褲需可拉至膝上約 10 公分，也可攜帶短褲。請攜帶常穿的鞋具供評估參考。</li><li>如有診斷書或 X 光檢查資料，可一併攜帶供足評師參考。</li><li>填寫的資料僅供預約聯繫與安排使用，不公開或另作他用。</li><li>此為展示版，不會傳送或保存資料，也不會成立真實預約。</li></ol></div><div class="dialog-actions"><button type="button" class="primary dialog-confirm">我了解了</button></div>';
document.body.append(dlg);
const trigger = $('.instructions-trigger');
trigger.onclick = () => dlg.showModal();
dlg.querySelector('.dialog-close').onclick = () => dlg.close();
dlg.querySelector('.dialog-confirm').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });
dlg.addEventListener('close', () => trigger.focus({ preventScroll: true }));

// ---------- 啟動：顯示第一步並載入門市
go(1);
if (!refInvalid) loadStores();
})();
