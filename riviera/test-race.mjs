import assert from 'node:assert/strict';
import {race,step,limit,lineAt} from './race.js?v=5';
import {lateralCapacity} from './steering.js?v=5';
import {track,L} from './track.js';

const dt=1/120;
// A test-only driver aims into each bend. The playable car receives
// just the same steering, gas, brake and boost inputs as a human.
function pilot(r,pace=1,boost=true){
 const a=r.p,v=a.v;
 const look=8+v*.26;
 const aim=track(a.s+look,.6*lineAt(a.s+look)).sub(track(a.s,a.x));
 const offset=Math.atan2(aim.x,-aim.z)-track.heading(a.s)-a.heading;
 const turn=2*v*v*Math.sin(offset)/Math.max(1,aim.length())/Math.max(1,lateralCapacity(v));
 const brake=v>limit(a.s+10)*pace;
 return {turn,brake,gas:true,boost:boost&&limit(a.s+56)>75,analog:true};
}
function run(mode,level,drive){
 const r=race(mode,level);
 let next=22,count=r.cars.length;
 for(let i=0;i<24000&&!r.ended;i++){
   step(r,drive?pilot(r):{},dt);
   assert.ok(r.energy>=0&&r.energy<=1);
   for(const c of r.cars)assert.ok(Math.abs(c.x)<=8.52&&Number.isFinite(c.s+c.v));
   if(count!==r.cars.length){
     assert.equal(mode,'ko');assert.equal(--count,r.cars.length);
     assert.ok(Math.abs(r.elapsed-next)<=dt);next+=14;
   }
 }
 assert.ok(r.ended);
 const time=r.elapsed;
 step(r,{gas:true},dt);assert.equal(time,r.elapsed);
 if(mode==='ko'){
   assert.ok(Math.abs(time-next)<=dt);
   assert.equal(r.position,drive?1:8);
 }else{
   assert.equal(r.sectors.length,mode==='gp'?6:3);
   assert.equal(r.splits.length,mode==='gp'?2:1);
   for(const times of [r.splits,r.sectors])assert.ok(Math.abs(times.reduce((a,b)=>a+b,0)-r.p.finish)<1e-6);
   if(mode==='trial')assert.equal(r.cars.length,1);
   else assert.ok(r.passes>0&&r.passes<=14);
 }
 console.log(mode,level,'P'+r.position,time.toFixed(2)+'s',r.passes,'clean passes');
 return r;
}
for(const level of [0,1,2])run('gp',level,true);
run('trial',1,true);
run('ko',0,true);
run('ko',2,false);

assert.equal(lineAt(-1),lineAt(L-1));
assert.equal(limit(0),limit(L));
const straight=race('trial');
assert.equal(straight.assisted,false);
Object.assign(straight.p,{s:275,v:34,x:0});
const startYaw=track.heading(straight.p.s);
for(let i=0;i<78;i++)step(straight,{},dt);
assert.ok(Math.abs(track.heading(straight.p.s)+straight.p.heading-startYaw)<1e-7);
assert.ok(Math.abs(straight.p.x)>1.5);

// Steering release centres the tyres and preserves the new heading.
const r=race('trial');
Object.assign(r.p,{v:62,x:0});
for(let i=0;i<30;i++)step(r,{gas:true,turn:1},dt);
for(let i=0;i<24;i++)step(r,{gas:true},dt);
const course=track.heading(r.p.s)+r.p.heading;
assert.ok(course>.035&&course<.1&&r.p.steer===0);
for(let i=0;i<45;i++)step(r,{gas:true},dt);
assert.ok(Math.abs(track.heading(r.p.s)+r.p.heading-course)<1e-7);
const brakeTest=race('trial');
for(let i=0;i<240;i++)step(brakeTest,{gas:true,boost:true},dt);
const energy=brakeTest.energy,speed=brakeTest.p.v;
for(let i=0;i<60;i++)step(brakeTest,{gas:true,brake:true,boost:true},dt);
assert.ok(energy<.9&&brakeTest.energy>energy&&brakeTest.p.v<speed-10&&!brakeTest.p.boost);

const barrier=race('trial');
for(let i=0;i<120*85;i++)step(barrier,{gas:true},dt);
assert.ok(!barrier.ended&&barrier.p.s<450&&barrier.p.v<1&&barrier.p.wallSide);
const away=-barrier.p.wallSide;
for(let i=0;i<90;i++)step(barrier,{gas:true,turn:away},dt);
assert.ok(!barrier.p.wallSide&&barrier.p.v>6&&Math.abs(barrier.p.x)<8.4);

const assisted=race('trial');assisted.assisted=true;
for(let i=0;i<120*90&&!assisted.ended;i++)step(assisted,{gas:true},dt);
assert.ok(assisted.ended);

// Keyboard-only, steering sampled once every 100 ms with a dead zone.
const keys=race('trial');
let input;
for(let i=0;i<120*95&&!keys.ended;i++){
 const p=keys.p;
 if(i%12===0){
   const aim=track(p.s+Math.max(12,p.v*.51)).sub(track(p.s,p.x));
   const diff=Math.atan2(aim.x,-aim.z)-track.heading(p.s)-p.heading;
   const angle=Math.atan2(Math.sin(diff),Math.cos(diff));
   input={gas:true,brake:p.v>limit(p.s+8)*.96,turn:Math.abs(angle)>.009?Math.sign(angle):0};
 }
 step(keys,input,dt);
 assert.equal(p.contact,0);
}
assert.ok(keys.ended);
console.log('Manual keyboard lap',keys.p.finish.toFixed(2)+'s');

// Track-relative acceleration limits keep unopposed cars from darting
// sideways. Park a player in the racing line and both adjacent lanes.
for(const x of [-3,0,3])for(const s of [132,231,461,841,1050,2050]){
 const test=race('gp',2);
 Object.assign(test.p,{s,x});
 let peak=0;
 const rivals=test.cars.slice(0,-1);
 for(let i=0;i<55/dt;i++){
   const before=rivals.map(c=>c.side);
   step(test,{},dt);
   for(const c of rivals)peak=Math.max(peak,Math.abs(c.side-before[c.id])/dt);
   assert.equal(test.p.contact,0,'Stopped player hit at '+s+' / '+x);
   if(rivals.every(c=>c.s>s+30))break;
 }
 assert.ok(rivals.every(c=>c.s>s+30),'Traffic stalled at '+s+' / '+x);
 assert.ok(peak<20,'Lateral acceleration spike at '+s+' / '+x);
}
console.log('Cleared 18 stopped-car scenarios');

// A shallow scrape should remove much less speed than a hard impact.
function scrape(side){
 const t=race('trial');
 Object.assign(t.p,{s:0,x:8.519,v:65,side,heading:Math.asin(side/65)});
 step(t,{gas:true},dt);
 assert.ok(t.p.side<=0&&t.p.contact>0);
 return t.p.v;
}
assert.ok(scrape(1)>scrape(10)+2);
// A rear impact transfers momentum without launching the car ahead.
const hit=race();
const lead=hit.cars[0];
hit.cars=[lead,hit.p];
Object.assign(lead,{s:10,x:0,v:20});
Object.assign(hit.p,{s:4.8,x:0,v:60});
step(hit,{gas:true},dt);
assert.ok(hit.p.contact>0&&hit.p.v<lead.v&&lead.v>20&&lead.v<28);
assert.ok(lead.s-hit.p.s>=5.11);
