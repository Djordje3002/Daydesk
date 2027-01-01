// Mechanical sound design. All voices run on the Web Audio clock, independently
// of render rate. No network requests or audio context before a user gesture.
import {gap,clamp} from './race.js?v=5';

export function createAudio(){
  let ctx, rig, muted=false, unavailable=false, active=false;
  function volume(){
    if(!rig)return;
    rig.master.gain.setTargetAtTime(active&&!muted?.67:0,ctx.currentTime,.023);
  }
  function unlock(){
    if(unavailable)return;
    try{
      if(!ctx){
        const Engine=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!Engine)return;
        ctx=new Engine({latencyHint:'interactive'});
        rig=build(ctx);
        volume();
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{
      unavailable=true;
      rig=null;
      ctx?.close?.().catch(()=>{});
    }
  }
  function mute(value){
    muted=!!value;
    volume();
  }
  function update(r,state,lights,dt){
    if(!rig)return;
    const live=state==='race'||state==='lights';
    if(live!==active){
      active=live;
      volume();
      if(!live)rig.reset();
    }
    if(active)rig.frame(r,state,lights,dt);
  }
  function suspend(){
    if(ctx?.state==='running')ctx.suspend().catch(()=>{});
  }
  return {unlock,mute,update,suspend};
}

function build(ctx){
  const gain=(to,level=0)=>{
    const g=ctx.createGain();g.gain.value=level;g.connect(to);return g;
  };
  const filter=(to,type,f,q=.71)=>{
    const n=ctx.createBiquadFilter();n.type=type;
    n.frequency.value=f;n.Q.value=q;n.connect(to);return n;
  };
  const master=gain(ctx.destination);
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-13;limiter.knee.value=10;limiter.ratio.value=5;
  limiter.attack.value=.003;limiter.release.value=.14;limiter.connect(master);
  const out=filter(limiter,'highpass',33);
  const engineBus=gain(out,1);
  // A short single reflection from the circuit walls.
  const delay=ctx.createDelay(.15);
  delay.delayTime.value=.056;
  engineBus.connect(delay);delay.connect(filter(gain(out,.125),'lowpass',1300));
  const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*2.7),ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  function air(to,type,f,q){
    const level=gain(to),eq=filter(level,type,f,q);
    const source=ctx.createBufferSource();
    source.loop=true;source.buffer=noise;source.connect(eq);source.start(0,Math.random()*2);
    return {amp:level.gain,hz:eq.frequency};
  }
  function motor(to,partials){
    // The fundamental is the four-stroke cycle. The sixth partial is the
    // firing frequency, with uneven exhaust bank pulses on either side.
    const cos=new Float32Array(partials.length),sin=new Float32Array(partials.length);
    partials.forEach((power,i)=>{
      const phase=i*i*.118;
      cos[i]=power*Math.cos(phase);sin[i]=power*Math.sin(phase);
    });
    const level=gain(to),eq=filter(level,'lowpass',800,.76);
    const osc=ctx.createOscillator();
    osc.setPeriodicWave(ctx.createPeriodicWave(cos,sin));osc.frequency.value=26;
    osc.connect(eq);osc.start();
    return {amp:level.gain,hz:osc.frequency,tone:eq.frequency};
  }
  const shift=gain(engineBus,1);
  const exhaust=motor(shift,[0,.18,.39,.8,.15,.18,1,.17,.09,.48,.07,.10,.51,.04,.05,.19,.03,.03,.18,.04,.03,.09,0,0,.13]);
  const intake=motor(shift,[0,.26,.43,.59,.32,.16,.53,.07,.16,.23,.08,.10,.32,.05,.1,.11]);
  const pan=ctx.createStereoPanner?.();pan?.connect(engineBus);
  const other=motor(pan||engineBus,[0,.23,.38,.67,.14,.12,1,.14,.09,.26,.09,.08,.28]);
  const rumble=air(engineBus,'lowpass',210,.87);
  const roar=air(shift,'bandpass',800,.86);
  const wind=air(out,'lowpass',1100,.6);
  const turbo=air(out,'bandpass',2500,2.8);
  const slip=air(out,'bandpass',1100,7.8);
  const kerb=motor(out,[0,1,.37,.51,.2,.09,.08]);
  kerb.tone.value=390;
  // Short transients share the main limiter and mute envelope.
  function burst(f,amount,duration,tone=false){
    const now=ctx.currentTime;
    const level=gain(out);
    const env=level.gain;
    env.setValueAtTime(0,now);env.linearRampToValueAtTime(amount,now+.004);
    env.exponentialRampToValueAtTime(.0001,now+duration);
    const src=tone?ctx.createOscillator():ctx.createBufferSource();
    if(tone){
      src.type='sine';src.frequency.value=f;
      if(tone==='kick')src.frequency.exponentialRampToValueAtTime(49,now+duration*.7);
      src.connect(level);
    }else{
      src.buffer=noise;src.connect(filter(level,'lowpass',f,.95));
    }
    src.start(now);src.stop(now+duration+.01);
  }
  let gear=0,hit=0,lamp=0,mode='',phase=0;
  function reset(){gear=hit=lamp=phase=0;mode=''}
  function frame(r,state,lights,dt){
    const now=ctx.currentTime, p=r.p;
    const set=(param,value,t=.036)=>param.setTargetAtTime(value,now,t);
    const staging=state==='lights', speed=clamp(p.v/94,0,1);
    phase+=Math.min(dt||0,.1);
    const rev=staging?.44+.048*Math.sin(phase*8)+.06*Math.sin(phase*17):clamp(r.rpm,.18,1);
    const load=staging?.58:p.brake?.16:.28+.72*r.throttle;
    const cycle=12+rev*96+Math.sin(now*22)*.29+Math.sin(now*52)*.21;
    const changing=gear!==0&&gear!==r.gear;
    if(changing){
      const up=r.gear>gear;
      shift.gain.cancelScheduledValues(now);
      shift.gain.setTargetAtTime(up?.14:.57,now,.006);
      shift.gain.setTargetAtTime(1,now+(up?.044:.027),.018);
      burst(680,.27,.094);burst(up?131:182,.12,.079,'kick');
    }
    if(r.impact>hit+.08){
      burst(1760,.64*r.impact,.31);burst(131,.37*r.impact,.23,'kick');
    }
    if(staging&&lights>0&&lights!==lamp)burst(660,.107,.115,true);
    if((state==='race'&&mode==='lights')||(lights===-1&&lamp>0&&staging))
      burst(1080,.118,.35,true);
    gear=r.gear;hit=r.impact;lamp=lights;mode=state;
    const smoothing=changing?.014:staging?.051:.034;
    set(exhaust.hz,cycle,smoothing);
    set(intake.hz,cycle*(.992+.002*Math.sin(now*7.4)),smoothing);
    set(exhaust.amp,.15+.105*load);
    set(intake.amp,.10+.05*load);
    set(exhaust.tone,430+rev*(560+760*load));
    set(intake.tone,340+rev*530);
    set(rumble.amp,.19+.31*speed+.33*r.shake);
    set(roar.amp,.032+.098*load);
    set(roar.hz,310+rev*1150);
    set(wind.amp,speed**1.72*(r.draft?.16:.265));
    set(turbo.amp,p.boost?.126:0,p.boost?.053:.16);
    set(turbo.hz,1510+1250*speed,.07);
    set(kerb.amp,r.shake*Math.min(1,p.v/13)*.165,.018);
    set(kerb.hz,27+speed*59,.025);
    set(slip.amp,(r.skid*.39+Math.abs(p.roll||0)*1.6+.028*r.pressure)*Math.min(1,speed*2));
    set(slip.hz,790+speed*370+r.skid*235+Math.sin(now*21)*36,.019);

    let nearest=40,side=0,away=0,rival;
    for(const car of r.cars){
      if(car===p)continue;
      const d=gap(car,p),x=car.x-p.x,dist=Math.hypot(x,d);
      if(dist<nearest){
        nearest=dist;side=x;away=(car.v-p.v)*d/Math.max(1,dist);rival=car;
      }
    }
    if(rival){
      const factor=clamp(340/(340+away),.82,1.23);
      set(other.hz,(32+64*Math.min(1,rival.v/59))*factor,.065);
      set(other.tone,1500-nearest*23);
      if(pan)set(pan.pan,clamp(side/(2+nearest*.24),-.94,.94),.071);
    }
    set(other.amp,.136*(1-nearest/40)**2,.075);
  }
  return {master,frame,reset};
}
