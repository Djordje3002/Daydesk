import {track} from './track.js';
import {gap,clamp,lineAt} from './race.js?v=5';
import {manual} from './steering.js?v=5';

const gears=[0,84,119,155,192,231,265,298,349];
const ease=(x,to,hz,dt)=>x+(to-x)*(1-Math.exp(-hz*dt));
const unit=x=>clamp(x,0,1);
const reserve=(load,force)=>Math.sqrt(Math.max(0,load*load-force*force));

// Only the optional steering assist requests acceleration to match the road.
function assisted(r,u,dt,bend){
 const p=r.p,turn=clamp(u.turn||0,-1,1),reverse=turn*p.steer<0;
 r.turnAge=!turn||reverse?0:r.turnAge+dt;
 const ramp=u.analog?1:.46+.54*unit((r.turnAge-.16)/.32);
 const lock=clamp(turn*ramp*r.sensitivity,-1,1);
 p.steer=ease(p.steer,lock,!turn?39:reverse?34:21,dt);
 const steering=Math.min(.46*p.v,11.7-3.2*unit((p.v-30)/65));
 const push=bend*(.056-.016*r.pressure);
 return bend+(steering*p.steer-push-p.side)*(!turn||reverse?26:16);
}

// Loads and tyre forces are per unit vehicle mass (m/s²).
export function driver(r,u,dt){
 const p=r.p,v=p.v,x=p.x,edge=Math.abs(x),speed2=v*v;
 const kerb=unit((edge-6.35)/1.02),off=unit((edge-7.18)/.83);
 r.shake=unit(v/35)*(.43*kerb+.57*off);

 // The wake cuts drag in a tow, but costs some front downforce in traffic.
 let tow=0;
 for(const car of r.cars){
   if(car===p||car.finish)continue;
   const d=gap(car,p);
   if(d<4||d>46)continue;
   const alignment=unit((2.65-Math.abs(x-car.x))/1.55);
   tow=Math.max(tow,alignment*unit((46-d)/30)*unit((v-22)/15));
 }
 r.draft=tow>.32;

 const brake=unit(+u.brake||0),throttle=brake>.025?0:unit(+u.gas||0);
 r.pressure=ease(r.pressure,brake,brake?21:24,dt);
 r.throttle=ease(r.throttle,throttle,throttle?18:30,dt);
 p.gas=throttle>0;p.brake=brake>.055;
 if(r.energy<.003)r.boostLock=true;
 if(r.energy>.125)r.boostLock=false;
 p.boost=!!(p.gas&&u.boost&&!r.boostLock&&v>8&&off<.1);
 r.boostTime+=p.boost?dt:0;

 // Aero load rises with v². A pitch transient moves available grip between
 // the axles. Camber changes over the kerbs reduce both contact patches.
 let bend=0,lineGrip=1;
 if(r.assisted){
   const curve=track.curve(p.s+.7);
   bend=(speed2-p.side*p.side)*curve/clamp(1-x*curve,.86,1.14);
   const nearLine=unit((2.9-Math.abs(x-lineAt(p.s)))/1.8);
   r.lineScore=ease(r.lineScore,nearLine,6,dt);
   lineGrip=.966+.034*r.lineScore;
 }
 const surface=lineGrip*(1-.095*kerb-.23*off);
 const downforce=.0035*speed2;
 const grip=(29.8+downforce)*surface;
 const transfer=clamp(-(p.ax||0)*.0041,-.075,.127);
 const front=grip*(.455+transfer)-downforce*.13*tow;
 const rear=grip*(.545-transfer);
 const request=r.assisted?assisted(r,u,dt,bend):manual(r,u,dt,grip);
 const demand=Math.abs(r.assisted?bend:request);

 // Rear drive and front-biased brakes share a friction ellipse with turning.
 // Leave some lateral authority under heavy braking (ABS) and cut power at
 // the rear contact patch as the chassis loads up (traction control).
 const brakeForce=r.pressure*Math.min(29+v*.125,grip*.89);
 const drive=r.throttle*(17.7-.114*v+(p.boost?8:0));
 const power=Math.min(drive,reserve(rear,Math.min(.84*rear,.47*demand)));
 const fxFront=-Math.min(front*.92,brakeForce*.567);
 const fxRear=clamp(power-brakeForce*.433,-rear*.9,rear);
 const lateral=reserve(front,fxFront)+reserve(rear,fxRear);
 const fy=p.fy=clamp(request,-lateral,lateral);
 const ay=fy-bend;
 const overload=unit((demand-lateral*.94)/(r.assisted?22:14));
 if(r.assisted){
   const limit=Math.min(.49*v,15);
   p.side=clamp(p.side+ay*dt,-limit,limit);
 }
 r.bump=ease(r.bump,clamp(ay/48,-1,1),16,dt);
 r.scrub=ease(r.scrub||0,overload,overload?7:10,dt);
 const saturation=unit((Math.abs(request)-lateral)/95);
 p.slip=ease(p.slip||0,unit(overload+.32*saturation+.17*kerb),11,dt);
 r.skid=unit(p.slip+.09*Math.abs(r.bump)+.23*r.shake);

 // Scrubbing tyres dissipate speed. In manual mode use the saturated
 // force, so an impossible steering request cannot add arbitrary drag.
 const tyreLoss=.00099*fy*fy+(r.assisted?13*r.scrub+.55*Math.max(0,demand-grip):5*r.scrub);
 const drag=.94+speed2*(.00079-.00033*tow)+v*(.026*kerb+.125*off);
 const coast=(!p.gas&&!p.brake)?1.7:0;
 const acc=fxFront+fxRear-drag-tyreLoss-coast-9.81*Math.sin(track.grade(p.s));
 p.v=clamp(v+acc*dt,0,96);
 if(r.assisted)p.side=clamp(p.side,-p.v*.49,p.v*.49);
 const regen=p.brake&&v>5?.18*r.pressure:!p.gas?.039:r.draft?.03:.005;
 r.energy=unit(r.energy+dt*(p.boost?-.157:regen));

 // Track-relative body rotation for the renderer. Slip produces an angle
 // between velocity and heading, with a damped return after lifting off.
 p.ax=ease(p.ax||0,(p.v-v)/Math.max(dt,1e-5),12,dt);
 if(r.assisted){
   const slipAngle=clamp(.00085*fy+.0013*ay,-.079,.079);
   const yaw=Math.atan2(p.side,Math.max(22,p.v))+slipAngle*unit(v/15);
   p.yaw=ease(p.yaw||0,clamp(yaw,-.35,.35),19,dt);
 }
 p.pitch=ease(p.pitch||0,clamp(p.ax*.00053,-.023,.013),13,dt);
 p.roll=ease(p.roll||0,clamp(fy*.00064,-.032,.032),12,dt);
 const k=p.v*3.6;
 if(k>gears[r.gear]&&r.gear<8)r.gear++;
 if(k<gears[r.gear-1]-9&&r.gear>1)r.gear--;
 r.rpm=clamp(k/gears[r.gear],p.gas?.48:.19,1);
}
