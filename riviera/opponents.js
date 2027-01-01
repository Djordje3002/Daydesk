import {track} from './track.js';
import {clamp,gap,limit,lineAt} from './race.js?v=5';

// Grid order isn't a speed ranking. Qualifying, launch reaction, straight
// speed and corner confidence differ, so a faster car can start behind.
const profiles=[
 // start, pace, launch, apex offset, brake anticipation (m)
 [.185,-.006,  .04,-.15, 7],
 [.153,-.018, -.30, .42, 9],
 [.138, .008,  .18,-.29, 8],
 [.219,-.049, -.37, .35,10],
 [.176,-.024,  .21,-.38, 9],
 [.142,-.069, -.42, .18,11],
 [.214,-.041, -.26,-.46,10]
];
const mix=(a,b,t)=>a+(b-a)*t;

// Check the whole corridor, including cars approaching from behind.
// Once selected, keep the same side of the same driver through the pass.
function chooseSide(r,c,lead,line){
 const preferred=lead.x>line?-1:1;
 for(const side of [preferred,-preferred]){
   const lane=lead.x+3.25*side;
   if(Math.abs(lane)>6.15)continue;
   const lo=Math.min(c.x,lane)-2.6,hi=Math.max(c.x,lane)+2.6;
   let open=true;
   for(const o of r.cars){
     if(o===c||o===lead)continue;
     const d=gap(o,c),x=o.x+o.side*.25;
     if(d> -11-Math.max(0,o.v-c.v)*.7&&d<22&&x>lo&&x<hi){open=false;break}
   }
   if(open)return side;
 }
 return 0;
}

