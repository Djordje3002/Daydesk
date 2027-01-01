import {lineAt,limit} from './race.js?v=5';
import * as T from './vendor/three.module.js';

// A single periodic texture stores aggregate, water distribution and two
// independent components of the micro-normal. Mips keep it stable at speed.
function tarmacNoise() {
  const size = 512, last = size - 1;
  const bytes = new Uint8Array(size * size * 4);
  let seed = 41931;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const noise = Float32Array.from({ length: size * size }, random);
  function value(x, y, scale) {
    const x0 = x & -scale, y0 = y & -scale;
    const x1 = (x0 + scale) & last, y1 = (y0 + scale) & last;
    let u = (x - x0) / scale, v = (y - y0) / scale;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const a = noise[y0 * size + x0], b = noise[y0 * size + x1];
    const c = noise[y1 * size + x0], d = noise[y1 * size + x1];
    return (a + u * (b - a)) * (1 - v) + (c + u * (d - c)) * v;
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      bytes[i] = 255 * (0.59 * random() + 0.23 * value(x,y,2) + 0.18 * value(x,y,8));
      bytes[i+1] = 255 * (0.39 * value(x,y,128) + 0.29 * value(x,y,64) +
                           0.17 * value(x,y,32) + 0.09 * value(x,y,16) + 0.06 * value(x,y,4));
      bytes[i+2] = 255 * (0.38 * value(x,y,8) + 0.35 * value(x,y,4) + 0.27 * random());
      bytes[i+3] = 255 * (0.46 * value(y,x,16) + 0.24 * value(y,x,4) + 0.30 * random());
    }
  }
  const texture = new T.DataTexture(bytes, size, size);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.anisotropy = 4;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Distances in the road shader are in metres, lateral first. Markings use
// pixel footprints to keep distant grid paint and the kerbs stable at speed.
const vertexShader = /* glsl */`
 #include <common>
 #include <fog_pars_vertex>
 attribute vec4 tyreLine;
 attribute float targetSpeed;
 varying vec4 lineData;
 varying float target;
 varying vec2 st;
 varying vec3 world;
 void main(){
   lineData=tyreLine;target=targetSpeed;
   st=uv;
   world=position;
   vec4 mvPosition=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
 }`;

