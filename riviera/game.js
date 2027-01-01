import {createView} from './view.js?v=5';
import {createAudio} from './audio.js?v=5';
import {track,L} from './track.js';
import {race,step,standings,limit,clamp,gap,message} from './race.js?v=5';

const $=id=>document.getElementById(id);
const fmt=s=>Math.floor(s/60)+':'+(Math.floor(1000*s)%60000/1000).toFixed(3).padStart(6,'0');
const fmtGap=s=>(s>0?'+':'')+s.toFixed(2);
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const audio=createAudio(),mouse={x:0,y:0},keys=new Set(),taps=new Map();
let world,r=race(),state='loading',trial=false,cam=0,muted=false,last=0,modeTime=0,lights=0;
let pending=0,priorTime=0,format='gp',drag=null;
const settings={level:1,sensitivity:1,guide:true,steering:'Assisted'};
try{
 const s=JSON.parse(localStorage.getItem('apex-driving')||'{}');
 if([0,1,2].includes(s.level))settings.level=s.level;
 if([.8,1,1.2].includes(s.sensitivity))settings.sensitivity=s.sensitivity;
 settings.guide=s.guide!==false;
 // V5 saved assisted=false even without a choice. Start on the easier setup
 // once, then remember the driver's selected steering mode.
 if(s.steering==='Manual')settings.steering='Manual';
}catch{}
function apply(){
 r.assisted=settings.steering==='Assisted';
 $('steering').value=settings.steering;
 r.guide=settings.guide;r.sensitivity=settings.sensitivity;
 $('guide').setAttribute('aria-pressed',String(r.guide));
 $('guide').textContent='Racing line '+(r.guide?'on':'off');
 $('sensitivity').textContent='Steering '+Math.round(100*r.sensitivity)+'%';
 $('level').selectedIndex=settings.level;
 try{localStorage.setItem('apex-driving',JSON.stringify(settings))}catch{}
}
function choose(mode){
 format=mode;
 for(const id of ['gp','ko'])$(id).setAttribute('aria-pressed',String(id===mode));
 $('eventTitle').textContent=mode==='gp'?'Grand Prix':'Knockout';
 $('eventRule').innerHTML=mode==='gp'?'<strong>2</strong> Laps':'Last driver out';
}
$('steering').onchange=e=>{settings.steering=e.target.value;apply()};
$('level').onchange=e=>{settings.level=e.target.selectedIndex;apply()};
$('gp').onclick=()=>choose('gp');$('ko').onclick=()=>choose('ko');
$('guide').onclick=()=>{settings.guide=!settings.guide;apply();if(state==='race')message(r,$('guide').textContent)};
$('sensitivity').onclick=()=>{settings.sensitivity=settings.sensitivity===1?1.2:settings.sensitivity===1.2?.8:1;apply()};
apply();
let paint=r.p.color,prior='grid',lastTable=0,gridFrame=0,needsFrame=false,auto=false;
const touch=matchMedia('(pointer:coarse),(max-width:740px)');
const palette=[['Scarlet',0xff2613],['Papaya',0xff9700],['Lagoon',0x02e2c0],['Cobalt',0x225bff],['Pearl',0xf7f7fd]];
for(const [name,value] of palette){
 const b=document.createElement('button');
 b.style.setProperty('--paint',hex(value));b.title=name;b.setAttribute('aria-label',name);
 b.setAttribute('aria-pressed',String(value===paint));
 b.onclick=()=>{paint=r.p.color=value;for(const el of $('paints').children)el.setAttribute('aria-pressed',String(b===el))};
 $('paints').append(b);
}
const revs=Array.from({length:15},(_,i)=>{
 const el=document.createElement('i');el.style.setProperty('--bar',i<6?'#c4ff4d':i<11?'#ff4834':'#8777ff');
 $('revs').append(el);return el;
});
const ctx=$('map').getContext('2d'),route=new Path2D();
function dot(s){const p=track(s);return [29+p.x*.465,211+p.z*.425]}
for(let s=0;s<L;s+=6)route.lineTo(...dot(s));
route.closePath();
function map(){
 ctx.clearRect(0,0,430,440);ctx.lineJoin='round';
 ctx.lineWidth=23;ctx.strokeStyle='#0a101abf';ctx.stroke(route);
 ctx.lineWidth=9;ctx.strokeStyle='#f6f8ffdd';ctx.stroke(route);
 ctx.fillStyle='white';ctx.fillRect(11,207,36,8);
 for(const car of r.cars){
   const me=car===r.p;
   ctx.beginPath();ctx.arc(...dot(car.s),me?17:10,0,7);
   ctx.fillStyle=hex(car.color);ctx.fill();ctx.strokeStyle=me?'white':'#030711';ctx.lineWidth=me?6:3;ctx.stroke();
 }
}
function table(){
 if(trial){
   const delta=world.ghost.delta(r.p.s,r.elapsed);
   $('place').textContent='TT';
   $('order').innerHTML=delta===null?'':'<div class="row tt">Best <span>'+fmt(world.ghost.best)+'</span></div><div class="row" style="color:'+(delta<=0?'#cbff42':'#ff765f')+'">Δ '+fmtGap(delta)+'</div>';
   return;
 }
 const order=standings(r),pos=order.indexOf(r.p),index=clamp(pos-1,0,Math.max(0,order.length-3));
 $('place').innerHTML=(pos+1)+'<small>/'+order.length+'</small>';
 $('order').innerHTML=order.slice(index,index+3).map((c,i)=>{
   const gap=c===r.p?'#27':c.finish?'FIN':Math.round(Math.abs(c.s-r.p.s))+' m';
   return '<div class="row '+(c===r.p?'me':'')+'"><strong>'+(i+index+1)+'</strong><i style="background:'+hex(c.color)+'"></i>'+c.name+'<span>'+gap+'</span></div>';
 }).join('');
}
function hud(now){
 if(state==='grid')return;
 const p=r.p;
 if(now-lastTable>90||lastTable===0){table();map();lastTable=now}
 const ko=r.mode==='ko',left=Math.max(0,r.nextCut-r.elapsed),atRisk=ko&&r.position===r.cars.length;
 $('time').textContent=ko?left.toFixed(1)+'s':fmt(r.ended?p.finish:r.elapsed);
 $('lap').textContent=ko?(atRisk?'At risk':'Next cut'):trial?'Time trial':'Lap '+r.lap+' / 2';
 $('lap').classList.toggle('danger',atRisk);
 let nearLeft=false,nearRight=false;
 for(const c of r.cars){
   if(c===p)continue;
   const ds=gap(c,p);
   if(ds> -7.5&&ds<3&&Math.abs(c.x-p.x)>1.4){
     if(c.x<p.x)nearLeft=true;else nearRight=true;
   }
 }
 $('leftCar').hidden=!nearLeft||r.rear;$('rightCar').hidden=!nearRight||r.rear;
 $('gear').textContent=r.gear;$('speed').textContent=Math.round(p.v*3.6);
 $('percent').textContent=Math.round(r.energy*100)+'%';$('energy').style.width=r.energy*100+'%';
 revs.forEach((el,i)=>el.classList.toggle('lit',i<(state==='lights'?6:Math.floor(15*r.rpm))));
 $('flash').style.opacity=r.impact*.56;
 [...$('lights').children].forEach((el,i)=>el.classList.toggle('lit',i<lights));
 $('instructions').textContent=state==='lights'||(state==='race'&&p.v<1)?p.wallSide?'':auto?'Drag to steer':r.assisted?'Hold W  ·  Steering assist on':'Manual steering  ·  Hold W for gas':'';
 $('callout').textContent=state!=='race'?'':r.rear?'Rear view':r.elapsed<1.15?'GO!':ko&&left<=5?(atRisk?'Pass now':'Cut in')+'  '+Math.ceil(left):r.ttl>0?r.notice:r.draft?'Slipstream':r.mode==='ko'&&r.elapsed<4?'Stay out of last':'';
 const bend=limit(p.s+Math.max(14,p.v*.30));
 $('steerMeter').firstElementChild.style.left=(50+48*p.steer)+'%';
 $('steerMeter').classList.toggle('slip',p.slip>.25);
 const warning=p.v>bend+3&&p.v>36;
 $('pulse').textContent=state!=='race'||r.rear?'':p.wallTime>.25?'Steer '+(p.wallSide>0?'left':'right'):warning?'Brake  ·  '+Math.round(bend*3.6)+' km/h':p.boost?'Overtake':'';
 $('pulse').classList.toggle('boost',!warning&&p.boost&&!p.wallSide);
}
function clear(){
 keys.clear();taps.clear();drag=null;r.rear=false;$('stick').hidden=true;
 for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('active');
}
function mode(next){
 state=next;document.body.dataset.mode=state;modeTime=0;last=performance.now();lastTable=0;
 $('overlay').hidden=!['paused','finish','help'].includes(state);
 if(state==='grid'||!$('overlay').hidden)clear();
 audio.update(r,state,lights,0);needsFrame=true;
}
function start(tt){
 if(!world||!active())return;
 audio.unlock();trial=tt;r=race(tt?'trial':format,settings.level);r.p.color=paint;apply();
 pending=0;world.ghost.reset(r.assisted);auto=touch.matches;lights=0;
 clear();mode('lights');
}
function show(title,body,resume,tag='Apex Riviera'){
 $('modeName').textContent=tag;$('title').textContent=title;$('detail').textContent=body;
 $('continue').textContent=resume;$('restart').hidden=state!=='paused';$('home').hidden=state==='help';
}
function stop(){
 if(!['race','lights'].includes(state))return;
 prior=state;priorTime=modeTime;mode('paused');
 show('Paused',fmt(r.elapsed)+'  ·  '+(trial?'Time trial':'Position '+(standings(r).indexOf(r.p)+1)+' of '+r.cars.length)+'\n'+controls(),'Resume');
}
function resume(){
 if(!active())return;
 if(state==='help')mode('grid');
 else if(state==='finish')start(trial);
 else if(state==='paused'){audio.unlock();mode(prior);modeTime=priorTime}
}
function complete(){
 const pos=r.position,ko=r.mode==='ko';
 const time=ko?r.elapsed:r.p.finish;
 const record=trial&&world.ghost.save(time);
 mode('finish');
 const lines=[(ko?'Survived   ':'Time   ')+fmt(time)];
 if(trial){
   lines.push('Ghost best   '+fmt(world.ghost.best),'Sectors   '+r.sectors.map(t=>t.toFixed(2)).join('  /  '));
 }else{
   if(!ko)lines.push(...r.splits.map((v,i)=>'Lap '+(i+1)+'   '+fmt(v)));
   lines.push('Clean passes   '+r.passes);
 }
 lines.push('Top speed   '+Math.round(r.top*3.6)+' km/h');
 const tag=trial?'Time trial  ·  '+$('steering').value:(ko?'Knockout':'Riviera Grand Prix')+'  ·  '+$('level').value;
 show(trial?(record?'New best':'Finish'):(pos===1?'Victory':'P'+pos+' / 8'),lines.join('\n'),'Race again',tag);
}
function controls(){
 const keyboard='W / ↑   Gas     S / ↓   Brake     A / D   Steer\nSpace   Boost     C   Camera     Q   Look back\nL   Racing line     Esc   Pause     M   Sound';
 const mobile='Auto throttle is on. Drag sideways on the road or tap the arrows to steer. Hold ▤ to brake and ϟ to boost.';
 const tip=r.assisted?'Steering follows bends. Steer to adjust your line.':'Steer through each bend. Release to hold your heading. Tap the opposite direction to straighten up.';
 return (touch.matches?mobile:keyboard)+'\n\n'+tip+' Brake before turning and ease off as you turn.'+
 (state==='help'?'\n\nKnockout drops the last car after 22s, then every 14s. Time trial saves your best ghost.':'');
}
function sound(){
 muted=!muted;audio.mute(muted);if(!muted)audio.unlock();
 $('sound').classList.toggle('muted',muted);$('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');
}
function camera(){cam=1-cam;needsFrame=true}
$('start').onclick=()=>start(false);$('trial').onclick=()=>start(true);
$('continue').onclick=resume;$('restart').onclick=()=>start(trial);
$('home').onclick=()=>{trial=false;cam=0;lights=0;r=race();r.p.color=paint;apply();$('flash').style.opacity=0;mode('grid')};
$('pause').onclick=stop;$('sound').onclick=sound;$('camera').onclick=camera;
$('help').onclick=()=>{mode('help');show('Controls',controls(),'Back')};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse.x=e.clientX/innerWidth-.5;mouse.y=e.clientY/innerHeight-.5}});
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||!world)return;
 const k=e.code;
 if(e.target.tagName==='SELECT'&&state==='grid'&&(k.startsWith('Arrow')||k==='Space'||k==='Enter'))return;
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyL'&&state==='race')$('guide').click();
 if(k==='KeyM')sound();
 if(k==='KeyC'&&['lights','race'].includes(state))camera();
 if(k==='Escape'||k==='KeyP'){if(state==='paused'||state==='help')resume();else stop();return}
 if(state==='grid'&&['KeyW','ArrowUp','Enter'].includes(k)){
   if(k==='Enter'&&document.activeElement.tagName==='BUTTON')return;
   e.preventDefault();start(false);
 }
 if(['lights','race'].includes(state)){
   keys.add(k);if(k==='KeyW'||k==='ArrowUp')auto=false;
 }
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{
   b.setPointerCapture(e.pointerId);taps.set(b.dataset.key,e.pointerId);b.classList.add('active');
   
 };
 b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>{
   if(taps.get(b.dataset.key)===e.pointerId){taps.delete(b.dataset.key);b.classList.remove('active')}
 };
 b.oncontextmenu=e=>e.preventDefault();
}
// Drag relative to the first contact so either thumb can steer.
const road=$('scene');
road.onpointerdown=e=>{
 if(drag||state!=='race'||e.button!==0)return;
 road.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,origin:e.clientX,axis:0};
 $('stick').hidden=false;$('stick').style.left=e.clientX+'px';$('stick').style.top=(e.clientY-37)+'px';
 $('stick').firstElementChild.style.transform='';
};
road.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.origin;
 drag.axis=Math.sign(dx)*clamp((Math.abs(dx)-3)/56,0,1);
 $('stick').firstElementChild.style.transform='translateX('+drag.axis*56+'px)';
};
road.onpointercancel=road.onlostpointercapture=road.onpointerup=e=>{
 if(drag?.id===e.pointerId){drag=null;$('stick').hidden=true}
};
// Daydesk can hide the iframe without changing the tab's visibility.
// Restore the view on return, but wait for Resume before restarting a race.
let deskActive=true,animation=null;
const active=()=>deskActive&&!document.hidden&&innerWidth>0&&innerHeight>0;
function syncView(){
 if(!active()){
   stop();
   audio.suspend();
   if(animation!==null)cancelAnimationFrame(animation);
   animation=null;
 }else if(world){
   world.resize();
   needsFrame=true;
   if(animation===null){
     last=performance.now();
     animation=requestAnimationFrame(frame);
   }
 }
}
window.setDeskActive=value=>{
 if(deskActive===value)return;
 deskActive=value;
 syncView();
};
addEventListener('blur',stop);
document.addEventListener('visibilitychange',syncView);
addEventListener('resize',syncView);
const down=k=>keys.has(k)||taps.has(k);
function inputState(){
 const left=down('KeyA')||down('ArrowLeft'),right=down('KeyD')||down('ArrowRight');
 const turn=Number(right)-Number(left);
 r.rear=down('KeyQ');
 return {gas:auto||down('KeyW')||down('ArrowUp'),brake:down('KeyS')||down('ArrowDown'),
   boost:down('Space')||down('ShiftLeft')||down('ShiftRight'),
   turn:turn||drag?.axis||0,analog:!!drag&&!turn};
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.1);last=now;modeTime+=dt;
 if(state==='lights'){
   lights=clamp(Math.floor((modeTime-.95)/.48),0,5);
   if(modeTime>=4.02){lights=-1;mode('race')}
 }else if(state==='race'){
   const input=inputState();
   if(r.elapsed>1.6)lights=0;
   // Use the same tyre and opponent time step on every display.
   pending+=dt;
   while(pending>=1/120){
     pending-=1/120;
     step(r,input,1/120);
     if(r.ended){complete();break}
   }
   if(trial&&state==='race')world.ghost.record(r.p,r.elapsed);
 }
 if(state==='grid'&&now-gridFrame>32||state==='race'||state==='lights'||needsFrame){
   gridFrame=now;needsFrame=false;
   world.render(r,state,dt,modeTime,lights,trial,cam,mouse);
   hud(now);audio.update(r,state,lights,dt);
 }
 animation=requestAnimationFrame(frame);
}
try{
 world=await createView($('scene'));mode('grid');syncView();
}catch(error){console.error(error);$('status').textContent='Check your connection and WebGL 2 support, then reload.'}
