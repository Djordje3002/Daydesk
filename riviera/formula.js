// All geometry is in metres, centred between the axles, with -Z forward.
// Static parts are batched by finish. All racers share two sets of geometry.
import * as T from './vendor/three.module.js';

const { sin, cos, PI, abs, max, pow } = Math;
const TAU = 2 * PI;
const lerp = T.MathUtils.lerp;
const spow = (v,p) => Math.sign(v)*pow(abs(v),p);
const cache = new Map();
function map(w,h,paint) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  paint(c.getContext('2d'),w,h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

function slickMap(c,w,h) {
  // A tyre atlas. The first square is projected radially across the
  // sidewall. The second wraps around the contact patch.
  const im=c.createImageData(w,h);
  let seed=74;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const wear=Array.from({length:h},()=>noise()-.5);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const t=y/(h-1),a=TAU*(x-h)/h;
    const i=(x+w*y)*4;
    const rubber=50+14*(noise()-.5)+7*wear[y]+4*sin(a+3*sin(t*8))
      +2.7*sin(a*6+t*15)+1.7*sin(a*32+sin(t*9))+3*sin(48*t);
    let v=x<h?42+9*noise():rubber;
    im.data[i]=v*.96; im.data[i+1]=v*.95; im.data[i+2]=v; im.data[i+3]=255;
  }
  c.putImageData(im,0,0);
  c.save();
  c.translate(h/2,h/2);
  const ring=(r,color,width)=>{
    c.lineWidth=width;c.strokeStyle=color;
    c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  };
  ring(494,'#14151a',4);ring(485,'#43434b',3);ring(464,'#ffdb36',9);
  ring(430,'#242426',3);ring(368,'#16171b',5);ring(360,'#55545c',2);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe043';c.font='italic 900 66px Arial';
  for(let k=0;k<4;k++){
    for(let i=0;i<4;i++){
      c.save();c.rotate((i-1.5)*.121);c.fillText('APEX'[i],0,-412);c.restore();
    }
    c.rotate(PI/2);
  }
  c.fillStyle='#f7e591'; c.fillRect(-76,-375,152,4);
  ring(332,'#111116',42);ring(325,'#60616a',7);
  // The centre of the atlas carries the wheel cover, machined hub and lock.
  c.fillStyle='#20222a';c.beginPath();c.arc(0,0,309,0,TAU);c.fill();
  ring(295,'#9597a5',5);ring(268,'#43444a',4);ring(239,'#0c0e13',15);
  for(let i=0;i<28;i++){
    c.rotate(TAU/28);c.fillStyle='#090b0f';
    c.fillRect(-9,195,18,54);c.fillStyle='#545762';c.fillRect(-9,195,3,51);
  }
  ring(146,'#111419',12);ring(96,'#62646e',10);ring(85,'#13141a',8);
  c.fillStyle='#c9b28d';c.beginPath();
  for(let j=0;j<6;j++)c.lineTo(72*cos(j*PI/3),72*sin(j*PI/3));
  c.closePath();c.fill();
  ring(39,'#554d48',9);ring(17,'#101216',34);
  c.restore();
  c.save();c.beginPath();c.rect(h,0,h,h);c.clip();
  for(let i=0;i<6200;i++){
    const x=h+noise()*h,y=noise()*h;
    c.fillStyle=noise()>.58?'#bdbcbb29':'#100d145a';
    c.fillRect(x,y,1+noise()**6*15,.6+noise()*2);
  }
  c.restore();
}
function wingMap(c,w,h) {
  c.fillStyle='#171920';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=8){
    c.fillStyle='#26272f'; c.fillRect(x+(y%8?4:0),y,4,3);
  }
  const glint=c.createLinearGradient(0,0,0,h);
  ['#838b9b60','#080a1010','#05060c55','#0b0c0f89'].forEach((v,i)=>glint.addColorStop(i/3,v));
  c.fillStyle=glint;c.fillRect(0,0,w,h);
  c.fillStyle='#fffcf5';c.textAlign='center';c.textBaseline='middle';
  c.font='italic 1000 202px Arial';
  c.save();c.translate(w*.5,h*.54);c.scale(1.35,1);
  for(let i=0;i<7;i++)c.fillText('RIVIERA'[i],(i-3)*163,0);
  c.restore();
  for(const side of [-1,1]){
    c.save();c.translate(w*(side<0?.047:.953),h/2);c.transform(1,0,-.26,1,0,0);
    c.fillStyle='#ff3827';c.fillRect(-42,-75,42,150);
    c.fillStyle='#ffba3a';c.fillRect(11,-75,17,150);c.restore();
  }
  c.fillStyle='#98a2a950';c.fillRect(0,0,w,6);
}
function decal(number) {
  return map(512,1024,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#fffced';
    c.font='italic 900 382px Arial';c.fillText(String(number).padStart(2,'0'),256,317,480);
    c.font='italic 900 161px Arial';c.fillText('APEX',256,608,490);
    c.fillRect(28,716,456,16);
    c.beginPath();c.moveTo(100,780);c.lineTo(246,995);c.lineTo(410,780);
    c.lineTo(310,780);c.lineTo(246,884);c.lineTo(191,780);c.fill();
  });
}
function lightMap(c,w,h) {
  c.fillStyle='#2c0200';c.fillRect(0,0,w,h);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    const x=(i+.5)*w/3,y=(j+.5)*h/5;
    const g=c.createRadialGradient(x,y,0,x,y,20);
    g.addColorStop(0,'#fff5cf');g.addColorStop(.34,'#ff7347');g.addColorStop(.56,'#ff2614');g.addColorStop(1,'#930600');
    c.fillStyle=g;c.fillRect(x-w/6,y-h/10,w/3,h/5);
  }
}
function haloMap(c,w,h) {
  const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0,'#ffeac8');g.addColorStop(.16,'#ff241a96');
  g.addColorStop(.65,'#ff100729');g.addColorStop(1,'#ff000000');
  c.fillStyle=g;c.fillRect(0,0,w,h);
}