const fragmentShader = /* glsl */`
 #include <common>
 #include <fog_pars_fragment>
 varying vec4 lineData;
 varying float target;
 varying vec2 st;
 varying vec3 world;
 uniform sampler2D asphalt;
 uniform float lap;
 uniform float carProgress,carSpeed,showLine;
 float mark(float d,float w,float px){
   return 1.-smoothstep(w-.5*px,w+.5*px+.001,abs(d));
 }
 float grid(float x,float s,vec2 px){
   float along=mod(s+8.,16.)-8.;
   float across=abs(x);
   float front=mark(along-1.72,.063,px.y)*mark(across,1.33,px.x);
   float ends=mark(across-1.27,.06,px.x)*mark(along-1.13,.6,px.y);
   float tyre=mark(across-1.27,.06,px.x)*mark(along+1.94,.38,px.y);
   return max(front,max(ends,tyre));
 }
 void main(){
   float x=st.x, ax=abs(x);
   float s=mod(st.y+lap*.5,lap)-lap*.5;
   vec2 px=min(fwidth(st),vec2(.46,.85));
   vec4 grain=texture2D(asphalt,st*.4);
   vec4 stones=texture2D(asphalt,st*.11);
   vec4 roadPatch=texture2D(asphalt,st*vec2(.083,.023));
   float grit=grain.r-.5+.68*(stones.r-.5);
   float rough=roadPatch.g-.46;
   float wear=texture2D(asphalt,st*vec2(2.5,.021)).b-.5;
   float seams=mark(mod(x+1.8+.016*(roadPatch.a-.5),3.6)-1.8,.014,px.x+.016);
   float start=1.-smoothstep(130.,205.,abs(s));
   float line=x-lineData.x;
   float bend=lineData.y;

   // Two darkened racing grooves and feathered rubber dust off the line.
   float contact=(1.-smoothstep(.14,.53,abs(abs(line)-.79+.07*rough)));
   float blanket=1.-smoothstep(1.,3.6,abs(line));
   float twin=1.-smoothstep(.12,.45,abs(abs(ax-3.1)-.78+.09*rough));
   float deposits=blanket*(.12+.18*bend)+contact*(.21+.28*bend)+start*twin*.22;
   deposits*=.85+1.05*wear+.6*rough;
   float debris=smoothstep(4.7,6.7,ax)*smoothstep(.72,.91,stones.r)*bend;
   vec3 color=vec3(.082,.083,.089)*(1.+.84*grit+.77*rough+.4*wear);
   color*=max(.18,1.-deposits-.46*seams-.78*debris);
   // Shoulder paint, occasionally a rubber-blackened ribbed kerb.
   vec3 ivory=vec3(.86,.837,.77);
   vec3 red=vec3(.83,.026,.009);
   float raised=smoothstep(.04,.36,bend);
   float outer=smoothstep(7.08,7.13,ax);
   vec3 shoulder=mix(vec3(.111,.125,.146),vec3(.036,.23,.234),.2+.8*raised);
   shoulder=mix(shoulder,ivory,.84*mark(ax-9.5,.08,px.x));
   color=mix(color,shoulder*(.84+.62*grit+.51*rough),outer);
   float rib=mod(st.y,2.0);
   float band=mark(rib-.5,.5,px.y);
   vec3 kerb=mix(ivory,red,band);
   kerb*=.94+.65*grit-.14*mark(mod(st.y+.5,1.)-.5,.034,px.y+.044)-.5*smoothstep(7.9,8.14,ax);
   color=mix(color,kerb,raised*mark(ax-7.63,.53,px.x));
   float paint=mark(ax-6.98,.094,px.x);
   if(s>-70. && s<-4.) {
     float slot=x<0.?grid(x+3.1,s+8.,px):grid(x-3.1,s,px);
     if((x<0. && s>-61.) || (x>0. && s<-9.))paint=max(paint,slot);
   }
   if(abs(s)<1.3) {
     float checker=mod(floor(x*2.)+floor(s*2.),2.);
     color=mix(color,mix(vec3(.018),ivory,checker)*(.92+.46*grit),mark(s,.5,px.y));
     paint=max(paint,mark(abs(s)-.58,.055,px.y));
   }
   // Yellow nose markers are visible at the edge of each driver's slot.
   float yellow=mark(ax-4.77,.25,px.x)*mark(mod(s+(x<0.?-1.41:6.59),16.)-8.,.05,px.y);
   if(s>-66. && s<-4.) color=mix(color,vec3(.98,.56,.02),yellow);
   color=mix(color,ivory*(.92+.52*grit+.28*rough),paint*smoothstep(.06,.28,stones.r));

   // Raking light from the setting sun. Shadow direction follows the local
   // track tangent, so the sunward fence changes sides around the circuit.
   float lateral=lineData.z;
   float longitudinal=lineData.w;
   float fence=10.+x*(lateral>0.?-1.:1.);
   float fenceShadow=1.-smoothstep(abs(lateral)*3.0,abs(lateral)*3.0+.3,fence);
   float post=mark(mod(st.y+fence*longitudinal/max(.11,abs(lateral)),4.)-2.,.07,px.y+.12);
   float catchNet=1.-smoothstep(abs(lateral)*10.6,abs(lateral)*10.6+.18,fence);
   float roof=(1.-smoothstep(-3.2,-2.45,x+.06*rough))*start;
   float crossbar=mark(s+13.,3.17,px.y+.56);
   float shadow=max(max(roof,fenceShadow),max(crossbar,catchNet*(.12+.47*post)));
   color*=mix(vec3(1.14,1.,.86),vec3(.40,.47,.61),shadow);
   color*=1.-.82*smoothstep(9.3,10.,ax);
   vec3 viewDir=normalize(cameraPosition-world);
   vec3 halfDir=normalize(vec3(-.388,.283,-.878)+viewDir);
   float spec=pow(max(.001,halfDir.y),12.)*.19+pow(max(.001,halfDir.y),3.)*.078;
   color+=vec3(1.,.69,.38)*spec*(1.-shadow)*(.43+grit+.44*rough+.23*deposits);
   float ahead=mod(st.y-carProgress+lap,lap);
   float guideAlpha=showLine*smoothstep(4.,10.,ahead)*(1.-smoothstep(67.,110.,ahead));
   if(guideAlpha>0. && abs(line)<1.6){
     float excess=carSpeed-target;
     vec3 ink=mix(vec3(.02,.86,.61),vec3(1.,.56,.018),smoothstep(-6.,.4,excess));
     ink=mix(ink,vec3(1.,.038,.015),smoothstep(.4,4.,excess));
     float chevron=mod(st.y+abs(line)*1.12,5.2)-2.6;
     float stroke=mark(chevron,.46,px.y+.05)*mark(line,.85,px.x+.04);
     float glow=1.-smoothstep(.1,1.4,abs(line));
     color=mix(color,ink,guideAlpha*(.69*stroke+.085*glow));
   }
   gl_FragColor=vec4(max(color,vec3(.001)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }`;

