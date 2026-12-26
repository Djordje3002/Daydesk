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
$('#copy').onclick=async()=>{
 const mail=links.mail.slice(7)
 try{await navigator.clipboard.writeText(mail);notify('Email copied')}
 catch{$('#copy').textContent=mail}
}
const spreads=[
 [['01 / Profile','Hi, I’m Djordje.','I’m a developer in Serbia. I build AI tools, web experiences and native iOS apps.','I like interfaces that tell you something about the system underneath. Take this desk. Each object is a shortcut to something I make or use.'],
 ['02 / Interests','What I build','AI engineering|Retrieval, agents, model evaluation','Full stack|Interactive 3D and background jobs','iOS|SwiftUI and on-device inference']],
 [['03 / Field test','Can a model fill a gap?','For TerrainLab, I took elevation maps, cut out regions and trained a network to reconstruct the missing ground.','The fun part was putting the predictions back into a 3D landscape. A ridge in the wrong place is hard to miss.'],
 ['04 / Results','TerrainLab','20 held-out tiles · mean error','18.87 m|Interpolation baseline','16.47 m|Neural reconstruction']],
 [['05 / On process','Make it tangible.','When I designed Cove, changing the pool length had to feel like moving a wall. I kept the camera still and let the water follow the new outline.','Small details matter. An overhead view lets you see what an extra half metre buys you.'],
 ['06 / Desk map','Things to try','Laptop|Open Projects or play Slipstream.','Paper|Leave a sketch on this device.','Prints|Pick a new desktop background.','Phone|Say hello or find my code.']]
]
let spread=0,turning=false
function pageHTML(i,side){
 const [num,title,...lines]=spreads[i][side]
 return '<article class="page"><small>'+num+'</small><h2>'+title+'</h2>'+lines.map(line=>line.includes('|')?'<p><strong>'+line.split('|')[0]+'</strong>'+line.split('|')[1]+'</p>':'<p>'+line+'</p>').join('')+(side===0?'<div class="signature">Djordje K.</div>':'<div class="folio">✳</div>')+'</article>'
}
function pages(step=0){
 if(turning||spread+step<0||spread+step>=spreads.length)return
 const old=spread;spread+=step
 const host=$('#spread');host.scrollTop=0
 host.innerHTML=pageHTML(spread,0)+pageHTML(spread,1)
 $('#pagenum').textContent=(spread+1)+' / '+spreads.length
 $('#prevpage').disabled=!spread;$('#nextpage').disabled=spread===spreads.length-1
 if(!step||reduced.matches||touchMode)return
 sound(280);turning=true
 const leaf=document.createElement('div')
 leaf.className='turn '+(step>0?'forward':'reverse')
 leaf.innerHTML=pageHTML(old,step>0?1:0)+pageHTML(spread,step>0?0:1)
 host.append(leaf)
 const flip=leaf.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(-step*180)+'deg)'}],{duration:630,easing:'cubic-bezier(.5,0,.18,1)'})
 flip.onfinish=()=>{leaf.remove();turning=false}
}
$('#prevpage').onclick=()=>pages(-1);$('#nextpage').onclick=()=>pages(1);pages()
let fingerX
$('#spread').onpointerdown=e=>fingerX=e.clientX
$('#spread').onpointerup=e=>{
 if(fingerX==null)return
 const dx=e.clientX-fingerX;fingerX=null
 if(Math.abs(dx)>36)pages(dx<0?1:-1)
}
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
let wallpaper=Number(read('background',0)),printNo=(wallpaper+1)%5
const captions=['Last ferry','Alpine air','Midnight lines','Coast road','Red valley']
function picture(el,i){
 el.style.backgroundImage='url('+(i?'prints':'wall')+'.jpg)'
 el.style.backgroundSize=i?'202% 202%':'cover'
 el.style.backgroundPosition=i?[(i-1)%2?'100%':'0%',i>2?'100%':'0%'].join(' '):'center'
}
function showPrint(step){
 printNo=(printNo+step+5)%5;picture($('#art'),printNo);$('#caption').textContent=captions[printNo]
 if(step&&!reduced.matches)$('#print').animate([{transform:'rotate(-5deg) scale(.94)'},{transform:'rotate(-1deg)'}],{duration:360})
}
picture($('#desktop'),wallpaper);showPrint(0)
$('#nextart').onclick=()=>showPrint(1);$('#prevart').onclick=()=>showPrint(-1)
$('#apply').onclick=()=>{wallpaper=printNo;save('background',wallpaper);picture($('#desktop'),wallpaper);notify('Wallpaper updated');home()}
let remaining=1500,duration=1500,running=0,showTimer=false
const hhmm=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const today=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',weekday:'long',month:'long',day:'numeric'})
const pad=n=>String(n).padStart(2,'0')
function tick(){
 const date=new Date(),now=hhmm.format(date)
 $$('time').forEach(t=>{if(t.textContent!==now)t.textContent=now})
 $('#date').textContent=today.format(date)
 if(running){
  remaining=Math.max(0,Math.ceil((running-Date.now())/1000))
  if(remaining===0){running=0;noticeEnd();$('#start').textContent='Start'}
 }
 const parts=showTimer?[pad(Math.floor(remaining/60)),pad(remaining%60)]:now.split(':')
 $$('#clockface span').forEach((el,i)=>{if(el.textContent!==parts[i])el.textContent=parts[i]})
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

// Slipstream — an original two-control arcade game on the laptop.
let game=null,raf=0
function stopGame(){cancelAnimationFrame(raf);game=null}
function race(){
 const cv=$('#race'),g=cv.getContext('2d'),btn=$('#launch')
 let x=0,distance=0,items=[],score=0,spawn=0,stage='start',direction=0,prev=0,best=+read('best','0')
 const horizon=211
 const sky=paint(960,540,c=>{
  const grad=c.createLinearGradient(0,0,0,255)
  ;['#130e38','#643178','#ea4c68','#ffa448'].forEach((s,i)=>grad.addColorStop(i/3,s))
  c.fillStyle=grad;c.fillRect(0,0,960,540)
  for(let i=0;i<90;i++){c.fillStyle='#fff9';c.fillRect(random()*960,random()*150,2,2)}
  c.fillStyle='#ffdb87';c.beginPath();c.arc(480,152,97,0,2*PI);c.fill()
  c.fillStyle='#e1556d'
  for(let i=0;i<8;i++)c.fillRect(366,116+i*13,227,2+i*.54)
  for(let i=0;i<3;i++){
   c.fillStyle=['#762759','#4c2259','#221841'][i];c.beginPath();c.moveTo(0,212)
   for(let j=0;j<=960;j+=30)c.lineTo(j,210-Math.abs(j-480)*(.28-.056*i)*(random()*.6+.55))
   c.lineTo(960,212);c.fill()
  }
  c.fillStyle='#211635';c.fillRect(0,211,960,329)
 })
 const bend=v=>Math.sin(distance*.47+v)*86*(1-v)
 function polygon(points,color){
  g.fillStyle=color;g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()
 }
 function track(n,y){return [480+bend(y)+n*(26+397*y),horizon+329*y]}
 function draw(){
  g.drawImage(sky,0,0)
  for(let i=0;i<75;i++){
   const a=i/75,b=(i+1)/75,k=Math.floor(Math.sqrt(a)*30-distance*19)
   g.fillStyle='#51305e';if(k%3===0)g.fillRect(0,horizon+329*a,960,1)
   for(const [l,r,col] of [[-1,1,k%2?'#2e2448':'#30274a'],[-1.055,-1,k%2?'#fe6a79':'#fff3ca'],[1,1.055,k%2?'#fe6a79':'#fff3ca'],[-.34,-.321,k%4?'#fff7ca85':''],[.32,.34,k%4?'#fff7ca85':'']]){
    if(col)polygon([track(l,a),track(r,a),track(r,b),track(l,b)],col)
   }
  }
  for(const o of [...items].reverse()){
   const d=o.z**2,[X,Y]=track(o.lane,d),s=.14+d
   g.save();g.translate(X,Y);g.scale(s,s)
   if(o.bonus){
    g.shadowColor='#4efbdd';g.shadowBlur=24
    polygon([[0,-90],[27,-60],[0,-25],[-27,-60]],'#6affea')
    polygon([[0,-78],[13,-60],[0,-39],[-13,-60]],'#139790')
   }else{
    g.fillStyle='#0f0e27';g.fillRect(-54,-26,108,26)
    g.fillStyle='#ff593d';g.fillRect(-65,-67,130,48)
    for(let i=-61;i<56;i+=42)polygon([[i,-23],[i+18,-63],[i+37,-63],[i+19,-23]],'#ffeaba')
   }
   g.restore()
  }
  const cx=480+x*335
  g.save();g.translate(cx,478);g.rotate(.043*direction)
  g.fillStyle='#110a23';g.fillRect(-69,-21,138,24)
  polygon([[-74,-7],[-71,-41],[-48,-68],[48,-68],[71,-41],[74,-7]],'#ff602c')
  polygon([[-52,-44],[-39,-63],[39,-63],[52,-44]],'#35204c')
  g.fillStyle='#fa325f';g.fillRect(-75,-36,150,18);g.fillStyle='#fff4ae'
  g.fillRect(-68,-33,43,10);g.fillRect(25,-33,43,10);g.fillStyle='#24162f';g.fillRect(-18,-26,36,14)
  g.restore()
  g.font='bold 24px monospace';g.fillStyle='#fff';g.textAlign='left';g.fillText('PTS '+String(score).padStart(4,0),24,38)
  g.textAlign='right';g.fillText('BEST '+Math.max(best,score),936,38)
 }
 function prompt(title,label){
  stage=title;direction=0;btn.hidden=false;btn.innerHTML='<b>'+title+'</b><span>Steer with ← → or hold either side.<br>Collect diamonds. Dodge barriers.</span><strong>'+label+' &nbsp;▶</strong>'
 }
 function loop(ts){
  if(!game)return
  const dt=Math.min(.055,(ts-prev)/1000);prev=ts
  if(stage==='run'){
   x=Math.max(-.89,Math.min(.89,x+direction*dt*1.97))
   const speed=.42+Math.min(.46,distance/85)
   distance+=dt*speed;spawn-=dt*speed
   if(spawn<=0){items.push({z:0,lane:(Math.floor(Math.random()*3)-1)*.67,bonus:Math.random()<.4});spawn=.39}
   for(const o of items){
    o.z+=dt*speed
    if(o.z>=.869&&!o.done){
     o.done=true
     if(Math.abs(o.lane-x)<.316){
      if(o.bonus){score+=10;o.gone=true;sound(880)}
      else{best=Math.max(best,score);save('best',best);sound(112);prompt('Run over · '+score,'Try again');break}
     }else if(!o.bonus)score+=2
    }
   }
   items=items.filter(o=>o.z<1.14&&!o.gone)
  }
  draw()
  if(stage==='run')raf=requestAnimationFrame(loop)
 }
 function launch(){
  if(stage==='run'){prompt('Paused','Resume');cancelAnimationFrame(raf);return}
  if(stage!=='Paused'){items=[];score=0;distance=0;spawn=.17;x=0}
  stage='run';btn.hidden=true;prev=performance.now();raf=requestAnimationFrame(loop)
 }
 game={steer:n=>direction=n,toggle:launch,pause:()=>{if(stage==='run')launch()}}
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);cv.onpointermove(e)}
 cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))direction=e.clientX<cv.getBoundingClientRect().left+cv.getBoundingClientRect().width/2?-1:1}
 cv.onlostpointercapture=()=>direction=0
 btn.onclick=launch
 $('#pause').onclick=launch
 prompt('Slipstream','Play');draw()
}
window.addEventListener('blur',()=>game?.pause())
const apps=[['work','Projects','folder'],['game','Arcade','arcade'],['terminal','Terminal','code'],['prints','Prints','gallery'],['mail','Contact','mail']]
const win=$('#window'),app=$('#app')
$('#dock').innerHTML=apps.map(([id,name,svg])=>'<button data-app="'+id+'" aria-label="'+name+'"><span>'+icon(svg)+'</span>'+name+'</button>').join('')
function quit(){stopGame();win.hidden=true;app.innerHTML='';win.className='';app.className=''}
function openApp(id){
 quit()
 if(id==='prints'||id==='mail'){visit(id==='prints'?'gallery':'phone');return}
 sound(470)
 $('#apptitle').textContent=apps.find(a=>a[0]===id)[1];win.hidden=false;app.className=id
 if(id==='work'){
  app.innerHTML='<div class="projects">'+projects.map(([name,cat,body,repo,demo,style])=>'<article><div class="thumb '+style+'">'+icon(({pool:'sun',terrain:'plant',aether:'grid',sleep:'moon',jet:'out',case:'folder'})[style])+'</div><small>'+cat+'</small><h3>'+name+'</h3><p>'+body+'</p><footer>'+(demo?'<a href="https://djordje3002.github.io/'+demo+'" target="_blank" rel="noopener">Live demo '+icon('out')+'</a>':'')+'<a href="'+links.github+'/'+repo+'" target="_blank" rel="noopener">Code '+icon('out')+'</a></footer></article>').join('')+'</div>'
 }else if(id==='terminal'){
  app.innerHTML='<div id="log"></div><form id="cli"><label for="cmd">dk ~ %</label><input autocomplete="off" autocapitalize="off" spellcheck="false" id="cmd" placeholder="help"></form>'
  const print=s=>{const line=document.createElement('div');line.textContent=s;$('#log').append(line);app.scrollTop=app.scrollHeight}
  const help='Commands   whoami   projects   play   time   contact   clear'
  print('Daydesk OS  /  local terminal');print(help)
  $('#cli').onsubmit=e=>{
   e.preventDefault()
   const line=$('#cmd').value.trim().toLowerCase();$('#cmd').value='';print('dk ~ % '+line)
   if(line==='clear')$('#log').textContent=''
   else if(line==='play')openApp('game')
   else if(line==='projects')openApp('work')
   else print(({whoami:'Djordje Kartaljevic — AI engineering, full stack & iOS.',time:hhmm.format(new Date())+' Belgrade',contact:links.mail.slice(7),help})[line]||help)
  }
  $('#cmd').focus({preventScroll:true})
 }else{
  win.className='expanded';app.innerHTML='<canvas id="race" width="960" height="540"></canvas><button id="launch"></button><button id="pause" aria-label="Pause or resume">Ⅱ</button>';race()
 }
}
$('#quit').onclick=quit;$('#expand').onclick=()=>win.classList.toggle('expanded')
$$('[data-app]').forEach(b=>b.onclick=()=>openApp(b.dataset.app))

