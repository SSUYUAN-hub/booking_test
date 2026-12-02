const $ = (s) => document.querySelector(s);
const form = $('#booking-form');
const profiles = { DF001: { storeId: 'DEMO-TP', store: '台北示範門市', staffId: 'DEMO-01', staff: '陳怡安 足評師' }, DF002: { storeId: 'DEMO-TC', store: '台中示範門市', staffId: 'DEMO-02', staff: '林柏宇 足評師' } };
const params = new URLSearchParams(location.search);
const code = params.get('ref');
const profile = profiles[code || 'DF001'];
const validReferral = Boolean(code && profile);
const todayParts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const part = type => todayParts.find(p=>p.type===type).value;
const todayKey = `${part('year')}-${part('month')}-${part('day')}`;
const today = new Date(Number(part('year')), Number(part('month'))-1, Number(part('day')));
let month = new Date(today.getFullYear(),today.getMonth(),1), selectedDate = '', selectedTime = '', step = 1;
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const displayDate = key => {const [y,m,d]=key.split('-');return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;};
$('#store-name').textContent = profile?.store || '尚未識別門市';
$('#staff-name').textContent = profile?.staff || '尚未識別人員';
if (!code) { $('#ref-title').textContent='專屬轉介預約・示範模式'; $('#ref-description').textContent='目前展示 DF001 的門市與服務人員'; }
if (code && !profile) { $('#ref-title').textContent='轉介連結無效'; $('#ref-description').textContent='請向轉介人員取得正確的 QR Code 後再試。'; $('#next').disabled=true; }
form.elements.birthday.max=todayKey;
form.elements.birthday.min='1900-01-01';
['變形腳','足底不適','不耐久站','走路內八','膝蓋不適','前掌不適','足跟不適','足弓扁平','拇趾歪斜','長短腳','足跟歪斜','其他'].forEach(text=>{const label=document.createElement('label');const input=document.createElement('input');input.type='checkbox';input.name='concerns';input.value=text;label.append(input,document.createTextNode(text));$('#concerns').append(label);});
function bookingWindow(now = new Date()) {
 const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const value = type => Number(parts.find(p=>p.type===type).value);
 const start = new Date(value('year'),value('month')-1,value('day'));
 const end = new Date(start); end.setDate(end.getDate()+44);
 return {start,end};
}
function dateIsBookable(key){const {start,end}=bookingWindow();return key>=dateKey(start)&&key<=dateKey(end);}
function renderCalendar(){
 const {start,end}=bookingWindow();
 const firstMonth=new Date(start.getFullYear(),start.getMonth(),1),lastMonth=new Date(end.getFullYear(),end.getMonth(),1);
 if(month<firstMonth)month=firstMonth; if(month>lastMonth)month=lastMonth;
 $('.calendar-key').textContent=`可預約 ${dateKey(start)} 至 ${dateKey(end)}（含當日 45 天）`;
 $('#month-label').textContent=`${month.getFullYear()} 年 ${month.getMonth()+1} 月`;
 $('#prev-month').disabled=month<=firstMonth;
 $('#next-month').disabled=month>=lastMonth;
 $('#calendar').replaceChildren();
 for(let i=0;i<month.getDay();i++) $('#calendar').append(document.createElement('span'));
 const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 for(let i=1;i<=count;i++){const date=new Date(month.getFullYear(),month.getMonth(),i),key=dateKey(date),button=document.createElement('button');button.type='button';button.textContent=i;button.disabled=date<start||date>end||date.getDay()===0||!profile;button.setAttribute('aria-label',displayDate(key));button.setAttribute('aria-pressed',String(key===selectedDate));button.onclick=()=>{selectedDate=key;selectedTime='';renderCalendar();renderTimes();$('#form-error').textContent='';};$('#calendar').append(button);}
}
function renderTimes(){ $('#date-caption').textContent=displayDate(selectedDate);$('#times').replaceChildren();['10:00','11:00','13:00','14:00','15:00','16:00','17:00','18:00'].forEach((time,i)=>{const button=document.createElement('button');button.type='button';button.textContent=time;button.disabled=i===2;button.setAttribute('aria-label',`${time}${i===2?' 已額滿':''}`);button.setAttribute('aria-pressed',String(time===selectedTime));button.onclick=()=>{selectedTime=time;renderTimes();$('#action-note').textContent=`已選 ${Number(selectedDate.slice(5,7))}/${Number(selectedDate.slice(8))} ${time}`;$('#form-error').textContent='';};$('#times').append(button);}); }
$('#prev-month').onclick=()=>{month.setMonth(month.getMonth()-1);renderCalendar();};$('#next-month').onclick=()=>{month.setMonth(month.getMonth()+1);renderCalendar();};
function getPayload(){const data=new FormData(form);return {source:validReferral?'qrcode_referral':code?'invalid_referral':'demo',referralCode:code||null,demo:true,storeId:profile?.storeId,staffId:profile?.staffId,service:data.get('service'),date:selectedDate,time:selectedTime,customer:{name:String(data.get('customerName')||'').trim(),gender:data.get('gender'),birthday:data.get('birthday'),phone:String(data.get('phone')||'').trim(),concerns:data.getAll('concerns'),notes:String(data.get('notes')||'').trim()},consent:data.get('consent')==='on'};}

