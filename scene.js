// One world unit is about the width of a coffee cup. Y is up.
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const T=window.THREE, PI=Math.PI, rad=PI/180, V=(...a)=>new T.Vector3(...a)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let seed=299
const random=()=>((seed=seed*16807%2147483647)/2147483647)
function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 return c
}
function texture(c){
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mat(color,roughness=.55,metalness=0,opt={}){
 return new T.MeshStandardMaterial({color,roughness,metalness,...opt})
}
function deco(canvas,lit=true){
 const map=texture(canvas)
 return lit?mat(0xffffff,.72,0,{map}):new T.MeshBasicMaterial({map})
}
function mesh(parent,geo,material,x,y,z,shadow=true){
 const o=new T.Mesh(geo,material.isMaterial?material:mat(material))
 o.position.set(x,y,z);parent.add(o);o.castShadow=shadow;o.receiveShadow=shadow;return o
}
function box(p,w,h,d,r,m,x=0,y=0,z=0){
 return mesh(p,r?new T.RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function cylinder(p,r,h,m,x,y,z,b=r,n=48){return mesh(p,new T.CylinderGeometry(r,b,h,n),m,x,y,z)}
function ellipsoid(p,r,h,d,m,x,y,z){
 const a=mesh(p,new T.SphereGeometry(1,32,18),m,x,y,z);a.scale.set(r,h,d);return a
}
function ring(p,r,t,m,x,y,z){
 const o=mesh(p,new T.TorusGeometry(r,t,12,64),m,x,y,z);o.rotation.x=-PI/2;return o
}
function turned(p,profile,m,x=0,y=0,z=0){
 const a=mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64),m,x,y,z)
 a.material.side=T.DoubleSide;return a
}
function pipe(p,pts,r,m){
 const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
 return mesh(p,new T.TubeGeometry(path,48,r,10,false),m,0,0,0)
}
function face(p,w,h,m,x,y,z,angle=-PI/2){
 const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,false);o.rotation.x=angle;o.receiveShadow=true;return o
}
function merge(p){
 const parts={}
 for(const o of p.children.slice()){
  if(!o.isMesh||o.material.transparent)continue
  const k=o.material.uuid
  ;(parts[k]??=[]).push(o)
 }
 for(const list of Object.values(parts)){
  if(list.length<2)continue
  const geos=list.map(o=>{o.updateMatrix();return (o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix)})
  const joined=T.mergeGeometries(geos)
  if(joined){mesh(p,joined,list[0].material,0,0,0);p.remove(...list)}
 }
}
const brass=mat(0xc68639,.31,.38), black=mat(0x16181e,.41,.03),charcoal=mat(0x353536),
 metal=mat(0xadaeae,.32,.29),ivory=mat(0xf9ebd1,.29),orange=mat(0xe44414,.23,.09)