// One atlas for all signage, letters, safety flags and solid-color trim.
const brands=[
 ['APEX','#ee301d','#fff9ee'],['RIVIERA','#112035','#ffefd9'],
 ['VENTO','#f4eddf','#162235'],['APEX','#171923','#ff4a22'],
 ['RIVIERA','#ebefe9','#0c2940'],['VENTO','#087477','#d9ffec']
];
function artwork(){
 const c=document.createElement('canvas'); c.width=2048; c.height=2048;
 const ctx=c.getContext('2d');
 function rect(x,y,w,h,col){
   ctx.fillStyle=col;ctx.fillRect(x,y,w,h);
 }
 function text(x,y,str,font,col,w){
   ctx.font=font;ctx.textAlign='center';ctx.fillStyle=col;ctx.fillText(str,x,y,w);
 }
 function diamonds(x,y,col){
   ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.56,1,0,0);
   for(let i=0;i<3;i++)rect(i*46,0,32,134,col);
   ctx.restore();
 }
 rect(0,0,2048,2048,'#ffffff');
 for(let i=0;i<brands.length;i++){
   const [title,bg,ink]=brands[i], y=256*i;
   rect(0,y,2048,256,bg);
   for(const x of [0,1024]){
     if(title==='APEX')diamonds(x+198,y+54,ink);
     text(x+(title==='APEX'?610:512),y+192,title,'italic 1000 190px Arial',ink,805);
   }
 }
 rect(0,1536,2048,256,'#111b29');
 rect(0,1767,2048,26,'#e6321e');
 for(const x of [110,430,750,1070,1390,1710]){
   rect(x,1568,178,4,'#5e6676');
 }
 diamonds(210,1592,'#ff4225');
 text(1144,1715,'R I V I E R A    G R A N D    P R I X','italic 1000 129px Arial','#fff7eb',1500);
 for(let n=0;n<3;n++){
   const x=n*384;
   rect(x,1792,384,256,'#142132');rect(x+7,1799,370,242,'#fffdf5');
   text(x+192,1997,String((n+1)*50),'900 218px Arial','#131b25',336);
 }
 for(let x=0;x<8;x++)for(let y=0;y<4;y++){
   rect(1152+x*64,1792+y*64,64,64,(x+y)%2?'#fffff1':'#121920');
 }
 const map=new T.CanvasTexture(c);
 map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 return map;
}
const colors = new Map();
function swatch(hex) {
  if (!colors.has(hex)) colors.set(hex,new T.Color(hex));
  return colors.get(hex);
}

