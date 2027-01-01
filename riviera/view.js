import * as T from './vendor/three.module.js';
import {track,L} from './track.js';
import {createCircuit} from './circuit.js?v=5';
import {createRiviera} from './riviera.js';
import {createFormula} from './formula.js?v=4';
import {createGhost} from './ghost.js?v=5';
import {grid,clamp,gap} from './race.js?v=5';
const {sin,cos,abs}=Math,lerp=T.MathUtils.lerp;
function projectedShadow(){
 const c=document.createElement('canvas');c.width=256;c.height=512;
 const ctx=c.getContext('2d');
 ctx.scale(64,64);ctx.translate(2,4);
 function block(x,z,w,h,r){
   ctx.beginPath();ctx.roundRect(x-w/2,z-h/2,w,h,r);ctx.fill();
 }
 ctx.fillStyle='#05040bdd';ctx.filter='blur(4px)';
 block(0,0,1.44,3.18,.42);block(0,0,.42,5,.12);
 block(0,2.13,1.43,.74,.13);block(0,-2.32,1.85,.52,.15);
 for(const sign of [-1,1])for(const z of [1.75,-1.75]){
   block(.8*sign,z,.43,.74,.13);
   block(.45*sign,z,.58,.24,.1);
 }
 const map=new T.CanvasTexture(c);
 return new T.Mesh(new T.PlaneGeometry(4,8).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({map,transparent:true,opacity:.98,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
}
function atmosphere(scene){
 const skyTexture=new T.TextureLoader().load('./assets/sunset.webp');
 skyTexture.mapping=T.EquirectangularReflectionMapping;
 skyTexture.colorSpace=T.SRGBColorSpace;
 scene.environment=skyTexture;scene.environmentIntensity=.97;
 const sky=new T.Mesh(new T.SphereGeometry(1430,64,48),new T.ShaderMaterial({
   uniforms:{skyMap:{value:skyTexture}},depthWrite:false,side:T.BackSide,
   vertexShader:`varying vec3 ray;
     void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D skyMap; varying vec3 ray;
     void main(){
       vec3 d=normalize(ray);
       float x=atan(d.x,-d.z);
       float u=1.-abs(mod(.464+x*.31830989,2.)-1.);
       vec3 c=texture2D(skyMap,vec2(u,.445+asin(d.y)*.68)).rgb;
       float sun=distance(d,normalize(vec3(-.42,.166,-1.)));
       c+=vec3(1.,.47,.138)*(.12*exp(-sun*5.)+1.52*exp(-sun*34.));
       gl_FragColor=vec4(c*1.08,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 sky.renderOrder=5;scene.add(sky);
 scene.fog=new T.FogExp2(0xe6c3ac,.0029);
 const sun=new T.DirectionalLight(0xffd5a7,2.55);
 sun.position.set(-42,32,-100);
 const rim=new T.DirectionalLight(0xd2e6ff,.86);rim.position.set(1,.52,1.5);
 scene.add(sun,rim,new T.HemisphereLight(0xf1f5ff,0xb09787,1.72));
 return sky;
}
// Two narrow strips follow the actual rear contact patches under heavy
// load. A fixed-size ring keeps memory and draw calls independent of laps.
function tyreMarks(scene){
 const capacity=2048,geometry=new T.BufferGeometry();
 const position=new T.BufferAttribute(new Float32Array(capacity*18),3).setUsage(T.DynamicDrawUsage);
 const color=new T.BufferAttribute(new Float32Array(capacity*24),4).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',position);geometry.setAttribute('color',color);
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,
   vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 mesh.material.forceSinglePass=true;mesh.frustumCulled=false;mesh.renderOrder=-3;
 scene.add(mesh);
 let owner,index=0,count=0;
 const last=[];
 return (r,active)=>{
   if(owner!==r){
     owner=r;index=count=last.length=0;geometry.setDrawRange(0,0);
   }
   if(!active)return;
   const start=index;
   for(const c of r.cars){
     const load=c===r.p?Math.max(r.skid-.24,r.pressure*.39-.24):(-c.accel-19)*.014;
     if(!(load>.025)||c.v<12||Math.abs(c.x)>6.25||c.finish){
       last[c.id]=null;continue;
     }
     const s=c.s-1.74,x=c.x-1.74*Math.sin(c.yaw||0);
     const prev=last[c.id];
     if(prev&&s-prev.s<.66)continue;
     const current=last[c.id]={s,x,alpha:clamp(load*.46,0,.38)};
     if(!prev||s-prev.s>10)continue;
     for(const side of [-.79,.79]){
       const j=6*index;
       let k=j;
       for(const i of [0,1,2,2,1,3]){
         const ref=i<2?prev:current;
         const v=track(ref.s,ref.x+side+(i%2?.14:-.14),.013);
         position.setXYZ(k,v.x,v.y,v.z);color.setXYZW(k++,.007,.006,.009,ref.alpha);
       }
       index=(index+1)%capacity;count=Math.min(capacity,count+1);
     }
   }
   if(start!==index){
     const size=(index+capacity-start)%capacity;
     for(const attr of [position,color]){
       const block=6*attr.itemSize;
       attr.addUpdateRange(start*block,Math.min(size,capacity-start)*block);
       if(index<start&&index)attr.addUpdateRange(0,index*block);
       attr.needsUpdate=true;
     }
     geometry.setDrawRange(0,count*6);
   }
 };
}

function barrierSparks(scene){
 const geo=new T.BufferGeometry();
 const verts=new T.BufferAttribute(new Float32Array(24*6),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',verts);
 const mat=new T.LineBasicMaterial({color:0xffbf68,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 const sparks=new T.LineSegments(geo,mat);sparks.frustumCulled=false;scene.add(sparks);
 return r=>{
   const hit=r.scrape,t=hit?r.elapsed-hit.time:1;
   sparks.visible=t<.37;
   if(!sparks.visible)return;
   mat.opacity=1-t/.37;
   for(let i=0;i<24;i++){
     const along=5+24*(.5+.5*sin(i*87)),lift=1.4+2.7*Math.abs(sin(i*45));
     for(let j=0;j<2;j++){
       const u=Math.max(0,t-j*.024);
       const v=track(hit.s+along*u,hit.side*(9.76-u*(1+5*Math.abs(sin(i*32)))),.1+Math.abs(lift*u-8*u*u));
       verts.setXYZ(i*2+j,v.x,v.y,v.z);
     }
   }
   verts.needsUpdate=true;
 };
}

export async function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.065,1700);
 const loaded=new Promise((resolve,reject)=>{
   T.DefaultLoadingManager.onLoad=resolve;
   T.DefaultLoadingManager.onError=path=>reject(new Error('Missing texture '+path));
 });
 const sky=atmosphere(scene),route=createCircuit(scene,track),city=createRiviera(scene,track);
 const shadow=projectedShadow(),rubber=tyreMarks(scene),sparks=barrierSparks(scene);
 const models=grid.map(([,color,accent,number],i)=>{
   const g=new T.Group(),model=createFormula({color,accent,number,detail:i===7});
   const base=shadow.clone();base.position.y=.018;
   const cast=shadow.clone();cast.material=cast.material.clone();cast.material.opacity=.47;
   cast.scale.set(.94,1,1.19);
   g.add(model,base,cast);scene.add(g);return {g,model,cast,base};
 });
 const ghost=createGhost(scene);
 const paint=models[7].model.getObjectByName('paint').material;
 let quality=1,frames=0,slow=0,follow=0,pull=0,look=0,bend=0;
 function resize(){
   if(!innerWidth||!innerHeight)return;
   camera.aspect=innerWidth/innerHeight;
   renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,Math.sqrt(2550000/(innerWidth*innerHeight)))*quality);
   renderer.setSize(innerWidth,innerHeight,false);camera.updateProjectionMatrix();
 }
 await loaded;
 function render(r,state,dt,time,lights,trial,cam,mouse){
   const p=r.p,s=p.s,heading=track.heading(s),pitch=track.grade(s);
   const menu=state==='grid',portrait=clamp(1/camera.aspect-.92,0,1.6);
   const open=state==='lights'?1-T.MathUtils.smootherstep(time,0,1.75):menu?1:0;
   const position=track(s,p.x),front=new T.Vector3(sin(heading),0,-cos(heading));
   const right=new T.Vector3(cos(heading),0,sin(heading));
   route.update(s,time,lights,p.v,state==='race'&&r.guide&&!r.rear);city.update(s,time);
   ghost.update(r.elapsed,trial&&state==='race',p);
   paint.color.setHex(p.color);
   rubber(r,state==='race');sparks(r);
   for(const {g} of models)g.visible=false;
   for(const car of r.cars){
     if(abs(gap(car,p))>390)continue;
     const {g,model,cast,base}=models[car.id];
     const a=track.heading(car.s),drift=car.yaw||0;
     g.visible=true;g.position.copy(track(car.s,car.x));
     g.rotation.set(track.grade(car.s),-a,0,'YXZ');
     model.rotation.y=base.rotation.y=cast.rotation.y=-drift;
     const steering=car===p&&!r.assisted?p.steer:car.steer*.63+track.curve(car.s)*13;
     model.userData.update(dt,car.v,steering,car.brake,car.boost,car);
     cast.position.set(.46*cos(a)+sin(a),.013,cos(a)-.46*sin(a));
   }
   const easing=1-Math.exp(-dt*6);
   if(menu){follow=0;pull=0;bend=0}
   follow=lerp(follow,clamp(p.yaw||0,-.85,.85),1-Math.exp(-dt*14));pull=lerp(pull,p.boost?1:0,easing);
   look=lerp(look,mouse.x,1-Math.exp(-dt*2.4));
   const shake=(r.impact*.092+.024*r.shake)*sin(time*81)+.003*sin(time*49)*p.v/80;
   const preview=10+p.v*.23;
   bend=lerp(bend,.56*track.curve(s+preview)+.44*track.curve(s+preview+18),1-Math.exp(-dt*9));
   const turn=bend;
   const tv=cam===1;
   const behind=tv?.19:6.52+portrait*1.75+p.v*.005+pull*.37;
   const up=tv?1.19:1.58+.28*portrait+.0045*p.v;
   // Keep the chase camera behind the driver's heading. Limit the offset
   // near walls so the camera can't look back through the catch fencing.
   const angleBack=tv?p.yaw||0:follow*.84;
   const along=behind*cos(angleBack);
   const backOffset=clamp(p.x-behind*sin(angleBack)-.5*track.curve(s)*along*along,-9.15,9.15);
   const distanceScale=clamp(1-track.curve(s)*p.x,.78,1.22);
   const racePos=track(s-along/distanceScale,backOffset);
   const gaze=Math.atan2(position.x-racePos.x,racePos.z-position.z)-heading;
   const chaseYaw=tv?(p.yaw||0):Math.atan2(sin(gaze),cos(gaze));
   racePos.y+=up+shake+.04*r.pressure+(tv?.2:1.2)*(p.pitch||0);
   const desktop=camera.aspect>1;
   const distance=desktop?7.09+Math.max(0,1.74-camera.aspect)*1.9:6.72+portrait*1.93;
   const angle=Math.min((desktop?.52:.68)+.105*sin(time*.29)+look*.10,Math.asin(6.35/distance));
   const gridPos=position.clone().addScaledVector(front,-cos(angle)*distance).addScaledVector(right,sin(angle)*distance);
   gridPos.y+=1.29+.32*portrait+.09*sin(time*.51)+mouse.y*.1;
   camera.position.copy(racePos).lerp(gridPos,open);
   const xPitch=(tv?-.143:-.113+portrait*.008)+(p.pitch||0)*(tv?.65:.22);
   const gridAim=desktop?.242+Math.min(.05,(camera.aspect-1.67)*.073):.021;
   camera.rotation.set(pitch+lerp(xPitch,-.096+portrait*.057,open),
     -heading+lerp(-chaseYaw-(r.assisted?turn*(tv?3.2:5.6):0),angle+gridAim,open),
     r.impact*.019*sin(time*67)+(p.roll||0)*(tv?.38:.17)-clamp(turn*p.v*.026,-.02,.02),'YXZ');
   camera.fov=lerp((tv?63:46)+portrait*6+p.v*.065+3.8*pull,39+portrait*19+10*(1-T.MathUtils.smoothstep(camera.aspect,1.04,1.70)),open);
   if(r.rear&&state==='race'){
     camera.position.copy(position).addScaledVector(front,-2.5);
     camera.position.y+=1.45;
     camera.rotation.set(-pitch-.093,Math.PI-heading,0,'YXZ');
     camera.fov=72+portrait*10;
   }
   camera.updateProjectionMatrix();
   sky.position.copy(camera.position);
   renderer.render(scene,camera);
   if(state==='race'){
     if(dt>.029)slow++;
     if(++frames%110===0){
       if(slow>67&&quality>.64){quality*=.82;resize()}
       slow=0;
     }
   }
 }
 return {render,resize,ghost};
}