function makeGeometry(detail) {
  const batches = {};
  function surface(key,n,m,point,keep=false) {
    if(!detail&&!keep) {n=Math.max(1,Math.ceil(n*.55));m=Math.max(1,Math.ceil(m*.55))}
    const b=batches[key]??={position:[],uv:[],index:[],color:[]};
    const first=b.position.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++) {
      const u=i/n,v=j/m;
      const [x,y,z,shade=1,s=u,t=v]=point(u,v);
      b.position.push(x,y,z);b.color.push(shade,shade,shade);b.uv.push(s,t);
      if(i<n&&j<m) {
        const k=first+j*(n+1)+i,l=k+n+1;
        b.index.push(k,k+1,l,l,k+1,l+1);
      }
    }
  }
  function slab(key,x,y,z,w,h,d,shade=1){
    for(const a of [-1,1]){
      surface(key,1,1,(u,v)=>[x+w*(u-.5),y+h*(v-.5),z+a*d/2,shade]);
      surface(key,1,1,(u,v)=>[x+w*(u-.5),y+a*h/2,z+d*(v-.5),shade*(a<0?.46:1)]);
      surface(key,1,1,(u,v)=>[x+a*w/2,y+h*(u-.5),z+d*(v-.5),shade*.86]);
    }
  }
  function oval(key,x,y,z,rx,ry,rz) {
    surface(key,18,10,(u,v)=>[x+rx*cos(TAU*u)*sin(PI*v),y-ry*cos(PI*v),z+rz*sin(TAU*u)*sin(PI*v)]);
  }
  function beam(key,p,q,r,flat=1,sides=6) {
    const a=new T.Vector3(...p),b=new T.Vector3(...q),t=b.clone().sub(a).normalize();
    const e=t.clone().cross(abs(t.y)<.92?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize().multiplyScalar(r);
    const f=t.clone().cross(e).multiplyScalar(flat);
    surface(key,sides,1,(u,v)=>a.clone().lerp(b,v).addScaledVector(e,cos(TAU*u)).addScaledVector(f,sin(TAU*u)).toArray());
  }
  // Sweep superellipse cross sections. Values are [z, centre Y, half-width,
  // half-height, centre X]. Interpolating the sections gives continuous flanks.
  function profile(points,exponent=.8) {
    return (u,v)=>{
      const a=TAU*u,pos=v*(points.length-1),i=Math.min(points.length-2,Math.floor(pos)),t=pos-i;
      const at=k=>points[Math.max(0,Math.min(k,points.length-1))];
      function value(k){
        const a=at(i-1)[k]||0,b=at(i)[k]||0,c=at(i+1)[k]||0,d=at(i+2)[k]||0;
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      }
      return [value(4)+value(2)*spow(cos(a),exponent),value(1)+value(3)*spow(sin(a),exponent),value(0),
        .52+.48*max(0,sin(a))];
    };
  }
  const loft=(key,pts,e=.8,steps=32)=>surface(key,steps,(pts.length-1)*4,profile(pts,e));
  const sides=[-1,1];
  // Floor, front crash structure, abdomen and teardrop engine cover.
  loft('carbon',[[-1.75,.102,.1,.032],[-1.28,.112,.298,.061],[-.79,.082,.725,.043],[-.42,.067,.785,.028],[.69,.067,.751,.03],[1.39,.084,.54,.042],[1.97,.111,.525,.054],[2.4,.178,.505,.046]],.22);
  const body=[[-2.595,.205,.007,.014],[-2.55,.221,.105,.089],[-2.34,.26,.121,.099],[-1.91,.34,.126,.126],[-1.28,.417,.187,.176],[-.75,.455,.267,.212],[-.44,.422,.303,.204],[.09,.394,.328,.235],[.45,.401,.302,.263],[1.2,.34,.19,.17],[1.9,.312,.17,.16],[2.27,.313,.12,.119],[2.34,.314,.001,.01]];
  loft('paint',body,.57,36);
  const engine=[[.12,.554,.095,.09],[.235,.676,.177,.278],[.42,.693,.181,.333],[.77,.651,.172,.316],[1.18,.565,.151,.241],[1.68,.487,.111,.192],[2.05,.429,.087,.131],[2.19,.39,.025,.044]];
  loft('paint',engine,.87);
  const eShape=profile(engine,.87);
  for(const s of sides) {
    surface('accent',1,32,(u,v)=>{
      const [x,y,z]=eShape(.25+s*(.08+.017*u+.1*v*v),v);
      return [x+s*.003,y+.002,z];
    });
    const pod=[[-.68,.407,.012,.019,s*.416],[-.551,.399,.205,.123,s*.446],[-.335,.363,.222,.189,s*.48],[.081,.351,.238,.208,s*.487],[.59,.325,.208,.176,s*.469],[.996,.272,.14,.128,s*.375],[1.43,.201,.107,.08,s*.271],[1.62,.174,.014,.034,s*.234]];
    loft('paint',pod,.56);
    const podSkin=profile(pod,.56);
    // The sponsor decal follows the outer curve of the sculpted sidepod.
    surface('sponsor',36,10,(u,v)=>{
      const phase=s>0?0:.5;
      const [x,y,z]=podSkin(phase+s*(v-.5)*.086, .275+(s>0?1-u:u)*.37);
      return [x+s*.006,y,z,1,u,v];
    });
    // Twin pinstripes running from the radiator intake to the tail.
    for(const width of [.115,.141])surface('carbon',2,36,(u,v)=>{
      const [x,y,z]=podSkin((s>0?0:.5)-s*(width+u*(width===.115?.021:.009)),.18+v*.58);
      return [x+s*.004,y-.004,z];
    });

    surface('accent',1,30,(u,v)=>{
      const [x,y,z]=podSkin(.25+s*(.1+.035*u+.168*v*v),v);
      return [x+s*.004,y+.004,z];
    });
    oval('intake',s*.483,.418,-.557,.169,.073,.067);
    for(let i=0;i<(detail?13:6);i++){
      const station=(detail?i:i*2)/13;
      surface('intake',10,1,(u,v)=>{
        const [x,y,z]=podSkin(.25+s*(u-.52)*.154,.34+.249*station+(.014+.005*station)*v+.023*u);
        return [x,y+.005,z];
      });
    }
    // Wing mirrors and carbon floor fences.
    beam('carbon',[s*.216,.596,-.59],[s*.49,.65,-.585],.013);
    oval('paint',s*.509,.674,-.584,.101,.046,.06);
    oval('silver',s*.509,.677,-.537,.088,.036,.018);
    for(let i=0;i<3;i++)beam('carbon',[s*(.69-.05*i),.125,-.75],[s*(.754-.035*i),.079,.82],.021,.74);
    // Upper and lower wishbones, toe links, pull rods and drive shafts.
    for(const rear of [false,true]){
      const z=rear?1.75:-1.75;
      for(const top of [false,true]){
        for(const dir of sides) {
          const innerY=top?(rear?.443:.495):.216;
          beam('carbon',[s*.117,innerY,z+dir*(top?.38:.46)],[s*.823,top?.497:.234,z+dir*.075],top?.035:.029,.47);
        }
      }
      beam('chrome',[s*.138,rear?.464:.242,z-.16],[s*.698,rear?.21:.513,z],.019);
      beam('carbon',[s*.118,.34,z+.252],[s*.778,.356,z+.12],.025,.67);
      if(rear)beam('carbon',[s*.125,.326,z],[s*.76,.35,z],.045,.71);
    }
  }
  // Intake and dorsal fin.
  surface('paint',1,18,(u,v)=>[0,.56+u*(.435-.31*v),.55+1.39*v]);
  oval('carbon',0,.906,.247,.132,.109,.099);
  oval('intake',0,.911,.212,.111,.091,.089);
  slab('carbon',0,1.047,.373,.05,.096,.094);
  slab('yellow',0,1.105,.355,.284,.047,.101);
  oval('carbon',0,1.106,.303,.052,.03,.027);
  // The cockpit shell and the curved halo safety structure.
  oval('intake',0,.596,-.153,.239,.109,.429);
  oval('helmet',0,.769,-.079,.146,.165,.166);
  surface('visor',26,5,(u,v)=>{
    const a=PI*(u-.5),b=.45*(v-.49);
    return [.149*sin(a)*cos(b),.79+.16*sin(b),-.079-.167*cos(a)*cos(b)];
  });
  for(const s of sides) {
    surface('paint',18,2,(u,v)=>{
      const a=(.08+.46*u)*PI;
      return [s*(.025+.016*v)*sin(a),.769+.167*cos(a),-.079+.162*sin(a)];
    });
    beam('carbon',[s*.208,.577,.111],[s*.24,.892,.095],.035);
    beam('carbon',[s*.218,.644,.1],[s*.239,.904,-.024],.023);
  }
  surface('carbon',10,54,(u,v)=>{
    const a=PI*v,r=.024*cos(TAU*u);
    return [(.24+r)*cos(a),.887+.034*sin(a)+.024*sin(TAU*u),.111-(.682+r)*sin(a)];
  });
  beam('carbon',[0,.913,-.571],[0,.602,-.565],.021);
  // A bonded centre marker and the visible fasteners on the halo.
  if(detail){
    surface('accent',10,4,(u,v)=>{
      const a=PI*(.481+.038*v),r=.025*cos(TAU*u);
      return [(.24+r)*cos(a),.887+.034*sin(a)+.025*sin(TAU*u),.111-(.682+r)*sin(a)];
    });
    for(const s of sides){
      slab('carbon',s*.241,.67,-.54,.049,.05,.101);
      for(const z of [-.575,-.514])slab('silver',s*.242,.698,z,.011,.007,.01);
      beam('carbon',[s*.374,.61,-.593],[s*.503,.64,-.589],.009);
      slab('intake',s*.51,.681,-.521,.16,.037,.005);
      slab('silver',s*.51,.69,-.517,.147,.013,.005);
    }
  }
  // Nose livery, outlined by two accent pinstripes.
  const nose=profile(body,.57);
  surface('nose',8,22,(u,v)=>{
    const [x,y,z]=nose(.25-(u-.5)*.139,.096+v*.302);
    return [x,y+.005,z,1,u,1-v];
  });
  for(const s of sides){
    surface('accent',1,24,(u,v)=>{
      const [x,y,z]=nose(.25+s*(.122+u*.02),.068+v*.395);
      return [x,y+.005,z];
    });
  }
  // Multi-element outwash front wing.
  for(let k=0;k<4;k++) {
    surface(k===2?'paint':'carbon',44,7,(u,v)=>{
      const x=u*2-1;
      return [x*.985,.084+.039*k+.032*v+.051*x*x+.038*sin(PI*v),-2.68+.144*k+.177*v+.115*x*x];
    });
  }
  for(const s of sides){
    slab('paint',s*.974,.186,-2.255,.03,.231,.544);
    slab('carbon',s*.954,.086,-2.255,.089,.041,.591);
    for(let j=0;j<3;j++)slab('carbon',s*(.412+.186*j),.147,-2.39,.011,.103,.346);
  }
  // Twin tunnel diffuser with vertical strakes and an upswept trailing lip.
  for(const s of sides) {
    const tunnel=(u,v)=>[s*(.076+u*.438),.09+.19*v*v*(.44+.56*pow(sin(u*PI),.39)),1.885+v*.566];
    surface('carbon',24,12,tunnel);
    surface('carbon',22,1,(u,v)=>{
      const [x,y,z]=tunnel(u,1);return [x,y+.018*v,z+.007*v];
    });
    for(const i of [0,.256,.565,.824,1])surface('carbon',1,12,(u,v)=>{
      const [x,y,z]=tunnel(i,v);return [x,.054+(y-.04)*u,z,.49+.51*u];
    });
    for(let i=0;i<3;i++){
      const y=.137+i*.054;
      beam('carbon',[s*.089,y,2.449],[s*.477,y-.03,2.442],.012,.55);
    }
    // Inverted swan-neck supports frame the exhaust pipe.
    beam('carbon',[s*.09,.282,2.12],[s*.118,.679,2.225],.053,.315);
    beam('carbon',[s*.118,.679,2.225],[s*.14,.765,2.466],.035,.37);
    beam('silver',[s*.106,.334,2.129],[s*.116,.641,2.234],.011);
  }
  for(let k=0;k<2;k++) {
    surface('carbon',48,8,(u,v)=>{
      const q=u*2-1;
      return [q*.528,.392+.075*k+.031*q*q+.044*v-.02*sin(PI*v),2.226+.125*k+.179*v-.068*q*q];
    });
  }
  const cylinder=(key,r,z,d,shade=1)=>surface(key,32,1,(u,v)=>[r*cos(TAU*u),.565+r*sin(TAU*u),z+d*v,shade]);
  cylinder('chrome',.079,1.804,.635);cylinder('carbon',.072,2.211,.23,.35);
  surface('silver',32,1,(u,v)=>[(.071+.008*v)*cos(TAU*u),.565+(.071+.008*v)*sin(TAU*u),2.441]);
  oval('intake',0,.565,2.345,.074,.072,.038);
  slab('carbon',0,.262,2.393,.161,.292,.155);
  surface('lamp',1,1,(u,v)=>[(u-.5)*.133,.155+.212*v,2.474]);
  // Fine hardware in silhouette between the two rear tyres.
  for(const s of sides){
    beam('silver',[s*.087,.151,2.451],[s*.503,.147,2.45],.005,.6,4);
    beam('carbon',[s*.234,.509,2.47],[s*.415,.722,2.377],.009,.73,4);
    if(detail){
      for(const x of [.047,.149,.251,.353]){
        slab('silver',s*(.09+x),.252-.067*x,2.462,.016,.009,.011);
      }
      for(const y of [.167,.364]){
        slab('chrome',s*.074,y,2.473,.009,.012,.008);
      }
      for(const dir of sides){
        beam('chrome',[s*.52,.249,1.784+dir*.066],[s*.582,.245,1.787+dir*.069],.024,.68);
      }
      beam('silver',[s*.534,.345,1.75],[s*.571,.346,1.75],.047,.76,12);
    }
  }
  if(detail){
    for(const z of [2.356,2.408])cylinder('silver',.081,z,.007);
    for(let i=0;i<10;i++){
      const a=TAU*i/10;
      slab('chrome',.074*cos(a),.565+.074*sin(a),2.443,.006,.006,.005);
    }
  }
  // Full-span gullwing mainplane, operable DRS flap, rounded outer transitions.
  const bow=q=>.057*pow(abs(q),6)+.014*q*q;
  for(const face of sides) {
    surface('paint',50,12,(u,v)=>{
      const q=u*2-1;
      return [q*.593,.68+.117*v-.025*sin(v*PI)+.013*face*sin(v*PI)+bow(q),2.13+.376*v-.064*q*q];
    });
  }
  surface('carbon',48,2,(u,v)=>{
    const q=u*2-1;
    return [q*.589,.754+.046*v+bow(q),2.47+.04*v-.064*q*q];
  });
  // DRS pivots about the leading edge in local flap coordinates.
  const flap=(u,v,d=0)=>{
    const q=u*2-1;
    return [q*.574,.156*v+.026*q*q+.012*pow(abs(q),8),.113*v-.049*q*q-.013*sin(PI*v)+d];
  };
  surface('wordmark',50,8,(u,v)=>flap(u,v));
  surface('carbonFlap',46,8,(u,v)=>flap(u,v,-.019));
  surface('carbonFlap',46,1,(u,v)=>flap(u,1,-.019*v));
  surface('carbonFlap',46,1,(u,v)=>flap(u,0,-.019*v));
  slab('carbon',0,.831,2.346,.052,.071,.306);
  beam('chrome',[0,.842,2.424],[0,.935,2.521],.012);
  for(const s of sides) {
    for(const side of sides)surface('paint',6,22,(u,v)=>{
      const z=lerp(2.146,2.66,u)+.051*v*(1-u);
      return [s*(.525+.061*v+.009*side),.482+.508*v+.138*(1-u)*(1-v),z-.018*(v-.81)**2];
    });
    surface('carbon',2,9,(u,v)=>[s*(.514+.062*v+.023*u),.482+.508*v,2.661]);
    surface('accent',1,13,(u,v)=>[s*(.536+.061*v),.494+.483*v,2.198+.301*v+.064*u]);
    // Running numbers share the nose atlas, projected on the endplate.
    surface('nose',2,6,(u,v)=>{
      const t=.13+.42*v;
      return [s*(.537+.061*t),.482+.508*t,2.306+.29*(s>0?1-u:u),1,u,.43+.50*v];
    },true);
    slab('carbon',s*.561,.683,2.664,.03,.211,.012);
    surface('lamp',1,1,(u,v)=>[s*(.55+.022*u),.593+.182*v,2.672,1,.333+u/3,v]);
    if(detail){
      for(const y of [.59,.785,.961])slab('silver',s*(.544+.06*(y-.48)),y,2.673,.012,.008,.007);
      beam('chrome',[s*.56,.846,2.449],[s*.591,.846,2.449],.021,1,10);
      slab('accent',s*.584,.997,2.615,.032,.019,.034);
    }
    slab('carbon',s*.584,.994,2.439,.031,.019,.451);
  }
  function wheel(front){
    const key=front?'front':'rear',w=front?.312:.414,r=front?.358:.366;
    // Interlock the crowns and shoulders with a low-gloss tread transition.
    const contour=[
      [-.50,.86,.36],[-.49,.936,.56],[-.467,.978,.81],[-.426,.995,.95],
      [-.354,.999,1],[-.24,1,1],[0,1,1],[.24,1,1],[.354,.999,1],
      [.426,.995,.95],[.467,.978,.81],[.49,.936,.56],[.50,.86,.36]
    ];
    const count=detail?64:28;
    surface(key,count,contour.length-1,(u,v)=>{
      const [x,rad,shade]=contour[Math.round(v*(contour.length-1))];
      return [x*w,r*rad*cos(TAU*u),r*rad*sin(TAU*u),shade,.502+.496*u,.004+.992*v];
    },true);
    for(const s of sides) {
      const sidewall=[[.86,.50,.91],[.815,.51,1],[.726,.513,.93],[.666,.499,.82],[.641,.485,.54],[.629,.49,.98],[.59,.49,.91]];
      surface(key,count,sidewall.length-1,(u,v)=>{
        const [rad,x,shade]=sidewall[Math.round(v*(sidewall.length-1))];
        const y=cos(TAU*u)*rad,z=sin(TAU*u)*rad;
        return [s*w*x,r*y,r*z,shade,.25-.249*s*z,.5+.499*y];
      },true);
      const disc=[[.596,.49,.64],[.556,.46,.41],[.53,.47,.85],[.507,.47,.52],[.25,.45,.26],[.165,.45,.85],[.15,.52,1.6],[.1,.52,2.3],[.085,.49,.25],[0,.49,.21]];
      surface(key,count,disc.length-1,(u,v)=>{
        const [rad,x,light]=disc[Math.round(v*(disc.length-1))];
        const y=cos(TAU*u)*rad,z=sin(TAU*u)*rad;
        return [s*w*x,y*r,z*r,light,.25-.249*s*z,.5+.499*y];
      },true);
    }
  }
  wheel(true);wheel(false);
  const geometries={};
  for(const [key,b] of Object.entries(batches)){
    const geo=new T.BufferGeometry();
    geo.setIndex(b.index);
    for(const a of ['position','color','uv'])geo.setAttribute(a,new T.Float32BufferAttribute(b[a],a==='uv'?2:3));
    geo.computeVertexNormals();
    geometries[key]=geo;
  }
  return geometries;
}