// All the fixtures in a sector share one indexed geometry. The varying
// brightness of each facet is baked in, including the shaded undersides.
class Batch {
  constructor() {
    this.points = [];
    this.tint = [];
    this.uv = [];
    this.indices = [];
  }
  quad(a,b,c,d,hex,light=1,tile=[1840,1880,1856,1896]) {
    const color = swatch(hex);
    const n = this.points.length / 3;
    const l = typeof light === 'number' ? light : light[0];
    const u = typeof light === 'number' ? light : light[1];
    for (const p of [a,b,c,d]) {
      const brightness = (p===a || p===b) ? l : u;
      this.points.push(p.x,p.y,p.z);
      this.tint.push(color.r*brightness,color.g*brightness,color.b*brightness);
    }
    const [x1,y1,x2,y2]=tile.map(v=>v/2048);
    this.uv.push(x1,1-y2,x2,1-y2,x2,1-y1,x1,1-y1);
    this.indices.push(n,n+1,n+2,n+2,n+3,n);
  }
  // Beams can taper and slope in all three dimensions.
  beam(start,end,width,depth,hex,top=width,topDepth=depth) {
    const axis = end.clone().sub(start).normalize();
    const side = Math.abs(axis.y) > .99 ? new T.Vector3(1,0,0) :
      new T.Vector3(-axis.z,0,axis.x).normalize();
    const across = side.clone().cross(axis).normalize();
    function corner(p,w,h) {
      return p.clone().addScaledVector(side,w*.5).addScaledVector(across,h*.5);
    }
    const a = corner(start,-width,-depth), b = corner(start,width,-depth);
    const c = corner(start,width,depth), d = corner(start,-width,depth);
    const e = corner(end,-top,-topDepth), f = corner(end,top,-topDepth);
    const g = corner(end,top,topDepth), h = corner(end,-top,topDepth);
    this.quad(a,b,f,e,hex,.45);
    this.quad(b,c,g,f,hex,.68);
    this.quad(c,d,h,g,hex,1.1);
    this.quad(d,a,e,h,hex,.82);
    this.quad(e,f,g,h,hex,1.08);
    this.quad(a,b,c,d,hex,.55);
  }
  mesh(material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv,2));
    geo.setIndex(this.indices);
    return new T.Mesh(geo,material);
  }
}

// Opposite walls have opposite UV directions so both are legible on approach.
function wall(batch,net,track,s,end,side){
 const at=(x,y,u=s)=>track(u,side*x,y);
 function strip(x,h,d,y,col,light=1,tile){
   batch.quad(at(x,h),at(x,h,end),at(d,y,end),at(d,y),col,light,tile);
 }
 const pit=s<205||s>track.lengthMeters-210;
 const step=Math.floor(s/4);
 const block=pit?Math.floor(s/56):Math.floor(s/92);
 const brand=pit?(side>0?1:0):(block+(side>0?1:0))%6;
 const face=brand*256;
 const lighting=side===1?1.08:.78;
 const ad=pit||step%23<15;
 strip(9.96,-.12,9.96,.13,0x49454a,[.17,.74]);
 if(ad){
   strip(9.96,.13,9.96,1.21,0xffffff,[.69*lighting,lighting],
     side<0?[7,face+4,1018,face+252]:[1018,face+4,7,face+252]);
 }else{
   // Corrugated three-tier galvanized barriers.
   for(let j=0;j<3;j++){
     const y=.13+.36*j;
     strip(10,y,9.92,y+.09,0x565257);
     strip(9.92,y+.09,9.92,y+.19,0xb3aead);
     strip(9.92,y+.19,10,y+.29,0xe9dfd3);
     strip(10,y+.29,10,y+.36,0x635f61);
   }
 }
 strip(9.96,1.21,10.24,1.23,0xb3afa7);
 strip(10.24,1.23,10.24,-.2,0x535256);
 batch.beam(at(10.10,1.19),at(10.10,3.68),.088,.088,0x67676d);
 batch.beam(at(10.10,3.68),at(9.72,4.34),.078,.078,0x646369);
 batch.beam(at(9.72,4.34),at(9.72,4.34,end),.046,.044,0x38373b);
 batch.beam(at(10.1,3.68),at(10.1,3.68,end),.058,.043,0x5b595d);
 if(step%6===0) batch.beam(at(10.1,1.22),at(10.1,3.68,end),.052,.045,0x777478);
 net.quad(at(10.08,1.22),at(10.08,1.22,end),at(10.08,3.68,end),at(10.08,3.68),0x191925,1,[0,0,8192,5060]);
 net.quad(at(10.08,3.68),at(10.08,3.68,end),at(9.72,4.34,end),at(9.72,4.34),0x252631,1,[0,0,8192,1516]);

 if(step%(pit?6:14)===2&&s>12&&end<track.lengthMeters-10){
   const flagColor=[0xf0361b,0xffefe0,0x124660][step%3];
   batch.beam(at(10.1,3.52),at(10.1,6.78),.069,.066,0xe2ded3);
   const edge=(i,v)=>at(10.1-.06*i-.13*Math.sin(i*1.35+v*.32),6.71-v*.85-.07*Math.sin(i*.59),s+i*.243);
   const checker=pit&&side<0;
   for(let i=0;i<7;i++){
     const tile=checker?[1154+i*72,1794,1226+i*72,2046]:undefined;
     batch.quad(edge(i,1),edge(i+1,1),edge(i+1,0),edge(i,0),checker?0xffffff:flagColor,.85+.29*Math.cos(i*1.28),tile);
   }
 }
}

