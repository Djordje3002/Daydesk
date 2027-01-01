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
function handsetArt(id){
 if(id==='clock')return '<span class="phoneFace">'+Array.from({length:12},(_,i)=>'<b style="--n:'+i+'">'+(i||12)+'</b>').join('')+'<i></i><i></i><i></i></span>'
 if(id==='prefs')return '<span class="gearRing"></span>'
 if(id==='calc')return '<span class="keyGrid">'+Array.from('−+×÷',ch=>'<b>'+ch+'</b>').join('')+'</span>'
 if(id==='compose')return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="9" width="42" height="30" rx="5" fill="#fff"/><path d="M3 11 21 26Q24 28 27 26L45 11M4 37 18 24M44 37 30 24" fill="none" stroke="#219afa" stroke-width="1.8"/></svg>'
 if(id==='mail')return '<span class="phoneCard">'+icon('person')+'</span>'
 return dockArt(id)
}
function phoneIcon(id){
 const [label]=catalog[id],name=id==='work'?'Projects':label
 return '<button data-open="'+id+'" aria-label="'+name+'"><span>'+handsetArt(id)+'</span><small>'+name+'</small></button>'
}
$('#phoneGrid').innerHTML=['calendar','notes','clock','prints','code','terminal','calc','game'].map(phoneIcon).join('')
$('#phoneDock').innerHTML=['work','compose','mail','prefs'].map(phoneIcon).join('')
function updateHandset(){
 if(document.hidden||document.body.dataset.mode!=='phone')return
 const now=new Date(),[h,m]=hhmm.format(now).split(':').map(Number),s=now.getSeconds()
 const angles=[30*(h%12+m/60),6*m,6*s]
 $$('#phone .phoneFace i').forEach((el,i)=>el.style.transform='rotate('+angles[i]+'deg)')
 $('#controlPhone i').hidden=!connectivity.wifi
 $('#lockLight').setAttribute('aria-pressed',String(dark))
 const timer=$('.notch span')
 timer.textContent=running?pad(Math.floor(remaining/60))+':'+pad(remaining%60):''
}
setInterval(updateHandset,1000)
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
 sound(620);updateWidgets();updateHandset()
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
  let lastGroup=''
  for(const [title,symbol,fn,id] of visible){
   const group=recent&&!q&&order.length?'Recent apps':id?'Apps':symbol==='out'?'Projects':symbol==='code'?'Files':'On the desk'
   if(group!==lastGroup){
    const heading=document.createElement('h3')
    heading.textContent=lastGroup=group
    rows.append(heading)
   }
   const b=document.createElement('button')
   b.innerHTML=icon(symbol);b.append(title)
   const tail=document.createElement('small')
   tail.textContent=id&&order.includes(id)?'Open':symbol==='out'?'↗':'›'
   b.append(tail)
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
$('#exitSearch').onclick=dismissPhoneSearch
$('#lockLight').onclick=()=>{$('#theme').click();updateHandset()}
$('#lockClock').onclick=()=>unlockPhone('clock')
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
 phoneGesture={start:e.clientY,x:e.clientX,locked,homeScreen,id:e.pointerId,height:device.getBoundingClientRect().height,when:e.timeStamp}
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
 const flick=Math.abs(dy)/Math.max(1,e.timeStamp-s.when)>.52
 if(Math.abs(dy)<Math.min(flick?24:58,s.height*.1)||Math.abs(dy)<Math.abs(dx))return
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
 const w=panel.closest('.macWindow'),find=s=>panel.querySelector(s)
 let phone,target,current,search,detail,list
 const pages={
  account:['Djordje Kartaljevic','person','#8996ac','profile contact developer email'],
  wifi:['Wi-Fi','wifi','#0086ff','wifi network'],
  bluetooth:['Bluetooth','bluetooth','#087aff','airdrop sharing'],
  about:['General','controls','#85868b','about device information lock'],
  display:['Display & Brightness','sun','#007aff','appearance light dark day night lighting screen'],
  wall:['Wallpaper','gallery','#13afbf','photos background lock screen'],
  audio:['Sound','audio','#ff385d','audio volume speaker effects'],
  focus:['Focus','moon','#6057df','timer clock break']
 }
 const title=id=>pages[id][0]
 const group=html=>'<div class="prefGroup">'+html+'</div>'
 const note=text=>'<p class="prefNote">'+text+'</p>'
 const row=(label,value)=>'<div class="prefRow"><span>'+label+'</span><span class="prefValue">'+value+'</span></div>'
 const action=(id,label)=>'<button class="prefRow prefLink" data-setting="'+id+'">'+label+'</button>'
 const toggle=(id,label)=>'<button class="prefRow" role="switch" aria-checked="false" data-setting="'+id+'"><span>'+label+'</span><span class="prefSwitch"></span></button>'
 const range=(id,label,min,max,low,high)=>'<label class="prefSlider"><span>'+label+'<output></output></span><span>'+icon(low)+'<input aria-label="'+label+'" data-range="'+id+'" type="range" min="'+min+'" max="'+max+'">'+icon(high)+'</span></label>'
 function link(id){
  const [label,symbol,color]=pages[id]
  const badge=id==='account'?'<span class="prefAvatar">DK</span>':'<span class="prefBadge" style="background:'+color+'">'+icon(symbol)+'</span>'
  const sub=id==='account'?'<small>Daydesk profile</small>':''
  return '<button class="prefNav" data-page="'+id+'">'+badge+'<span>'+label+sub+'</span><span class="prefStatus"></span>'+icon('right')+'</button>'
 }
 function filter(){
  const query=search.value.toLowerCase().trim()
  let count=0
  for(const el of list.querySelectorAll('[data-page]')){
   const [name,,,tags]=pages[el.dataset.page]
   el.hidden=!(name+' '+tags).toLowerCase().includes(query)
   if(!el.hidden)count++
  }
  find('.prefEmpty').hidden=!!count
 }
 function page(id){
  switch(id){
   case 'account':return '<div class="prefProfile"><span class="prefAvatar">DK</span><strong>'+title(id)+'</strong>Developer · Belgrade, Serbia</div>'+
    group(action('mail','Open contact card')+action('work','Browse projects')+action('compose','Write a message'))
   case 'wifi':return group(toggle('wifi','Wi-Fi'))+'<div class="prefNetwork">'+group(row(icon('wifi')+' Djordje','Connected'))+'</div>'+
    note('This connection is simulated in Daydesk. Your device stays on its current network.')
   case 'bluetooth':return group(toggle('bluetooth','Bluetooth')+toggle('airdrop','AirDrop'))+
    note('AirDrop turns on Wi-Fi and Bluetooth together on the virtual desk. No files are sent.')
   case 'about':return '<div class="prefHardware"><span class="prefPreview"></span><strong>'+(phone?'iPhone 18':'MacBook')+'</strong>Daydesk · Portfolio edition</div>'+
    group(row('Display','<span class="prefPixels"></span>')+row('Time zone','Belgrade')+row('Graphics',roomOK?'WebGL':'Compact'))+
    group(phone?action('lock','Lock iPhone'):toggle('widgets','Desktop widgets')+toggle('large','Larger display'))
   case 'display':return '<h4>Appearance</h4>'+group('<div class="prefLooks">'+['Light','Dark'].map((text,i)=>
    '<button data-setting="'+(i?'dark':'light')+'"><span class="prefSample"></span>'+text+'<span class="prefCheck"></span></button>').join('')+'</div>')+
    note('Appearance also changes the light in the office.')+group(range('brightness','Brightness',35,110,'sun','sun'))+
    (phone?'':group(toggle('large','Larger display')+toggle('widgets','Desktop widgets')))
   case 'wall':return '<div class="prefHardware"><span class="prefPreview"></span><strong class="prefWallpaper"></strong></div>'+
    '<div class="prefTiles">'+captions.map((text,i)=>'<button data-wall="'+i+'"><span></span>'+text+'</button>').join('')+'</div>'+
    note(phone?'Applies to the Lock Screen and Home Screen.':'Applies to this desktop.')
   case 'audio':return group(toggle('effects','Sound effects')+range('volume','Volume',0,100,'mute','audio'))+
    note('Volume is shared by the desk sounds and local audio player. Racing games have separate sound controls.')
   case 'focus':return '<div class="prefTimer">'+icon('moon')+'<strong></strong></div>'+
    group(toggle('running','Focus timer')+action('workTime','Focus for 25 minutes')+action('breakTime','Take a 5-minute break')+action('reset','Reset timer'))+
    note('The clock on the desk follows this timer.')
  }
 }
 function select(id,open=true){
  current=id
  panel.classList.toggle('prefOpen',open)
  for(const el of list.querySelectorAll('[data-page]'))el.setAttribute('aria-current',el.dataset.page===id)
  detail.innerHTML='<div class="prefHeading"><button class="prefBack" aria-label="Back to settings">'+icon('left')+'</button><h3>'+title(id)+'</h3></div><div class="prefScreen">'+page(id)+'</div>'
  for(const btn of detail.querySelectorAll('[data-wall]'))picture(btn.firstElementChild,+btn.dataset.wall)
  find('.prefBack').onclick=()=>{
   panel.classList.remove('prefOpen')
   find('[data-page="'+id+'"]').focus({preventScroll:true})
  }
  detail.scrollTop=0
  sync()
 }
 function sync(){
  if(w.hidden||!panel.isConnected)return
  const statuses={wifi:connectivity.wifi?'Djordje':'Off',bluetooth:connectivity.bluetooth?'On':'Off',focus:running?'On':''}
  for(const [id,status] of Object.entries(statuses))find('[data-page="'+id+'"] .prefStatus').textContent=status
  const states={...connectivity,large:$('#laptop').classList.contains('immersive'),widgets:!deskWidgets.hidden,effects:audioFX,running:!!running,light:!dark,dark}
  for(const btn of detail.querySelectorAll('[data-setting]')){
   const id=btn.dataset.setting
   if(Object.hasOwn(states,id))btn.setAttribute(btn.getAttribute('role')==='switch'?'aria-checked':'aria-pressed',states[id])
  }
  for(const slider of detail.querySelectorAll('input')){
   slider.value=slider.dataset.range==='volume'?Math.round(deskVolume*100):target.dataset.brightness||100
   slider.closest('label').querySelector('output').textContent=slider.value+'%'
  }
  if(current==='wifi')find('.prefNetwork').hidden=!connectivity.wifi
  if(current==='about')find('.prefPixels').textContent=target.clientWidth+' × '+target.clientHeight
  if(current==='wall'||current==='about'){
   const value=phone?phoneWall:wallpaper
   picture(find('.prefPreview'),value)
   if(current==='wall'){
    find('.prefWallpaper').textContent=captions[value]
    for(const btn of detail.querySelectorAll('[data-wall]'))btn.setAttribute('aria-pressed',+btn.dataset.wall===value)
   }
  }
  if(current==='focus')find('.prefTimer strong').textContent=pad(Math.floor(remaining/60))+':'+pad(remaining%60)
 }
 w.refresh=()=>{
  phone=mode==='phone'
  target=phone?device:desktop
  w.querySelector('.macTitle b').textContent=phone?'Settings':'System Settings'
  panel.classList.add('preferences')
  panel.innerHTML='<div class="prefList"><h2>Settings</h2><label class="prefSearch">'+icon('search')+'<input type="search" placeholder="Search" aria-label="Search settings"></label>'+
   group(link('account'))+group(link('wifi')+link('bluetooth'))+
   group(link('about')+link('display')+link('wall'))+group(link('audio')+link('focus'))+
   '<p class="prefEmpty" hidden>No settings found</p></div><div class="prefDetail"></div>'
  list=find('.prefList');detail=find('.prefDetail');search=find('input')
  search.oninput=filter
  search.onkeydown=e=>{
   if(e.key==='Enter')find('[data-page]:not([hidden])')?.click()
   if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';filter()}
  }
  select('display',false)
 }
 panel.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.page){
   search.blur();select(btn.dataset.page)
   if(!list.offsetWidth)find('.prefBack').focus({preventScroll:true})
   return
  }
  if(btn.hasAttribute('data-wall')){
   const i=+btn.dataset.wall
   if(phone){phoneWall=i;save('phoneWall',i);applyPhoneWall()}
   else{wallpaper=i;save('background',i);picture(desktop,i)}
  }
  const id=btn.dataset.setting
  if(!id)return sync()
  if(Object.hasOwn(connectivity,id))radioSwitch(id)
  else if(id==='light'||id==='dark'){if((id==='dark')!==dark)$('#theme').click()}
  else if(id==='large')toggleWorkspace()
  else if(id==='widgets')toggleWidgets()
  else if(id==='effects')$('#audio').click()
  else if(id==='lock')lockPhone()
  else if(id==='running'){$('#start').click();showTimer=true}
  else if(id==='reset')setTimer(duration)
  else if(id==='workTime'||id==='breakTime'){setTimer(id==='workTime'?1500:300);$('#start').click()}
  else if(['work','mail','compose'].includes(id))openApp(id)
  sync()
 }
 panel.oninput=e=>{
  const slider=e.target
  if(slider.dataset.range==='volume'){
   localPlayer.volume=deskVolume=slider.value/100
   if(audioFX!==!!deskVolume)$('#audio').click()
  }else if(slider.dataset.range==='brightness'){
   target.dataset.brightness=slider.value
   target.style.filter='brightness('+slider.value+'%)'
  }else return
  sync()
 }
 panel.onchange=e=>{if(e.target.dataset.range==='volume')sound(520)}
 w.refresh()
 // The menu bar and the other virtual device can also change these settings.
 const outside=e=>{if(!panel.contains(e.target))sync()}
 document.addEventListener('click',outside)
 document.addEventListener('input',outside)
 const resize=new ResizeObserver(()=>{if(current==='about')sync()})
 resize.observe(desktop);resize.observe(device)
 const ticker=setInterval(()=>{if(!w.hidden&&(current==='focus'||find('[data-page=focus] .prefStatus').textContent!== (running?'On':'')))sync()},1000)
 w.cleanup=()=>{
  document.removeEventListener('click',outside)
  document.removeEventListener('input',outside)
  resize.disconnect()
  clearInterval(ticker)
 }
}