let shared;
function materials(){
  const plain=(color,opts={})=>new T.MeshBasicMaterial({color,side:T.DoubleSide,vertexColors:true,...opts});
  const metal=(color,roughness,metalness,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,vertexColors:true,...opts});
  const carbon=metal(0x20232c,.31,.42);
  const tyre=metal(0xffffff,.594,.024,{map:map(2048,1024,slickMap)});
  return {metal,plain,carbon,carbonFlap:carbon,front:tyre,rear:tyre,
    sponsor:plain(0xffffff,{alphaTest:.43,toneMapped:false,map:map(1024,192,(c,w,h)=>{
      c.save();c.translate(65,10);c.transform(1,0,-.28,1,0,0);
      for(let k=0;k<3;k++){c.fillStyle=['#121822','#fff','#fff'][k];c.fillRect(20+64*k,12,46,149)}
      c.restore();
      c.fillStyle='#13161c';c.font='italic 900 191px Arial';c.lineWidth=7;
      c.strokeStyle='rgba(0,0,0,.35)';c.strokeText('APEX',262,161,695);
      c.fillStyle='#fff';c.fillText('APEX',262,161,695);
    })}),
    yellow:metal(0xffde28,.3,.26),helmet:metal(0xffc315,.24,.16),
    silver:metal(0xc9d3da,.23,.73),chrome:metal(0x807a74,.25,.78),
    intake:plain(0x05070b),
    visor:metal(0x294964,.1,.78),wordmark:plain(0xffffff,{map:map(2048,256,wingMap),toneMapped:false}),
    lens:map(128,208,lightMap),spill:map(128,128,haloMap)};
}

