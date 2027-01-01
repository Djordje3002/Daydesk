import * as T from './vendor/three.module.js';

const {sin,cos,PI,abs,min,max}=Math;
const TAU=2*PI;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const palette=new Map();
function tint(hex) {
  if(!palette.has(hex))palette.set(hex,new T.Color(hex));
  return palette.get(hex);
}

// Bake directional highlights and contact shade into a few large triangle batches.
class Batch {
  pos=[]; rgb=[]; uv=[]; idx=[];
  face(a,b,c,d,hex,light=1,u=1,t=1,base=1){
    const i=this.pos.length/3,col=tint(hex);
    for(const p of [a,b,c,d]){
      this.pos.push(p.x,p.y,p.z);
      const k=light*((p===a||p===b)?base:1);
      this.rgb.push(col.r*k,col.g*k,col.b*k);
    }
    this.uv.push(0,0,u,0,u,t,0,t);
    this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  box(p,x,y,z,w,h,l,col,k=1){
    const a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2,e=y+h;
    const A=p(a,y,c),B=p(b,y,c),C=p(b,y,d),D=p(a,y,d);
    const E=p(a,e,c),F=p(b,e,c),G=p(b,e,d),H=p(a,e,d);
    this.face(A,B,F,E,col,.58*k);
    this.face(B,C,G,F,col,.65*k);
    this.face(C,D,H,G,col,k);
    this.face(D,A,E,H,col,.86*k);
    this.face(E,F,G,H,col,1.25*k);
    this.face(A,B,C,D,col,.34*k);
  }
  beam(a,b,r,col,k=1){
    const dir=b.clone().sub(a).normalize();
    const h=dir.clone().cross(abs(dir.y)<.98?v(0,1,0):v(1,0,0)).setLength(r);
    const n=dir.clone().cross(h);
    this.face(a.clone().sub(h),a.clone().add(h),b.clone().add(h),b.clone().sub(h),col,k);
    this.face(a.clone().sub(n),a.clone().add(n),b.clone().add(n),b.clone().sub(n),col,.81*k);
  }
  finish(parent,material) {
    if(!this.idx.length)return;
    const g=new T.BufferGeometry();
    g.setIndex(this.idx);
    for(const [name,array,size] of [['position',this.pos,3],['color',this.rgb,3],['uv',this.uv,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(array,size));
    const m=new T.Mesh(g,material);
    parent.add(m);
    return m;
  }
}
function canvas(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(el);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;
  return tex;
}
function finish(map,cut=false){
  return new T.MeshBasicMaterial({map:map||null,vertexColors:true,side:T.DoubleSide,alphaTest:cut?.35:0});
}
function makeTextures(rand){
  const choose=a=>a[Math.floor(rand()*a.length)];
  const flats=canvas(1024,1024,(c,w,h)=>{
    c.fillStyle='#e7d9c1';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=128){
      for(let x=0;x<w;x+=128){
        c.fillStyle='#2a292e';c.fillRect(x+6,y,118,110);
        const g=c.createLinearGradient(x,y,x+75,y+112);
        g.addColorStop(0,choose(['#86939a','#3e5261','#666c76','#7a8390','#444a53']));
        g.addColorStop(.65,rand()<.12?'#e59b55':'#253141');
        g.addColorStop(1,'#141721');
        c.fillStyle=g;c.fillRect(x+16,y+2,104,108);
        if(rand()<.52){c.fillStyle='#ddd6c387';c.fillRect(x+17,y+3,12+rand()*63,104)}
        c.fillStyle='#161a25';c.fillRect(x+64,y,4,112);
        if(rand()<.16){c.fillStyle='#ffdf95';c.fillRect(x+34,y+19,60,5)}
      }
      const g=c.createLinearGradient(0,y,0,y+43);
      g.addColorStop(0,'#0b0c12ce');g.addColorStop(1,'#0b0c1200');
      c.fillStyle=g;c.fillRect(0,y,w,43);
      c.fillStyle='#91a4aa99';c.fillRect(0,y+74,w,37);
      c.fillStyle='#fff5db';c.fillRect(0,y+71,w,3);
      for(let x=0;x<w;x+=64)c.fillRect(x,y+72,2,43);
      c.fillStyle='#241e2c';c.fillRect(0,y+119,w,9);
    }
  });
  const fans=canvas(2048,128,(c,w,h)=>{
    for(let x=0;x<w;x+=44){
      const y=rand()*24+8;
      const col=choose(['#cf3535','#381928','#f5ae61','#394555','#272a3c','#ff4b34','#354273','#e8e5de','#f59734','#e5332e','#596378','#252235','#cbccd9']);
      c.fillStyle=col;
      c.beginPath();c.ellipse(x+21,y+78,22,51,0,0,TAU);c.fill();
      c.fillStyle=choose(['#9e6451','#daa478','#f1c198','#825448']);c.beginPath();c.ellipse(x+21,y+20,12,15,0,0,TAU);c.fill();
      c.fillStyle=rand()>.62?col:'#32282a';c.beginPath();c.arc(x+21,y+18,13,PI,TAU);c.fill();
      if(rand()<.26){c.strokeStyle=col;c.lineWidth=7;c.beginPath();c.moveTo(x+11,y+62);c.lineTo(x+1,y+5);c.stroke()}
      c.fillStyle='#fff3dd40';c.fillRect(x+6,y+42,6,27);
      c.fillStyle='#141325a3';c.fillRect(x+6,y+88,31,40);
    }
  });
  const sign=canvas(2048,128,(c,w,h)=>{
    c.fillStyle='#0b1019';c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      c.fillStyle='#ff4025';c.beginPath();c.moveTo(42+i*64,105);c.lineTo(91+i*64,23);c.lineTo(144+i*64,23);c.lineTo(95+i*64,105);c.fill();
    }
    c.fillStyle='#f9f8ef';c.font='italic 900 84px Arial';c.fillText('APEX   /   RIVIERA',286,94);
    c.fillStyle='#ffcd83';c.font='bold 62px Arial';c.fillText('G R A N D   P R I X',1350,87);
  });
  const pool=canvas(1024,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#c49882');g.addColorStop(.37,'#566377');g.addColorStop(.69,'#384453');g.addColorStop(1,'#141b27');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){
      c.fillStyle='#f7be8221';c.fillRect(i*64,0,rand()*57,h);
      c.fillStyle='#11121c';c.fillRect(i*64,0,5,h);
      c.fillStyle='#fff2d5';c.fillRect(i*64+11,64,44,4);
    }
    for(let j=0;j<35;j++){
      const x=rand()*w,y=170+rand()*25;
      c.fillStyle=choose(['#202331','#56333d','#273038','#e0be95']);
      c.fillRect(x,y,rand()*11+12,89);c.fillRect(x+4,y-14,9,15);
    }
    c.fillStyle='#a6c1d35c';c.fillRect(0,181,w,75);
    c.fillStyle='#fff8e3';c.fillRect(0,178,w,3);
  });
  const palm=canvas(512,128,(c,w,h)=>{
    for(let j=0;j<2;j++){
      const side=j?1:-1;
      for(let i=0;i<94;i++){
        const u=i/94,x=u*w;
        c.strokeStyle=choose(['#273924','#455121','#616530','#6c763b','#74753c','#85824c','#90914f']);
        c.lineWidth=4;c.beginPath();c.moveTo(x,64);
        c.lineTo(min(w,x+15+rand()*59),64+side*(.72+.27*rand())*61*sin((.09+.91*u)*PI)**.64);c.stroke();
      }
    }
    c.fillStyle='#998c50';c.fillRect(0,62,w,4);
  });
  return {wall:finish(flats),fan:finish(fans,true),sign:finish(sign),glass:finish(pool),palm:finish(palm,true),solid:finish()};
}

