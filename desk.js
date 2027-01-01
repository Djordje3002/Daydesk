const inventory={
 laptop:['MacBook','Projects, Code, Notes and more'],journal:['Notebook','Goals, code and maths'],sketch:['Sketchpad','Draw and save a sketch'],phone:['iPhone 18','Swipe to unlock your apps'],bible:['Holy Bible','Read the Book of Proverbs'],timer:['Clock','Start a focus timer'],lamp:['Desk lamp','Switch the lighting'],coffee:['Coffee','Take a sip']
}
icons.lamp=icons.sun;icons.bible=icons.bible||icons.journal
let dark=read('mode')==='night',audioFX=false,audioContext,statusTimer,mode='',transition='',progress=0,from=0,to=0,started=0,pending='',appNext=null,previousFocus,coffeeCount=0
const body=document.body,menu=$('#list')
function notify(text){
 clearTimeout(statusTimer);$('#toast').textContent=text;$('#toast').classList.add('on');statusTimer=setTimeout(()=>$('#toast').classList.remove('on'),2600)
}
function sound(hz){
 if(!audioFX)return
 try{
  audioContext??=new AudioContext()
  const o=audioContext.createOscillator(),a=audioContext.createGain(),now=audioContext.currentTime
  o.type='sine';o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(hz*.71,now+.12)
  a.gain.setValueAtTime(.055*deskVolume,now);a.gain.exponentialRampToValueAtTime(.0001,now+.135)
  o.connect(a);a.connect(audioContext.destination);o.start();o.stop(now+.15)
 }catch{}
}
function noticeEnd(){notify(duration===300?'Break finished':'Focus session complete');sound(640);setTimeout(()=>sound(830),160)}
function modeIcons(){
 $('#theme').innerHTML=icon(dark?'sun':'moon');$('#theme').setAttribute('aria-pressed',dark)
 $('#audio').innerHTML=icon(audioFX?'audio':'mute');$('#audio').setAttribute('aria-pressed',audioFX)
 body.classList.toggle('night',dark)
}
modeIcons()
$('#theme').onclick=()=>{dark=!dark;save('mode',dark?'night':'day');modeIcons();sound(dark?330:550)}
$('#audio').onclick=()=>{
 audioFX=!audioFX
 if(audioFX&&!deskVolume)deskVolume=localPlayer.volume=.7
 modeIcons();sound(670);notify('Sound effects '+(audioFX?'on':'off'))
}
function toggleMenu(open){
 menu.hidden=$('#curtain').hidden=!open;$('#index').setAttribute('aria-expanded',open)
 if(open){game?.pause();menu.querySelector('button').focus({preventScroll:true})}
}
$('#index').onclick=()=>toggleMenu(menu.hidden);$('#curtain').onclick=()=>toggleMenu(false)
for(const [id,[title,sub]] of Object.entries(inventory)){
 const b=document.createElement('button');b.id='hot-'+id;b.innerHTML=icon('plus')+'<span>'+title+'</span>';b.setAttribute('aria-label',title);b.onclick=()=>visit(id)
 $('#hotspots').append(b)
 const line=document.createElement('button');line.dataset.item=id;line.innerHTML=icon(id)+'<span>'+title+'<small>'+sub+'</small></span>'+icon('right')
 line.onclick=()=>visit(id);menu.append(line)
}
const editLink=document.createElement('button')
editLink.innerHTML=icon('code')+'<span>Code editor<small>Write, preview and export a web page</small></span>'+icon('right')
editLink.onclick=()=>visit('code')
const raceLink=document.createElement('button')
raceLink.innerHTML=icon('arcade')+'<span>Apex Riviera<small>Race on the MacBook</small></span>'+icon('right')
raceLink.onclick=()=>visit('riviera')
const settingsLink=document.createElement('button')
settingsLink.innerHTML=icon('controls')+'<span>System Settings<small>Display, wallpaper, sound and focus</small></span>'+icon('right')
settingsLink.onclick=()=>visit('prefs')
menu.firstElementChild.after(editLink,raceLink,settingsLink)
menu.insertAdjacentHTML('afterbegin','<div class="indexLabel">MacBook</div>')
menu.querySelector('[data-item=journal]').insertAdjacentHTML('beforebegin','<div class="indexLabel">On the desk</div>')
$('#back').onclick=()=>home()
function animateTo(value){
 from=progress;to=value;started=performance.now();transition=to?'in':'out'
}
function home(){
 toggleMenu(false)
 if(!mode||transition==='out')return
 sound(280)
 if(mode==='timer')showTimer=!!running||remaining!==duration
 if(mode==='sketch'&&!sketched)introPaper()
 if(mode==='phone')lockPhone()
 if(mode==='bible')closeReader()
 if(mode==='laptop'||mode==='phone')sleepMac()
 ;['#palette','#clocktools'].forEach(k=>$(k).hidden=true)
 body.classList.remove('ready');$('#surfaces').inert=true
 animateTo(0)
}
function visit(id){
 if(!menu.hidden){toggleMenu(false);$('#index').focus({preventScroll:true})}
 if(id==='lamp'){$('#theme').click();return}
 if(id==='coffee'){
  coffeeCount++;sound(370)
  notify(['Espresso break.','A double shot.','Time for some water.'][(coffeeCount-1)%3])
  if(roomOK&&!reduced.matches){
   const cup=objects.coffee,t0=performance.now()
   cancelAnimationFrame(cup.userData.sip)
   function clink(ms){const f=Math.min(1,(ms-t0)/810);cup.position.y=Math.sin(f*PI)*.27;cup.rotation.z=.16*Math.sin(f*PI)**2;if(f<1)cup.userData.sip=requestAnimationFrame(clink)}
   requestAnimationFrame(clink)
  }
  return
 }
 const appId=['code','riviera','prefs'].includes(id)?id:null
 const next=appId?'laptop':id
 if(mode){
  if(mode===next&&transition!=='out'){if(appId){if(transition)appNext=appId;else openApp(appId)};return}
  pending=id;home();return
 }
 previousFocus=document.activeElement;appNext=appId
 clearGesture();mode=next;sound(610)
 body.dataset.mode=mode;body.classList.add('inside')
 $('#hotspots').inert=true
 $('#back').hidden=false;$('#back').focus({preventScroll:true})
 if(mode==='phone')lockPhone()
 if(mode==='journal')renderNotes()
 if(mode==='bible')openContents()
 if(mode==='timer'){showTimer=true;if(!running&&remaining===duration)setTimer(duration);tick()}
 if(mode==='sketch'&&!sketched){brush.clearRect(0,0,1200,1500);updateInk()}
 animateTo(1)
}
function settle(){
 transition=''
 if(to){
  body.classList.add('ready');$('#surfaces').inert=false
  $$('.surface').forEach(el=>el.inert=el.id!==mode)
  if(mode==='sketch')$('#palette').hidden=false
  if(mode==='timer')$('#clocktools').hidden=false
  if(mode==='bible')renderBible()
  if(appNext)openApp(appNext)
  if(mode==='laptop')fitMac()
 }else{
  body.classList.remove('inside');body.dataset.mode='';mode=''
  $('#back').hidden=true;$('#hotspots').inert=false
  if(previousFocus?.matches('button:focus-visible'))previousFocus.focus({preventScroll:true})
  if(pending){const id=pending;pending='';visit(id)}
 }
}
// The only motion on a desk at rest is a fine wisp of steam.
let activeUntil=0
function frame(ms){
 if(roomOK&&!mode&&!transition&&!reduced.matches&&ms>activeUntil&&ms-lastTick<64&&
    Math.abs(nightAmount-Number(dark))<.01&&(lens.tz>1||Math.hypot(cursor.x-drift.x,cursor.y-drift.y)<.004)){
  loop=requestAnimationFrame(frame)
  return
 }
 if(transition){
  const duration=(to?1190:960)*Math.max(.24,Math.abs(to-from))
  const f=reduced.matches||!roomOK?1:Math.max(0,Math.min(1,(ms-started)/duration))
  progress=from+(to-from)*(f*f*f*(f*(f*6-15)+10))
  $('#shadow').style.setProperty('--focus',progress)
  for(const id of ['journal','bible'])$('#'+id).style.opacity=mode===id?Math.min(1,Math.max(0,(progress-.86)/.135)):0
  if(f===1)settle()
 }
 if(roomOK)drawRoom(ms,mode,progress,dark)
 if(transition||(roomOK&&((!reduced.matches&&progress===0)||Math.abs(nightAmount-Number(dark))>.01)))loop=requestAnimationFrame(frame)
 else loop=0
}
let loop
function wake(){activeUntil=performance.now()+950;if(!loop)loop=requestAnimationFrame(frame)}
window.addEventListener('click',wake,true)
function compact(){
 for(const el of $$('.surface')){
  const scale=Math.min(innerWidth*.92/parseFloat(getComputedStyle(el).width),(innerHeight-180)/parseFloat(getComputedStyle(el).height))
  el.style.setProperty('--fit',Math.max(.15,scale))
 }
}
window.addEventListener('resize',()=>{
 if(roomOK){
  const oldWidth=renderer.domElement.clientWidth,oldTight=tight,oldPortrait=portrait
  clearGesture();layout()
  // Mobile browser controls can resize the viewport while inspecting an object.
  if(oldWidth!==innerWidth||oldTight!==tight||oldPortrait!==portrait)crop(.5,.5,1,true)
 }else compact()
 if(mode==='journal'&&$('#spread').querySelectorAll(':scope > .paperLeaf').length!==(singlePage()?1:2))renderNotes()
 fitMac();wake()
})
reduced.addEventListener?.('change',wake)
window.addEventListener('keydown',e=>{
 wake()
 if(e.defaultPrevented)return
 if(e.key==='Escape'){
  if(!menu.hidden){toggleMenu(false);$('#index').focus()}
  else if(mode==='bible'&&bookView&&!bookView.contents&&!transition){openContents(true);return}
  else if(mode==='phone'&&phoneBack())return
  else if(mode==='laptop'&&macEscape())return
  else home()
  return
 }
 if(e.target.matches('input,textarea,select,[contenteditable]')||!menu.hidden)return
 if(!mode&&e.key.toLowerCase()==='i'){toggleMenu(true);return}
 if(transition)return
 const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(d&&mode==='journal')pages(d)
 if(mode==='bible'){
  const dir=d||(e.key==='PageDown'?1:e.key==='PageUp'?-1:0)
  if(dir){e.preventDefault();turnBible(dir)}
 }
 if(game&&activeMac()==='game'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space'].includes(e.code)){
  e.preventDefault();if(e.code==='Space'){if(!e.repeat)game.toggle()}else game.control(e.code,true)
 }
 if(mode==='sketch'&&(e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('#undo').click()}
})
window.addEventListener('keyup',e=>game?.control(e.code,false))
// Keep the physical scene, live HTML screens and raycaster on one projection.
// A crop is specified in fractions of the original frame. It fades out on approach.
const lens={x:.5,y:.5,z:1,tx:.5,ty:.5,tz:1}
const contacts=new Map()
let gesture=null,preventTap=false
const zoomButton=$('#zoomIn'),resetView=$('#resetView'),zoomOut=$('#zoomOut')
function crop(x,y,z,immediate=false){
 const edge=.5/z
 lens.tx=clamp(x,edge,1-edge);lens.ty=clamp(y,edge,1-edge);lens.tz=z
 if(immediate||reduced.matches)Object.assign(lens,{x:lens.tx,y:lens.ty,z})
 body.classList.toggle('inspecting',z>1)
 zoomButton.disabled=z>=3.4
 zoomOut.disabled=z<=1
 wake()
}
function changeZoom(scale,x=.5,y=.5){
 const z=clamp(lens.tz*scale,1,3.4)
 const k=1/lens.tz-1/z
 crop(lens.tx+(x-.5)*k,lens.ty+(y-.5)*k,z)
}
function lensFrame(dt,amount){
 const k=reduced.matches?1:1-Math.exp(-16*dt)
 for(const p of ['x','y','z']){
  const delta=lens['t'+p]-lens[p]
  lens[p]+=Math.abs(delta)<.0001?delta:delta*k
 }
 const z=1+(lens.z-1)*amount
 if(z===1){
  if(camera.view?.enabled)camera.clearViewOffset()
  return
 }
 const dx=(lens.x-.5)*amount,dy=(lens.y-.5)*amount
 camera.setViewOffset(innerWidth,innerHeight,innerWidth*(.5+dx-.5/z),innerHeight*(.5+dy-.5/z),innerWidth/z,innerHeight/z)
}
zoomButton.onclick=()=>changeZoom(1.56)
zoomOut.onclick=()=>changeZoom(1/1.56)
resetView.onclick=()=>crop(.5,.5,1)
const overDesk=e=>e.target.closest('#room,#hotspots')
function point(e){return [e.clientX,e.clientY]}
function capturePose(){
 const [a,b=a]=contacts.values()
 return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1]))}
}
function rebaseGesture(){
 gesture=contacts.size?{...capturePose(),cx:lens.x,cy:lens.y,zoom:lens.z}:null
}
function clearGesture(){
 contacts.clear();gesture=null;body.classList.remove('panning')
}
window.addEventListener('blur',clearGesture)
window.addEventListener('pointerdown',e=>{
 if(!contacts.size)preventTap=false
 if(!roomOK||mode||e.button||!overDesk(e)||contacts.size===2)return
 contacts.set(e.pointerId,point(e))
 if(contacts.size===2)preventTap=true
 rebaseGesture()
})
window.addEventListener('pointermove',e=>{
 if(!contacts.has(e.pointerId)||!gesture)return
 contacts.set(e.pointerId,point(e))
 const g=gesture,now=capturePose()
 if(!preventTap&&Math.hypot(now.x-g.x,now.y-g.y)<5)return
 preventTap=true
 if(g.zoom===1&&contacts.size===1)return
 body.classList.add('panning')
 const z=clamp(g.zoom*now.d/g.d,1,3.4)
 crop(g.cx+(g.x/innerWidth-.5)/g.zoom-(now.x/innerWidth-.5)/z,
      g.cy+(g.y/innerHeight-.5)/g.zoom-(now.y/innerHeight-.5)/z,z,true)
})
for(const end of ['pointerup','pointercancel'])window.addEventListener(end,e=>{
 if(!contacts.delete(e.pointerId))return
 if(contacts.size)rebaseGesture()
 else clearGesture()
})
window.addEventListener('click',e=>{
 if(preventTap&&e.detail&&overDesk(e)){e.preventDefault();e.stopImmediatePropagation();preventTap=false}
},true)
window.addEventListener('wheel',e=>{
 if(!roomOK||mode||!overDesk(e)||!e.deltaY)return
 e.preventDefault()
 const rate=e.deltaMode? .055:e.ctrlKey?.012:.0022
 changeZoom(Math.exp(-clamp(e.deltaY*rate,-.65,.65)),e.clientX/innerWidth,e.clientY/innerHeight)
},{passive:false})
window.addEventListener('keydown',e=>{
 if(!roomOK||mode||!menu.hidden||e.metaKey||e.ctrlKey||e.altKey)return
 if(['+','='].includes(e.key))changeZoom(1.4)
 else if(e.key==='-')changeZoom(1/1.4)
 else if(e.key==='0'||e.key==='Escape')crop(.5,.5,1)
 else if(lens.tz>1&&e.key.startsWith('Arrow')){
  const d=.16/lens.tz
  crop(lens.tx+d*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),lens.ty+d*((e.key==='ArrowDown')-(e.key==='ArrowUp')),lens.tz)
 }else return
 e.preventDefault()
})

let hover=null
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||contacts.size)return
 cursor.x=e.clientX/innerWidth*2-1;cursor.y=e.clientY/innerHeight*2-1
 if(mode)return
 const id=e.target.closest('#room')?pick(e):null
 if(hover!==id){
  $('#hot-'+hover)?.classList.remove('hover');hover=id
  $('#hot-'+id)?.classList.add('hover');$('#room').style.cursor=id?'pointer':''
 }
})
$('#room').onclick=e=>{
 if(!mode){const id=pick(e);if(id)visit(id)}
 else if(progress===1)home()
}
$('#surfaces').inert=true
async function boot(){
 try{
  await buildRoom()
  drawRoom(performance.now(),'',0,dark)
 }catch(e){console.warn('Using compact desk',e);roomOK=false;body.classList.add('flat');compact()}
 body.classList.add('loaded')
 const entry=location.hash.slice(1)
 if(['laptop','riviera','prefs','code','phone','journal','bible','sketch','timer'].includes(entry))visit(entry)
 wake()
}
boot()
