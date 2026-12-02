// Each screen owns one short task; controls remain in the same viewport position.
const oldPanels = [...document.querySelectorAll('.panel')];
const titles = ['確認你的專屬服務','選個適合你的日期','哪個時段最方便？','讓我們多認識你一點','有什麼想讓我們了解？','確認一下，準備好出發'];
const subtitles = ['門市與人員已為你帶入。','僅開放當日起算 45 天內的預約。','以下為示範時段，灰色表示已額滿。','留下資料，方便門市與你確認預約。','足部困擾可複選，也可以直接略過。','確認資料後，即可完成本次體驗。'];
const screens = titles.map((title,i)=>{const section=document.createElement('section');section.className='panel';section.id=`screen-${i+1}`;section.hidden=i!==0;section.setAttribute('aria-labelledby',`screen-title-${i+1}`);const h=document.createElement('h3');h.id=`screen-title-${i+1}`;h.tabIndex=-1;h.textContent=title;const p=document.createElement('p');p.className='sub';p.textContent=subtitles[i];section.append(h,p);return section;});
function move(screen,selector){screen.append($(selector));}
move(screens[0],'.service-card');screens[0].append(oldPanels[0].querySelector('fieldset'));
const prep=document.createElement('div');prep.className='prep';prep.innerHTML='<strong>評估前的小提醒</strong><p>評估約 30–50 分鐘，請穿寬鬆衣褲並攜帶常穿鞋具。</p><p>初評：3–14 歲 $300／15 歲以上 $500；複評 $200。</p><button type="button" class="instructions-trigger" aria-haspopup="dialog">完整預約說明</button>';screens[0].append(prep);
['.calendar-header','.weekdays','#calendar','.calendar-key'].forEach(s=>move(screens[1],s));
['.time-heading','#times'].forEach(s=>move(screens[2],s));
move(screens[3],'.fields');screens[4].append(oldPanels[1].querySelector('fieldset'));move(screens[4],'.notes-label');
['#review','.consent'].forEach(s=>move(screens[5],s));
const reviewNote=document.createElement('p');reviewNote.className='demo-note';reviewNote.textContent='Demo 不會送出資料；正式預約須經門市電話確認。';screens[5].append(reviewNote);
oldPanels.forEach(p=>p.remove());screens.forEach(p=>form.insertBefore(p,$('#form-error')));
$('.steps').innerHTML=['服務','日期','時段','資料','困擾','確認'].map((s,i)=>`<li><b>${i+1}</b><span>${s}</span></li>`).join('');
const status=document.createElement('span');status.id='page-count';$('.form-actions').insertBefore(status,$('#next'));
function renderReview(){const p=getPayload();$('#review').replaceChildren();const rows=[['門市／人員',`${profile.store} · ${profile.staff}`],['服務',p.service],['日期／時段',`${displayDate(p.date)} ${p.time}`],['姓名／性別',`${p.customer.name} / ${p.customer.gender}`],['生日／電話',`${p.customer.birthday} / ${p.customer.phone}`],['足部困擾',p.customer.concerns.length?`已選 ${p.customer.concerns.length} 項`:'未填寫'],['其他補充',p.customer.notes?'已填寫':'未填寫']];rows.forEach(([label,value],i)=>{const row=document.createElement('div');row.className='review-row';const key=document.createElement('span'),body=document.createElement('strong');key.textContent=label;body.textContent=value;row.append(key,body);if(i>=5){const edit=document.createElement('button');edit.type='button';edit.textContent='查看／修改';edit.className='review-edit';edit.onclick=()=>go(5);row.append(edit);}$('#review').append(row);});}
function go(next){step=next;screens.forEach((p,i)=>p.hidden=i!==step-1);document.querySelectorAll('.steps li').forEach((li,i)=>{li.classList.toggle('active',i===step-1);li.classList.toggle('done',i<step-1);if(i===step-1)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});$('#back').hidden=step===1;$('#action-note').hidden=true;$('#page-count').textContent=`${step} / 6`;$('#next').textContent=step===6?'完成預約體驗':'下一步';$('#form-error').textContent='';if(step===6)renderReview();$(`#screen-title-${step}`).focus({preventScroll:true});}
$('#back').onclick=()=>go(step-1);
form.addEventListener('submit',event=>{event.preventDefault();const error=message=>$('#form-error').textContent=message;
 if(!profile)return error('轉介連結無效，請重新掃描正確的 QR Code。');
 if(step===2&&!selectedDate)return error('請先選擇預約日期。');
 if(step>=2&&selectedDate&&!dateIsBookable(selectedDate)){go(2);renderCalendar();return error('日期已超出當日起算 45 天的範圍，請重新選擇。');}
 if(step===3&&!selectedTime)return error('請先選擇預約時段。');
 if(step===4){const c=getPayload().customer;if(!c.name){form.elements.customerName.focus();return error('請填寫姓名。');}if(!c.gender)return error('請選擇性別。');if(!form.elements.birthday.validity.valid||!c.birthday||c.birthday>todayKey){form.elements.birthday.focus();return error('請填寫有效的出生日期。');}if(!/^(09\d{8}|0[2-8]\d{7,8})$/.test(c.phone.replace(/[\s()-]/g,''))){form.elements.phone.focus();return error('請填寫有效的台灣手機或市話。');}}
 if(step<6){go(step+1);return;}
 if(!form.elements.consent.checked)return error('請勾選資料使用同意事項。');
 const payload=getPayload();form.hidden=true;$('.steps').hidden=true;$('#success').hidden=false;$('#success-summary').textContent=`${profile.store} · ${profile.staff}｜${displayDate(payload.date)} ${payload.time}`;$('#success h2').focus({preventScroll:true});
});
$('#restart').onclick=()=>{form.reset();selectedDate='';selectedTime='';month=new Date(today.getFullYear(),today.getMonth(),1);renderCalendar();$('#times').innerHTML='<p class="time-placeholder">選好日期後，查看可預約時段</p>';$('#date-caption').textContent='請先選擇日期';$('#success').hidden=true;form.hidden=false;$('.steps').hidden=false;go(1);};
renderCalendar();go(1);