function meshFabric(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');
 ctx.lineWidth=1.05;ctx.strokeStyle='#fff';ctx.beginPath();
 for(let i=0;i<8;i++){
   ctx.moveTo(i*16,0);ctx.lineTo(i*16,128);
   ctx.moveTo(0,i*16);ctx.lineTo(128,i*16);
 }
 ctx.stroke();
 const map=new T.CanvasTexture(c);map.anisotropy=4;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 return new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,depthWrite:false,
   transparent:true,opacity:.67,forceSinglePass:true});
}

function board(batch,track,s,side,n){
 const p=(x,y)=>track(s,x+side*8.75,y);
 batch.beam(p(1.42*side,2.92),p(-.88*side,2.92),.077,.082,0x5d5b58);
 batch.quad(p(-.91,1.71),p(.91,1.71),p(.91,2.9),p(-.91,2.9),0xffffff,1,[n*384+1,1793,n*384+383,2046]);
}

function overhead(batch,track,s,start){
 const p=(x,y,d=0)=>track(s+d,x,y);
 for(const side of [-1,1]){
   const xx=side*9.69;
   for(const d of [-.45,.45]){
     batch.beam(p(xx,0,d),p(xx,7.45,d),.28,.20,0x69676b);
   }
   for(let i=0;i<8;i++){
     batch.beam(p(xx,.65+i*.84,i%2?.45:-.45),p(xx,1.49+i*.84,i%2?-.45:.45),.093,.1,0x96918c);
   }
 }
 for(const h of [5.34,7.46]){
   for(const d of [-.45,.45])batch.beam(p(-9.86,h,d),p(9.86,h,d),.18,.18,0x939092);
 }
 for(let i=-9;i<10;i++){
   batch.beam(p(i,5.33,-.44),p(i+1,5.33,.44),.12,.1,0xbcb5a9);
   batch.beam(p(i,5.33,.44),p(i+1,7.44,.44),.12,.1,0xbcb5a9);
 }
 const row=start?1536:256*(Math.floor(s/54)%6);
 batch.quad(p(-9.85,5.36,-.556),p(9.85,5.36,-.556),p(9.85,7.46,-.556),p(-9.85,7.46,-.556),
   0xffffff,1.14,[4,row+3,2044,row+253]);
}