export function rival(r,c,dt){
 const [reaction,pace,launch,offset,look]=profiles[c.id];
 if(r.elapsed<reaction)return;
 const v=c.v,s=c.s,x=c.x;
 const bend=track.curve(s);
 const lineS=s+v*.41;
 const line=(lineAt(lineS-22)+2*lineAt(lineS)+lineAt(lineS+22))*.2+offset;
 // Stay on the launch lane until clear of the starting grid.
 let goal=mix(c.id%2?3.1:-3.1,line,clamp((s-18)/139,0,1));
 // Pace comes from the driver's own braking margin and corner confidence.
 // Nothing here depends on the player's time, speed or race position.
 const speedFactor=[.783,.918,1.011][r.difficulty]+pace*.83;
 const target=s+look+v*(.09-.022*r.difficulty);
 let desired=speedFactor*(.25*limit(target-5)+.5*limit(target)+.25*limit(target+5));
 let lead=null,nearest=Infinity,min=-6.45,max=6.45;
 let cap=Infinity,blocker=null,blockDistance=Infinity;
 for(const other of r.cars){
   if(other===c)continue;
   const d=gap(other,c),dx=other.x-x;
   const closing=v-other.v;
   // A manual driver's heading can change more rapidly than a rival's.
   // Project their path a little further when deciding whether to turn in.
   const manual=other===r.p&&!r.assisted&&other.v>6;
   const clearance=manual?3.04:2.68;
   const ahead=dx+other.side*(manual?.3:.2);
   // Reserve space for overlap and for an approaching car before it
   // reaches the rear wheels. Do not swerve across a closing driver's nose.
   if(d> -8+Math.min(0,closing)*.54&&d<9+Math.max(0,closing)*.5&&Math.abs(dx)>1.86){
     // On corner entry the outside driver lifts if the other car has
     // earned the apex. Keep yielding until the pass is complete.
     if(d>1&&d<6&&dx*bend>.017&&other.v>=v-2)c.yieldTo=other;
     if(dx>0)max=Math.min(max,other.x+Math.min(0,other.side)*.21-clearance);
     else min=Math.max(min,other.x+Math.max(0,other.side)*.21+clearance);
   }
   // Give very slow or lapped traffic a wide berth, even before a
   // faster car has finished passing. Reserve a route around it.
   if(other.v>=6&&closing>16&&d>0&&d<closing*1.65+14&&Math.abs(dx)<4.3){
     if(dx>1.5||dx>=-1.5&&other.x>0)max=Math.min(max,other.x-3.18);
     else min=Math.max(min,other.x+3.18);
   }
   // Commit early around a stopped car. Retain the escape lane as the
   // closing speed falls, until the rear axle has cleared the obstacle.
   if(r.elapsed>1&&other.v<6&&d> (c.avoid===other?-8:0)&&d<Math.max(44,v*2.4)&&d<blockDistance&&Math.abs(dx)<4.8){
     blocker=other;blockDistance=d;
   }
   if(d<=0||Math.abs(dx)>3.3&&Math.abs(ahead)>3.1)continue;
   if(d<nearest){nearest=d;lead=other}
   // Brake for a projected conflict even if a pass is under way. The safe
   // closing speed follows stopping distance, not a hard speed correction.
   if(Math.min(Math.abs(dx),Math.abs(ahead))<(manual?2.77:2.42)){
     const extra=other.v<6&&r.elapsed>1?6.4:0;
     const queue=other.avoid&&other.avoid===c.avoid&&other.v>6;
     const room=d-7.6-extra-v*.046-(queue?1.4+Math.max(0,closing)*.12:0);
     const allowed=Math.min(room*1.6,Math.sqrt(Math.max(0,room)*42));
     cap=Math.min(cap,other.v+allowed);
   }
 }
 if(c.yieldTo){
   const distance=gap(c.yieldTo,c);
   if(distance>9||distance<0||!r.cars.includes(c.yieldTo))c.yieldTo=null;
   else desired*=.929;
 }
 c.retry=Math.max(0,(c.retry||0)-dt);
 if(c.passing){
   const d=gap(c.passing,c);
   c.commit-=dt;
   if(!r.cars.includes(c.passing)||d< -10||d>55||c.commit<=0){
     c.passing=null;c.retry=1.5;
   }
 }
 if(!c.passing&&!c.retry&&lead&&!c.yieldTo){
   const closing=v-lead.v;
   const reach=clamp(20+closing*1.1,20,96);
   const blocked=nearest<14&&desired>lead.v+4.5;
   if(nearest<reach&&nearest>4&&(closing>1.1||blocked)&&(Math.abs(track.curve(s+30))<.009||nearest<15||closing>12)){
     const side=chooseSide(r,c,lead,line);
     if(side){c.passing=lead;c.lane=side;c.commit=4.6}
     else c.retry=.32;
   }
 }
 if(c.passing){
   const lane=c.passing.x+c.lane*3.22;
   goal=c.lane>0?Math.max(goal,lane):Math.min(goal,lane);
 }
 if(blocker){
   if(c.avoid!==blocker){
     c.avoid=blocker;
     const dx=x-blocker.x;
     c.escape=Math.abs(dx)>1.1?Math.sign(dx):chooseSide(r,c,blocker,line)||(blocker.x>0?-1:1);
     if(Math.abs(blocker.x+c.escape*3.24)>6.45)c.escape*=-1;
   }
   const lane=blocker.x+c.escape*3.24;
   goal=c.escape>0?Math.max(goal,lane):Math.min(goal,lane);
   if(v<5&&blockDistance>6.4&&blockDistance<20&&Math.abs(x-blocker.x)<2.5){
     cap=Math.max(cap,Math.min(2.7,(blockDistance-5.7)*1.8));
   }
 }else c.avoid=null;
 goal=clamp(min>max?x:clamp(goal,min,max),-6.45,6.45);
 const drafting=lead&&nearest<34&&v>31;
 c.boost=!!(c.passing&&!c.finish&&!c.yieldTo&&desired>v+4&&v>37&&v<85&&cap>v+2);
 // As the wheel unwinds on exit, the rear tyres progressively regain
 // the grip needed to accelerate. A tow helps only under power.
 const cornerLoad=Math.abs(bend*v*v)/(29.8+.0035*v*v);
 const traction=Math.sqrt(1-Math.min(.88,cornerLoad*cornerLoad));
 const drive=(14.6+.62*r.difficulty+launch-v*.093+(c.boost?3.8:drafting?1.5:0))*traction;
 const effort=clamp((Math.min(desired,cap)-v)*5,-33,drive);
 // Filter pedal demand and bound acceleration under combined tyre load.
 c.accel=mix(c.accel||0,effort,1-Math.exp(-(effort<0?16:8)*dt));
 c.v=clamp(v+c.accel*dt,0,94);
 c.brake=c.accel<(c.brake?-1.5:-3);c.gas=c.accel>.25;
 // Damped pursuit with a speed-sensitive lateral velocity ceiling. No
 // instant lane changes and no sideways translation while stationary.
 const maxSide=Math.min(c.v*.55,c.v*.18+1.15,5.8);
 const speed=clamp((goal-x)*2.35,-maxSide,maxSide);
 const lateral=clamp(19-.26*Math.abs(bend*v*v)-.22*Math.abs(c.accel),7,18);
 c.side=clamp(c.side+clamp((speed-c.side)*8,-lateral,lateral)*dt,-maxSide,maxSide);
 c.yaw=mix(c.yaw||0,Math.atan2(c.side,Math.max(20,c.v)),1-Math.exp(-13*dt));
 c.steer=mix(c.steer,(speed-c.side)*.09+c.yaw*1.2,1-Math.exp(-11*dt));
}
