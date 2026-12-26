// Fictional street layouts. Each path runs clockwise, starting north on the grid.
const venues=[
 {key:'vegas',name:'Las Vegas',label:'The Strip',session:'Night',level:'Fast',hue:0xff54ad,kerb:0x763479,
  nodes:[[0,130],[0,-90],[16,-162],[84,-190],[257,-190],[326,-169],[337,-111],[312,-66],[182,-47],[145,-4],[170,48],[346,69],[386,126],[363,201],[271,229],[157,211],[75,223],[10,195]]},
 {key:'singapore',name:'Singapore',label:'Marina Bay',session:'Twilight',level:'Technical',hue:0x39eced,kerb:0x244485,
  nodes:[[0,124],[0,-65],[25,-131],[91,-147],[127,-205],[198,-198],[207,-106],[273,-79],[334,-109],[392,-82],[394,-21],[317,10],[314,76],[353,133],[306,201],[166,197],[129,138],[171,66],[131,19],[69,56],[79,165],[33,193]]},
 {key:'monaco',name:'Monaco',label:'Port circuit',session:'Day',level:'Tight',hue:0xff733a,kerb:0x128e86,
  nodes:[[0,100],[0,-78],[38,-129],[93,-156],[115,-215],[166,-219],[191,-177],[162,-111],[208,-75],[285,-122],[341,-102],[347,-49],[279,-7],[251,44],[265,135],[198,197],[137,187],[116,135],[149,66],[107,27],[59,64],[61,158],[17,170]]}
]
function createCircuit(city=venues[0]){
 const path=new T.CatmullRomCurve3(city.nodes.map(([x,z])=>V(x,0,z)),true)
 path.arcLengthDivisions=2400
 const length=path.getLength(),n=Math.round(length/2)
 const points=Array.from({length:n},(_,i)=>{
  const p=path.getPointAt(i/n),t=path.getTangentAt(i/n)
  return {x:p.x,z:p.z,dx:t.x,dz:t.z}
 })
 const wrap=d=>((d%length)+length)%length*n/length
 function sample(d,lane=0){
  const q=wrap(d),i=Math.floor(q)%n,f=q%1
  const a=points[i],b=points[(i+1)%n]
  const dx=a.dx+(b.dx-a.dx)*f,dz=a.dz+(b.dz-a.dz)*f
  return {x:a.x+(b.x-a.x)*f-dz*lane,z:a.z+(b.z-a.z)*f+dx*lane,dx,dz,angle:Math.atan2(-dx,-dz)}
 }
 // Signed change in heading per metre, then a braking envelope for the next 96 m.
 const curve=points.map((_,i)=>{
  const a=points[(i+n-4)%n],b=points[(i+4)%n]
  return Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz)/(8*length/n)
 })
 const limits=curve.map((_,i)=>{
  let speed=88,turn=0,apex=88,distance=0
  for(let j=0;j<49;j++){
   const k=curve[(i+j)%n],target=Math.sqrt(37/(Math.abs(k)+.0001))
   const s=j*length/n,approach=Math.sqrt(target*target+2*31*s)
   if(approach<speed){speed=approach;turn=Math.sign(k);apex=target;distance=s}
  }
  return {speed,turn,apex,distance}
 })
 const bend=d=>curve[Math.round(wrap(d))%n]
 const advice=d=>limits[Math.round(wrap(d))%n]
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs)
 const scale=Math.min(198/(maxX-minX),222/(maxZ-minZ))
 return {city,length,n,points,sample,bend,advice,minX,maxX,minZ,maxZ,scale,centerX:(maxX+minX)/2,centerZ:(maxZ+minZ)/2}
}
function circuitLine(ctx,course,color,width){
 ctx.beginPath()
 for(const p of course.points)ctx.lineTo(p.x,p.z)
 ctx.closePath();ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
}
function mapTransform(ctx,course){
 ctx.translate(116,130);ctx.scale(course.scale,course.scale);ctx.translate(-course.centerX,-course.centerZ)
}
// Longitudinal acceleration, lateral tyre load and yaw relative to the road.
function driveCar(car,track,dt,steer,brake,boost){
 const kerb=Math.abs(car.lane)>6.7,runoff=Math.abs(car.lane)>7.85
 const cruise=runoff?26:boost?87:68
 const accel=brake?-40:clamp((cruise-car.speed)*.86,runoff?-28:-10,boost?22:14.8)
 // Excessive slip scrubs speed and overheats the tyres for a moment.
 car.scrub=Math.max(0,(car.scrub||0)-dt*.77)
 car.speed=clamp(car.speed+(accel-car.scrub*36)*dt,0,87)
 const k=track.bend(car.d+2),v=car.speed,load=k*v*v
 const grip=(runoff?26:kerb?34:42)*(brake?.83:1)
 const excess=Math.max(0,Math.abs(load)-grip)*Math.sign(k)
 // Assist follows gentle bends. At speed the front washes out beyond the grip limit.
 car.wheel+=(steer-car.wheel)*(1-Math.exp(-dt*11))
 car.scrub=Math.min(1,car.scrub+Math.max(0,Math.abs(excess)-9)*dt*.071)
 const force=car.wheel*(6+v*.146)*Math.min(1,v/12)
 const slip=clamp(-load*.05-excess*.172,-27,27)
 const target=force+slip
 car.lateral+=(target-car.lateral)*(1-Math.exp(-dt*(runoff?4.3:7.4)))
 car.lane+=car.lateral*dt
 car.yaw+=(Math.atan2(car.lateral,v+9)-car.yaw)*(1-Math.exp(-dt*8))
 car.slip=Math.abs(excess)
 let impact=false
 if(Math.abs(car.lane)>9.57){
  car.lane=Math.sign(car.lane)*9.35
  car.speed*=.57;car.lateral=-Math.sign(car.lane)*6.2;impact=true
 }
 car.d+=v*dt*(1-car.scrub*.35)*clamp(1+k*car.lane*.66,.83,1.14)*Math.cos(car.yaw)
 return impact
}
function driveOpponent(r,i,track,dt){
 const limit=track.advice(r.d+6+i*1.6)
 const pace=Math.min(53+3.34*i,limit.speed*(.855+.027*i))
 r.speed+=clamp((pace-r.speed)*3.4,-32,11.8+.6*i)*dt
 const line=(i%2?1:-1)*(1.9+.72*Math.sin(r.d*.025+i))+clamp(track.bend(r.d+8)*66,-1.88,1.88)
 r.lane+=(line-r.lane)*(1-Math.exp(-dt*4))
 r.d+=r.speed*dt
}

