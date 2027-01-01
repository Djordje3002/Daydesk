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
let renderer,hemi,sun,bulb,bounce,hinge,steam,steamInk,screen
let nightAmount=0,portrait=false,roomOK=false,touchMode=false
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
 top.material.roughness=.63
 top.material.color.set(0xe0c2b1)
 top.material.bumpMap=grainMap(true)
 top.material.bumpScale=.0016
 const extension=top.material.clone()
 extension.map=top.material.map.clone()
 extension.map.wrapS=extension.map.wrapT=T.RepeatWrapping
 extension.map.repeat.set(5,5)
 face(scene,125,83.35,extension,0,-.058,36.94)
}
let skyline,cityGlow,officeMat,stationery
// Night lighting follows the landmarks and river in the panoramic backdrop.
function windowLights(){
 return paint(1760,590,(g,w,h)=>{
  let s=254
  const next=()=>((s=s*16807%2147483647)/2147483647)
  function light(x,y,size,strength=1,cool=false){
   const bloom=g.createRadialGradient(x,y,0,x,y,size)
   bloom.addColorStop(0,cool?'#ffffff':'#fffde2')
   bloom.addColorStop(.22,cool?'#d4fcffbf':'#ffbf69eb')
   bloom.addColorStop(.45,cool?'#7dbeff55':'#ff893544')
   bloom.addColorStop(1,'#ff923900')
   g.fillStyle=bloom;g.globalAlpha=strength
   g.fillRect(x-size,y-size,2*size,2*size)
  }
  for(let i=0;i<740;i++){
   const x=277+next()*1260,y=29+next()*132
   if(y>85&&x>750&&x<1410)continue
   light(x,y,2+next()*6,.28+next()*.68,next()<.26)
  }
  for(let i=0;i<48;i++){
   const x=301+i*14.75,y=226-i*.69
   light(x,y,5+next()*5,.7)
   for(let j=0;j<11;j++)light(x+next()*6,y+4+next()*31,2+next()*6,next()*.22)
  }
  for(let i=0;i<43;i++){
   const x=1021+i*12
   light(x,164+.037*i+i*i*.021,7,.95,i%3===0)
  }
  for(let i=0;i<12;i++)light(1307,45+10.9*i,6,.78,true)
  for(const [x,y] of [[561,54],[1307,42],[1204,14],[1054,25],[669,50]])light(x,y,12,.95)
  for(const [x0,x1,y0,step] of [[0,265,0,28],[1536,w,0,28],[376,600,359,20],[981,1351,422,20],[720,850,330,16]]){
   for(let x=x0+12;x<x1;x+=step)for(let y=y0+12;y<h;y+=step*1.54){
    if(next()>.68)light(x,y,step*.67,.29+.5*next(),next()>.75)
   }
  }
 })
}
function office(view){
 // The skyline sits behind the solid window supports and a recessed sill.
 scene.add(camera)
 const city=paint(1760,590,g=>{g.filter='blur(1.65px)';g.drawImage(view,-8,-8,1776,606)})
 skyline=face(camera,1,1,deco(city,false),0,0,-55,0)
 skyline.receiveShadow=false
 cityGlow=face(skyline,1,1,deco(windowLights(),false),0,0,.01,0)
 cityGlow.receiveShadow=false
 Object.assign(cityGlow.material,{transparent:true,depthWrite:false})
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
 cylinder(p,.168,.025,metal,x,.014,z,.175)
 cylinder(p,.143,.029,black,x,.018,z,.147)
 cylinder(p,.117,.032,charcoal,x,.018,z)
 box(p,.081,.005,.11,0,black,x,.035,z+.06)
}
function laptop(){
 const p=item('laptop',0,.8)
 const satin=grainMap(true)
 const silver=mat(0xd2d6dc,.34,.46,{bumpMap:satin,bumpScale:.00045}),edge=mat(0x626872,.27,.48)
 const cutter=mat(0xf3f6ff,.17,.74),rubber=mat(0x0a0b0e,.62)
 // Shape corners independently of height for the broad radii of machined parts.
 function plate(parent,w,h,d,r,material,x,y,z){
  const height=Math.max(h,r*2)
  const part=mesh(parent,new T.RoundedBoxGeometry(w,height,d,2,r),material,x,y,z)
  part.scale.y=h/height
  return part
 }
 shade(p,0,.04,6.45,4.25,.55);shade(p,0,-.45,6.2,3.3,.55)
 box(p,4.72,.18,3.1,.085,silver,0,.108,0)
 box(p,4.6,.08,2.98,.039,edge,0,.055,0)
 box(p,4.585,.009,.01,.003,cutter,0,.141,1.551)
 for(const s of [-1,1]){
  box(p,1.76,.008,.014,.003,edge,s*1.345,.072,1.545)
  box(p,.014,.008,2.82,.003,cutter,s*2.355,.149,0)
 }
 plate(p,4.205,.02,1.62,.078,edge,0,.194,-.49)
 plate(p,4.18,.026,1.598,.068,rubber,0,.197,-.49)
 // Narrow, glinting reveal around frosted glass inset in the palm rest.
 const pad=mat(0xbac0c8,.46,.23,{bumpMap:satin,bumpScale:.00012})
 plate(p,2.006,.012,1.102,.083,cutter,0,.196,.914)
 plate(p,1.995,.012,1.091,.078,edge,0,.198,.914)
 plate(p,1.963,.013,1.06,.065,pad,0,.2,.914)
 plate(p,.83,.043,.053,.026,edge,0,.17,1.542)
 plate(p,.764,.02,.043,.021,black,0,.167,1.549)
 plate(p,.735,.012,.042,.021,cutter,0,.155,1.551)
 for(const s of [-1,1]){
  box(p,.021,.023,2.77,.008,silver,s*2.345,.17,0)
  box(p,.22,.095,.11,.028,edge,s*2.052,.204,-1.426)
  for(let j=0;j<3;j++)box(p,.056,.014,.012,.003,black,s*(1.93+j*.1),.094,1.542)
 }
 const keys=group(p),keyMat=mat(0x23262c,.44,.08),labels=paint(2048,790,(g)=>{
  const rows=['esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ●','` 1 2 3 4 5 6 7 8 9 0 - = delete','tab Q W E R T Y U I O P [ ] \\','caps A S D F G H J K L ; \' return','shift Z X C V B N M , . / shift','fn ⌃ ⌥ ⌘ _ ⌘ ⌥ ◀ ▲ ▼ ▶']
  const lengths=[[1.4],[1,1,1,1,1,1,1,1,1,1,1,1,1,1.5],[1.5],[1.8,1,1,1,1,1,1,1,1,1,1,1,1.8],[2.2,1,1,1,1,1,1,1,1,1,1,2.2],[1,1,1,1.25,5,1.25,1,1,0,1,1]]
  const pairs={'[':'{',']':'}','\\':'|',';':':',"'":'"',',':'<','.':'>','/':'?'}
  const mod={'⌃':'control','⌥':'option','⌘':'command'}
  rows.forEach((row,i)=>{
   let x=0
   const names=row.split(' '),weights=names.map((k,j)=>lengths[i][j]??1),sum=weights.reduce((a,b)=>a+b,0)
   names.forEach((k,j)=>{
    // Inverted T arrow cluster. The up key shares the down key's column.
    const arrow=i===5&&j>=7,w=(weights[j]||1)/sum
    const cx=(x+w/2)*2048,cy=(i+.5)*790/6+(arrow?(k==='▲'?-30:30):0)
    plate(keys,w*4.126-.024,.055,arrow?.103:.228,arrow?.021:.034,keyMat,(x+w/2-.5)*4.126,.232,-.49+(cy/790-.5)*1.552)
    const kw=w*2048-17
    const light=g.createLinearGradient(0,cy-55,0,cy+55)
    light.addColorStop(0,'#f4f8ff32');light.addColorStop(.55,'#aab3d108');light.addColorStop(1,'#06091444')
    g.beginPath();g.roundRect(cx-kw/2,cy-(arrow?23:54),kw,arrow?46:108,arrow?9:14)
    g.lineWidth=2;g.strokeStyle='#bfc9dc33';g.stroke();g.fillStyle=light;g.fill()
    if(i===3&&j===0){g.fillStyle='#787984';g.beginPath();g.arc(28,(i+.5)*790/6,6,0,2*PI);g.fill()}
    if(i===3&&(k==='F'||k==='J')){g.fillStyle='#a3a4ac';g.fillRect((x+w/2)*2048-14,(i+.5)*790/6+39,28,3)}
    g.fillStyle='#f1f0ed';g.textAlign='center';g.font=(k.length>1?27:i?43:34)+'px Arial'
    if((i===1&&k!=='delete')||pairs[k]){
     g.font='34px Arial';g.fillText(k,cx,cy+34)
     g.font='27px Arial';g.fillStyle='#e6e2db';g.fillText(pairs[k]||'~!@#$%^&*()_+'[j],cx,cy-12)
    }else if(i===0&&j>0&&j<13){
     functionKey(g,j,cx,cy);g.font='19px Arial';g.fillText(k,cx,cy+34)
    }else if(mod[k]){
     g.font='32px Arial';g.fillText(k,cx+(j<4?1:-1)*(kw/2-26),cy-10)
     g.font='21px Arial';g.fillText(mod[k],cx,cy+35)
    }else if(k.length>1){
     g.textAlign=j?'right':'left';g.font='25px Arial'
     g.fillText(k==='caps'?'caps lock':k,cx+(j?1:-1)*(kw/2-14),cy+33)
    }else if(arrow){
     g.font='24px Arial';g.fillText(k,cx,cy+8)
    }else if(k!=='_'&&k!=='●')g.fillText(k,cx,cy+11)
    x+=weights[j]/sum
   })
  })
 })
 merge(keys)
 const letter=deco(labels,false);letter.transparent=true;letter.depthWrite=false
 face(p,4.126,1.552,letter,0,.261,-.49)
 // One perforation texture for both speakers, with a bevel under every hole.
 const grill=deco(paint(128,1152,(g)=>{
  for(const [dy,colour] of [[1.5,'#ffffffc0'],[0,'#12131a']]){
   g.fillStyle=colour;g.beginPath()
   for(let i=0;i<10;i++)for(let j=0;j<100;j++){
    const x=7+i*12+(j%2)*5,y=7+j*11.5+dy
    g.moveTo(x+4.3,y);g.arc(x,y,4.3,0,2*PI)
   }
   g.fill()
  }
 }));grill.transparent=true;grill.depthWrite=false
 for(const s of [-1,1]){
  face(p,.167,1.52,grill,s*2.215,.201,-.49)
  cylinder(p,.059,.18,cutter,2.046*s,.211,-1.407,.059,18).rotation.z=PI/2
  cylinder(p,.06,.017,rubber,1.976*s,.211,-1.407,.06,18).rotation.z=PI/2
 }
 cylinder(p,.075,3.94,black,0,.192,-1.418,.075,24).rotation.z=PI/2
 box(p,3.79,.012,.036,0,rubber,0,.202,-1.328)
 hinge=group(p,0,.18,-1.46);hinge.rotation.x=-.405
 box(hinge,4.725,3.014,.104,.051,silver,0,1.492,0)
 box(hinge,4.699,2.988,.074,.036,rubber,0,1.49,.022)
 box(hinge,4.644,2.944,.046,.022,mat(0x111216,.15,.21),0,1.491,.041)
 box(hinge,4.572,.07,.012,.005,black,0,.066,.062)
 screen=surface('laptop',hinge,4.55,2.844,0,1.534,.065,0)
 for(const s of [-1,1]){
  for(let j=0;j<(s<0?2:1);j++){
   const z=-.76+.267*j
   box(p,.013,.063,.15,.006,cutter,s*2.356,.115,z)
   box(p,.013,.049,.135,.006,rubber,s*2.358,.115,z)
   box(p,.014,.013,.096,.004,edge,s*2.36,.115,z)
  }
  if(s===1){
   box(p,.013,.061,.195,.006,black,2.358,.115,-.427)
   box(p,.014,.018,.141,.004,edge,2.36,.115,-.427)
   box(p,.013,.035,.35,.006,rubber,2.357,.115,.014)
  }else{
   cylinder(p,.036,.012,cutter,-2.36,.112,-.158).rotation.z=PI/2
   cylinder(p,.029,.015,rubber,-2.36,.112,-.158).rotation.z=PI/2
  }
 }
 cylinder(p,.097,.01,mat(0x12141a,.19),1.915,.266,-1.138)
 ring(p,.089,.005,cutter,1.915,.271,-1.138)
 for(let i=0;i<4;i++)box(p,.011,.006,.094,.002,edge,-2.564-i*.026,.165,-1.14)
 merge(p)
 box(p,.084,.008,.028,.004,new T.MeshBasicMaterial({color:0x68eb64}),-2.48,.167,-1.14)
 hotspot('laptop',hinge,1.84,.55,.104)
 // The power lead exits on the left.
 pipe(p,[[-2.26,.125,-1.14],[-2.72,.072,-1.14],[-2.92,.047,-1.33],[-2.88,.052,-2.0],[-2.55,.048,-3.0],[-2.06,.053,-3.79],[-2,.042,-4.05],[-2,.006,-4.08]],.033,ivory)
 cablePort(p,-2,-4.08)
 box(p,.32,.088,.15,.023,metal,-2.47,.12,-1.14)
}
const covers={}
function boundBook(id){
 const holy=id==='bible'
 const p=item(id,0,0),w=holy?1.86:1.82,h=holy?2.45:2.47,th=holy?.356:.186
 const hide=mat(holy?0x3b1518:0x212427,holy?.48:.71),paper=mat(holy?0xeac67e:0xf5edda,.8)
 shade(p,0,.04,w*1.48,h*1.34,.68)
 box(p,w,.067,h,.032,hide,0,.051,0)
 box(p,w-.071,th-.078,h-.08,.023,paper,-.012,th/2+.038,0)
 pageBlock(p,w,h,th,holy)
 if(!holy)rollerball(p)
 box(p,.087,th,h-.033,.032,hide,-w/2+.036,th/2+.022,0)
 if(holy){
  // Raised leather bands and paired gilt rules wrap around the spine.
  const bands=group(p,-w/2+.016,th/2+.023,0)
  for(const z of [-.99,-.67,.67,.99]){
   box(bands,.101,th+.028,.058,.029,hide,0,0,z)
   for(const d of [-.045,.045])box(bands,.077,th,.009,0,brass,0,0,z+d)
  }
  merge(bands)
 }
 const lid=covers[id]=group(p,-w/2,th+.03,0)
 box(lid,w,.055,h,.027,hide,w/2,0,0)
 const foil=holy?paint(768,1024,(g,W,H)=>coverTooling(g,true,W,H)):null
 const wrap=paint(768,1024,(g,W,H)=>{
  const grad=g.createLinearGradient(0,10,W,H)
  grad.addColorStop(0,holy?'#65272a':'#35393a');grad.addColorStop(1,holy?'#240e11':'#111518')
  g.fillStyle=grad;g.fillRect(0,0,W,H)
  for(let i=0;i<51000;i++){
   g.fillStyle=random()>.5?'#fff1':'#0002'
   g.fillRect(random()*W,random()*H,random()*4+1,1.8)
  }
  if(holy){
   // A soft burnished centre and the recessed leather hinge.
   const wear=g.createRadialGradient(400,435,100,400,435,658)
   wear.addColorStop(0,'#dc8c5226');wear.addColorStop(.79,'#23010519');wear.addColorStop(1,'#0d0204ad')
   g.fillStyle=wear;g.fillRect(0,0,W,H)
   const joint=g.createLinearGradient(0,0,68,0)
   for(const [n,c] of [[0,'#280913'],[.24,'#fdb99930'],[.45,'#090309e3'],[.56,'#2b0d1599'],[.72,'#f2a48131'],[1,'#ffe6c300']])joint.addColorStop(n,c)
   g.fillStyle=joint;g.fillRect(0,0,68,H)
   g.strokeStyle='#dda87596';g.lineWidth=2
   g.setLineDash([6,4]);g.beginPath();g.roundRect(51,16,W-68,H-32,15);g.stroke()
   g.shadowColor='#170609';g.shadowBlur=3;g.shadowOffsetY=3
   g.drawImage(foil,0,0)
  }else{
   coverTooling(g,false,W,H)
   g.strokeStyle='#aba79c85';g.lineWidth=2
   g.setLineDash([5,5]);g.beginPath();g.roundRect(24,20,W-48,H-40,19);g.stroke();g.setLineDash([])
   g.fillStyle='#f4e9d5'
   g.font='bold 28px monospace';g.fillText('D. K.    /    Nº 01',86,123)
   g.font='italic 113px Georgia,serif';g.fillText('Notes',76,278)
   g.fillStyle='#ef553a';g.fillRect(86,324,75,8)
   g.font='24px monospace';g.fillStyle='#e3dac9';g.fillText('BELGRADE    26',86,930)
   g.save();g.translate(342,670);g.rotate(-.26)
   g.lineWidth=10;g.lineCap='round';g.strokeStyle='#bcbcb5'
   g.beginPath();g.moveTo(-215,75);g.lineTo(70,75);g.bezierCurveTo(200,75,230,5,237,-45)
   g.bezierCurveTo(243,-101,171,-104,122,-139);g.bezierCurveTo(70,-174,72,-46,9,-47)
   g.lineTo(-93,-47);g.bezierCurveTo(-117,-47,-95,16,-146,16);g.lineTo(-214,16);g.bezierCurveTo(-258,16,-258,75,-215,75);g.stroke()
   g.fillStyle='#fd5837';g.fillRect(-128,61,31,28);g.restore()
  }
 })
 const binding=deco(wrap)
 binding.bumpMap=grainMap(false);binding.bumpScale=.0013;binding.roughness=.64
 if(holy){
  // The leather stays matte as light glides across the stamped foil.
  binding.metalness=.53
  binding.metalnessMap=new T.CanvasTexture(foil)
  binding.roughness=.42
  binding.bumpScale=.0021
 }
 face(lid,w-.018,h-.021,binding,w/2,.033,0)
 if(!holy)box(lid,.056,.081,h+.013,.014,0x161719,w-.183,0,0)
 box(lid,.022,.064,h-.026,.01,hide,.081,0,0)
 box(lid,w-.078,.021,h-.078,.008,paper,w/2,-.037,0)
 hotspot(id,p,holy?.6:-.52,th+.112,.83)
 surface(id,p,w*2-.139,h-.107,-w/2,th+.082,0)
}
function pencil(p,x,z,rot){
 const q=group(p,x,.073,z);q.rotation.x=PI/2;q.rotation.z=rot
 cylinder(q,.063,2.2,0xf59a1c,0,0,0,.063,6)
 cylinder(q,.063,.23,0xeccc9c,0,-1.215,0,.011,8)
 cylinder(q,.02,.07,black,0,-1.348,0,0)
 cylinder(q,.066,.18,brass,0,1.13,0)
 cylinder(q,.061,.12,0xe47668,0,1.28,0)
 ellipsoid(q,.061,.017,.061,0xe47668,0,1.34,0)
 for(const y of [.87,.926])ring(q,.061,.006,charcoal,0,y,0)
 const grade=deco(paint(512,60,g=>{
  g.fillStyle='#39261c';g.font='600 40px monospace';g.fillText('D A Y D E S K   •   HB',3,44)
 }),false);grade.transparent=true
 const stamp=face(q,.83,.098,grade,0,.228,-.065,0)
 stamp.rotation.set(0,PI,PI/2);stamp.castShadow=false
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
 const clip=group(p,-.69,.096,-1.433)
 box(clip,.396,.114,.228,.032,black)
 pipe(clip,[[-.164,.04,.096],[-.093,.066,.128],[-.072,.065,.395],[0,.065,.442],[.072,.065,.395],[.093,.066,.128],[.164,.04,.096]],.013,metal)
 for(const s of [-1,1]){
  const pin=cylinder(clip,.023,.091,metal,s*.151,.047,.095)
  pin.rotation.z=PI/2
 }
 box(clip,.32,.008,.018,.003,charcoal,0,.056,-.03)
 pencil(p,1.436,-.06,.069)
 hotspot('sketch',p,.787,.123,1.097)
}
function mobile(){
 const p=item('phone',5.5,-1.04,-.25)
 shade(p,0,.04,1.86,3.03,.68)
 const titanium=mat(0xb9b4ad,.27,.61)
 const chamfer=mat(0xf3efe6,.14,.77)
 const edgeMetal=mat(0x534d4a,.39,.37)
 const obsidian=mat(0x090b12,.13,.28)
 // Flat titanium band with a polished bevel and a continuous glass gasket.
 function layer(w,d,r,m,y,h){
  const part=box(p,w,2*r,d,r,m,0,y,0)
  part.scale.y=h/(2*r)
 }
 layer(1.108,2.222,.164,titanium,.089,.135)
 layer(1.099,2.214,.16,chamfer,.146,.03)
 layer(1.08,2.196,.155,edgeMetal,.155,.023)
 layer(1.071,2.186,.152,obsidian,.161,.034)
 // Speaker slit in the gap between the front glass and frame.
 box(p,.252,.004,.01,.002,edgeMetal,0,.177,-1.081)
 box(p,.235,.004,.006,.002,black,0,.178,-1.081)
 for(let j=0;j<13;j++)box(p,.006,.004,.004,0,edgeMetal,(j-6)*.017,.179,-1.081)
 // Three separate layers expose the edge and recess of each switch.
 for(const [s,z,d] of [[-1,-.675,.105],[-1,-.45,.197],[-1,-.197,.197],[1,-.224,.276],[1,.594,.193]]){
  box(p,.016,.064,d+.017,.007,edgeMetal,.55*s,.094,z)
  box(p,.027,.053,d,.013,chamfer,.553*s,.094,z)
  box(p,.017,.043,d-.01,.008,z>0?obsidian:titanium,.56*s,.094,z)
 }
 const port=box(p,.153,.08,.024,.011,edgeMetal,0,.084,1.103);port.scale.y=.72
 box(p,.123,.04,.012,.006,black,0,.084,1.117)
 box(p,.087,.008,.007,.003,metal,0,.084,1.124)
 for(const s of [-1,1]){
  for(const z of [-.824,.795])box(p,.021,.123,.014,.005,edgeMetal,.544*s,.093,z)
  for(let i=0;i<6;i++){
   cylinder(p,.015,.022,chamfer,s*(.15+i*.039),.085,1.102,.015,12).rotation.x=PI/2
   cylinder(p,.012,.023,black,s*(.15+i*.039),.085,1.103,.012,12).rotation.x=PI/2
  }
  cylinder(p,.01,.014,edgeMetal,s*.107,.084,1.107,.01,10).rotation.x=PI/2
  cylinder(p,.005,.016,black,s*.107,.084,1.107,.005,5).rotation.x=PI/2
 }
 merge(p)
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
 cylinder(q,.116,.031,brass,.633,.45,0)
 cylinder(q,.094,.061,orange,.633,.477,0)
 for(let i=0;i<3;i++){
  const x=-.65+.18*i
  cylinder(q,.063,.024,black,x,.444,0)
  cylinder(q,.056,.046,metal,x,.461,0)
 }
 for(const x of [-.695,.695])box(q,.19,.048,.13,.014,metal,x,-.389,.047)
 merge(q)
 hotspot('timer',q,.81,.359,.316)
}

