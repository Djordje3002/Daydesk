import {driver} from './handling.js?v=5';
import {rival} from './opponents.js?v=5';
import {track,L} from './track.js';
export const laps=2, finish=L*laps;
export const grid=[
 ['Vega',0xff8900,0x132645,18], ['Ito',0x0839c9,0x00effe,9],
 ['Cruz',0x078766,0xbaff14,22], ['Morel',0xf7f2e5,0xff4433,36],
 ['Keller',0x8c39cb,0xff8bd5,72], ['Silva',0xffc215,0x242430,15],
 ['Novak',0x0a2030,0x07efdc,5], ['You',0xff2613,0xfffbeb,27]
];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-k*dt));
const mod=x=>((x%L)+L)%L;
export const gap=(a,b)=>mod(a.s-b.s+L/2)-L/2;
const limits=Float32Array.from({length:L},(_,i)=>Math.min(88,Math.sqrt(31/(.0005+Math.abs(track.curve(i))))));
// Work backward from each turn to determine where a driver must brake.
for(let n=2*L-1;n>=0;n--){
 const j=n%L;
 limits[j]=Math.min(limits[j],Math.sqrt(limits[(j+1)%L]**2+43));
}
export const limit=s=>limits[Math.floor(mod(s))];
// Blend the before/after apex curvature to form an outside-inside-out line.
const line=Float32Array.from({length:L},(_,i)=>{
 let value=0;
 for(let n=-34;n<=34;n+=2){
   const at=i+n;
   value+=Math.tanh(100*(track.curve(at)-.55*(track.curve(at-74)+track.curve(at+74))))*(1+Math.cos(n*Math.PI/36));
 }
 return 4.75*value/36;
});
export function lineAt(s){
 const u=mod(s),i=Math.floor(u);
 return line[i]+(line[(i+1)%L]-line[i])*(u-i);
}
export function race(mode='gp',difficulty=1){
 const cars=grid.map(([name,color,accent,number],i)=>({
   name,color,accent,number,id:i,x:i%2?3.1:-3.1,s:-8-i*8,v:0,side:0,steer:0,
   brake:false,boost:false,gas:false,finish:0,contact:0,lane:0,commit:0
 }));
 const p=cars[7];
 p.heading=0;p.fy=0;p.yaw=0;p.wallSide=0;p.wallTime=0;
 return {mode,difficulty,assisted:false,cars:mode==='trial'?[p]:cars,p,elapsed:0,lap:1,lapStart:0,
  splits:[],energy:1,impact:0,notice:'',ttl:0,draft:false,gear:1,rpm:0,shake:0,skid:0,
  nextCut:22,position:mode==='trial'?1:8,ended:false,top:0,passes:0,combo:0,lastPass:-10,
  sector:0,sectorStart:0,sectors:[],boostLock:false,bump:0,boostTime:0,turnAge:0,
  passed:new Set(),rear:false,guide:true,sensitivity:1,throttle:0,pressure:0,lineScore:0,clean:0};
}
export const standings=r=>r.cars.slice().sort((a,b)=>{
 if(a.finish||b.finish)return (a.finish||Infinity)-(b.finish||Infinity);
 return b.s-a.s;
});
export function message(r,text,time=1.2){r.notice=text;r.ttl=time}
function raceControl(r,old,dt){
 const p=r.p;
 const target=(r.lap-1)*L+[1040,2120,L][r.sector];
 if(p.s>=target){
   const crossing=r.elapsed-dt*clamp((p.s-target)/(p.s-old||1),0,1);
   const time=crossing-r.sectorStart;
   const previous=r.sectors[r.sectors.length-3];
   r.sectors.push(time);r.sectorStart=crossing;
   if(r.sector<2){
     const split=previous?'  '+(time>previous?'+':'')+(time-previous).toFixed(2):'  '+time.toFixed(2)+'s';
     message(r,'Sector '+(r.sector+1)+split,1.8);r.sector++;
   }else{
     r.splits.push(crossing-r.lapStart);r.lapStart=crossing;r.sector=0;
     if(!p.finish){r.lap++;if(r.mode==='gp')message(r,'Final lap',2)}
   }
 }
 const order=standings(r),rank=order.indexOf(p)+1;
 if(rank<r.position&&r.elapsed>1&&!p.finish){
   // Each opponent can award energy once per lap, even in a close duel.
   let fresh=0;
   for(const c of order.slice(rank,r.position)){
     const key=r.lap*10+c.id;
     if(!r.passed.has(key)){r.passed.add(key);fresh++}
   }
   if(fresh&&!p.contact&&r.clean>.75){
     r.passes+=fresh;
     r.combo=r.elapsed-r.lastPass<3.6?r.combo+fresh:fresh;r.lastPass=r.elapsed;
     const bonus=Math.min(.065*r.combo,1-r.energy);
     r.energy+=bonus;
     message(r,(r.combo>1?'Pass ×'+r.combo:'Clean pass')+(bonus>.01?'   +'+Math.round(bonus*100)+'% ERS':''),1.15);
   }
 }
 r.position=rank;
 if(r.mode==='ko'&&r.elapsed>=r.nextCut){
   const out=order[order.length-1];
   if(out===p||order.length===2){
     r.ended=true;r.position=out===p?order.length:1;
   }else{
     r.cars.splice(r.cars.indexOf(out),1);r.nextCut+=14;
     message(r,out.name+' out  ·  '+r.cars.length+' left',1.6);
   }
 }
 if(p.finish)r.ended=true;
}
// Integrate speed in the road frame. The inside of a bend covers less
// ground per metre of centreline than the outside.
const scaleAt=c=>clamp(1-track.curve(c.s)*c.x,.82,1.18);
const forward=c=>Math.sqrt(Math.max(0,c.v*c.v-c.side*c.side));
// Integrate the car in its own frame. The track supplies coordinates only.
// Heading is relative to the tangent. Subtracting the exact change of
// tangent after each step keeps world heading constant with a centred wheel.
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function moveManual(p,dt){
 const course=track.heading(p.s);
 const rotation=p.v>.05?p.fy*dt/p.v:0;
 const distance=p.v*dt;
 const mid=p.heading+.5*rotation;
 const halfway=p.s+.5*distance*Math.cos(mid)/scaleAt(p);
 const midAngle=mid-wrapAngle(track.heading(halfway)-course);
 const dx=distance*Math.sin(midAngle);
 const radius=1-track.curve(halfway)*(p.x+dx*.5);
 p.s+=distance*Math.cos(midAngle)/clamp(radius,.78,1.22);
 p.x+=dx;
 p.heading=wrapAngle(p.heading+rotation-wrapAngle(track.heading(p.s)-course));
 p.side=p.v*Math.sin(p.heading);
 p.slipAngle=approach(p.slipAngle||0,clamp(p.fy*.00075,-.033,.033),16,dt);
 p.yaw=p.heading+p.slipAngle;
}
function scrapeDrag(p,dt){
 const sign=p.wallSide;
 if(!sign)return;
 if(p.steer*sign<-.035||p.x*sign<8.38||p.side*sign<-.35){
   p.wallSide=0;p.wallTime=0;return;
 }
 p.wallTime+=dt;
 const load=clamp((p.wallTime-.07)/.28,0,1);
 p.v=Math.max(0,p.v-dt*load*(29+.38*p.v));
 p.side=p.v*Math.sin(p.heading);
}
function rebound(r,c){
 if(c!==r.p||r.assisted)return;
 c.heading=Math.atan2(c.side,forward(c));
 c.yaw=c.heading;
 c.slipAngle=0;
}
function touch(r,c,force,side=0){
 if(c===r.p&&force>.45){
   if(!c.contact||force>4)r.impact=Math.max(r.impact,clamp(.08+force*.058,0,1));
   if(side&&force>1.9&&c.v>14&&!c.contact)r.scrape={s:c.s,x:c.x,side,force,time:r.elapsed};
 }
 c.contact=Math.max(c.contact,.28);
}
function wall(r,c){
 // Allow clearance for the front wing as the car rotates toward the barrier.
 const edge=Math.min(8.52,8.9-2.55*Math.abs(Math.sin(c.yaw||0)));
 if(Math.abs(c.x)<=edge)return;
 const sign=Math.sign(c.x),closing=sign*c.side;
 c.x=sign*edge;
 if(closing<=0)return;
 // Remove the normal component and a little tangential energy for scraping.
 // A glancing touch should not feel like a head-on crash.
 const tangent=forward(c);
 if(c===r.p&&!r.assisted&&sign*c.steer>=-.035){
   // The wall absorbs the velocity normal to its face. A driver pushing
   // into it must steer off the barrier to regain traction.
   c.side=0;c.wallSide=sign;
 }else c.side=-sign*.16*closing;
 c.v=Math.hypot(Math.max(0,tangent-.42*closing),c.side);
 rebound(r,c);
 touch(r,c,closing,sign);
}
// Find the minimum separation of the two oriented chassis. Test each
// car's longitudinal and lateral axes in the same local tangent plane.
function contact(r,a,b){
 const ds=gap(a,b),dx=a.x-b.x;
 if(Math.abs(ds)>7.2||Math.abs(dx)>5.55)return;
 const scaleA=scaleAt(a),scaleB=scaleAt(b),dz=ds*(scaleA+scaleB)*.5;
 const halfTurn=.5*ds*track.curve(b.s+ds*.5);
 const aa=(a.yaw||0)+halfTurn,ab=(b.yaw||0)-halfTurn;
 const ca=Math.cos(aa),sa=Math.sin(aa),cb=Math.cos(ab),sb=Math.sin(ab);
 const co=Math.abs(ca*cb+sa*sb),si=Math.abs(ca*sb-sa*cb);
 const wide=.98*(1+co)+2.56*si,long=2.56*(1+co)+.98*si;
 let depth=Infinity,nx=0,nz=0;
 for(let i=0;i<4;i++){
   const c=i<2?ca:cb,s=i<2?sa:sb;
   const x=i%2?s:c,z=i%2?c:-s;
   const dist=x*dx+z*dz;
   const overlap=(i%2?long:wide)-Math.abs(dist);
   if(overlap<=0)return;
   if(overlap<depth){
     const sign=dist<0?-1:1;
     depth=overlap;nx=x*sign;nz=z*sign;
   }
 }
 const correction=.5*depth+.0001;
 a.x+=nx*correction;b.x-=nx*correction;
 a.s+=nz*correction/scaleA;b.s-=nz*correction/scaleB;
 const va=forward(a),vb=forward(b);
 const closing=(b.side-a.side)*nx+(vb-va)*nz;
 if(closing<=0)return;
 // Only closing velocity produces an impulse. Cap the speed gained by
 // the leading car so a hit from behind can't launch it off the circuit.
 const impulse=closing*.53;
 a.side=clamp(a.side+impulse*nx,-15,15);
 b.side=clamp(b.side-impulse*nx,-15,15);
 const delta=impulse*nz;
 const gain=clamp(delta,-7,7);
 const loss=2*delta-gain;
 a.v=Math.min(96,Math.hypot(Math.max(0,va+(delta>0?gain:loss)),a.side));
 b.v=Math.min(96,Math.hypot(Math.max(0,vb-(delta<0?gain:loss)),b.side));
 rebound(r,a);rebound(r,b);
 touch(r,a,closing);touch(r,b,closing);
}
export function step(r,u,dt){
 const p=r.p;
 if(r.ended||p.finish||dt<=0)return;
 r.elapsed+=dt;r.ttl-=dt;r.clean+=dt;r.impact=Math.max(0,r.impact-dt*3.3);
 driver(r,u,dt);
 if(!r.assisted)scrapeDrag(p,dt);
 r.top=Math.max(r.top,p.v);
 const cars=r.cars;
 for(const c of cars){
   c.previous=c.s;
   c.contact=Math.max(0,c.contact-dt);
   if(c!==p){
     rival(r,c,dt);
     const lateral=track.curve(c.s)*c.v*c.v;
     c.roll=approach(c.roll||0,clamp(lateral*.00064,-.032,.032),12,dt);
     c.pitch=approach(c.pitch||0,clamp((c.accel||0)*.00053,-.023,.013),13,dt);
   }
 }
 for(const c of cars){
   if(c===p&&!r.assisted)moveManual(p,dt);
   else{
     c.x+=c.side*dt;
     c.s+=forward(c)*dt/scaleAt(c);
   }
   wall(r,c);
 }
 const end=r.mode==='gp'?finish:r.mode==='trial'?L:Infinity;
 for(let i=0;i<cars.length;i++){
   for(let j=i+1;j<cars.length;j++)contact(r,cars[i],cars[j]);
 }
 for(const c of cars){
   wall(r,c);
   if(!c.finish&&c.previous<end&&c.s>=end)c.finish=r.elapsed-dt*(c.s-end)/(c.s-c.previous);
 }
 if(p.contact)r.clean=0;
 raceControl(r,p.previous,dt);
}