const smudge=texture(paint(256,256,(g)=>{
 const a=g.createRadialGradient(128,128,0,128,128,128)
 for(const [t,v] of [[0,1],[.54,.82],[.80,.26],[1,0]])a.addColorStop(t,'rgba(30,10,0,'+v+')')
 g.fillStyle=a;g.fillRect(0,0,256,256)
}))
function shade(p,x,z,w,d,opacity=.6,y=.008){
 const a=face(p,w,d,new T.MeshBasicMaterial({map:smudge,transparent:true,opacity,depthWrite:false}),x,y,z)
 a.receiveShadow=false;return a
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.38,95)
const objects={},surfaces={},spots={},ray=new T.Raycaster()
let renderer,hemi,sun,bulb,bounce,hinge,cover,steam,steamInk,screen,leafGroup
let nightAmount=0,bookAmount=0,portrait=false,roomOK=false,touchMode=false
const canvasArt=()=>texture($('#ink'))
function item(name,x,z,yaw=0){
 const o=group(scene,x,0,z);o.rotation.y=yaw;o.userData.id=name;objects[name]=o;return o
}
function surface(name,parent,w,h,x,y,z,angle=-PI/2){
 const obj=group(parent,x,y,z);obj.rotation.x=angle
 surfaces[name]={obj,w,h,el:$('#'+name)}
 return obj
}
function hotspot(name,p,x,y,z){spots[name]=group(p,x,y,z)}
function desk(oak){
 const grain=paint(3072,2048,(g,w,h)=>{
  g.drawImage(oak,0,0,w,h)
  g.globalCompositeOperation='multiply'
  let a=g.createLinearGradient(0,0,w*.96,h*.34)
  for(const [k,c] of [[0,'#9a8a80'],[.22,'#bcaaa2'],[.32,'#ead8c4'],[.59,'#faf2e6'],[.76,'#e9dccc'],[1,'#ad9996']])a.addColorStop(k,c)
  g.fillStyle=a;g.fillRect(0,0,w,h)
  // Window mullions and soft foliage in the sunlight.
  g.save();g.translate(w*.5,h*.5);g.rotate(-.5)
  function stripe(x,w){
   const s=g.createLinearGradient(x,0,x+w,0)
   for(const [k,v] of [[0,0],[.24,.31],[.76,.34],[1,0]])s.addColorStop(k,'rgba(54,47,69,'+v+')')
   g.fillStyle=s;g.fillRect(x,-2400,w,4800)
  }
  stripe(-1340,580);stripe(-731,132);stripe(800,105);stripe(1045,700)
  g.rotate(PI/2);stripe(-770,115);g.restore()
  for(let i=0;i<120;i++){
   const x=w*(.76+random()*.38),y=h*random()*.85
   g.save();g.translate(x,y);g.rotate(random()*5);g.scale(1,.31+random()*.37)
   const size=50+random()*150,gr=g.createRadialGradient(0,0,5,0,0,size)
   gr.addColorStop(0,'rgba(38,31,49,.29)');gr.addColorStop(1,'rgba(52,50,65,0)')
   g.fillStyle=gr;g.fillRect(-size,-size,2*size,2*size);g.restore()
  }
 })
 const top=face(scene,25,16.67,deco(grain),0,0,3.60)
 top.material.roughness=.82
 const extension=top.material.clone()
 extension.map=top.material.map.clone()
 extension.map.wrapS=extension.map.wrapT=T.RepeatWrapping
 extension.map.repeat.set(5,5)
 face(scene,125,83.35,extension,0,-.058,36.94)
}
let skyline,officeMat,stationery
function office(view){
 // The skyline sits behind the solid window supports and a recessed sill.
 scene.add(camera)
 const city=paint(1760,590,g=>{g.filter='blur(1.65px)';g.drawImage(view,-8,-8,1776,606)})
 skyline=face(camera,1,1,deco(city,false),0,0,-55,0)
 skyline.receiveShadow=false
 const trim=mat(0x3f4140,.32,.36),rim=mat(0x958d84,.33,.27)
 const frame=group(scene,0,0,-5.13)
 box(frame,68,.15,.82,.03,trim,0,-.08,0)
 box(frame,68,.11,.3,.02,rim,0,-.015,-.073)
 box(frame,68,.035,.18,.016,black,0,.04,-.22)
 for(const x of [-12.1,-4.05,4.05,12.1]){
  box(frame,.19,24,.31,.017,trim,x,1,-.16)
  box(frame,.027,24,.028,.011,rim,x-.082,1,-.006)
 }
 for(const m of frame.children)m.castShadow=false
 officeMat=group(scene)
 const leather=paint(1536,1024,(g,w,h)=>{
  const a=g.createLinearGradient(160,0,w,h);a.addColorStop(0,'#556361');a.addColorStop(.54,'#2f4444');a.addColorStop(1,'#233237')
  g.beginPath();g.roundRect(1,1,w-2,h-2,55);g.clip();g.fillStyle=a;g.fillRect(0,0,w,h)
  const im=g.getImageData(0,0,w,h)
  for(let i=0;i<im.data.length;i+=4){
   const d=(random()-.5)*19
   for(let j=0;j<3;j++)im.data[i+j]+=d
  }
  g.putImageData(im,0,0)
  g.beginPath();g.roundRect(2,2,w-4,h-4,54);g.lineWidth=7;g.strokeStyle='#132326';g.stroke()
  g.beginPath();g.roundRect(19,19,w-38,h-38,43);g.lineWidth=2;g.setLineDash([7,5]);g.strokeStyle='#c7bd9c77';g.stroke()
 })
 const hide=deco(leather);hide.alphaTest=.4
 face(officeMat,5.58,3.98,hide,0,.005,0)
 stationery=group(scene,-2.85,0,-3.92)
 const graphite=mat(0x252727,.38,.1)
 shade(stationery,0,0,1.36,1.43)
 turned(stationery,[[.02,.02],[.391,.02],[.415,.07],[.415,.85],[.402,.88],[.36,.87],[.36,.39]],graphite)
 cylinder(stationery,.36,.018,black,0,.68,0)
 ring(stationery,.402,.014,metal,0,.874,0)
 for(let i=0;i<6;i++){
  const q=group(stationery,(i%3-1)*.14,.51,i<3?.072:-.13)
  q.rotation.z=[.24,.07,-.28,.18,-.08,-.19][i];q.rotation.x=(i<3?1:-1)*(.11+.04*i)
  const h=[1.52,1.17,1.46,1.31,1.69,1.03][i]
  cylinder(q,.055,h,[orange,ivory,black,brass,0x825840,metal][i],0,h/2,0,.055,12)
  cylinder(q,.056,.115,metal,0,h,0)
  cylinder(q,.047,.075,graphite,0,h+.093,0)
 }
 const ruler=group(stationery,-.1,.68,-.09);ruler.rotation.z=.245
 box(ruler,.24,1.72,.032,.011,metal,0,.72,0)
 for(let i=0;i<35;i++)box(ruler,i%5?.045:.09,.008,.004,0,black,.076,.20+i*.039,.018)
 merge(ruler)
}
function cablePort(p,x,z){
 cylinder(p,.168,.025,metal,x,.014,z)
 cylinder(p,.131,.029,black,x,.018,z)
}
function laptop(){
 const p=item('laptop',0,.8)
 const silver=mat(0xd4d8e0,.28,.24),edge=mat(0x63666a,.38,.24)
 shade(p,0,.04,6.45,4.25,.55);shade(p,0,-.45,6.2,3.3,.55)
 box(p,4.72,.18,3.1,.085,silver,0,.108,0)
 box(p,4.6,.08,2.98,.039,edge,0,.055,0)
 box(p,4.18,.036,1.6,.018,black,0,.193,-.49)
 box(p,1.985,.014,1.09,.006,edge,0,.195,.917)
 box(p,1.959,.015,1.065,.007,silver,0,.201,.917)
 box(p,.83,.052,.039,.014,edge,0,.174,1.545)
 const keys=group(p),keyMat=mat(0x202129,.37),labels=paint(2048,790,(g)=>{
  const rows=['esc ☀ ◌ ▥ ⌕ ◉ ◐ ⏮ ▷ ⏭ ◁ − + ●','~ 1 2 3 4 5 6 7 8 9 0 – + delete','tab Q W E R T Y U I O P [ ] |','caps A S D F G H J K L : " return','shift Z X C V B N M , . / shift','fn ⌃ ⌥ ⌘ _ ⌘ ⌥ ◀ ▲ ▼ ▶']
  const lengths=[[1.4],[1,1,1,1,1,1,1,1,1,1,1,1,1,1.7],[1.5],[1.8,1,1,1,1,1,1,1,1,1,1,1,1.8],[2.2,1,1,1,1,1,1,1,1,1,1,2.2],[1,1,1,1.25,5.4,1.25,1,.7,.7,.7,.7]]
  rows.forEach((row,i)=>{
   let x=0
   const names=row.split(' '),weights=names.map((k,j)=>lengths[i][j]||1),sum=weights.reduce((a,b)=>a+b,0)
   names.forEach((k,j)=>{
    let w=weights[j]/sum
    box(keys,w*4.126-.026,.063,.228,.028,keyMat,(x+w/2-.5)*4.126,.228,-.49+((i+.5)/6-.5)*1.552)
    g.fillStyle='#eae9ec';g.textAlign='center';g.font=(k.length>1?26:i?39:32)+'px Arial'
    if(k!=='_')g.fillText(k,(x+w/2)*2048,(i+.5)*790/6+11)
    x+=w
   })
  })
 })
 merge(keys)
 const letter=deco(labels,false);letter.transparent=true
 face(p,4.126,1.552,letter,0,.265,-.49)
 const grill=deco(paint(96,800,(g)=>{
  g.fillStyle='#252a32';for(let i=0;i<9;i++)for(let j=0;j<77;j++)g.fillRect(2+i*11,2+j*10,5,5)
 }));grill.transparent=true
 for(const s of [-1,1])face(p,.145,1.52,grill,s*2.21,.202,-.49)
 box(p,4.1,.103,.14,.045,black,0,.187,-1.44)
 hinge=group(p,0,.18,-1.46);hinge.rotation.x=-.405
 box(hinge,4.725,3.014,.104,.051,silver,0,1.492,0)
 box(hinge,4.694,2.988,.074,.036,black,0,1.49,.024)
 screen=surface('laptop',hinge,4.55,2.844,0,1.534,.065,0)
 for(const s of [-1,1]){
  for(let j=0;j<2;j++)box(p,.013,.047,.131,.006,black,s*2.357,.115,-.76+.267*j)
  box(p,.013,.048,.35,.006,black,s*2.357,.115,.014)
 }
 cylinder(p,.099,.009,mat(0x15171b,.19),1.92,.263,-1.138)
 ring(p,.089,.005,metal,1.92,.271,-1.138)
 box(p,.084,.008,.028,.004,new T.MeshBasicMaterial({color:0x68eb64}),-2.48,.167,-1.14)
 hotspot('laptop',hinge,1.84,.55,.104)
 // The power lead exits on the left.
 pipe(p,[[-2.26,.125,-1.14],[-2.72,.072,-1.14],[-2.92,.047,-1.33],[-2.88,.052,-2.0],[-2.55,.048,-3.0],[-2.06,.053,-3.79],[-2,.042,-4.05],[-2,.006,-4.08]],.033,ivory)
 cablePort(p,-2,-4.08)
 box(p,.32,.088,.15,.023,metal,-2.47,.12,-1.14)
}
function notebook(){
 const p=item('journal',-3.95,1.03,.195),w=2.33,h=3.13
 shade(p,0,.06,3.63,4.43,.65)
 const green=mat(0x163c34,.7),pages=mat(0xefe0bb)
 box(p,w,.08,h,.038,green,0,.052,0)
 box(p,w-.078,.156,h-.095,.03,pages,-.012,.15,0)
 for(let i=0;i<7;i++)box(p,w-.074,.005,h-.087,0,0xb6a885,-.013,.108+i*.017,0)
 box(p,.092,.011,.48,0,0xca4816,.66,.135,1.52)
 box(p,.088,.25,h-.04,.033,green,-w/2+.035,.158,0)
 cover=group(p,-w/2,.248,0)
 box(cover,w,.066,h,.032,green,w/2,0,0)
 const design=paint(768,1024,(g,w,h)=>{
  g.fillStyle='#143c35';g.fillRect(0,0,w,h)
  for(let i=0;i<120000;i++){g.fillStyle=random()>.5?'#fff2':'#0003';g.fillRect(random()*w,random()*h,2,1)}
  g.fillStyle=g.strokeStyle='#f3cc8a';g.lineWidth=2
  g.textAlign='center';g.font='24px Courier New';g.fillText('D. K.    /    VOL. 01',357,138)
  g.font='italic 113px Georgia,serif';g.fillText('Field',351,300);g.fillText('Notes',353,401)
  for(let i=0;i<24;i++){
   g.beginPath()
   for(let x=85;x<631;x+=3)g.lineTo(x,708+i*7-125*Math.abs(Math.sin(.006*x+i*.039))**3-51*Math.cos(x*.026)*Math.sin(i*.025+2)-12*Math.sin(x*.045+i*.12))
   g.stroke()
  }
  g.beginPath();g.arc(393,548,55,0,2*PI);g.fill()
  g.font='22px Courier New';g.fillText('IDEAS  +  PROCESS',360,936)
 })
 face(cover,w-.034,h-.035,deco(design),w/2,.038,0)
 box(cover,.079,.085,h+.01,.018,0x0a211e,w-.214,0,0)
 box(cover,.032,.069,h-.042,.014,0x0d231d,.095,0,0)
 box(cover,w-.094,.019,h-.094,.009,pages,w/2,-.041,0)
 hotspot('journal',p,-.71,.32,1.12)
 surface('journal',p,w*2-.18,h-.14,-w/2,.309,0)
}
function pencil(p,x,z,rot){
 const q=group(p,x,.073,z);q.rotation.x=PI/2;q.rotation.z=rot
 cylinder(q,.063,2.2,0xf59a1c,0,0,0,.063,6)
 cylinder(q,.063,.23,0xeccc9c,0,-1.215,0,.011,8)
 cylinder(q,.02,.07,black,0,-1.348,0,0)
 cylinder(q,.065,.18,metal,0,1.13,0)
 cylinder(q,.061,.12,0xe47668,0,1.28,0)
 for(let i=0;i<3;i++)ring(q,.065,.004,charcoal,0,1.095+i*.03,0)
 merge(q)
}
function paper(){
 const p=item('sketch',3.79,1.78,-.143)
 shade(p,0,.05,3.68,4.33,.49)
 for(let i=0;i<4;i++)box(p,2.43,.014,3.04,.006,i===3?0xfffcf4:0xe0d8c1,0,.018+i*.014,0).rotation.y=[.122,.05,-.027,0][i]
 steamInk=canvasArt()
 const art=mat(0xffffff,.92,0,{map:steamInk,transparent:true})
 face(p,2.4,3,art,0,.07,0)
 surface('sketch',p,2.4,3,0,.077,0)
 const clip=group(p,-.69,.093,-1.433)
 box(clip,.396,.114,.228,.032,black)
 pipe(clip,[[-.164,.04,.096],[-.093,.066,.128],[-.072,.065,.395],[0,.065,.442],[.072,.065,.395],[.093,.066,.128],[.164,.04,.096]],.013,metal)
 pencil(p,1.436,-.06,.069)
 hotspot('sketch',p,.787,.123,1.097)
}
function mobile(){
 const p=item('phone',5.5,-1.04,-.25)
 shade(p,0,.04,1.86,3.03,.68)
 const shell=box(p,1.092,.324,2.204,.16,mat(0xe1dac9,.19,.47),0,.088,0)
 shell.scale.y=.132/.324
 const glass=box(p,1.072,.29,2.184,.144,black,0,.126,0)
 glass.scale.y=.103/.29
 for(let i=0;i<2;i++)box(p,.032,.05,.209,.015,metal,-.54,.101,-.457+i*.256)
 box(p,.032,.048,.299,.015,metal,.548,.1,-.22)
 box(p,.022,.039,.213,.011,black,.548,.1,.61)
 box(p,.037,.052,.101,.016,metal,-.547,.1,-.67)
 box(p,.112,.036,.014,.006,black,0,.084,1.099)
 for(let j=0;j<5;j++)for(const side of [-1,1])box(p,.018,.021,.014,.006,black,side*(.15+j*.044),.08,1.102)
 surface('phone',p,1.02,2.137,0,.18,0)
 hotspot('phone',p,.314,.208,.79)
}
function clock(){
 const p=item('timer',-3.59,-2.32,.14)
 shade(p,0,0,2.58,1.13,.68)
 const q=group(p,0,.543,0);q.rotation.x=-.4
 box(q,1.89,.893,.65,.125,0xffedd2)
 box(q,1.775,.771,.129,.064,black,0,0,.278)
 surface('timer',q,1.677,.661,0,0,.348,0)
 for(const s of [-1,1])cylinder(p,.074,.205,black,s*.65,.116,.04)
 cylinder(q,.098,.08,orange,.633,.458,0)
 hotspot('timer',q,.81,.359,.316)
}

