const links={github:'https://github.com/Djordje3002',linkedin:'https://www.linkedin.com/in/djordjekartaljevic/',mail:'mailto:djkartaljevic@gmail.com'}
const projects=[
 ['Cove','3D · WebGL','Design a pool, change the light and inspect it from three angles. The water responds to touch.','Cove','Cove/','pool'],
 ['TerrainLab','Machine learning','Explore how a neural network fills gaps in elevation maps. Compare reconstructed terrain with held-out data.','TerrainLab','TerrainLab/','terrain'],
 ['Aether CRM','Interaction design','An experimental CRM with live particle sculptures, flowing deal data and an interactive globe.','Aether-CRM','Aether-CRM/#orbs','aether'],
 ['Casebook','AI engineering','A review workflow that links a support draft to its source policy. A policy edit invalidates pending approval.','Casebook','','case'],
 ['BetterRest','SwiftUI · Core ML','Set a wake-up time, sleep goal and coffee intake. An on-device model suggests a bedtime.','BetterRestIOS','','sleep'],
 ['Veyra Aviation','Creative web','A scroll-driven journey from an aircraft window to a globe of destinations.','VeyraAviation','VeyraAviation/','jet']
]
const icons={
 bluetooth:'M6 6l12 12-6 4V2l6 4L6 18',
 airdrop:'M9 21l3-5 3 5Z M8 15a5 5 0 1 1 8 0 M6 17a8 8 0 1 1 12 0 M4 19a11 11 0 1 1 16 0 M12 11v.1',
 panes:'M9 5h12v14H9zM3 5h2v2H3zM3 11h2v2H3zM3 17h2v2H3z',
 pause:'M9 5v14M15 5v14',
 headphones:'M3 14v-2a9 9 0 0 1 18 0v2M3 14h4v7H5q-2 0-2-2ZM21 14h-4v7h2q2 0 2-2Z',
 bible:'M12 6Q6 2 2 4v15q6-2 10 1 5-3 10-1V4q-5-2-10 2v14M6 10h3M7.5 8v6',
 calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 4h1m5 0h1m-7 3h1',
 calc:'M5 2h14v20H5zM8 6h8M9 11h1m4 0h1m-6 4h1m4 0h1m-6 3h1m4 0h1',
 lock:'M5 10h14v11H5zM8 9V6a4 4 0 0 1 8 0v3M12 14v3',
 pen:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
 search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 controls:'M6 3h12a4 4 0 0 1 0 8H6a4 4 0 1 1 0-8M6 7h.1M6 14h12a4 4 0 0 1 0 8H6a4 4 0 1 1 0-8M18 18h.1',
 note:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M8 7h8M8 12h8M8 17h4',
 terminal:'M5 6l6 6-6 6M13 18h7',play:'M6 3l14 9L6 21Z',files:'M8 3h9l4 4v10H8zM4 7H3v14h13v-1',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M6 6l12 12M6 18L18 6',out:'M6 18L18 6M6 6h12v12',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 sun:'M12 8a4 4 0 1 0 .1 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
 moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
 plus:'M5 12h14M12 5v14',pointer:'M5 3l15 9-7 1-4 7zM13 14l6 7',wifi:'M2 8q10-9 20 0M5 12q7-7 14 0M8 16q4-4 8 0M12 19v.3',battery:'M2 7h18v10H2zM22 11v2M5 10h12v4H5z',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 code:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',mail:'M3 5h18v14H3zM3 6l9 7 9-7',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',erase:'M11 20H8l-6-6L14 2l8 8-10 10H9m-3-10 9 8M12 20h10',save:'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',undo:'M3 5v6h6M3 11a9 9 0 1 1 3 8',
 laptop:'M4 4h16v13H4zM2 20h20',journal:'M5 3h15v18H5zM9 3v18M13 7h4',sketch:'M3 21l1-5L17 3l4 4-13 13zM14 6l4 4',phone:'M6 2h12v20H6zM10 19h4',
 timer:'M12 3a9 9 0 1 0 .1 0M12 6v6l4 2',coffee:'M3 8h14v5a7 7 0 0 1-14 0zM17 9h2a3 3 0 0 1 0 6h-2M6 3v2M10 2v3M14 3v2',
 gallery:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8a1 1 0 1 0 .1 0',
 arcade:'M8 6h8q4 0 5 5l1 6q0 5-5 0l-2-2H9l-2 2q-5 5-5 0l1-6q1-5 5-5ZM6 11h4M8 9v4M15 12h.2M18 10h.2',
 folder:'M2 6V4h8l2 3h10v13H2zM2 10h20',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
 plant:'M4 20L16 8M7 17C-4 3 16 6 21 2c-3 7 1 19-14 15Z'
}
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'}
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
function read(key,alt=''){try{return localStorage.getItem('daydesk.'+key)??alt}catch{return alt}}
function save(key,val){try{localStorage.setItem('daydesk.'+key,val);return true}catch{return false}}
function connect(){
 $$('[data-link]').forEach(el=>{el.href=links[el.dataset.link];if(el.dataset.link!=='mail'){el.target='_blank';el.rel='noopener'}})
}
connect()
const ink=$('#ink'),brush=ink.getContext('2d'),swatches=['#212326','#ee502a','#1363bb','#29804f','#edac1f','#9553c6']
let color=swatches[0],erasing=false,pen=null,historyStack=[],lastPoint,sketched=false
const doodle=paint(1200,1500,g=>{
 g.translate(567,761);g.rotate(-.129);g.textAlign='center';g.fillStyle=g.strokeStyle='#245582'
 g.font='italic 140px "Bradley Hand","Segoe Print",cursive';g.fillText('Draw here',0,0)
 g.lineCap='round';g.lineWidth=8
 g.beginPath();g.moveTo(-311,58);g.quadraticCurveTo(-115,13,298,49);g.stroke()
 g.beginPath();g.moveTo(145,125);g.bezierCurveTo(505,157,57,508,136,238);g.quadraticCurveTo(242,137,350,449);g.lineTo(357,357);g.moveTo(350,449);g.lineTo(274,404);g.stroke()
 for(let i=0;i<3;i++){g.beginPath();g.moveTo(-270-i*63,-152+i*37);g.lineTo(-320-i*85,-234+i*70);g.stroke()}
})
function hasInk(pixels){
 return new Uint32Array(pixels.data.buffer).some(value=>value!==0)
}
function updateInk(){if(steamInk)steamInk.needsUpdate=true}
function introPaper(){
 brush.globalCompositeOperation='source-over'
 brush.clearRect(0,0,1200,1500)
 if(!sketched)brush.drawImage(doodle,0,0)
 updateInk()
}
function restoreInk(){
 introPaper()
 const src=read('sketch')
 if(src){const img=new Image();img.onload=()=>{if(!sketched&&!pen){brush.clearRect(0,0,1200,1500);brush.drawImage(img,0,0)
  sketched=hasInk(brush.getImageData(0,0,1200,1500))
  if(!sketched&&!document.body.classList.contains('inside'))introPaper()
  updateInk()}};img.src=src}
}
function remember(){
 historyStack.push(brush.getImageData(0,0,1200,1500));if(historyStack.length>9)historyStack.shift()
}
function persist(hasDrawing=true){
 sketched=hasDrawing
 updateInk()
 if(!save('sketch',sketched?ink.toDataURL():''))notify('Storage full. Use the download button to keep your drawing.')
}
function pickColor(c){
 erasing=!c;if(c)color=c
 $$('#swatches button').forEach((b,i)=>b.setAttribute('aria-pressed',String(swatches[i]===c)))
 $('#erase').setAttribute('aria-pressed',erasing)
}
swatches.forEach((c,i)=>{
 const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',['Ink','Red','Blue','Green','Gold','Violet'][i]);b.onclick=()=>pickColor(c);$('#swatches').append(b)
})
pickColor(color);restoreInk()
$('#erase').onclick=()=>pickColor(erasing?color:null)
$('#clear').onclick=()=>{remember();brush.clearRect(0,0,1200,1500);persist(false)}
$('#undo').onclick=()=>{
 const previous=historyStack.pop()
 if(!previous)return
 brush.putImageData(previous,0,0)
 persist(hasInk(previous))
}
$('#download').onclick=()=>{
 const page=paint(1200,1500,g=>{g.fillStyle='#fffdf8';g.fillRect(0,0,1200,1500);g.drawImage(ink,0,0)})
 const a=document.createElement('a');a.download='Daydesk-sketch.png';a.href=page.toDataURL();a.click()
}
function stroke(e){
 if(e.pointerId!==pen)return
 const rect=ink.getBoundingClientRect(),x=(e.clientX-rect.left)*1200/rect.width,y=(e.clientY-rect.top)*1500/rect.height
 brush.lineCap=brush.lineJoin='round';brush.lineWidth=+$('#weight').value*(erasing?5:1)*(e.pointerType==='pen'?.42+e.pressure*1.38:1)
 brush.globalCompositeOperation=erasing?'destination-out':'source-over';brush.strokeStyle=color
 brush.beginPath();brush.moveTo(...(lastPoint||[x-.01,y]));brush.lineTo(x,y);brush.stroke();lastPoint=[x,y]
}
ink.onpointerdown=e=>{if(pen!==null)return;ink.setPointerCapture(e.pointerId);pen=e.pointerId;lastPoint=null;remember();stroke(e)}
ink.onpointermove=stroke
ink.onlostpointercapture=e=>{if(e.pointerId===pen){pen=null;persist(!erasing||hasInk(brush.getImageData(0,0,1200,1500)))}}
let wallpaper=Number(read('background',0))
const captions=['Last ferry','Alpine air','Midnight lines','Coast road','Red valley']
function picture(el,i){
 el.style.backgroundImage='url('+(i?'prints':'wall')+'.jpg)'
 el.style.backgroundSize=i?'202% 202%':'cover'
 el.style.backgroundPosition=i?[(i-1)%2?'100%':'0%',i>2?'100%':'0%'].join(' '):'center'
}
picture($('#desktop'),wallpaper)
let remaining=1500,duration=1500,running=0,showTimer=false
const hhmm=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const nowDate=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Belgrade',weekday:'short',month:'short',day:'numeric'})
const today=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',weekday:'long',month:'long',day:'numeric'})
const pad=n=>String(n).padStart(2,'0')
function tick(){
 const date=new Date(),now=hhmm.format(date)
 $$('time').forEach(t=>{if(t.textContent!==now)t.textContent=now})
 $('#date').textContent=today.format(date)
 $('#weekday').textContent=nowDate.format(date).replace(',','')
 if(running){
  remaining=Math.max(0,Math.ceil((running-Date.now())/1000))
  if(remaining===0){running=0;noticeEnd();$('#start').textContent='Start'}
  const focus=$('#hubFocus')
  if(focus){focus.setAttribute('aria-pressed',!!running);focus.querySelector('small').textContent=running?pad(Math.floor(remaining/60))+':'+pad(remaining%60):''}
 }
 const parts=showTimer?[pad(Math.floor(remaining/60)),pad(remaining%60)]:now.split(':')
 $$('#clockface span').forEach((el,i)=>{
  if(el.firstChild.nodeValue===parts[i])return
  const old=el.firstChild.nodeValue
  el.textContent=parts[i]
  if(reduced.matches||document.hidden||!document.body.classList.contains('loaded')||el.closest('.surface').style.visibility==='hidden')return
  const flap=document.createElement('i')
  flap.setAttribute('aria-hidden','true');flap.dataset.before=old;flap.dataset.after=parts[i]
  el.append(flap)
  setTimeout(()=>flap.remove(),510)
 })
}
function setTimer(seconds){
 running=0;remaining=duration=seconds;showTimer=true;$('#start').textContent='Start'
 $('#focus').classList.toggle('selected',duration===1500);$('#break').classList.toggle('selected',duration===300);tick()
}
$('#focus').onclick=()=>setTimer(1500);$('#break').onclick=()=>setTimer(300)
$('#reset').onclick=()=>setTimer(duration)
$('#start').onclick=()=>{
 if(!remaining)remaining=duration
 running=running?0:Date.now()+remaining*1000;$('#start').textContent=running?'Pause':'Resume';tick()
}
setInterval(tick,500);tick()

let game=null
function stopGame(){game?.destroy();game=null}
window.addEventListener('blur',()=>game?.pause())
document.addEventListener('visibilitychange',()=>{if(document.hidden)game?.pause()})