function stands(b,p,i){
  const m=b.solid,gray=0xb3b3ae,steel=0x364050,scarlet=0xf53525;
  const box=(...args)=>m.box(p,...args);
  box(3.6,-.6,0,9,4,18,0x28313d);
  for(let j=0;j<15;j++){
    const x=-3.7+j*.88,y=3.1+j*.53;
    box(x,y-.48,0,.91,.51,17.98,gray,.63);
    b.fan.face(p(x-.14,y,-8.3),p(x-.14,y,8.3),p(x-.14,y+1.35,8.3),p(x-.14,y+1.35,-8.3),0xffffff,1.1,1,1,.47);
    box(x,y,8.65,1,.13,.64,gray,.57);
  }
  for(const z of [-8.93,8.93]){
    m.beam(p(-4.1,3,z),p(9.6,11.24,z),.26,steel);
    m.beam(p(-4.1,4,z),p(9.6,12.24,z),.05,gray);
    m.beam(p(8,0,z),p(8,14.8,z),.16,steel);
    m.beam(p(4,0,z),p(8,8,z),.13,gray);
    m.beam(p(-4,14,z),p(8,12,z),.12,steel);
    m.beam(p(-4,14,z),p(8,14.8,z),.09,steel);
    for(let j=0;j<6;j++){
      m.beam(p(-4+2*j,14+j*.13,z),p(-2+2*j,13.66-j*.33,z),.072,gray);
    }
  }
  m.face(p(-4.2,14,-9),p(-4.2,14,9),p(9.5,14.9,9),p(9.5,14.9,-9),0x817d7a);
  for(let x=-4;x<10;x+=1.5)box(x,13.83+(x+4)*.066,0,.1,.18,18,steel);
  box(-4.14,13.85,0,.23,.75,18,0xf9f6e6);
  box(-4.3,13.79,0,.1,.095,18,scarlet);
  box(-4.33,2.37,0,.21,1.32,18,steel);
  for(const z of [-6,0,6])box(-4.03,13.45,z,.17,.13,2.6,0xffeaca,4);
  if(i%2===0)lightTower(m,p,7,0,20);
}
function lightTower(m,p,x,z,y){
  m.beam(p(x,0,z),p(x,y,z),.119,0x84919a);
  m.box(p,x,y,z,.32,1.8,3.7,0x2a3341);
  for(let j=0;j<3;j++)for(let n=-3;n<=3;n++)
    m.box(p,x,y+.13+j*.56,z+n*.51,.36,.41,.425,0xffebc6,4.8);
}
function pit(b,p,i){
  const m=b.solid,box=(...args)=>m.box(p,...args);
  const offwhite=0xe8dfd1,steel=0x24303f;
  box(0,-1,0,14,15,18,0x2f3540);
  for(const h of [0,5.3,9,12.8]){
    box(-.5,h,0,15.45,.46,18,offwhite);
    box(-8.27,h+.42,0,.06,.06,18,0xfac99b,2.6);
    if(!h)continue;
    b.glass.face(p(-7.06,h+.43,8.99),p(-7.06,h+.43,-8.99),p(-7.06,h+3.68,-8.99),p(-7.06,h+3.68,8.99),0xffffff,1.1);
    box(-7.3,h+.35,8.88,1.12,3.31,.21,offwhite);
    if(h===9){
      b.fan.face(p(-7.8,h+.38,8.84),p(-7.8,h+.38,-8.84),p(-7.8,h+1.78,-8.84),p(-7.8,h+1.78,8.84),0xf9dfcc);
      box(-8.21,h+1.44,0,.076,.063,18,offwhite);
    }
  }
  box(-.8,16.41,0,16.92,.42,18.01,offwhite);
  box(-9.3,16.2,0,.15,.2,18,steel);
  b.sign.face(p(-8.46,4.51,9),p(-8.46,4.51,-9),p(-8.46,5.64,-9),p(-8.46,5.64,9),0xffffff);
  for(const z of [-6,0,6]){
    box(-7.85,0,z+2.91,1.6,5.3,.19,offwhite);
    box(-7.43,3.76,z,1.28,.2,5.7,[0xc91f14,0x2956ab,0xfab429][abs(i)%3]);
    box(-7.65,3.47,z,.83,.09,3.3,0xffeccc,3);
  }
  if(i%4===0){
    box(2,16.81,0,8,3.15,8,0xa6a4a0);
    m.beam(p(1,19,0),p(1,26,0),.072,steel);
    box(1,26,0,.14,.22,.14,0xff2000,5);
  }
}