function lamp(){
 const p=item('lamp',-5.96,-2.39)
 shade(p,0,0,2.68,2.45,.8)
 pipe(p,[[-.41,.1,.07],[-1.52,.06,.12],[-2.04,.06,-.55],[-1.85,.06,-1.13],[-1.5,.055,-1.36],[-1.44,.016,-1.38]],.034,black)
 cablePort(p,-1.44,-1.38)
 turned(p,[[0,.045],[.82,.045],[.88,.084],[.86,.164],[.8,.197],[.443,.242],[.213,.3],[.128,.42],[.11,1.76],[0,1.76]],orange)
 ring(p,.17,.033,brass,0,.335,0)
 const hood=group(p,0,1.37,0)
 const profile=[[1.176,-.025],[1.2,.002]]
 for(let i=0;i<=28;i++)profile.push([1.197*Math.cos(i*PI/56),.06+1.046*Math.sin(i*PI/56)])
 turned(hood,profile,orange)
 ring(hood,1.178,.029,brass,0,0,0)
 cylinder(hood,1.165,.026,mat(0xffe49f,.45,0,{emissive:0xffba55,emissiveIntensity:1.35}),0,0,0)
 cylinder(p,.133,.09,brass,0,2.47,0)
 bulb=new T.PointLight(0xffaa55,2,6.8,1.38);bulb.position.set(.405,1.164,.52);p.add(bulb)
 hotspot('lamp',p,.647,2.056,.736)
}
function cup(){
 const p=item('coffee',3.484,-1.803,.29)
 shade(p,0,0,2.29,2.29,.63)
 cylinder(p,.83,.065,0x814d29,0,.048,0)
 for(let i=0;i<5;i++)ring(p,.673+i*.031,.014,0xb68146,0,.081,0)
 shade(p,0,0,1.576,1.576,.88,.085)
 turned(p,[[0,.093],[.413,.093],[.494,.136],[.548,.365],[.569,.843],[.566,.894],[.552,.912],[.524,.911],[.512,.889],[.483,.224],[0,.186]],ivory)
 const loop=ring(p,.267,.069,ivory,.69,.544,0);loop.rotation.x=0
 for(let i=0;i<2;i++)ring(p,.561+i*.002,.01,0x22403c,0,.71+.055*i,0)
 const brew=paint(512,512,(g)=>{
  const a=g.createRadialGradient(235,260,25,256,256,256)
  ;['#160907','#29130b','#502613','#a5602c','#f5c374'].forEach((c,i)=>a.addColorStop([0,.75,.88,.964,1][i],c))
  g.fillStyle=a;g.fillRect(0,0,512,512)
  for(let i=0;i<1050;i++){
   const f=random()*6.28,r=248-random()**4*(36+30*Math.cos(f*4))
   g.fillStyle=random()>.3?'#ffe4a588':'#3a1a0caa';g.beginPath();g.arc(256+r*Math.sin(f),256+r*Math.cos(f),random()**4*6+.5,0,2*PI);g.fill()
  }
  g.strokeStyle='#fff6d338';g.lineWidth=10;g.beginPath();g.arc(256,256,212,3.6,4.7);g.stroke()
 })
 const liquid=deco(brew);liquid.roughness=.24
 const coffee=mesh(p,new T.CircleGeometry(.517,64),liquid,0,.8,0);coffee.rotation.x=-PI/2
 hotspot('coffee',p,.514,.97,.22)
 steam=group(p,0,.85,0)
 const vapour=texture(paint(96,256,(g)=>{
  for(let i=0;i<250;i++){let x=48+Math.sin(i*.038)*17;const a=g.createLinearGradient(x-25,0,x+25,0);a.addColorStop(0,'#fff0');a.addColorStop(.5,'#fffded59');a.addColorStop(1,'#fff0');g.globalAlpha=Math.sin(PI*i/250);g.fillStyle=a;g.fillRect(x-25,i,50,1)}
 }))
 for(let i=0;i<3;i++)face(steam,.42,1.15,new T.MeshBasicMaterial({map:vapour,transparent:true,depthWrite:false,side:T.DoubleSide}),i*.17-.17,.51,0,-.48)
}
function plant(){
 const p=item('plant',5.62,-4.72)
 shade(p,.06,0,3.65,2.96,.67)
 cylinder(p,.806,.966,mat(0xd6b690,.75),0,.486,0,.622)
 cylinder(p,.788,.077,0x291c10,0,.977,0)
 ring(p,.799,.052,ivory,0,1.014,0)
 // One continuous ribbed surface avoids rendering dozens of overlapping rings.
 const ribs=[]
 for(let i=0;i<=52*3;i++){
  const k=i/3
  ribs.push([(.68+.0008*k)*(.95+k*.003)+(i%3?.019:.011),.106+.016*k])
 }
 turned(p,ribs,mat(0xe5c9a1))
 leafGroup=group(p,0,1,0)
 const greens=[0x355e33,0x3a6a46,0x547631,0x618538,0x1d472a,0x809441].map(c=>mat(c,.46,0,{side:T.DoubleSide}))
 for(let i=0;i<43;i++){
  const geo=new T.PlaneGeometry(1,1,6,14),pos=geo.attributes.position
  const size=.91+random()*.92,lean=.12+1.38*(i/43),w=.134+random()*.168
  for(let j=0;j<pos.count;j++){
   const u=pos.getX(j)*2,v=pos.getY(j)+.5
   const across=u*w*Math.pow(Math.sin(PI*v**1.38),.67)
   pos.setXYZ(j,across,v*size-size*.33*v**3-Math.abs(across)*.25,Math.sin(v*PI)*.28+across*across*2)
  }
  geo.computeVertexNormals()
  const q=mesh(leafGroup,geo,greens[i%6],0,0,0);q.rotation.order='YXZ';q.rotation.set(lean,i*2.4,random()*.43-.22)
  q.position.x=.43*Math.sin(i*2.4);q.position.z=.43*Math.cos(i*2.4)
 }
 merge(leafGroup);merge(p)
}
function photos(img){
 const p=item('gallery',-3.14,3.338,-.119)
 for(let i=0;i<2;i++){
  const q=group(p,i*.976-.583,.023+i*.052,.035+i*.134)
  q.rotation.y=i?-.07:.45
  shade(q,0,.03,2.31,2.164,.48,-.012)
  box(q,1.685,.034,1.68,.016,0xfff6e5)
  const art=paint(520,436,(g)=>g.drawImage(img,i*img.width/2+10,i*img.height/2+10,img.width*.5-22,img.height*.5-21,0,0,520,436))
  face(q,1.508,1.259,deco(art),0,.019,-.101)

 }
 hotspot('gallery',p,.919,.152,-.307)
}
function disk(){
 const p=item('arcade',1.24,3.568,-.197)
 shade(p,0,.03,2.32,2.34,.6)
 box(p,1.51,.1,1.53,.044,mat(0xe3481b,.36),0,.064,0)
 box(p,.941,.019,.505,.007,metal,.1,.12,.49)
 box(p,.19,.022,.399,.01,black,.301,.13,.49)
 face(p,1.26,.839,deco(paint(600,400,(g)=>{
  g.fillStyle='#f8eccd';g.fillRect(0,0,600,400)
  for(let i=0;i<4;i++){g.fillStyle=['#213441','#237968','#faa32a','#ee4d18'][i];g.fillRect(0,248+32*i,600,32)}
  g.fillStyle='#192729';g.font='bold italic 102px Arial';g.fillText('ARCADE',56,148);g.font='bold 32px monospace';g.fillText('01    /    SLIPSTREAM',68,211)
 })),0,.119,-.251)
 hotspot('arcade',p,.581,.176,-.546)
}
function layout(){
 const ratio=innerWidth/innerHeight
 portrait=ratio<1.03;touchMode=ratio<=.76
 officeMat.position.z=portrait?-.02:.79
 officeMat.scale.setScalar(portrait?.94:1)
 stationery.visible=!portrait
 const settings=portrait?{
  laptop:[0,-.01,0],journal:[-2.57,3.503,.11],sketch:[1.48,3.67,-.103],lamp:[-3.26,-3.6],timer:[-3.225,-1.43,.18],coffee:[3.113,-2.88,.12],phone:[3.109,.193,-.18],gallery:[-1.48,5.89],arcade:[1.095,5.859],plant:[3.73,-4.23]
 }:{
  laptop:[0,.8,0],journal:[-3.95,1.03,.195],sketch:[3.79,1.78,-.143],lamp:[-5.96,-2.39],timer:[-3.697,-2.5,.14],coffee:[3.484,-1.803,.29],phone:[5.5,-1.04,-.25],gallery:[-3.14,3.338,-.119],arcade:[1.24,3.568,-.197],plant:[5.91,-3.84]
 }
 for(const [k,[x,z,yaw]] of Object.entries(settings)){
  const obj=objects[k]
  obj.position.set(x,0,z);if(yaw!==undefined)obj.rotation.y=yaw
  obj.scale.setScalar(portrait?({journal:.87,lamp:.68,timer:.64,coffee:.72,plant:.84,sketch:.888,phone:.89,gallery:.85,arcade:.85}[k]||1):1)
 }
 camera.aspect=ratio;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(3100000/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
 renderer.shadowMap.needsUpdate=true
}
async function buildRoom(){
 const [oak,prints,view]=await Promise.all(['oak.jpg','prints.jpg','skyline.jpg'].map(async src=>{const image=new Image();image.src=src;await image.decode();return image}))
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 $('#room').append(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 hemi=new T.HemisphereLight(0xfff8f2,0xc5b8b8,1.85)
 sun=new T.DirectionalLight(0xffe7c0,2.12);sun.position.set(-5,8,-4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.04,far:29})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.017;sun.shadow.radius=5
 bounce=new T.DirectionalLight(0xdde8ff,.52);bounce.position.set(2,4,6)
 scene.add(hemi,sun,bounce)
 desk(oak);office(view);laptop();notebook();paper();mobile();clock();lamp();cup();plant();photos(prints);disk()
 layout();roomOK=true
}
// Each DOM surface shares its physical object's projection, even during camera motion.
function projectDOM(data){
 const {el,obj,w,h}=data
 const W=el.offsetWidth,H=el.offsetHeight
 if(!W||!H)return
 const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(obj.matrixWorld)
 const a=m.elements,sx=innerWidth/2,sy=innerHeight/2
 const column=(i,k)=>[(a[i]+a[i+3])*sx*k,(a[i+3]-a[i+1])*sy*k,0,a[i+3]*k]
 const u=column(0,w/W),v=column(4,-h/H),d=column(12,1).map((c,i)=>c-u[i]*W/2-v[i]*H/2)
 const norm=d[3]
 el.style.transform='matrix3d('+[...u,...v,0,0,norm,0,...d].map(v=>v/norm).join(',')+')'
}
const cursor={x:0,y:0}, drift={x:0,y:0}
let lastTick=0
function drawRoom(ms,name,t,dark){
 const dt=Math.min(.075,(ms-lastTick)*.001);lastTick=ms
 const ease=1-Math.exp(-dt*4)
 nightAmount+=(+dark-nightAmount)*(reduced.matches?1:ease)
 const n=nightAmount
 hemi.intensity=1.91-n*1.39;sun.intensity=2.14-n*1.93;bounce.intensity=.48+n*.23
 hemi.color.set(0xfff7ef).lerp(new T.Color(0x9eafff),n)
 sun.color.set(0xffeed4).lerp(new T.Color(0x8f99ff),n)
 bounce.color.set(0xdde8ff).lerp(new T.Color(0x6d85ff),n)
 bulb.intensity=2.96+n*10
 const time=reduced.matches?0:ms*.001
 steam.children.forEach((s,i)=>{
  const k=(time*.39+i*.333)%1;s.position.y=k*.85+.401;s.position.x=Math.sin(k*6.28+i*3)*.17;s.material.opacity=Math.sin(PI*k)*.61
 })
 const opening=name==='journal'?Math.max(0,Math.min(1,(t-.12)*1.32)):0
 if(bookAmount!==opening){bookAmount=opening;cover.rotation.z=bookAmount*PI;renderer.shadowMap.needsUpdate=true}
 const portraitH=Math.max(12,8.43/camera.aspect)
 const ht=portrait?portraitH:Math.max(7.75,13.15/camera.aspect)
 const direction=portrait?55:41
 // Preserve the photograph's aspect ratio. Zoom to fill the revealed window area.
 const photoAspect=1760/590
 const viewHeight=Math.max(16+7*t,31.6*camera.aspect/photoAspect)
 skyline.scale.set(viewHeight*photoAspect,viewHeight,1)
 skyline.position.y=15.7-viewHeight*.5+.26*drift.y
 skyline.position.x=-drift.x*.48-Math.max(0,1-camera.aspect)*7
 skyline.material.color.setRGB(1-.93*n,1-.89*n,1-.73*n)
 for(const k of ['x','y'])drift[k]+=((reduced.matches?0:cursor[k])-drift[k])*ease
 const aim=V(drift.x*.165,portrait?.32:.75,(portrait?1.39:0)+drift.y*.16)
 const rot=new T.Quaternion().setFromAxisAngle(V(0,1,0),drift.x*.038).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-(direction+drift.y*1.45)*rad))
 const dist=2*Math.tan(camera.fov*rad/2)
 let frameHeight=ht
 const chosen=surfaces[name]
 if(t>0&&chosen&&name!=='timer')objects.lamp.visible=!(name==='journal'&&t>.55)
 else objects.lamp.visible=true
 if(chosen && t>0){
  const {w,h,obj}=chosen
  const scale=obj.getWorldScale(V()).x
  const cap=name==='phone'?.792:name==='timer'?.41:name==='sketch'?Math.min(.754,1-202/Math.max(innerHeight,460)):name==='laptop'?Math.min(.874,1-132/Math.max(520,innerHeight)):.793
  const f=scale*Math.max(w/(camera.aspect*(portrait?.92:.91)),h/cap)
  const focus=obj.getWorldPosition(V()),q=obj.getWorldQuaternion(new T.Quaternion())
  if(name==='timer')focus.add(V(0,.073,0))
  aim.lerp(focus,t);rot.slerp(q,t)
  frameHeight=ht+(f-ht)*t
 }
 camera.quaternion.copy(rot);camera.position.copy(aim).add(V(0,0,frameHeight/dist).applyQuaternion(rot))
 renderer.render(scene,camera)
 for(const [id,data] of Object.entries(surfaces)){
  if(id==='journal'&&name!=='journal')continue
  if(touchMode&&id===name&&document.body.classList.contains('ready')&&['laptop','journal'].includes(id)){data.el.style.visibility='';continue}
  if(id!==name&&chosen&&t>.94&&!(name==='laptop'&&id==='timer'&&!touchMode)){data.el.style.visibility='hidden';continue}
  data.el.style.visibility=''
  projectDOM(data)
 }
 if(t===0)for(const [id,obj] of Object.entries(spots)){
  const v=obj.getWorldPosition(V()).project(camera),el=$('#hot-'+id)
  el.style.left=(1+v.x)*50+'%';el.style.top=(1-v.y)*50+'%'
  el.hidden=Math.abs(v.x)>.955||v.y<-.926||v.y>.80
 }
}
function pick(e){
 if(!roomOK)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 for(const hit of ray.intersectObjects(Object.values(objects),true)){
  let a=hit.object
  if(a.material.map===smudge)continue
  while(a&&!a.userData.id)a=a.parent
  if(a)return a.userData.id
 }
}