// Batch the skyline into the circuit buffer. Keep a clearance around every turn.
function cityScene(track,quad,strip){
 const {city,n,length,points,sample,minX,maxX,minZ,maxZ,centerX,centerZ}=track
 const monaco=city.key==='monaco',vegas=city.key==='vegas'
 const gold=0xffc464,white=0xfff3d4,glass=0x284161,neon=city.hue
 let seed=123+city.name.length
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function block(x,z,w,h,d,y,front,side=front,top=front){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h
  quad([a,y,r],[b,y,r],[b,t,r],[a,t,r],front)
  quad([a,y,l],[b,y,l],[b,t,l],[a,t,l],front)
  quad([a,y,l],[a,y,r],[a,t,r],[a,t,l],side)
  quad([b,y,l],[b,y,r],[b,t,r],[b,t,l],side)
  quad([a,t,l],[b,t,l],[b,t,r],[a,t,r],top)
 }
 const safe=(x,z,r)=>points.every(p=>(x-p.x)**2+(z-p.z)**2>r*r)
 function tower(x,z,w,d,floors,style){
  const step=monaco?3.5:4.2,h=floors*step
  const body=monaco?[0xe3c999,0xe4b38f,0xf1d6bc,0xd2cec4][style]:[0x202239,0x28335a,0x162037,0x343054][style]
  const side=monaco?0xaf896b:0x151a31
  const rim=monaco?0xaf6243:[neon,gold,0x4dbdff,0xf3638b][style]
  block(x,z,w,h,d,0,body,side)
  block(x,z,w+.57,.98,d+.57,h,rim)
  if(!monaco){
   block(x-w*.38,z,w*.033,h*.83,d+.48,h*.07,rim)
   if(style===1)block(x,z,1,11,1,h,rim)
  }
  for(let i=0;i<floors;i++){
   const y=i*step+1
   const tint=monaco?glass:rand()<.33?0x3c476a:rand()<.6?0xf1c691:0x87bbd1
   for(const dir of [-1,1]){
    const r=z+dir*(d/2+.07),b=x+dir*(w/2+.07)
    for(let k=0;k<3;k++){
     const delta=k*.25-.351,xa=x+w*delta,xb=xa+w*.173
     const za=z+d*delta,zb=za+d*.141
     if(monaco||rand()>.23)quad([xa,y,r],[xb,y,r],[xb,y+1.55,r],[xa,y+1.55,r],tint)
     if(monaco||rand()>.23)quad([b,y,za],[b,y,zb],[b,y+1.55,zb],[b,y+1.55,za],monaco?0x434a58:tint)
    }
   }
   if(monaco)block(x,z,w+1,.32,d+1,y-.57,0xffebce,0xb99870)
  }
 }
 // The long start straight points toward a distinctive city silhouette.
 for(let i=0;i<66;i++){
  const a=i*2*Math.PI/66,r=310+rand()*85,x=centerX+Math.cos(a)*r,z=centerZ+Math.sin(a)*r
  if(monaco&&x>maxX-36||!safe(x,z,52))continue
  if(Math.abs(x)<120&&z<minZ+22)continue
  tower(x,z,17+rand()*17,19,monaco?6+Math.floor(rand()*14):8+Math.floor(rand()*22),i%4)
 }
 for(let i=0;i<n;i+=18){
  const p=sample(length*i/n,-37-rand()*15)
  if(i<95||monaco&&p.x>247||!safe(p.x,p.z,34))continue
  tower(p.x,p.z,15,14,monaco?4+Math.floor(rand()*6):6+Math.floor(rand()*11),i%4)
 }
 if(vegas){
  // Observation wheel, gondolas, and the light beam over the pyramid.
  const x=32,z=minZ-47,y=62
  const circle=(a,r)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z]
  for(let i=0;i<80;i++){
   const a=i*Math.PI/40,b=(i+1)*Math.PI/40
   quad(circle(a,49),circle(b,49),circle(b,51),circle(a,51),i%3?neon:white)
   if(i%4===0){
    quad([x-1,y,z],[x+1,y,z],circle(a+.014,49),circle(a-.014,49),0xffb6cf)
    block(x+Math.cos(a)*51,z,5,3.3,4,y+Math.sin(a)*51,0x7dc9ff)
   }
  }
  for(const s of [-1,1])quad([x+s*25,0,z],[x+s*21,0,z],[x+1,y,z],[x-1,y,z],white)
  const p=[-67,62,minZ-38]
  for(let i=0;i<4;i++){
   const corner=j=>[p[0]+(j%4<2?-49:49),0,p[2]+(j%4===0||j%4===3?-49:49)]
   quad(corner(i),corner(i+1),p,p,i%2?0x243157:0x49507c)
   const a=corner(i)
   quad(a,[a[0]+1.5,0,a[2]],p,p,gold)
  }
  block(p[0],p[2],1.4,200,1.4,62,0xa9efff)
 }else if(!monaco){
  const z=minZ-48
  for(let i=0;i<3;i++)tower(-51+i*42,z,25,22,21,2)
  block(-10,z,148,6,29,89,0xc9ebff,neon)
  block(-10,z,147,2,28,95,0x2a6a69)
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const d=length*(.50+.007*j)
   strip(d,.62,10*side,10*side,0,8,0x4a729a)
   strip(d,.62,10*side,0,8,13,white)
   strip(d,.16,10*side,0,7.65,12.65,neon)
  }
 }else{
  for(let i=0;i<6;i++)tower(-86+27*i,minZ-42,25,17,8+Math.round(rand()*9),i%4)
  // Yachts beyond the seafront and a short, lit tunnel on the uphill leg.
  for(let i=0;i<14;i++){
   const x=maxX+24+rand()*66,z=minZ+31*i
   block(x,z,8,2,24,-.4,white,0xe7e2d1)
   block(x,z+1,5,1.2,13,1.6,0xd8f1ff,glass)
   block(x,z,5.6,.48,14,2.8,white)
   block(x,z,.23,21,.23,3,white)
   quad([x,21,z],[x,5,z],[x,5,z+7],[x,21,z],i%2?white:0xffcab1)
  }
  for(let i=Math.round(n*.20);i<n*.268;i++){
   const d=length*i/n,h=length/n
   strip(d,h,-11,11,7,7,0x464957)
   for(const s of [-1,1]){
    strip(d,h,s*11,s*11,1,7,i%2?0x494657:0x504d5c)
    strip(d,h,s*6,s*6.4,6.89,6.89,white)
    strip(d,h,s*10.9,s*10.9,1.6,1.83,gold)
   }
   strip(d,h,-7,7,.014,.014,0x393b42)
  }
 }
 for(let i=0;i<n;i+=15){
  const d=length*i/n
  if(monaco&&d/length>.19&&d/length<.28)continue
  const s=i%2?1:-1
  if(!monaco){
   strip(d,.19,11.6*s,11.6*s,0,8.5,0x656782)
   strip(d,.15,11.6*s,8*s,8.5,9,0x656782)
   strip(d,1.2,8*s,9*s,8.77,8.75,white)
   strip(d,1.2,8*s,8*s,8.7,9,white)
  }
  for(const side of [-1,1])if(Math.abs(track.bend(d))>.015){
   const x=9.9*side,y=x+1.1*side
   strip(d,.6,x,y,.08,.08,white)
   strip(d+1,.6,x,y,.08,.08,neon)
  }
 }
}