function yacht(b,p,l,rand){
  const m=b.solid,w=l*.114,white=0xfff6e3;
  const layers=[[0,1,-.49,.39],[.056,1.07,-.51,.51],[.061,1.08,-.5,.51],[.099,.92,-.41,.31],[.106,.96,-.43,.31],[.139,.78,-.29,.23],[.146,.85,-.32,.23],[.179,.49,-.23,.17],[.187,.55,-.235,.17]];
  const colors=[rand()>.55?0x24303e:0xddd7c9,white,0xaeb5b9,white,0x34465a,white,0x243143,white];
  const section=([y,a,t,z],i)=>{
    const u=i/10;
    return p(w*a*sin(u*PI)**.56,l*y,l*(t+(z-t)*u));
  };
  for(let j=1;j<layers.length;j++){
    for(let side of [-1,1]){
      const strip=(layer,i)=>section([layer[0],layer[1]*side,layer[2],layer[3]],i);
      for(let i=0;i<10;i++){
        m.face(strip(layers[j-1],i),strip(layers[j-1],i+1),strip(layers[j],i+1),strip(layers[j],i),colors[j-1],.72+i*.051);
        if(j%2===0)m.face(strip(layers[j],i),strip(layers[j],i+1),p(0,l*layers[j][0],0),p(0,l*layers[j][0],0),white);
      }
    }
  }
  m.beam(p(0,.18*l,0),p(0,.29*l,-.023*l),.12,white);
  m.beam(p(0,.211*l,-.089*l),p(0,.211*l,.085*l),.12,white);
  if(rand()<.31)m.beam(p(0,.17*l,0),p(0,l*.94,0),.075,white);
}

