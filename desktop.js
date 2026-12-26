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
function controlCenter(){
 popover.className='rightPanel hub'
 popover.innerHTML='<button id="hubTheme"></button><button id="hubAudio"></button><button id="hubFocus"></button><button data-open="prints">'+icon('gallery')+'Wallpaper</button><label>Display brightness<input aria-label="Display brightness" type="range" min="45" max="110"></label><button data-open="prefs">'+icon('controls')+'Settings</button><button data-open="clock">'+icon('timer')+'Clock</button>'
 const range=popover.querySelector('input')
 range.value=desktop.dataset.brightness||100
 range.oninput=()=>{desktop.dataset.brightness=range.value;desktop.style.filter='brightness('+range.value+'%)'}
 function update(){
  for(const [id,label,symbol,enabled] of [
   ['hubTheme','Night mode','moon',dark],
   ['hubAudio','Sound effects',audioFX?'audio':'mute',audioFX],
   ['hubFocus',running?'Pause timer':remaining!==duration&&remaining?'Resume timer':'Focus 25m','timer',!!running]]){
   const b=$('#'+id)
   b.innerHTML=icon(symbol)+label;b.setAttribute('aria-pressed',enabled)
  }
 }
 $('#hubTheme').onclick=()=>{$('#theme').click();update()}
 $('#hubAudio').onclick=()=>{$('#audio').click();update()}
 $('#hubFocus').onclick=()=>{
  if(!running&&(!remaining||remaining===duration))setTimer(1500)
  $('#start').click();showTimer=true;update()
 }
 update()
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
