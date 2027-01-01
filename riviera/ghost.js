import * as T from './vendor/three.module.js';
import {track,L} from './track.js';
import {createFormula} from './formula.js?v=4';

const START=-64, KEY='apex.riviera.ghost.v1.'+L;
// Eight bytes per sample: milliseconds, distance in 5 cm steps, lateral mm.
// The precise finish time is kept separately to preserve close finishes.
function store(samples,best,key){
  const buf=new DataView(new ArrayBuffer(8*samples.length));
  samples.forEach(({t,s,x},i)=>{
    buf.setUint32(i*8,Math.round(t*1000));
    buf.setUint16(i*8+4,Math.round((s-START)*20));
    buf.setInt16(i*8+6,Math.round(x*1000));
  });
  let raw='';
  for(const b of new Uint8Array(buf.buffer))raw+=String.fromCharCode(b);
  localStorage.setItem(key,JSON.stringify([best,btoa(raw)]));
}

function load(key){
  const [best,encoded]=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Number.isFinite(best)||best<=0||typeof encoded!=='string'||encoded.length>1000000)return [];
  const data=new DataView(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer);
  if(data.byteLength%8||data.byteLength<16)return [];
  const list=[];
  for(let i=0;i<data.byteLength;i+=8){
    const t=i===data.byteLength-8?best:data.getUint32(i)/1000;
    const s=START+data.getUint16(i+4)/20,x=data.getInt16(i+6)/1000;
    const last=list[list.length-1];
    if(Math.abs(x)>9||s>L||(last&&(s<last.s||t<=last.t)))return [];
    list.push({t,s,x});
  }
  return list[0].s===START&&list[0].t===0&&list[list.length-1].s===L?list:[];
}

// Search by time for replay, or by distance for the live comparison.
function bracket(points,key,value){
  let lo=0,hi=points.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(points[mid][key]<value)lo=mid;
    else hi=mid;
  }
  const a=points[lo],b=points[hi];
  const mix=T.MathUtils.clamp((value-a[key])/(b[key]-a[key]||1),0,1);
  return {a,b,mix};
}

function hologram(scene){
  const car=createFormula({detail:false,number:27,color:0x47f2ff,accent:0xe7ffff});
  const layers=[];
  car.name='Personal best';
  car.traverse(node=>{
    if(node.isSprite){node.visible=false;return}
    if(!node.isMesh)return;
    // Formula meshes share their finishes with rivals. Only modify clones.
    const m=node.material=node.material.clone();
    const bright=['paint','accent','wordmark','lamp'].includes(node.name);
    m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;
    m.color.setHex(bright?0xb7fcff:0x48bcda);
    m.emissive?.setHex(bright?0x159bb9:0x0a6989);
    if(m.isMeshStandardMaterial){
      m.metalness=.08;
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float rim = pow(1.0 - clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0), 2.0);
          float scan = 0.5 + 0.5 * cos(gl_FragCoord.y * 1.57);
          outgoingLight += vec3(.15,.85,1.) * (rim + .08*scan);
          diffuseColor.a *= .65 + .6*rim + .12*scan;
          #include <opaque_fragment>`);
      };
    }
    node.castShadow=node.receiveShadow=false;
    layers.push([m,bright?.38:.23]);
  });
  scene.add(car);
  return {car,layers};
}

export function createGhost(scene){
  const sessions=new Map();
  let replay=[],run,model,previous=0,key;
  const best=()=>replay.length?replay[replay.length-1].t:0;
  function reset(assisted=false){
    // Retain V4 records for assisted laps. Manual laps have their own best.
    key=assisted?KEY:KEY+'.manual';
    if(!sessions.has(key)){
      let stored=[];
      try{stored=load(key)}catch{}
      sessions.set(key,stored);
    }
    replay=sessions.get(key);
    run=[{t:0,s:START,x:3.1}];
    previous=0;
    if(model)model.car.visible=false;
  }
  reset();
  function record(p,t){
    const last=run[run.length-1];
    if(t-last.t<.05-1e-6||!Number.isFinite(t+p.x+p.s))return;
    const s=Math.min(L,Math.max(p.s,last.s));
    // Keep both ends of a stop but skip the identical frames in between.
    if(run.length>1&&s===last.s&&s===run[run.length-2].s&&p.x===last.x)last.t=t;
    else run.push({t,s,x:p.x});
  }
  function save(t){
    if(!Number.isFinite(t)||t<=0||(best()&&t>=best()))return false;
    const x=run[run.length-1].x;
    while(run.length>1&&run[run.length-1].t>=t-.001)run.pop();
    replay=run.concat({t,s:L,x});
    sessions.set(key,replay);
    try{store(replay,t,key)}catch{} // Retain this session's record even without storage.
    return true;
  }
  function delta(s,t){
    if(!replay.length)return null;
    if(s>=L)return t-best();
    const {a,b,mix}=bracket(replay,'s',s);
    return t-T.MathUtils.lerp(a.t,b.t,mix);
  }
  function update(t,active,player){
    if(model)model.car.visible=false;
    if(!active||!replay.length||t>=best())return;
    const {a,b,mix}=bracket(replay,'t',t);
    const s=T.MathUtils.lerp(a.s,b.s,mix),x=T.MathUtils.lerp(a.x,b.x,mix);
    const along=Math.abs(s-player.s);
    const d=Math.hypot(Math.min(along,L-along),1.8*(x-player.x));
    const fade=T.MathUtils.smoothstep(d,1.6,7)*(1-T.MathUtils.smoothstep(d,180,260));
    const dt=T.MathUtils.clamp(t-previous,0,.1);
    previous=t;
    if(fade<.015)return;
    model??=hologram(scene);
    const {car,layers}=model;
    car.visible=true;
    const v=(b.s-a.s)/(b.t-a.t);
    const yaw=Math.atan2(b.x-a.x,Math.max(18*(b.t-a.t),b.s-a.s));
    car.position.copy(track(s,x,.025));
    car.rotation.set(track.grade(s),-track.heading(s)-yaw*.65,0,'YXZ');
    car.userData.update(dt,v,T.MathUtils.clamp(yaw*2+track.curve(s)*24,-1,1),false,false);
    for(const [material,alpha] of layers)material.opacity=fade*alpha;
  }
  return {reset,record,save,delta,update,get best(){return best()}};
}