let reflector,filament,lightPool
function lamp(){
 const p=item('lamp',-5.56,-1.05)
 const enamel=mat(0x292726,.3,.42),shaft=mat(0x49443e,.32,.53)
 const bronze=mat(0xa26e3c,.4,.47),gilt=mat(0xca9552,.34,.49),rubber=mat(0x181616,.69)
 const lead=mat(0x282422,.73)
 shade(p,.01,.04,2.45,2.3,.85)
 pipe(p,[[-.56,.079,-.2],[-1.34,.045,-.49],[-1.67,.045,-1.32],[-1.27,.043,-2.08],[-1.16,.032,-2.55],[-1.16,.011,-2.59]],.026,lead)
 cablePort(p,-1.16,-2.59)
 // Turned bronze foot and stepped swivel housing.
 turned(p,[[0,.025],[.684,.025],[.715,.049],[.716,.112],[.675,.153],[.66,.169],[.651,.19],[.592,.206],[.56,.218],[.478,.224],[.335,.268],[.265,.32],[.231,.376],[.18,.396],[0,.396]],bronze)
 ring(p,.706,.018,rubber,0,.055,0)
 ring(p,.66,.012,gilt,0,.165,0)
 ring(p,.587,.009,shaft,0,.208,0)
 cylinder(p,.168,.103,enamel,0,.403,0)
 ring(p,.167,.011,gilt,0,.441,0)
 cylinder(p,.077,.139,bronze,0,.513,0)
 const A=V(0,.57,0),B=V(-.636,1.948,-.225),C=V(.607,3.033,.103)
 function rod(a,b,r,material){
  const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  const part=cylinder(p,r,axis.length(),material,mid.x,mid.y,mid.z,r,20)
  part.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize())
 }
 function pivot(o,size){
  const g=group(p,o.x,o.y,o.z);g.rotation.x=PI/2
  cylinder(g,size,.204,enamel,0,0,0)
  for(const side of [-1,1]){
   cylinder(g,size*.86,.04,shaft,0,.104*side,0)
   ring(g,size*.75,.009,bronze,0,.126*side,0)
   cylinder(g,.052,.035,gilt,0,.139*side,0,.052,6)
   box(g,.061,.012,.011,.003,black,0,.16*side,0).rotation.y=.67
  }
  merge(g)
 }
 for(const [start,end] of [[A,B],[B,C]]){
  rod(start,end,.046,enamel)
  for(const t of [.09,.855]){
   rod(start.clone().lerp(end,t),start.clone().lerp(end,t+.056),.063,shaft)
   rod(start.clone().lerp(end,t),start.clone().lerp(end,t+.012),.065,bronze)
  }
 }
 // A slim tension rod and cable follow the articulated elbow.
 rod(V(-.127,.607,-.016),V(-.74,1.934,-.235),.019,bronze)
 pipe(p,[[.026,.276,-.11],[-.163,.64,-.082],[-.735,1.802,-.353],[-.68,2.076,-.364],[-.45,2.12,-.285],[.62,3.094,-.026],[.83,3.178,.08]],.017,lead)
 pivot(A,.123);pivot(B,.143);pivot(C,.114)
 const neck=V(.845,3.046,.184)
 rod(C,neck,.061,bronze)
 const head=group(p,neck.x,neck.y,neck.z);p.userData.head=head
 head.quaternion.setFromUnitVectors(V(0,1,0),V(-.235,portrait?.377:.55,-.801).normalize())
 turned(head,[[0,.32],[.113,.32],[.137,.289],[.137,.175],[.18,.145],[.18,.017],[.149,-.01],[.146,-.146],[.18,-.174],[.184,-.216],[.262,-.254],[.298,-.313],[.402,-.534],[.59,-.849],[.672,-.965],[.672,-.987]],enamel)
 ring(head,.144,.013,gilt,0,.196,0)
 for(let i=0;i<3;i++)ring(head,.145,.012,shaft,0,.218+i*.033,0)
 ring(head,.171,.018,bronze,0,-.172,0)
 ring(head,.674,.018,gilt,0,-.993,0)
 ring(head,.624,.009,bronze,0,-.897,0)
 reflector=mat(0xecc484,.64,.14,{emissive:0xffa740,emissiveIntensity:.55})
 turned(head,[[0,-.325],[.238,-.325],[.38,-.57],[.648,-.987]],reflector)
 filament=mat(0xfff2c5,.27,.08,{emissive:0xffd889,emissiveIntensity:1})
 ellipsoid(head,.186,.246,.186,filament,0,-.76,0)
 bulb=new T.PointLight(0xffb04f,2.76,6.5,1.7);bulb.position.y=-1.16;head.add(bulb)
 const glow=paint(256,256,g=>{
  const r=g.createRadialGradient(128,128,1,128,128,128)
  r.addColorStop(0,'rgba(255,192,98,.65)');r.addColorStop(.53,'rgba(255,168,67,.29)');r.addColorStop(1,'rgba(255,143,29,0)')
  g.fillStyle=r;g.fillRect(0,0,256,256)
 })
 lightPool=new T.MeshBasicMaterial({map:texture(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const pool=face(p,3.29,4.69,lightPool,1.65,.003,2.54)
 pool.receiveShadow=false;pool.userData.lightOnly=true
 merge(p)
 hotspot('lamp',p,-.236,.323,.519)
}
function cup(){
 const p=item('coffee',3.484,-1.803,.29)
 shade(p,0,0,2.29,2.29,.63)
 porcelain(p)
 const brew=espresso()
 const liquid=deco(brew);liquid.roughness=.24
 const coffee=mesh(p,new T.CircleGeometry(.518,80),liquid,0,.837,0);coffee.rotation.x=-PI/2
 hotspot('coffee',p,.514,.97,.22)
 steam=group(p,0,.85,0)
 const vapour=texture(paint(96,256,(g)=>{
  for(let i=0;i<250;i++){let x=48+Math.sin(i*.038)*17;const a=g.createLinearGradient(x-25,0,x+25,0);a.addColorStop(0,'#fff0');a.addColorStop(.5,'#fffded59');a.addColorStop(1,'#fff0');g.globalAlpha=Math.sin(PI*i/250);g.fillStyle=a;g.fillRect(x-25,i,50,1)}
 }))
 for(let i=0;i<3;i++)face(steam,.42,1.15,new T.MeshBasicMaterial({map:vapour,transparent:true,depthWrite:false,side:T.DoubleSide}),i*.17-.17,.51,0,-.48)
}
let tight=false
function layout(){
 const ratio=innerWidth/innerHeight
 tight=ratio<.625
 portrait=ratio<1.02
 touchMode=matchMedia('(max-aspect-ratio: 1/1), (max-width: 950px) and (max-height: 560px)').matches
 officeMat.position.z=tight?.47:portrait?0:.79
 officeMat.scale.setScalar(tight?1.04:portrait?.94:1)
 stationery.visible=!portrait
 objects.lamp.userData.head.quaternion.setFromUnitVectors(V(0,1,0),V(-.235,portrait?.353:.55,-.801).normalize())
 // Move the phone to the foreground on tall screens so the whole lid is visible.
 const settings=tight?{
  laptop:[0,.36,0,1.055],lamp:[-3.13,-1.26,-.34,.72],coffee:[3.08,-2.55,.17,.80],
  timer:[3.07,.09,-.17,.638],journal:[-1.72,3.84,.128,1.11],sketch:[1.29,4.04,-.078,1.025],
  bible:[-1.29,6.97,-.108,1.22],phone:[1.34,7.03,-.161,1.29]
 }:portrait?{
  laptop:[0,0,0],journal:[-2.58,3.84,.113,1.04],sketch:[2.32,4.02,-.075,.972],
  lamp:[-3.26,-3.02,-.55,.67],timer:[-3.23,-.86,.21,.65],coffee:[3.16,-2.73,.12,.73],
  phone:[3.25,.32,-.16,1.08],bible:[-.2,4.33,-.08,1.15]
 }:{
  laptop:[0,.8,0],journal:[-4.14,1.22,.14],sketch:[3.727,2.03,-.111],
  lamp:[-5.5,-1.16,-.07],timer:[-3.61,-2.67,.14,.949],coffee:[3.536,-1.313,.27],
  phone:[5.46,-.98,-.14],bible:[5.16,-3.446,-.109]
 }
 for(const [id,[x,z,yaw,scale=1]] of Object.entries(settings)){
  const o=objects[id]
  o.position.set(x,0,z);o.rotation.y=yaw;o.scale.setScalar(scale)
 }
 camera.aspect=ratio;camera.updateProjectionMatrix()
 const budget=innerWidth<650?1450000:3180000
 renderer.setPixelRatio(Math.min(devicePixelRatio,2.25,Math.sqrt(budget/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
 renderer.shadowMap.needsUpdate=true
}
async function buildRoom(){
 const [oak,view]=await Promise.all(['oak.jpg','skyline.jpg'].map(async src=>{const image=new Image();image.src=src;await image.decode();return image}))
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 $('#room').append(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 hemi=new T.HemisphereLight(0xfff8f2,0xc5b8b8,1.85)
 sun=new T.DirectionalLight(0xffe7c0,2.12);sun.position.set(-5,8,-4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.04,far:29})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.017;sun.shadow.radius=5
 bounce=new T.DirectionalLight(0xdde8ff,.52);bounce.position.set(2,4,6)
 scene.add(hemi,sun,bounce);studioLight()
 desk(oak);office(view);laptop();boundBook('journal');boundBook('bible');paper();mobile();clock();lamp();cup()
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
 const ease=1-Math.exp(-dt*5.1)
 nightAmount+=(+dark-nightAmount)*(reduced.matches?1:ease)
 const n=nightAmount
 scene.environmentIntensity=.48-n*.34
 hemi.intensity=1.32-n*.94;sun.intensity=2.03-n*1.83;bounce.intensity=.44+n*.23
 hemi.color.set(0xfff7ef).lerp(new T.Color(0x9eafff),n)
 sun.color.set(0xffeed4).lerp(new T.Color(0x8f99ff),n)
 bounce.color.set(0xdde8ff).lerp(new T.Color(0x6d85ff),n)
 bulb.intensity=1.21+n*13.6
 reflector.emissiveIntensity=.32+n*1.12
 filament.emissiveIntensity=1.05+n*1.55
 lightPool.opacity=.1+n*.51
 const time=reduced.matches?0:ms*.001
 steam.children.forEach((s,i)=>{
  const k=(time*.39+i*.333)%1;s.position.y=k*.85+.401;s.position.x=Math.sin(k*6.28+i*3)*.17;s.material.opacity=Math.sin(PI*k)*.61
 })
 for(const id of ['journal','bible']){
  const lid=covers[id],k=name===id?Math.max(0,Math.min(1,(t-.18)/.76)):0
  const tilt=k*k*(3-2*k)*PI
  if(lid.rotation.z!==tilt){
   lid.rotation.z=tilt
   if(!k||k===1||!lid.userData.next||ms>=lid.userData.next){
    renderer.shadowMap.needsUpdate=true;lid.userData.next=ms+48
   }
  }
 }
 // The lid opens the last few degrees as the camera approaches the screen.
 const tiltLid=-.405+(name==='laptop'?.133*t:0)
 if(hinge.rotation.x!==tiltLid){
  hinge.rotation.x=tiltLid
  if(t===1||t===0)renderer.shadowMap.needsUpdate=true
 }
 const portraitH=tight?Math.max(15.95,7.64/camera.aspect):Math.max(11.54,9.18/camera.aspect)
 const ht=portrait?portraitH:Math.max(innerHeight<500?8.67:7.95,13.48/camera.aspect)
 const direction=tight?55:portrait?53:41
 // Preserve the photograph's aspect ratio. Zoom to fill the revealed window area.
 const photoAspect=1760/590
 const viewHeight=Math.max(16+7*t,31.6*camera.aspect/photoAspect)
 skyline.scale.set(viewHeight*photoAspect,viewHeight,1)
 skyline.position.y=15.7-viewHeight*.5+.26*drift.y
 skyline.position.x=-drift.x*.48-Math.max(0,1-camera.aspect)*7
 skyline.material.color.setRGB(1-.958*n,1-.918*n,1-.749*n)
 cityGlow.visible=n>.015
 cityGlow.material.opacity=n*n
 for(const k of ['x','y'])drift[k]+=((reduced.matches||lens.tz>1?0:cursor[k])-drift[k])*ease
 const aim=V(drift.x*.145,portrait?.32:.75,(tight?2.23:portrait?1.08:0)+drift.y*.16)
 const rot=new T.Quaternion().setFromAxisAngle(V(0,1,0),drift.x*.038).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-(direction+drift.y*1.45)*rad))
 const dist=2*Math.tan(camera.fov*rad/2)
 let frameHeight=ht
 const chosen=surfaces[name]
 if(t>0&&chosen&&name!=='timer')objects.lamp.visible=!(name==='journal'&&t>.55)
 else objects.lamp.visible=true
 if(chosen && t>0){
  const {w,h,obj}=chosen
  const scale=obj.getWorldScale(V()).x
  const cap=name==='phone'?(portrait?Math.min(.84,1-148/Math.max(420,innerHeight)):Math.min(.9,1-80/Math.max(420,innerHeight))):name==='timer'?.41:name==='sketch'?Math.min(.754,1-202/Math.max(innerHeight,460)):name==='laptop'?Math.min(.874,1-2*(clamp(.0235*innerWidth,17,44)+56)/Math.max(520,innerHeight)):.793
  const f=scale*Math.max(w/(camera.aspect*(portrait?.92:.91)),h/cap)
  const focus=obj.getWorldPosition(V()),q=obj.getWorldQuaternion(new T.Quaternion())
  if(name==='timer')focus.add(V(0,.073,0))
  // Move above the object before completing the push toward its surface.
  const land=t*t*(3-2*t)
  aim.lerp(focus,t+.075*Math.sin(PI*t));rot.slerp(q,.75*t+.25*land)
  frameHeight=ht+(f-ht)*t+.14*Math.sin(PI*t)
 }
 camera.quaternion.copy(rot);camera.position.copy(aim).add(V(0,0,frameHeight/dist).applyQuaternion(rot))
 lensFrame(dt,1-t)
 renderer.render(scene,camera)
 for(const [id,data] of Object.entries(surfaces)){
  if((id==='journal'||id==='bible')&&name!==id)continue
  if(touchMode&&id===name&&document.body.classList.contains('ready')&&['laptop','journal','bible'].includes(id)){data.el.style.visibility='';continue}
  if(id!==name&&chosen&&t>.94&&!(name==='laptop'&&id==='timer'&&!touchMode)){data.el.style.visibility='hidden';continue}
  data.el.style.visibility=''
  projectDOM(data)
 }
 if(t===0)for(const [id,obj] of Object.entries(spots)){
  const v=obj.getWorldPosition(V()).project(camera),el=$('#hot-'+id)
  const x=(1+v.x)*innerWidth*.5,y=(1-v.y)*innerHeight*.5
  el.hidden=x<0||x>innerWidth||y<0||y>innerHeight
  if(el.hidden)continue
  el.style.left=clamp(x,24,innerWidth-24)+'px'
  // Keep the clock legible when the tap target is as tall as the display.
  const offset=id==='timer'?(portrait?15:7):0
  el.style.top=clamp(y-offset,24,innerHeight-24)+'px'
  el.classList.toggle('rightEdge',x>innerWidth-84)
  el.classList.toggle('leftEdge',x<84)
 }
}
function pick(e){
 if(!roomOK)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 for(const hit of ray.intersectObjects(Object.values(objects),true)){
  let a=hit.object
  if(a.material.map===smudge||a.userData.lightOnly)continue
  while(a&&!a.userData.id)a=a.parent
  if(a)return a.userData.id
 }
}
