// Phone home screen. The same app windows follow the visitor between devices.
const device=$('#device'),lockScreen=$('#lock'),phoneSearch=$('#phoneSearch')
let phoneWall=+read('phoneWall',0),phoneGesture=null,swiped=false
function applyPhoneWall(){
 const bg=$('#mobileBG')
 picture(bg,phoneWall)
 if(phoneWall||read('phoneWall')!==''){
  lockScreen.style.backgroundImage='linear-gradient(#17122682,#10142222 65%,#11141f96),'+bg.style.backgroundImage
  lockScreen.style.backgroundSize='cover,'+bg.style.backgroundSize
  lockScreen.style.backgroundPosition='center,'+bg.style.backgroundPosition
 }
}
applyPhoneWall()
function phoneIcon(id){
 const [label]=catalog[id],name=id==='work'?'Projects':label
 return '<button data-open="'+id+'" aria-label="'+name+'"><span>'+dockArt(id)+'</span><small>'+name+'</small></button>'
}
$('#phoneGrid').innerHTML=['calendar','notes','clock','prints','code','terminal','calc','game'].map(phoneIcon).join('')
$('#phoneDock').innerHTML=['work','compose','mail','prefs'].map(phoneIcon).join('')
function updateWidgets(){
 const now=deskDate(),stamp=ymd(now)
 $('#dateWidget').innerHTML='<b>'+now.toLocaleDateString('en-GB',{weekday:'long'})+'</b><strong>'+now.getDate()+'</strong><span></span>'
 $('#dateWidget span').textContent=read('day.'+stamp)||now.toLocaleDateString('en-GB',{month:'long',year:'numeric'})
 $('#memoWidget').innerHTML='<b>'+icon('note')+' My goals</b><span></span>'
 $('#memoWidget span').textContent=noteValue(0).slice(0,115)
}
function dismissPhoneSearch(){
 phoneSearch.hidden=true
 $('#appHost').inert=false
 $('#springboard').inert=device.classList.contains('locked')||device.classList.contains('inApp')
}
function phoneHome(){
 game?.pause()
 showDesktop();device.classList.remove('inApp')
 dismissPhoneSearch()
 updateWidgets()
}
function lockPhone(){
 phoneHome();device.classList.add('locked');lockScreen.inert=false
 $('#springboard').inert=true
 lockScreen.style.transition='';lockScreen.style.transform='';phoneGesture=null
}
function unlockPhone(app){
 if(!device.classList.contains('locked'))return
 lockScreen.style.transform='';device.classList.remove('locked')
 lockScreen.inert=true;$('#springboard').inert=false
 sound(620);updateWidgets()
 if(app)openApp(app)
}
function phoneBack(){
 if(!phoneSearch.hidden){dismissPhoneSearch();return true}
 if(activeMac()){phoneHome();return true}
 if(!device.classList.contains('locked')){lockPhone();return true}
 return false
}
function findOnPhone(recent){
 if(device.classList.contains('locked'))return
 if(!phoneSearch.hidden)return dismissPhoneSearch()
 $('#appHost').inert=$('#springboard').inert=true
 game?.pause()
 phoneSearch.hidden=false
 const field=$('#phoneQuery'),rows=$('#phoneSearch div')
 field.value='';field.placeholder=recent?'Recent apps':'Apps, projects and files'
 const items=[
  ...Object.entries(catalog).map(([id,[title,symbol]])=>[id==='work'?'Projects':title,symbol,()=>openApp(id),id]),
  ...projects.map(([name,,,repo,demo])=>[name,'out',()=>window.open(demo?'https://djordje3002.github.io/'+demo:links.github+'/'+repo,'_blank','noopener')]),
  ...scriptFiles.map(f=>[f,'code',()=>{openApp('code');selectSource(f)}]),
  ['Notebook','journal',()=>visit('journal')],['Proverbs','bible',()=>visit('bible')],['Sketchpad','sketch',()=>visit('sketch')]
 ]
 const order=Array.from(windows.values()).sort((a,b)=>b.style.zIndex-a.style.zIndex).map(w=>w.dataset.app)
 field.oninput=()=>{
  rows.innerHTML=''
  const q=field.value.toLowerCase().trim()
  const visible=recent&&!q&&order.length?order.map(id=>items.find(a=>a[3]===id)):items.filter(a=>a[0].toLowerCase().includes(q))
  for(const [title,symbol,fn,id] of visible){
   const b=document.createElement('button')
   b.innerHTML=icon(symbol);b.append(title)
   if(id&&order.includes(id))b.append('  •')
   b.onclick=()=>{dismissPhoneSearch();fn()};rows.append(b)
  }
  if(!visible.length)rows.textContent='No results'
 }
 field.onkeydown=e=>{if(e.key==='Enter')rows.querySelector('button')?.click()}
 field.oninput()
 phoneSearch.scrollTop=0
 if(!recent)field.focus({preventScroll:true})
}
$('#findPhone').onclick=()=>findOnPhone(false)
$('#controlPhone').onclick=()=>device.classList.contains('locked')?unlockPhone('prefs'):openApp('prefs')
$('.notch').onclick=()=>device.classList.contains('locked')?unlockPhone():findOnPhone(true)
$('#unlock').onclick=()=>unlockPhone()
$('#lockContact').onclick=()=>unlockPhone('mail')
$('#phoneHome').onclick=()=>device.classList.contains('locked')?unlockPhone():phoneHome()
device.addEventListener('click',e=>{
 const b=e.target.closest('[data-open]')
 if(!b||device.classList.contains('locked'))return
 openApp(b.dataset.open)
 if(b.id==='dateWidget')currentWindow().selectToday()
 if(b.id==='memoWidget')currentWindow().selectGoals()
})
// Captured drags can end over a button. Ignore that synthetic click only.
device.addEventListener('click',e=>{
 if(swiped&&e.detail){swiped=false;e.preventDefault();e.stopImmediatePropagation()}
},true)
$('#springboard').style.touchAction='pan-x pinch-zoom'
device.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return
 swiped=false
 const locked=device.classList.contains('locked'),bar=e.target.closest('#phoneHome'),homeScreen=e.target.closest('#springboard')
 if(!locked&&!bar&&!homeScreen)return
 phoneGesture={start:e.clientY,x:e.clientX,locked,homeScreen,id:e.pointerId,height:device.getBoundingClientRect().height}
 e.target.setPointerCapture(e.pointerId)
})
device.addEventListener('pointermove',e=>{
 const s=phoneGesture;if(!s||s.id!==e.pointerId)return
 const dy=(s.start-e.clientY)/s.height
 if(s.locked){
  lockScreen.style.transition='none';lockScreen.style.transform='translateY(-'+clamp(dy*105,0,94)+'%)'
 }
})
function finishGesture(e){
 const s=phoneGesture;if(!s||s.id!==e.pointerId)return
 phoneGesture=null;lockScreen.style.transition='';lockScreen.style.transform=''
 if(e.type!=='pointerup')return
 const dy=s.start-e.clientY,dx=e.clientX-s.x
 swiped=Math.hypot(dx,dy)>10
 if(Math.abs(dy)<Math.min(58,s.height*.1)||Math.abs(dy)<Math.abs(dx))return
 if(s.locked&&dy>0)unlockPhone()
 else if(s.homeScreen&&dy<0)findOnPhone(false)
 else if(!s.homeScreen&&!s.locked&&dy>0)phoneHome()
}
device.addEventListener('pointerup',finishGesture)
device.addEventListener('pointercancel',finishGesture)
device.addEventListener('lostpointercapture',finishGesture)
updateWidgets();lockScreen.inert=false;$('#springboard').inert=true

