// Window actions are scoped to the simulated display, including keyboard shortcuts.
function cancelMinimize(w){
 if(!w.minimizing)return
 w.minimizing.cancel();w.minimizing=null;w.style.pointerEvents=''
}
function minimizeToDock(w){
 if(w.minimizing)return
 const target=dockButton(w.dataset.app)||$('#active-app')
 if(reduced.matches||narrowMac()||!target||mode!=='laptop'){
  w.hidden=true;syncMac();return
 }
 const frame=desktop.getBoundingClientRect(),from=w.getBoundingClientRect(),to=target.getBoundingClientRect()
 const dx=(to.left+to.width/2-from.left-from.width/2)*desktop.clientWidth/frame.width
 const dy=(to.top+to.height/2-from.top-from.height/2)*desktop.clientHeight/frame.height
 if(w.dataset.app==='game')game?.pause()
 w.setActive?.(false)
 w.style.pointerEvents='none'
 const anim=w.minimizing=w.animate([
  {transform:'none',opacity:1},
  {transform:'translate('+dx*.39+'px,'+dy*.53+'px) scale(.62,.51)',opacity:.97,offset:.55},
  {transform:'translate('+dx+'px,'+dy+'px) scale(.075,.08)',opacity:.14}
 ],{duration:365,easing:'cubic-bezier(.43,.01,.28,1)'})
 anim.onfinish=()=>{if(w.minimizing===anim){w.minimizing=null;w.hidden=true;w.style.pointerEvents='';syncMac()}}
}
function dockLaunch(id){
 const art=dockButton(id)?.firstElementChild
 if(!art||reduced.matches)return
 art.animate([{translate:'0 0'},{translate:'0 -14px',offset:.38},{translate:'0 0',offset:.73},{translate:'0 -3px',offset:.88},{translate:'0 0'}],{duration:545,easing:'ease-out'})
}
function relaxDock(){
 dock.classList.remove('wave')
 for(const b of dock.children){b.style.removeProperty('--zoom');b.style.removeProperty('--shift')}
}
dock.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||narrowMac()||reduced.matches)return
 const rect=dock.getBoundingClientRect()
 const x=(e.clientX-rect.left)*dock.clientWidth/rect.width
 const slots=Array.from(dock.children,b=>[b,b.offsetLeft+b.offsetWidth/2,b.offsetWidth])
 dock.classList.add('wave')
 for(const [b,center,width] of slots){
  const distance=(center-x)/width,f=Math.exp(-distance*distance*.87)
  b.style.setProperty('--zoom',1+f*.31)
  b.style.setProperty('--shift',Math.tanh(distance)*width*.216+'px')
 }
})
dock.addEventListener('pointerleave',relaxDock)
function positionMenu(e){
 const frame=desktop.getBoundingClientRect(),W=desktop.clientWidth,H=desktop.clientHeight
 const x=(e.clientX-frame.left)*W/frame.width,y=(e.clientY-frame.top)*H/frame.height
 popover.style.left=clamp(x-9,7,W-popover.offsetWidth-7)+'px'
 popover.style.top=clamp(y,43,H-popover.offsetHeight-10)+'px'
}
function dockMenu(id,e){
 const w=windows.get(id)
 popover.dataset.key='quick';popover.className='';popover.hidden=false
 game?.pause()
 const rows=[[(w?'Show ':'Open ')+catalog[id][0],()=>openApp(id),catalog[id][1]]]
 if(w){
  if(!w.hidden)rows.push(['Minimize',()=>minimize(w)])
  rows.push(['Quit '+catalog[id][0],()=>closeMac(w),'x'])
 }
 rows.push(['Show desktop',showDesktop,'laptop'])
 actionMenu(rows);positionMenu(e)
}
function systemPanel(){
 popover.className='machine';popover.dataset.key='machine'
 popover.hidden=false;popover.style.top='';popover.style.left=''
 popover.innerHTML='<div class="miniMac"><div></div></div><h2>MacBook</h2><p>Daydesk · Portfolio edition</p><dl><dt>Owner</dt><dd>Djordje Kartaljevic</dd><dt>Display</dt><dd>'+desktop.clientWidth+' × '+desktop.clientHeight+'</dd><dt>Applications</dt><dd>'+windows.size+' open</dd><dt>Rendering</dt><dd>'+(roomOK?'WebGL':'Compact view')+'</dd></dl><button data-open="prefs">System settings…</button>'
 picture(popover.querySelector('.miniMac div'),wallpaper)
}
// These preferences belong to the simulated desktop. No system settings are changed.
const connectivity={wifi:true,bluetooth:true,airdrop:true}
let deskVolume=.7
const localPlayer=new Audio()
localPlayer.volume=deskVolume
function radioSwitch(id){
 connectivity[id]=!connectivity[id]
 if(id==='airdrop'&&connectivity.airdrop)connectivity.bluetooth=connectivity.wifi=true
 if(!connectivity.bluetooth||!connectivity.wifi)connectivity.airdrop=false
 $('.statusTray [data-menu="network"]').classList.toggle('offline',!connectivity.wifi)
}
function trayPanel(key){
 popover.className='rightPanel trayPanel'
 if(key==='network')actionMenu([
  [connectivity.wifi?'Wi-Fi   ·   Djordje':'Wi-Fi   ·   Off',()=>{radioSwitch('wifi');macMenu('network')},'wifi'],
  ['Control Center',()=>macMenu('settings'),'controls']])
 if(key==='power')actionMenu([
  ['Display brightness',()=>{macMenu('settings');$('#displayLevel').focus()},'sun'],
  ['System settings…',()=>openApp('prefs'),'controls']])
 if(key==='keyboard')actionMenu([
  ['Spotlight   ⌘ K',()=>macMenu('search'),'search'],
  ['Close window   Esc',()=>macEscape(),'x'],
  ['Code editor',()=>openApp('code'),'code']])
 const title=document.createElement('p')
 title.textContent={network:'Daydesk network',power:'MacBook  ·  48% battery',keyboard:'Keyboard shortcuts'}[key]
 popover.prepend(title)
}
function toggleMacFocus(){
 if(!running&&(!remaining||remaining===duration))setTimer(1500)
 $('#start').click();showTimer=true
}
function controlCenter(){
 popover.className='rightPanel glassHub'
 const radio=(id,label)=>'<button class="lens radio" id="cc-'+id+'"><span class="badge">'+icon(id)+'</span><span>'+label+'<small></small></span></button>'
 const shortcut=(name,id,label,action='')=>'<button id="'+id+'" class="lens quick" title="'+label+'" aria-label="'+label+'" '+action+'>'+icon(name)+'</button>'
 popover.innerHTML=radio('wifi','Wi-Fi')+radio('bluetooth','Bluetooth')+radio('airdrop','AirDrop')+
 '<section class="lens transport"><button id="pickAudio" aria-label="Choose a local audio file"><span class="album">'+icon('headphones')+'</span><strong></strong><small></small></button>'+
 '<input id="audioFile" type="file" accept="audio/*" hidden><div><button id="skipBack" aria-label="Back 15 seconds">'+icon('undo')+'</button><button id="playAudio"></button><button id="skipNext" aria-label="Forward 15 seconds">'+icon('undo')+'</button></div></section>'+
 shortcut('panes','ccPanels','Desktop widgets')+shortcut('expand','ccSpace','Expand desktop')+
 shortcut('moon','hubTheme','Night mode')+shortcut('gallery','ccWall','Change wallpaper','data-open="prints"')+
 '<button class="lens radio" id="hubFocus"><span class="badge">'+icon('moon')+'</span><span>Focus<small></small></span></button>'+
 '<section class="lens slider"><label for="displayLevel">Display</label><div>'+icon('sun')+'<input id="displayLevel" aria-label="Display brightness" type="range" min="35" max="110">'+icon('sun')+'</div></section>'+
 '<section class="lens slider"><label for="soundLevel">Sound</label><div><button id="hubAudio" aria-label="Sound effects"></button><input id="soundLevel" aria-label="Sound volume" type="range" min="0" max="100">'+icon('headphones')+'</div></section>'+
 '<button class="lens configure" data-open="prefs">System Settings…</button>'
 const pressed=(b,on)=>b.setAttribute('aria-pressed',!!on)
 function update(){
  for(const [id,status] of Object.entries({wifi:'Djordje',bluetooth:'On',airdrop:'Everyone'})){
   const b=$('#cc-'+id)
   b.querySelector('small').textContent=connectivity[id]?status:'Off'
   pressed(b,connectivity[id])
  }
  pressed($('#hubTheme'),dark);pressed($('#hubAudio'),audioFX)
  $('#hubAudio').innerHTML=icon(audioFX?'audio':'mute')
  pressed($('#hubFocus'),running)
  $('#hubFocus small').textContent=running?pad(Math.floor(remaining/60))+':'+pad(remaining%60):remaining&&remaining!==duration?'Resume':''
  pressed($('#ccPanels'),!deskWidgets.hidden)
  pressed($('#ccSpace'),$('#laptop').classList.contains('immersive'))
 }
 for(const id of Object.keys(connectivity))$('#cc-'+id).onclick=()=>{radioSwitch(id);update()}
 $('#ccSpace').onclick=()=>{toggleWorkspace();update()}
 $('#ccPanels').onclick=()=>{toggleWidgets();update()}
 $('#hubTheme').onclick=()=>{$('#theme').click();update()}
 $('#hubAudio').onclick=()=>{if(!audioFX&&!deskVolume)setVolume(65);else $('#audio').click();update()}
 $('#hubFocus').onclick=()=>{toggleMacFocus();update()}
 function fill(el){el.style.setProperty('--level',100*(el.value-el.min)/(el.max-el.min)+'%')}
 const display=$('#displayLevel'),soundLevel=$('#soundLevel')
 display.value=desktop.dataset.brightness||100
 display.oninput=()=>{fill(display);desktop.dataset.brightness=display.value;desktop.style.filter='brightness('+display.value+'%)'}
 soundLevel.value=Math.round(deskVolume*100)
 function setVolume(v){
  soundLevel.value=v;fill(soundLevel)
  localPlayer.volume=deskVolume=v/100
  if(audioFX!==!!deskVolume)$('#audio').click()
  update()
 }
 soundLevel.oninput=()=>setVolume(+soundLevel.value)
 soundLevel.onchange=()=>sound(520)
 fill(display);fill(soundLevel);update()
 const audioFile=$('#audioFile'),play=$('#playAudio'),track=$('#pickAudio')
 function transport(){
  const ready=!!localPlayer.src&&!localPlayer.error
  track.querySelector('strong').textContent=ready?localPlayer.title:'Open audio…'
  track.querySelector('small').textContent=localPlayer.error?'Try another file':ready?localPlayer.paused?'Paused':'Playing':'From this device'
  $('#skipNext').disabled=$('#skipBack').disabled=!ready
  play.innerHTML=icon(localPlayer.paused?'play':'pause')
  play.setAttribute('aria-label',localPlayer.paused?'Play audio':'Pause audio')
 }
 const startAudio=()=>localPlayer.play().catch(transport)
 $('#skipNext').onclick=()=>{localPlayer.currentTime+=15}
 $('#skipBack').onclick=()=>{localPlayer.currentTime=Math.max(0,localPlayer.currentTime-15)}
 track.onclick=()=>audioFile.click()
 play.onclick=()=>{if(!localPlayer.src||localPlayer.error)audioFile.click();else if(localPlayer.paused)startAudio();else localPlayer.pause()}
 audioFile.onchange=()=>{
  const file=audioFile.files[0]
  if(!file)return
  if(localPlayer.src)URL.revokeObjectURL(localPlayer.src)
  localPlayer.src=URL.createObjectURL(file)
  localPlayer.title=file.name.replace(/\.[^.]+$/,'');audioFile.value=''
  startAudio();transport()
 }
 localPlayer.onplay=localPlayer.onpause=localPlayer.onerror=()=>{if(play.isConnected)transport()}
 transport()
}
function todayPanel(){
 const d=deskDate()
 popover.className='rightPanel dayPanel'
 popover.innerHTML='<button data-open="calendar"><span><small>'+d.toLocaleDateString('en-GB',{weekday:'long',month:'long'})+'</small><b>'+d.getDate()+'</b></span><span class="calendarPlan"></span></button><button data-open="clock">'+icon('timer')+'<span>Belgrade</span><time>'+hhmm.format(new Date())+'</time></button><button data-open="notes">'+icon('note')+'<span>Notes</span>'+icon('right')+'</button>'
 popover.querySelector('.calendarPlan').textContent=read('day.'+ymd(d))||'Add a plan for today'
 const calendar=popover.querySelector('button')
 calendar.onclick=e=>{e.stopPropagation();openApp('calendar');currentWindow().selectToday()}
}
window.addEventListener('keydown',e=>{
 if(mode!=='laptop'||!body.classList.contains('ready')||!menu.hidden||e.target.matches('input,textarea,select,[contenteditable]'))return
 if(e.key==='F3'){e.preventDefault();macMenu('windows')}
})

const deskWidgets=$('#deskWidgets')
deskWidgets.hidden=read('widgets')==='off'
function toggleWidgets(){
 deskWidgets.hidden=!deskWidgets.hidden;save('widgets',deskWidgets.hidden?'off':'on')
}
let dayKey
function refreshWidgets(){
 if(deskWidgets.hidden||document.hidden)return
 const today=deskDate(),key=ymd(today)
 if(dayKey!==key){
  dayKey=key
  deskWidgets.querySelector('span').textContent=today.toLocaleDateString('en-GB',{weekday:'long'})
  deskWidgets.querySelector('strong').textContent=today.getDate()
  deskWidgets.querySelector('small').textContent=today.toLocaleDateString('en-GB',{month:'long'})
 }
 const now=new Date(),[hr,min]=hhmm.format(now).split(':').map(Number),s=now.getSeconds()
 const hands=deskWidgets.querySelectorAll('i')
 ;[(hr%12)*30+min*.5,min*6+s*.1,s*6].forEach((deg,i)=>hands[i].style.transform='rotate('+deg+'deg)')
}
refreshWidgets();setInterval(refreshWidgets,1000)
