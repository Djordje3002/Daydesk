// Full steering input requests a lateral acceleration in m/s², positive right.
// Blend the 8.8 m minimum turning radius into progressively smaller wheel
// angles at speed. The tyre model limits the force the road can supply.
export function lateralCapacity(v){
 const low=v*v/8.8;
 const high=25.7+.257*Math.abs(v);
 return low/Math.pow(1+(low/high)**4,.25);
}

const clamp=x=>Math.max(-1,Math.min(1,x));
export function manual(r,u,dt,grip){
 const p=r.p,turn=clamp(u.turn||0);
 const direction=Math.sign(turn);
 // Short key taps make small corrections. Holding a key winds on lock.
 // Changing sides always starts a fresh ramp, including in a chicane.
 const held=turn&&!u.analog;
 const age=held&&r.keyDirection===direction?r.turnAge:0;
 r.keyDirection=held?direction:0;
 r.turnAge=held?age+dt:0;
 const t=Math.max(0,Math.min(1,(age+dt*.5-.055)/.31));
 const initial=.18+.13*Math.max(0,1-p.v/54);
 const input=u.analog?turn:turn*(initial+(1-initial)*t*t*(3-2*t));
 // Adjust sensitivity around centre while preserving full steering range.
 const gain=r.sensitivity??1;
 const target=input*gain/(1+(gain-1)*Math.abs(input));
 const rate=!turn?58:turn*p.steer<0?54:u.analog?34:28;
 p.steer=clamp(p.steer+(target-p.steer)*(1-Math.exp(-rate*dt)));
 if(!turn&&Math.abs(p.steer)<.002)p.steer=0;

 // Steering has no reference to the course. The integrator applies grip
 // and carries the resulting world heading through a steering release.
 return p.steer*lateralCapacity(p.v);
}
