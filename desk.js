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
 const line=document.createElement('button');line.innerHTML=icon(id)+'<span>'+title+'<small>'+sub+'</small></span>'+icon('right')
 line.onclick=()=>visit(id);menu.append(line)
}
const editLink=document.createElement('button')
editLink.innerHTML=icon('code')+'<span>Code editor<small>Write, preview and export a web page</small></span>'+icon('right')
editLink.onclick=()=>visit('code')
menu.firstElementChild.after(editLink)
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
   function clink(ms){const f=Math.min(1,(ms-t0)/810);cup.position.y=Math.sin(f*PI)*.27;cup.rotation.z=.16*Math.sin(f*PI)**2;if(f<1)requestAnimationFrame(clink)}
   requestAnimationFrame(clink)
  }
  return
 }
 const appId=id==='code'?'code':null
 const next=appId?'laptop':id
 if(mode){
  if(mode===next&&transition!=='out'){if(appId){if(transition)appNext=appId;else openApp(appId)};return}
  pending=id;home();return
 }
 previousFocus=document.activeElement;appNext=appId
 mode=next;sound(610)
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
    Math.abs(nightAmount-Number(dark))<.01&&Math.hypot(cursor.x-drift.x,cursor.y-drift.y)<.004){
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
 if(roomOK)layout();else compact()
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
let hover=null
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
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
 body.classList.add('loaded');wake()
}
boot()