const instructionsDialog=document.createElement('dialog');
instructionsDialog.className='instructions-dialog';
instructionsDialog.setAttribute('aria-labelledby','instructions-title');
instructionsDialog.innerHTML='<div class="dialog-heading"><h2 id="instructions-title">完整預約說明</h2><button type="button" class="dialog-close" aria-label="關閉預約說明" autofocus>×</button></div><div class="dialog-content"><ol><li>為提供完整的專業評估服務，Dr.Foot 足部評估採預約制。</li><li>預約日期以台灣時間計算，開放當日起算 45 天內（今天為第 1 天）；實際可預約日期與時段依門市安排。</li><li>單次評估費用：初評 3 歲以上未滿 15 歲 $300，15 歲以上 $500；複評 $200。</li><li>評估約需 30–50 分鐘，請預留充足時間。</li><li>請穿寬鬆衣褲；長褲需可拉至膝上約 10 公分，也可攜帶短褲。請攜帶常穿的鞋具供評估參考。</li><li>如有診斷書或 X 光檢查資料，可一併攜帶供足評師參考。</li><li>填寫的資料僅供預約聯繫與安排使用，不公開或另作他用。</li><li>送出後請留意聯絡電話，實際預約以門市確認為準。</li></ol><p class="demo-note">此頁為設計 Demo，門市、人員與時段為示範資料，不會傳送資料或成立實際預約。</p></div><div class="dialog-actions"><button type="button" class="primary dialog-confirm">我了解了</button></div>';
document.body.append(instructionsDialog);
const instructionsTrigger=$('.instructions-trigger');
instructionsTrigger.onclick=()=>instructionsDialog.showModal();
instructionsDialog.querySelector('.dialog-close').onclick=()=>instructionsDialog.close();
instructionsDialog.querySelector('.dialog-confirm').onclick=()=>instructionsDialog.close();
instructionsDialog.addEventListener('click',event=>{if(event.target===instructionsDialog){const r=instructionsDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)instructionsDialog.close();}});
instructionsDialog.addEventListener('close',()=>instructionsTrigger.focus({preventScroll:true}));