function palm(b,p,h,rand){
  const m=b.solid;
  const lean=(rand()-.5)*h*.22;
  for(let j=0;j<5;j++)m.beam(p(lean*(j/5)**2,j*h/5,0),p(lean*((j+1)/5)**2,(j+1)*h/5,0),.15-j*.013,j%2?0x624938:0x68523f);
  for(let j=0;j<17;j++){
    const a=TAU*(j*.618+rand()*.04),l=h*(.25+rand()*.16);
    const pitch=j/17*1.3-.68;
    const point=(f,k)=>p(lean+cos(a)*l*f-k*sin(a),h+l*(sin(f*PI)*.236+pitch*f)+k*.72,sin(a)*l*f+k*cos(a));
    const w=l*.16;
    for(let n=0;n<3;n++){
      const u=n/3,t=(n+1)/3;
      const i=b.palm.idx.length/6;
      b.palm.face(point(u,-w),point(t,-w),point(t,w),point(u,w),0xffffff,.58+j*.06);
      const uv=b.palm.uv;
      uv[8*i]=uv[8*i+6]=u;uv[8*i+2]=uv[8*i+4]=t;
    }
  }
}

function tower(b,p,w,d,h,col,rand){
  const m=b.solid;
  const pts=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,z])=>p(x/2,-2,z/2));
  const tops=pts.map(q=>q.clone().add(v(0,h+2,0)));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    b.wall.face(pts[i],pts[j],tops[j],tops[i],col,[.69,.78,1.06,.99][i],(i%2?d:w)/25,(h+2)/26,.66);
  }
  m.box(p,0,h,0,w+.9,.81,d+.9,col);
  m.box(p,0,h+.8,0,w*.55,2.2,d*.54,0x978b87);
  for(let j=0;j<h;j+=13)m.box(p,0,h-j-.03,0,w+.68,.37,d+.68,col);
  if(rand()>.6){
    m.beam(p(0,h,0),p(0,h+7,0),.082,0x585251);
    m.box(p,0,h+7,0,.16,.22,.16,0xff3421,3);
  }
}
function ferris(scene,mats){
  const m=new Batch(),cab=new Batch(),base=new Batch(),r=32;
  const group=new T.Group();
  group.position.set(-44,32,-240);group.rotation.y=.35;
  const wheel=new T.Group();group.add(wheel);scene.add(group);
  const pt=(a,r,z)=>v(r*cos(a),r*sin(a),z);
  for(let k=0;k<80;k++){
    const a=k*TAU/80,b=a+TAU/80;
    for(const z of [-1.36,1.36]){
      for(const l of [r,r-1.6])m.beam(pt(a,l,z),pt(b,l,z),.19,0xeeead9);
      m.beam(pt(a,r,z),pt(b,r-1.6,z),.095,0xdbd7d4);
      if(k%2===0)m.beam(pt(a,1,z),pt(a,r-1.6,z),.064,0xada79d);
      m.beam(pt(a,r+.08,z),pt(b,r+.08,z),.07,0xff994e,3);
    }
    if(k%2===0){
      const pos=pt(a,r,0),p=(x,y,z)=>pos.clone().add(v(x,y,z));
      cab.box(p,0,-1.34,0,2.16,1.72,3.1,0x24354a);
      cab.box(p,0,.38,0,2.29,.28,3.25,k%4?0xed4220:0xffffff);
      cab.box(p,0,-1.52,0,2.2,.4,3.12,0xfff3cf);
    }
  }
  for(const z of [-3,3])for(const x of [-16,16])base.beam(v(0,0,z),v(x,-37,z*2.6),.7,0xf0eee3);
  base.box(v,0,-2,0,4,4,7,0xf5f4e9);
  base.box(v,0,-37,0,51,3.2,24,0xb5aba5);
  m.finish(wheel,mats.solid);base.finish(group,mats.solid);
  const cabins=cab.finish(wheel,mats.solid);
  // Keep the cabins vertical while their attachment points orbit the hub.
  const centers=[];
  for(let i=0;i<40;i++)centers.push(pt(i*TAU/40,r,0));
  const original=cabins.geometry.attributes.position.array.slice();
  return time=>{
    const a=time*.027;wheel.rotation.z=a;
    const attr=cabins.geometry.attributes.position;
    for(let j=0;j<attr.count;j++){
      const center=centers[Math.floor(j/72)],x=original[j*3]-center.x,y=original[j*3+1]-center.y;
      attr.setXY(j,center.x+x*cos(a)+y*sin(a),center.y+y*cos(a)-x*sin(a));
    }
    attr.needsUpdate=true;
  };
}
function sea(scene){
  const n=256,bytes=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*j/n;
    bytes.set([127+10*cos(4*a+b),127+22*sin(11*b+sin(a*7))+12*cos(35*b+sin(a*8)),252,255],4*(n*j+i));
  }
  const normalMap=new T.DataTexture(bytes,n,n);
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
  normalMap.generateMipmaps=true;normalMap.minFilter=T.LinearMipmapLinearFilter;
  normalMap.magFilter=T.LinearFilter;normalMap.repeat.set(130,130);normalMap.needsUpdate=true;
  const plane=new T.Mesh(new T.PlaneGeometry(3100,3100),new T.MeshStandardMaterial({
    color:0x42838a,metalness:.44,roughness:.28,normalMap,normalScale:new T.Vector2(.65,.54)
  }));
  plane.rotation.x=-PI/2;plane.position.set(360,-4,0);scene.add(plane);
  return normalMap;
}
export function createRiviera(scene,track) {
  let seed=491783;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const len=track.lengthMeters,mats=makeTextures(rand),loader=new T.TextureLoader();
  for(const name of ['tree','pine']){
    const tex=loader.load('./assets/'+name+'.webp');tex.colorSpace=T.SRGBColorSpace;
    mats[name]=finish(tex,true);
  }
  const map=sea(scene),spin=ferris(scene,mats);
  const p=(s,d=0,angle=0,fromSea=false)=>{
    const o=track(s,d),a=track.heading(s)+angle,c=cos(a),t=sin(a);
    if(fromSea)o.y=-4.22;
    return (x,y,z)=>v(o.x+x*c+z*t,o.y+y,o.z+x*t-z*c);
  };
  const samples=Array.from({length:Math.ceil(len/4)},(_,i)=>track(i*4));
  function clearance(point,r){
    return !samples.some(q=>(q.x-point.x)**2+(q.z-point.z)**2<(11+r)**2);
  }
  const sections=[];
  const blocks=Math.ceil(len/182);
  const batch=()=>Object.fromEntries(Object.keys(mats).map(key=>[key,new Batch()]));
  const commit=(b,parent)=>{for(const [k,t]of Object.entries(b))t.finish(parent,mats[k])};
  const grove=batch();
  for(let i=-9;i<=7;i++){
    stands(grove,p(i*18,-16,PI),i);
    pit(grove,p(i*18,19.9),i);
  }
  commit(grove,scene);
  const pathWidth=(s,side)=>side>0?31:17+Math.max(0,1-abs(Math.min(s,len-s))/244)*13;
  const ground=(s,k,side,y=0)=>track(s,pathWidth(s,side)*side*k,y-.055);
  for(let sector=0;sector<blocks;sector++){
    const from=sector*len/blocks,to=(sector+1)*len/blocks;
    const b=batch(),m=b.solid;
    for(const side of [-1,1]){
      for(let j=0;j<64;j++){
        const s=from+(to-from)*j/64,t=from+(to-from)*(j+1)/64;
        m.face(track(s,9.86*side,-.055),track(t,9.86*side,-.055),ground(t,1,side),ground(s,1,side),0x928b81,1,1,1,.47);
        m.face(ground(s,1,side,-24),ground(t,1,side,-24),ground(t,1,side),ground(s,1,side),0x9c9489,1,1,1,.21);
      }
      for(let s=from+2;s<to;s+=7+rand()*4){
        if(min(s,len-s)<176)continue;
        const h=rand()*8+6;
        const boulevard=(s>300&&s<550)||(s>1760&&s<1990)||(s>2550&&s<2990);
        if(boulevard&&rand()<.45){
          palm(b,p(s,side*(12.5+rand()*2)),h,rand);
        }else if((side>0||s>610&&s<1550||s>2110&&s<2480)&&rand()<.79){
          const tree=p(s,side*(15+rand()*1.6)),kind=rand()<.35?'pine':'tree';
          const w=min(4.4,h*(kind==='pine'?.265:.44));
          for(const a of [.36,1.93]){
            const dx=w*cos(a),dz=w*sin(a);
            b[kind].face(tree(-dx,-.68,-dz),tree(dx,-.68,dz),tree(dx,h,dz),tree(-dx,h,-dz),0xf3d6bb,.94,1,1,.51);
          }
        }
      }
      for(let s=from+17;s<to;s+=36){
        const marina=(s<555||s>1520&&s<2030||s>2480);
        if(side<0&&marina){
          if(abs(s-240)>49){
            const q=p(s,-(49+rand()*9),.89+rand()*.26,true);
            if(clearance(q(0,0,0),26))yacht(b,q,29+rand()*18,rand);
          }
        }else if(side>0||s>860&&s<1200||s>2120&&s<2320){
          const d=side*(34+rand()*21),q=p(s,d,rand()*.26);
          if(clearance(q(0,0,0),21)){
            const h=11+rand()*rand()*53;
            tower(b,q,15+rand()*9,17+rand()*10,h,[0xffefe0,0xe7bf97,0xddd7d1,0xc8cfdb,0xfffcf7][Math.floor(rand()*5)],rand);
            m.box(q,0,-26,0,26,24,26,0xa8a197);
          }
        }
      }
    }
    const group=new T.Group();commit(b,group);scene.add(group);
    sections.push({group,s:(from+to)/2});
  }
  // Dense skyline on the inland side of the circuit. Omit city blocks
  // traversed by any of the return legs, even on opposite hairpin bends.
  const skyline=batch();
  for(let x=70;x<713;x+=43)for(let z=-373;z<388;z+=44){
    const o=v(x+rand()*15,-4,z+rand()*13);
    if(!clearance(o,48)||rand()>.58)continue;
    const q=(x,y,z)=>v(o.x+x,o.y+y,o.z+z);
    tower(skyline,q,19+15*rand(),17+13*rand(),22+rand()**1.3*81,[0xf5deca,0xbcd1e8,0xffeee2,0xd1d0d3][Math.floor(rand()*4)],rand);
  }
  commit(skyline,scene);
  function update(s,time){
    spin(time);map.offset.y=time*.035;
    const u=(s%len+len)%len;
    for(const section of sections){
      const d=abs(section.s-u);
      section.group.visible=min(d,len-d)<910;
    }
  }
  update(0,0);
  return {update};
}