function ymd(d){return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
function calendarApp(panel){
 let date=deskDate()
 panel.innerHTML='<div class="month"><div><button aria-label="Previous month">'+icon('left')+'</button><strong></strong><button aria-label="Next month">'+icon('right')+'</button></div><div class="days"></div></div><div class="agenda"><b></b><textarea aria-label="Daily plan" placeholder="Add a plan for this day…"></textarea><button>Today</button></div>'
 const [prev,next,todayBtn]=panel.querySelectorAll('button'),days=panel.querySelector('.days'),input=panel.querySelector('textarea')
 function show(){
  const year=date.getFullYear(),month=date.getMonth(),first=new Date(year,month,1)
  panel.querySelector('strong').textContent=date.toLocaleString('en',{month:'long',year:'numeric'})
  panel.querySelector('b').textContent=date.toLocaleDateString('en-GB',{weekday:'short',month:'short',day:'numeric'})
  days.innerHTML=Array.from('MTWTFSS',letter=>'<small>'+letter+'</small>').join('')+'<i></i>'.repeat((first.getDay()+6)%7)
  for(let i=1;i<=new Date(year,month+1,0).getDate();i++){
   const b=document.createElement('button'),key=ymd(new Date(year,month,i))
   b.textContent=i;b.classList.toggle('chosen',i===date.getDate());b.classList.toggle('hasPlan',!!read('day.'+key))
   b.onclick=()=>{date.setDate(i);show()};days.append(b)
  }
  input.value=read('day.'+ymd(date))
 }
 input.oninput=()=>{
  if(!save('day.'+ymd(date),input.value))notify('Storage full')
  days.querySelector('.chosen').classList.toggle('hasPlan',!!input.value)
  updateWidgets()
 }
 prev.onclick=()=>{date=new Date(date.getFullYear(),date.getMonth()-1,1);show()}
 next.onclick=()=>{date=new Date(date.getFullYear(),date.getMonth()+1,1);show()}
 panel.closest('.macWindow').selectToday=todayBtn.onclick=()=>{date=deskDate();show()};show()
}
function calculatorApp(panel){
 let val='0',left=0,op='',replace=true
 const display=document.createElement('output');panel.append(display)
 const format=n=>Number.isFinite(n)?String(Number(n.toPrecision(11))):'Error'
 function press(k){
  if(val==='Error'){val='0';op='';replace=true}
  if(k==='AC'){val='0';left=0;op='';replace=true}
  else if(k==='±')val=format(-Number(val))
  else if(k==='%')val=format(Number(val)/100)
  else if(/[0-9.]/.test(k)){
   if(replace){val='0';replace=false}
   if(val.length<12&&!(k==='.'&&val.includes('.')))val=(val==='0'&&k!=='.'?'':val)+k
  }else{
   const n=Number(val)
   if(op&&!replace)val=format(({'+':left+n,'−':left-n,'÷':left/n,'×':left*n})[op])
   op=k==='='?'':k;left=Number(val);replace=true
  }
  display.textContent=val
  display.style.fontSize=val.length>8?'28px':'44px'
  panel.querySelectorAll('button').forEach(b=>b.classList.toggle('chosen',replace&&b.textContent===op))
 }
 for(const k of ['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']){
  const b=document.createElement('button');b.textContent=k;b.onclick=()=>press(k);panel.append(b)
 }
 panel.closest('.macWindow').key=e=>{
  const k=({'/':'÷','*':'×','-':'−',Enter:'=',Backspace:'AC'})[e.key]||e.key
  if(/^[0-9.÷×−+=]$/.test(k)||k==='AC'){e.preventDefault();press(k)}
 }
 press('AC')
}
window.addEventListener('keydown',e=>{
 if(!menu.hidden||!body.classList.contains('ready'))return
 if(mode==='phone'&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();findOnPhone(false);return
 }
 if(!e.target.matches('input,textarea')&&!e.metaKey&&!e.ctrlKey&&popover.hidden&&phoneSearch.hidden)currentWindow()?.key?.(e)
})
function clockApp(panel){
 panel.innerHTML='<div><small>BELGRADE</small><time></time></div><div><small>Stopwatch</small><output></output><div><button>Start</button><button>Reset</button></div></div><div><small>Focus timer</small><strong></strong><div><button>25 min</button><button>5 min</button><button>Start</button></div></div>'
 const [start,reset,long,short,timer]=panel.querySelectorAll('button')
 let stamp=0,total=0
 function tickApp(){
  const elapsed=total+(stamp?performance.now()-stamp:0)
  panel.querySelector('output').textContent=pad(Math.floor(elapsed/60000))+':'+pad(Math.floor(elapsed/1000)%60)+'.'+Math.floor(elapsed/100)%10
  panel.querySelector('strong').textContent=pad(Math.floor(remaining/60))+':'+pad(remaining%60)
  timer.textContent=$('#start').textContent
 }
 start.onclick=()=>{if(stamp){total+=performance.now()-stamp;stamp=0}else stamp=performance.now();start.textContent=stamp?'Stop':'Start';tickApp()}
 reset.onclick=()=>{stamp=total=0;start.textContent='Start';tickApp()}
 long.onclick=()=>{setTimer(1500);tickApp()};short.onclick=()=>{setTimer(300);tickApp()};timer.onclick=()=>{$('#start').click();tickApp()}
 tick();tickApp()
 const w=panel.closest('.macWindow'),handle=setInterval(()=>{if(!w.hidden)tickApp()},100)
 w.cleanup=()=>clearInterval(handle)
}
function composeApp(panel){
 panel.innerHTML='<label>To <b>'+links.mail.slice(7)+'</b></label><label>Subject <input aria-label="Subject" placeholder="Project enquiry"></label><textarea aria-label="Message" placeholder="Write to Djordje…"></textarea><footer><small>Draft saved on this device</small><a>Open email app ↗</a></footer>'
 const field=panel.querySelector('input'),message=panel.querySelector('textarea')
 field.value=read('subject');message.value=read('message')
 function update(){
  panel.querySelector('a').href=links.mail+'?subject='+encodeURIComponent(field.value)+'&body='+encodeURIComponent(message.value)
 }
 field.oninput=message.oninput=()=>{
  if(!save('subject',field.value)||!save('message',message.value))panel.querySelector('small').textContent='Storage full'
  update()
 }
 update()
}
function settingsApp(panel){
 const w=panel.closest('.macWindow')
 w.refresh=()=>{
  const phone=mode==='phone',target=phone?device:desktop
  panel.innerHTML='<h2>'+ (phone?'iPhone 18':'MacBook')+'</h2><label>Brightness<input aria-label="Brightness" type="range" min="45" max="110"></label><button data-open="prints">'+icon('gallery')+' Change wallpaper</button><button>'+icon('moon')+' Office lighting</button><button>'+icon('audio')+' Sound effects</button><button>'+icon(phone?'lock':'expand')+(phone?' Lock phone':' Toggle larger display')+'</button>'
  const range=panel.querySelector('input')
  range.value=target.dataset.brightness||100
  range.oninput=()=>{target.dataset.brightness=range.value;target.style.filter='brightness('+range.value+'%)'}
  const [,light,audio,size]=panel.querySelectorAll('button')
  const sync=()=>{light.dataset.value=dark?'Night':'Day';audio.dataset.value=audioFX?'On':'Off'}
  light.onclick=()=>{$('#theme').click();sync()};audio.onclick=()=>{$('#audio').click();sync()};size.onclick=phone?lockPhone:toggleWorkspace;sync()
 }
 w.refresh()
}