function starter(group,batch,track){
 overhead(batch,track,8,true);
 const p=(x,y,d=0)=>track(8+d,x,y);
 const lights=[];
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64);
 grad.addColorStop(0,'white');grad.addColorStop(.34,'rgba(255,255,255,.7)');grad.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(c);
 const lens=new T.CircleGeometry(.215,24);
 for(let i=0;i<5;i++){
   const x=(i-2)*.79;
   batch.beam(p(x,4.05),p(x,5.4),.675,.54,0x191a1d);
   batch.beam(p(x,4.06,-.293),p(x,5.27,-.293),.608,.054,0x0c0c0f);
   const led=new T.MeshBasicMaterial({color:0x421b15,toneMapped:false});
   const glow=new T.SpriteMaterial({transparent:true,opacity:0,map:halo,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
   for(const h of [4.39,4.95]){
     batch.beam(p(x-.28,h+.249,-.44),p(x+.28,h+.249,-.44),.262,.048,0x202123);
     const bulb=new T.Mesh(lens,led);
     bulb.position.copy(p(x,h,-.325));
     const aura=new T.Sprite(glow);aura.position.copy(p(x,h,-.47));aura.scale.set(.94,.94,1);
     group.add(bulb,aura);
   }
   lights.push({led,glow});
 }
 return count=>{
   const green=count===-1;
   lights.forEach(({led,glow},i)=>{
     const on=green||count>i;
     led.color.setHex(green?0x20ff87:on?0xff260e:0x461b1a);
     glow.color.copy(led.color);glow.opacity=on?.83:0;
   });
 };
}

export function createCircuit(scene,track){
 const L=track.lengthMeters;
 const road=new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),
   lap:{value:L},carProgress:{value:0},carSpeed:{value:0},showLine:{value:0},asphalt:{value:tarmacNoise()}},vertexShader,fragmentShader,fog:true});
 const hardware=new T.MeshBasicMaterial({map:artwork(),vertexColors:true,side:T.DoubleSide});
 const wire=meshFabric();
 const sectors=[];
 const lights=new T.Group(), truss=new Batch();
 const setLights=starter(lights,truss,track);
 lights.add(truss.mesh(hardware));scene.add(lights);
 const braking=[];
 let prev=-200;
 for(let s=1;s<L;s++){
   const strength=Math.abs(track.curve(s));
   if(strength<.009||strength<=Math.abs(track.curve(s-1))||strength<=Math.abs(track.curve(s+1))||s-prev<193)continue;
   prev=s;
   for(let n=0;n<3;n++) braking.push({s:s-26-50*(n+1),side:-Math.sign(track.curve(s)),n});
 }

 const span=128;
 for(let start=0;start<L;start+=span){
   const end=Math.min(L,start+span),group=new T.Group(),batch=new Batch(),fence=new Batch();
   const pos=[],uv=[],line=[],targets=[],idx=[];
   const offsets=[-10.08,-8.17,-8.01,-7.17,-7.05,0,7.05,7.17,8.01,8.17,10.08];
   const stride=offsets.length;
   for(let s=start;s<=end;s++){
     const tangent=track(s+1).sub(track(s-1)).setY(0).normalize();
     const lateral=.42*tangent.z-tangent.x,along=-.42*tangent.x-tangent.z;
     const bend=T.MathUtils.smoothstep(Math.abs(track.curve(s)),.001,.013);
     const ideal=lineAt(s),target=limit(s+5);
     for(let i=0;i<stride;i++){
       const x=offsets[i],h=(Math.abs(x)===7.17||Math.abs(x)===8.01)?.047*bend:0;
       const point=track(s,x,h);
       pos.push(point.x,point.y,point.z);uv.push(x,s);line.push(ideal,bend,lateral,along);targets.push(target);
       if(i>0&&s>start){
         const j=(s-start)*stride+i;
         idx.push(j-stride-1,j-stride,j-1,j-1,j-stride,j);
       }
     }
     if(s<end && s%4===0)for(const side of [-1,1])wall(batch,fence,track,s,Math.min(s+4,end),side);
   }
   for(const b of braking)if(b.s>=start&&b.s<end)board(batch,track,b.s,b.side,b.n);
   for(const s of [967,1690,2560])if(s>=start&&s<end)overhead(batch,track,s,false);
   const geo=new T.BufferGeometry();
   geo.setIndex(idx);
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('targetSpeed',new T.Float32BufferAttribute(targets,1));
   geo.setAttribute('tyreLine',new T.Float32BufferAttribute(line,4));
   group.add(new T.Mesh(geo,road),batch.mesh(hardware),fence.mesh(wire));
   const mid=track((start+end)/2);
   sectors.push({group,mid});scene.add(group);
 }
 function update(s,time,lightCount=0,speed=0,guide=false){
   road.uniforms.carProgress.value=((s%L)+L)%L;
   road.uniforms.carSpeed.value=speed;
   road.uniforms.showLine.value=guide?1:0;
   const eye=track(s);
   for(const {group,mid} of sectors)group.visible=mid.distanceToSquared(eye)<650*650;
   lights.visible=track(8).distanceToSquared(eye)<625*625;
   setLights(lightCount);
 }
 update(0);
 return {update};
}