export function createFormula({color=0xf72d18,accent=0xfff4db,number=27,detail=true}={}){
  shared??=materials();
  if(!cache.has(detail))cache.set(detail,makeGeometry(detail));
  const geometries=cache.get(detail);
  const lamp=shared.plain(0xffffff,{map:shared.lens,toneMapped:false});
  const finishes={...shared,paint:shared.metal(color,.259,.33),accent:shared.metal(accent,.315,.21),
    nose:shared.plain(0xffffff,{map:decal(number),alphaTest:.38}),lamp};
  const car=new T.Group(),wing=new T.Group(),wheels=[];
  // Unsprung wheels stay on the road as the sprung mass pitches and rolls.
  const suspension=new T.Group(),body=new T.Group();
  suspension.name='suspension';body.position.y=-.36;
  suspension.position.y=.36;car.add(suspension);suspension.add(body);
  car.name='Riviera '+number;
  wing.position.set(0,.812,2.49);body.add(wing);
  for(const [k,g] of Object.entries(geometries)){
    const mat=finishes[k];
    if(k==='rear'||k==='front'){
      const front=k==='front';
      for(const side of [-1,1]){
        const wheel=new T.Mesh(g,mat);
        wheel.rotation.order='YXZ';
        wheel.position.set(side*(front?.835:.784),front?.358:.366,front?-1.75:1.75);
        wheel.name=k+' slick';
        wheels.push(wheel);car.add(wheel);
      }
    }else{
      const part=new T.Mesh(g,mat);part.name=k;
      (k==='wordmark'||k==='carbonFlap'?wing:body).add(part);
    }
  }
  const spill=new T.Sprite(new T.SpriteMaterial({map:shared.spill,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,toneMapped:false,opacity:.78}));
  spill.position.set(0,.269,2.496);spill.scale.set(.67,.53,1);body.add(spill);
  let angle=0,travel=0,charge=.37;
  const clamp=T.MathUtils.clamp;
  car.userData.update=(dt,speedMps,steerSigned,brakeBoolean,boostBoolean,state)=>{
    const speed=abs(speedMps),moving=clamp(speed/10,0,1);
    const downforce=clamp(speed*speed/8100,0,1);
    const pitch=state?.pitch??(brakeBoolean?-.009*moving:0);
    const roll=state?.roll??(-steerSigned*.011*moving);
    const response=1-Math.exp(-dt*22);
    travel+=speedMps*dt;
    suspension.rotation.x=lerp(suspension.rotation.x,clamp(pitch,-.016,.013),response);
    suspension.rotation.z=lerp(suspension.rotation.z,clamp(roll,-.026,.026),response);
    suspension.position.y=.36-.009*downforce+.0011*moving*sin(travel*1.42);
    // The flap closes immediately under braking, and opens gradually on boost.
    const open=boostBoolean&&!brakeBoolean&&speed>26;
    wing.rotation.x=lerp(wing.rotation.x,open?.83:0,1-Math.exp(-dt*(open?10:30)));
    // Reduce steering lock at high speeds. Compute the inner wheel angle from
    // the common turn centre and account for the different paths per axle.
    const lock=.35/(1+speed*.022);
    angle=lerp(angle,clamp(steerSigned,-1,1)*lock,1-Math.exp(-dt*29));
    const curvature=Math.tan(angle)/3.5;
    for(const w of wheels){
      const front=w.position.z<0,arm=1-w.position.x*curvature;
      const yaw=front?Math.atan2(3.5*curvature,arm):0;
      const path=arm/cos(yaw);
      w.rotation.x=(w.rotation.x-speedMps*path*dt/w.position.y)%TAU;
      w.rotation.y=-yaw;
    }
    charge=lerp(charge,brakeBoolean?1:open?.14:.37,1-Math.exp(-dt*36));
    lamp.color.setRGB(charge*1.35,charge,charge);
    spill.material.opacity=charge;
  };
  return car;
}
