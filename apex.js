// Apex GP — closed course, measured in metres. Forward is local -Z.
function makeArena(cv,course,gpu){
 const city=course.city,daylight=city.key==='monaco'
 const world=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.09,800)
 const day=new T.HemisphereLight(daylight?0xfff6ea:0xd4d9ff,0xa2b8d2,1.75)
 const sunLight=new T.DirectionalLight(daylight?0xfff3e3:0xffddfa,daylight?2.6:1.9)
 sunLight.position.set(-3,7,-4)
 world.add(day,sunLight)
 // Static course and grandstands share one vertex-colour buffer.
 const pts=[],rgb=[],hues=new Map()
 function quad(a,b,c,d,tint){
  if(!hues.has(tint))hues.set(tint,new T.Color(tint))
  const col=hues.get(tint)
  for(const v of [a,b,c,c,d,a]){pts.push(...v);rgb.push(col.r,col.g,col.b)}
 }
 const {sample,n,length}=course,step=length/n
 function point(d,x,y){
  const p=sample(d,x);return [p.x,y,p.z]
 }
 function strip(d,h,x1,x2,y1,y2,color){
  quad(point(d,x1,y1),point(d,x2,y2),point(d+h,x2,y2),point(d+h,x1,y1),color)
 }
 const snow=0xfff9e9,red=0xe44028,navy=0x122737
 quad([-500,-.3,-600],[700,-.3,-600],[700,-.3,600],[-500,-.3,600],daylight?0x499eb8:0x282539)
 for(let i=0;i<n;i++){
  const d=i*step
  strip(d,step,-7,7,0,0,daylight?(i%4===0?0x56585d:0x585a60):(i%4===0?0x32323f:0x343541))
  for(const side of [-1,1]){
   const band=(a,b,y,y2,tint)=>strip(d,step,a*side,b*side,y,y2,tint)
   band(2.1,2.68,.006,.006,daylight?0x4e5156:0x2e2e3a);band(4,4.48,.005,.005,daylight?0x4e5156:0x2e2e3a)
   band(6.77,7.03,.015,.015,snow)
   band(7,7.85,0,.082,i%4<2?red:snow)
   band(7.85,11.2,.02,.02,city.kerb);band(9.25,9.48,.03,.03,0xafd6c6)
   band(11,11,0,1.19,Math.floor(i/9)%2?navy:0xe3dfd7)
   band(11,11,1.19,1.36,daylight?red:city.hue);band(11,11.35,1.36,1.36,0xb0b4b9)
   if(i%4===0)strip(d,.12,side*11.21,side*11.21,1.34,3.68,0x3b434e)
   for(const y of [1.85,2.75,3.6])band(11.22,11.22,y,y+.055,0x454d55)
   if(i%8===0)strip(d,4,side*6,side*6.14,.018,.018,0xe6dfda)
   if((d<191||d>length-64)&&side===-1){
    band(13,25,1,9,0x50565e)
    band(25,25,0,10,0x222b3a)
    band(13,25,10.5,11,0x323c47);band(13,13,10,10.5,0xded6c5)
    if(i%6===0)strip(d,.27,-14,-14,0,10.5,0x1a293e)
    for(let j=0;j<9;j++){
     const x=14+j*1.12,y=1.74+j*.755
     for(let k=0;k<4;k++)strip(d+k*.5,.4,-x,-x,y,y+random()*.88+.18,[red,0xffb82d,navy,0x2f7ace,snow,0x2a342d][Math.floor(random()*6)])
    }
   }else if(d<184&&side===1){
    band(14,14,.2,7.9,0x77828b)
    band(14,14,8,8.4,0x16202e)
    band(14,14,8.4,9.3,snow)
    strip(d,step-.15,13.91,13.91,4.32,7.56,0x21404e)
    strip(d,step-.26,13.95,13.95,.11,3.9,0x222830)
    band(13,14,7.91,7.91,0x29364c)
   }else if(daylight&&i%6===0&&course.points[i].x<245){
    const h=3+random()*9,x=side*(16+random()*5)
    for(let k=0;k<3;k++)strip(d+k*.21,.84,x,x,0,h*(1-Math.abs(1-k)*.15),k===0?0x233f3d:0x476559)
   }
  }
 }
 for(let i=-14;i<14;i++)for(let j=0;j<3;j++)strip(54+j*.5,.5,i*.5,(i+1)*.5,.025,.025,(i+j)%2?snow:navy)
 for(let i=0;i<10;i++){
  const x=i%2?2.8:-2.8,d=40-i*10
  strip(d,.12,x-1.3,x+1.3,.015,.015,snow)
  for(const s of [-1,1])strip(d-1.4,1.4,x+1.3*s,x+1.3*s+.1,.014,.014,snow)
 }
 cityScene(course,quad,strip)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 mesh(world,geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0,false)
 const banner=deco(paint(1024,130,g=>{
  g.fillStyle='#111d2a';g.fillRect(0,0,1024,130)
  g.fillStyle='#'+city.hue.toString(16).padStart(6,'0');g.fillRect(0,117,1024,13)
  g.font='italic 900 78px Arial';g.fillStyle='white';g.fillText('APEX',180,86);g.fillStyle='#ff5930';g.fillText('GP',409,86)
  g.font='bold 28px monospace';g.fillStyle='white';g.fillText(city.name.toUpperCase().split('').join(' ')+'   /   26',531,74)
 }),false)
 const steel=mat(0x273442)
 for(const d of [54,length*.35,length*.67]){
  const v=sample(d),g=group(world,v.x,0,v.z);g.rotation.y=v.angle
  for(const x of [-10.5,10.5])box(g,.29,7,.41,0,steel,x,3.5,0)
  box(g,22,2.73,.6,0,steel,0,6.86,0);face(g,22,2.72,banner,0,6.86,.31,0)
 }
 function formula(color){
  const car=group(world),body=mat(color,.32,.32),carbon=mat(0x14171b,.48),tire=mat(0x111216,.81),alloy=mat(0x717579,.35,.35),highlight=mat(0xffecce,.4)
  const add=(x,y,z,w,h,l,m,r=0)=>box(car,w,h,l,r,m,x,y,z)
  add(0,.15,0,1.61,.105,3.7,carbon,.04)
  add(0,.39,-.11,.61,.46,3.55,body,.18)
  add(0,.27,-2.03,.32,.23,1.27,body,.095)
  add(0,.42,-1.86,.102,.03,.84,highlight)
  add(0,.17,-2.38,1.96,.065,.51,carbon,.022)
  add(0,.23,-2.27,1.95,.052,.32,body,.022)
  for(const s of [-1,1]){
   add(s*.95,.26,-2.38,.04,.23,.54,body)
   add(s*.51,.345,.18,.52,.39,1.68,body,.13)
   add(s*.55,.507,.21,.38,.055,1.37,carbon)
   add(s*.7,.36,.18,.067,.088,1.57,highlight)
   add(s*.44,.795,-.72,.25,.12,.149,body,.044)
   for(const z of [-1.54,1.58]){
    const x=s*.834
    const wheel=cylinder(car,.374,z>0?.46:.361,tire,x,.377,z,.374,24);wheel.rotation.z=PI/2
    const hub=cylinder(car,.243,.035,alloy,x+s*(z>0?.229:.181),.377,z,.243,24);hub.rotation.z=PI/2
    const rim=cylinder(car,.214,.04,carbon,x+s*(z>0?.236:.193),.377,z,.214,24);rim.rotation.z=PI/2
    add(s*.52,.365,z,.76,.078,.12,carbon)
    for(const k of [-1,1])add(s*.55,.309,z+k*.187,.69,.047,.079,carbon).rotation.y=s*k*.51
   }
   add(s*.51,.84,2.13,.055,.49,.49,body,.02)
   add(s*.236,.61,2,.063,.71,.098,carbon)
   add(s*.37,.24,2.12,.05,.31,.44,carbon)
  }
  add(0,.46,1.04,.65,.65,1.59,body,.19)
  add(0,.847,.69,.392,.54,1.22,body,.14)
  add(0,1.04,.184,.268,.208,.265,carbon,.035)
  add(0,.948,1.07,.051,.269,1.01,body)
  ellipsoid(car,.344,.19,.55,carbon,0,.64,-.29)
  ellipsoid(car,.213,.231,.223,mat(0xffbf24),0,.862,-.278)
  ellipsoid(car,.218,.084,.221,carbon,0,.89,-.321)
  pipe(car,[[-.31,.75,.07],[-.34,.958,-.41],[0,.954,-.8],[.34,.958,-.41],[.31,.75,.07]],.031,carbon)
  add(0,.796,-.78,.047,.28,.054,carbon)
  add(0,1.02,2.15,1.058,.087,.372,body,.038)
  add(0,.81,2.04,1.044,.092,.32,carbon,.028)
  add(0,.25,2.19,.157,.19,.09,new T.MeshBasicMaterial({color:0xff1d00}))
  const mark=deco(paint(384,60,g=>{g.fillStyle='#191b21';g.fillRect(0,0,384,60);g.font='italic 900 52px Arial';g.fillStyle='white';g.textAlign='center';g.fillText('A P E X',192,49)}),false)
  face(car,.992,.158,mark,0,.98,2.342,0)
  const shadow=shade(car,0,0,3.63,7.6,.98,.041);shadow.material.color.set(0x070814)
  merge(car);return car
 }
 const cars=[0xf03915,0x00868a,0x5468da,0xe48b1a,0xf3eee1].map(formula)
 const look=V()
 function render(racers,view,speed,wobble){
  const w=cv.clientWidth||900,h=cv.clientHeight||500
  const px=Math.min(1.8,devicePixelRatio,Math.sqrt(1400000/w/h))
  if(cv.width!==Math.floor(w*px)||cv.height!==Math.floor(h*px))gpu.setSize(Math.floor(w*px),Math.floor(h*px),false)
  cam.aspect=w/h
  for(let i=0;i<cars.length;i++){
   const car=cars[i],r=racers[i],v=sample(r.d,r.lane)
   car.position.set(v.x,0,v.z);car.rotation.y=v.angle-(r.yaw||0)*.73
  }
  const driver=racers[0],v=sample(driver.d,driver.lane),ahead=sample(driver.d+11,driver.lane*.86)
  const narrow=w/h<1,back=view?3.77:narrow?8.5:6.98
  cam.position.set(v.x-v.dx*back,(view?1.72:2.85)+wobble,v.z-v.dz*back)
  look.set(ahead.x+v.dz*(driver.yaw||0)*-2,.51,ahead.z+v.dx*(driver.yaw||0)*2)
  cam.fov=(view?61:52)+(narrow?18:0)+speed*.094
  cam.updateProjectionMatrix();cam.lookAt(look)
  gpu.render(world,cam)
 }
 function dispose(){
  const used=new Set()
  world.traverse(o=>{
   if(!o.isMesh)return
   used.add(o.geometry);used.add(o.material)
   if(o.material.map&&o.material.map!==smudge)used.add(o.material.map)
  })
  used.forEach(o=>o.dispose())
 }
 return {render,dispose}
}
function gameApp(panel){
 panel.innerHTML='<div class="skyTrack"></div><canvas id="race"></canvas><div class="raceHUD"><div><small>POSITION</small><b id="place"></b></div><div><small>LAP</small><b id="lap"></b></div><div><small>TIME</small><b id="splits"></b></div></div><canvas id="trackMap" width="232" height="260"></canvas><div class="readout"><small id="gear"></small><strong id="kmh"></strong> km/h<div id="energy"></div></div><div class="raceNav"><button id="camera" aria-label="Switch camera">'+icon('laptop')+'</button><button id="pause" aria-label="Pause race">Ⅱ</button></div><div id="driving"><button data-key="ArrowLeft" aria-label="Steer left">‹</button><button data-key="ArrowRight" aria-label="Steer right">›</button><button data-key="ArrowDown">Brake</button><button data-key="ArrowUp">Boost</button></div><strong id="countdown"></strong><div id="braking"></div><div class="gridScreen"><div class="raceArt"></div><div><small>DAYDESK RACING &nbsp; / &nbsp; 26</small><h2>Apex GP</h2><div id="circuits" role="group" aria-label="Choose circuit"></div><div id="circuitStats"></div><p></p><button id="launch">Start race</button><button id="restart" hidden>Restart</button><button id="pickCity" hidden>Change circuit</button></div></div>'
 let cv=$('#race'),course,L,gpu,arena,overhead
 const grid=panel.querySelector('.gridScreen'),start=$('#launch')
 const map=$('#trackMap').getContext('2d'),status=$('#countdown'),keys=new Set()
 const tracks=venues.map(createCircuit)
 function loadTrack(){
  arena?.dispose();arena=null
  if(!overhead){
   try{
    gpu??=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'})
    arena=makeArena(cv,course,gpu)
   }catch(e){
    console.warn('Using overhead race view',e)
    gpu?.dispose();gpu=null
    const c=document.createElement('canvas');c.id='race';cv.replaceWith(c);cv=c
    c.width=960;c.height=620;overhead=c.getContext('2d')
    $('#camera').hidden=true
   }
  }
 }
 let stage='grid',view=false,time=0,prev=0,frameId=0,power=1,damage=0,t0=0,bestLap=0,lapEnd=0
 const player={d:0,speed:0,lane:-1.5,lateral:0}
 const racers=[player,...[1,2,3,4].map(i=>({d:i*9,speed:0,lane:i%2?2:-2}))]
 const fmt=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))+'.'+pad(Math.floor((t%1)*100))
 const rank=()=>1+racers.slice(1).filter(r=>r.d>player.d).length
 const lap=()=>Math.min(3,Math.floor(player.d/L)+1)
 const trace=(g,color,width)=>circuitLine(g,course,color,width)
 function minimap(){
  map.clearRect(0,0,232,260)
  map.save();mapTransform(map,course)
  trace(map,'#14213399',21);trace(map,'#f9fafb',9)
  racers.slice().reverse().forEach(r=>{
   const p=course.sample(r.d)
   map.beginPath();map.arc(p.x,p.z,r===player?15:9,0,PI*2);map.fillStyle=r===player?'#ff481e':'#242b40';map.fill()
  });map.restore()
 }
 const chooser=$('#circuits'),stats=$('#circuitStats')
 function choose(c){
  if(stage==='run'||stage==='lights')return
  course=c;L=c.length;stage='grid'
  const city=c.city
  panel.dataset.city=city.key
  save('lastCity',city.key)
  bestLap=Number(read('lap.'+city.key))
  Array.from(chooser.children).forEach((b,i)=>b.setAttribute('aria-pressed',tracks[i]===course))
  stats.textContent=city.label+'  ·  '+city.session+'  ·  '+(L/1000).toFixed(2)+' km'+(bestLap?'  ·  PB '+fmt(bestLap):'')
  show('Apex GP','3 laps  /  5 cars. Auto throttle. Steer with ← → or A / D. Brake with ↓ before tight turns and boost with ↑ on straights.','Start race')
 }
 for(const c of tracks){
  const b=document.createElement('button')
  b.innerHTML='<canvas width="232" height="260"></canvas><strong>'+c.city.name+'</strong><span>'+c.city.level+'</span>'
  const ctx=b.firstChild.getContext('2d')
  mapTransform(ctx,c);circuitLine(ctx,c,'#'+c.city.hue.toString(16).padStart(6,'0'),11)
  b.onclick=()=>choose(c);chooser.append(b)
 }
 function cue(){
  const v=player.speed,advice=course.advice(player.d+9)
  const hint=$('#braking'),urgent=v>advice.speed*1.06
  const bend=advice.turn>0?'↱':'↰'
  const msg=stage!=='run'?'':Math.abs(player.lane)>7.8?'OFF TRACK':urgent?'BRAKE  '+bend:advice.apex<v*.95&&advice.speed<v+14?bend+'  '+Math.round(advice.apex*3.6)+' km/h':''
  if(hint.textContent!==msg)hint.textContent=msg
  hint.classList.toggle('urgent',urgent)
 }
 function draw(){
  if(arena)arena.render(racers,view,player.speed,reduced.matches?0:damage*Math.sin(time*57)*.074)
  else{
   const g=overhead,v=course.sample(player.d,player.lane)
   g.fillStyle='#829575';g.fillRect(0,0,960,620);g.save();g.translate(480,455);g.scale(10,10);g.rotate(v.angle);g.translate(-v.x,-v.z)
   trace(g,'#e15f44',17);trace(g,'white',15);trace(g,'#394051',14)
   for(const r of racers){
    const p=course.sample(r.d,r.lane);g.save();g.translate(p.x,p.z);g.rotate(-p.angle)
    g.fillStyle='#12151c';for(const z of [-1.5,1])g.fillRect(-1,z,2,.9)
    g.fillStyle=r===player?'#ff4533':'#39ccf2';g.fillRect(-.52,-2.5,1.04,4.6);g.fillRect(-1,-2.5,2,.42);g.fillRect(-.86,1.9,1.72,.45);g.restore()
   }
   g.restore()
  }
  cue();minimap();$('#place').textContent=rank()+' / 5';$('#lap').textContent=lap()+' / 3'
  $('#splits').textContent=fmt(time);$('#kmh').textContent=Math.round(player.speed*3.6)
  $('#gear').textContent='G'+Math.max(1,Math.min(8,Math.ceil(player.speed/11)))
  $('#energy').style.transform='scaleX('+power+')'
 }
 function show(title,line,button,allowRestart=false){
  grid.querySelector('h2').textContent=title;grid.querySelector('p').textContent=line
  start.textContent=button;grid.hidden=false;$('#restart').hidden=!allowRestart
  keys.clear();panel.classList.remove('racing')
  chooser.hidden=stage==='pause'
  $('#pickCity').hidden=!allowRestart
  $('#braking').textContent=''
  muteMotor()
 }
 function begin(){
  cancelAnimationFrame(frameId)
  if(loaded!==course){loadTrack();loaded=course}
  racers.forEach((r,i)=>{r.d=9*i;r.lane=i?(i%2?2:-2):-1.5;r.speed=r.lateral=r.scrub=r.yaw=r.wheel=r.slip=0})
  time=0;damage=0;power=1;lapEnd=0;stage='lights'
  $('#kmh').textContent='0';$('#splits').textContent=fmt(0)
  status.textContent='';t0=performance.now()
  resume()
 }
 function resume(){
  grid.hidden=true;panel.classList.add('racing');prev=performance.now();keys.clear()
  frameId=requestAnimationFrame(loop)
 }
 function pause(){
  if(stage!=='run'&&stage!=='lights')return
  cancelAnimationFrame(frameId)
  if(stage==='lights')stage='grid'
  else stage='pause'
  status.textContent=''
  show(stage==='pause'?'Paused':'Apex GP','Lap '+lap()+' of 3   ·   Position '+rank()+' of 5',stage==='pause'?'Resume':'Start race',stage==='pause')
 }
 function toggle(){
  if(stage==='run'||stage==='lights')pause()
  else if(stage==='pause'){stage='run';resume()}
  else begin()
 }
 function step(dt){
  const p=player
  const gas=keys.has('ArrowUp')||keys.has('KeyW'),brake=keys.has('ArrowDown')||keys.has('KeyS')
  const steer=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
  const boost=gas&&!brake&&power>.01
  const lapNo=Math.floor(p.d/L)
  damage=Math.max(0,damage-dt*3)
  if(driveCar(p,course,dt,steer,brake,boost))damage=1
  power=clamp(power+dt*(boost?-.32:gas?0:brake?.17:.082),0,1)
  for(let i=1;i<racers.length;i++){
   const r=racers[i]
   driveOpponent(r,i,course,dt)
   const diff=((r.d-p.d+L*5.5)%L)-L/2
   if(Math.abs(diff)<4.53&&Math.abs(r.lane-p.lane)<2.09){
    const dir=p.lane>r.lane?1:-1
    p.lane=r.lane+dir*2.14;p.lateral=dir*4
    if(diff>0)p.speed=Math.min(p.speed,r.speed*.84)
    damage=.9
   }
  }
  time+=dt
  if(Math.floor(p.d/L)>lapNo){
   const last=time-lapEnd;lapEnd=time
   if(!bestLap||bestLap>last){bestLap=last;save('lap.'+course.city.key,last)}
   sound(720)
   if(p.d>=3*L){
    stage='finish'
    show(rank()===1?'Winner':'Finished P'+rank(),'Race '+fmt(time)+'   ·   Best lap '+fmt(bestLap),'Race again')
   }else notify('Lap '+(lapNo+1)+' · '+fmt(last))
  }
 }
 function loop(now){
  let dt=Math.min(.08,(now-prev)/1000);prev=now
  if(stage==='lights'){
   const counter=Math.ceil((t0+2400-now)/800)
   if(counter<=0){stage='run';sound(740)}
   const label=counter>0?String(counter):'GO'
   if(status.textContent!==label){status.textContent=label;if(counter>0)sound(380)}
  }else if(stage==='run'){
   if(time>.65)status.textContent=''
   while(dt>0&&stage==='run'){const tick=Math.min(dt,1/90);step(tick);dt-=tick}
  }
  motor();draw()
  if(stage==='run'||stage==='lights')frameId=requestAnimationFrame(loop)
 }
 function control(code,down){
  if(down)keys.add(code);else keys.delete(code)
 }
 panel.querySelectorAll('[data-key]').forEach(button=>{
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);control(button.dataset.key,true)}
  button.onlostpointercapture=()=>control(button.dataset.key,false)
 })
 start.onclick=toggle;$('#pause').onclick=pause;$('#restart').onclick=begin
 $('#pickCity').onclick=()=>choose(course)
 $('#camera').onclick=()=>{view=!view}
 let loaded,engine,volume
 function muteMotor(){
  if(!engine)return
  volume.gain.setTargetAtTime(0,audioContext.currentTime,.02)
  engine.stop(audioContext.currentTime+.09);engine=null
 }
 function motor(){
  if(!audioFX||stage!=='run'){muteMotor();return}
  if(!audioContext)return
  if(!engine){
   engine=audioContext.createOscillator();engine.type='triangle'
   volume=audioContext.createGain();volume.gain.value=0
   engine.connect(volume);volume.connect(audioContext.destination);engine.start()
  }
  const v=player.speed,t=audioContext.currentTime
  engine.frequency.setTargetAtTime(60+v*2.05+v%11*8,t,.063)
  volume.gain.setTargetAtTime((.029+v*.00042)*deskVolume,t,.05)
 }
 const observer=new ResizeObserver(()=>{if(panel.clientWidth&&stage==='pause'&&loaded)draw()})
 observer.observe(panel)
 game={control,pause,toggle,destroy(){cancelAnimationFrame(frameId);muteMotor();observer.disconnect();arena?.dispose();gpu?.dispose()}}
 choose(tracks.find(t=>t.city.key===read('lastCity'))||tracks[0])
}
