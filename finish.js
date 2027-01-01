// Small, locally rendered material studies for the desk.
// The equirectangular studio map gives curved metal parts a window to reflect.
function studioLight(){
 const sky=paint(512,256,(g,w,h)=>{
  const a=g.createLinearGradient(0,0,0,h)
  for(const [p,c] of [[0,'#dedde7'],[.24,'#96a0b0'],[.49,'#36333d'],[.54,'#ad835c'],[1,'#3a2822']])a.addColorStop(p,c)
  g.fillStyle=a;g.fillRect(0,0,w,h)
  for(const [x,y,width,height,col] of [[16,45,73,82,'#ffefda'],[94,45,73,82,'#fff3d9'],[172,45,73,82,'#fff6dc'],[279,32,46,91,'#242530'],[330,30,11,102,'#edf8ff'],[380,55,94,8,'#fbf7f1'],[410,76,54,58,'#26232b']]){
   g.fillStyle=col;g.fillRect(x,y,width,height)
  }
 })
 const env=texture(sky)
 env.mapping=303 // EquirectangularReflectionMapping in the compact Three.js build
 scene.environment=env
}
function grainMap(directional){
 const c=paint(256,256,(g,w,h)=>{
  const im=g.createImageData(w,h)
  for(let y=0;y<h;y++){
   const stripe=directional?random()*108:0
   for(let x=0;x<w;x++){
    const i=4*(x+y*w),v=directional?54+stripe+random()*47:35+random()*185
    im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255
   }
  }
  g.putImageData(im,0,0)
 })
 const t=new T.CanvasTexture(c)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3)
 return t
}

// Reflections move across the glazed lip and stay separate from the coffee.
function porcelain(p){
 const body=mat(0xfff7e2,.21,.04),band=mat(0x163733,.28,.24),rim=mat(0xd5a05b,.24,.68)
 const saucer=mat(0x19453f,.35,.16)
 turned(p,[[0,.019],[.646,.019],[.673,.032],[.674,.061],[.747,.072],[.84,.134],[.846,.156],[.831,.174],[.809,.169],[.725,.129],[.592,.103],[.505,.089],[0,.089]],saucer)
 ring(p,.836,.009,rim,0,.168,0)
 ring(p,.509,.008,rim,0,.099,0)
 shade(p,0,0,1.46,1.46,.76,.121)
 turned(p,[[0,.095],[.374,.095],[.409,.11],[.414,.149],[.46,.17],[.51,.261],[.549,.394],[.565,.616],[.571,.856],[.568,.899],[.55,.915],[.536,.916],[.521,.9],[.508,.786],[.463,.271],[0,.202]],body)
 ring(p,.56,.009,rim,0,.907,0)
 pipe(p,[[.51,.727,0],[.702,.777,0],[.89,.727,0],[.95,.584,0],[.902,.442,0],[.681,.317,0],[.502,.301,0]],.062,body)
 for(const [r,h] of [[.571,.769],[.57,.697]])ring(p,r,.009,band,0,h,0)
 ring(p,.57,.012,rim,0,.73,0)
 // Wrap a small gold monogram along the tangent of the ceramic.
 const seal=paint(256,256,g=>{
  g.beginPath();g.arc(128,128,119,0,2*PI);g.fillStyle='#193c36';g.fill()
  g.beginPath();g.arc(128,128,108,0,2*PI);g.strokeStyle='#dfbd79';g.lineWidth=4;g.stroke()
  g.textAlign='center';g.font='italic bold 103px Georgia,serif';g.fillStyle='#ffebbb';g.fillText('DK',126,163)
 })
 const transfer=deco(seal);transfer.transparent=true;transfer.depthWrite=false
 const geo=new T.CylinderGeometry(.567,.544,.29,24,1,true,-.26,.52)
 const badge=mesh(p,geo,transfer,0,.48,0,false)
 badge.rotation.y=-.31
}
function espresso(){
 return paint(512,512,(g,w,h)=>{
  const a=g.createRadialGradient(212,219,42,256,256,257)
  for(const [p,c] of [[0,'#ac5626'],[.55,'#b96734'],[.8,'#91431a'],[.91,'#783918'],[.955,'#d69044'],[1,'#733211']])a.addColorStop(p,c)
  g.fillStyle=a;g.fillRect(0,0,w,h)
  g.save();g.translate(256,255);g.rotate(-.55);g.lineCap='round'
  for(let i=0;i<90;i++){
   const t=random()*PI*2
   g.strokeStyle=i%2?'#fff4b317':'#5d250c17';g.lineWidth=random()*5+1
   g.beginPath();g.ellipse(0,0,184+random()*56,188+random()*52,.1,t,t+random()*1.6);g.stroke()
  }
  // A free-poured rosetta, with the tan crema visible between milk folds.
  for(let k=0;k<10;k++){
   const y=139-k*22,L=180-k*13
   for(const s of [-1,1]){
    g.save();g.scale(s,1)
    g.beginPath();g.moveTo(0,y)
    g.bezierCurveTo(.55*L,y+13,L*1.28,y-64,L*.91,y-156+k*10)
    g.bezierCurveTo(L*1.05,y-75,L*.64,y-8,0,y-18)
    g.fillStyle='#f9e6bb';g.fill();g.strokeStyle='#f7d296';g.lineWidth=3;g.stroke();g.restore()
   }
  }
  g.beginPath();g.moveTo(0,-81);g.bezierCurveTo(-136,-125,-52,-198,0,-146)
  g.bezierCurveTo(52,-198,136,-125,0,-81);g.fillStyle='#fff1ce';g.fill()
  g.beginPath();g.moveTo(-9,-113);g.quadraticCurveTo(-12,60,7,184);g.quadraticCurveTo(13,50,7,-113);g.fill()
  g.restore()
  for(let i=0;i<1580;i++){
   const f=random()*2*PI,r=249-random()**3*(36+18*Math.cos(f*5))
   g.fillStyle=random()>.36?'#ffe2a19b':'#522001a0'
   g.beginPath();g.arc(256+r*Math.sin(f),256+r*Math.cos(f),random()**5*4+.47,0,2*PI);g.fill()
  }
  g.strokeStyle='#fff9e075';g.lineWidth=4;g.beginPath();g.arc(256,256,235,3.68,4.74);g.stroke()
 })
}

// A lacquered rollerball follows the notebook wherever the layout puts it.
function rollerball(book){
 const p=group(book,-1.13,.086,.066)
 p.rotation.x=PI/2;p.rotation.z=-.038
 const ink=mat(0x132332,.22,.37),plating=mat(0xe8c683,.23,.72)
 shade(book,-1.128,.057,.46,3.22,.65)
 turned(p,[[0,-1.18],[.019,-1.165],[.065,-.885],[.068,.2],[.084,.22],[.085,1.043],[.076,1.105],[.044,1.126],[0,1.126]],ink)
 for(const [y,r] of [[1.07,.081],[.29,.085],[.235,.085],[-.766,.067]])ring(p,r,.007,plating,0,y,0)
 cylinder(p,.049,.216,plating,0,-1.041,0,.015,32)
 cylinder(p,.014,.062,metal,0,-1.175,0,.004)
 pipe(p,[[0,1.082,-.04],[.014,1.021,-.108],[.019,.832,-.116],[.018,.53,-.105],[.021,.481,-.088]],.015,plating)
 ellipsoid(p,.024,.054,.022,plating,.02,.486,-.099)
 merge(p)
}
function pageBlock(p,w,h,th,holy){
 // A single texture across each exposed edge keeps the fine paper lines in 2 draws.
 const edge=deco(paint(768,128,(g,W,H)=>{
  const a=g.createLinearGradient(0,0,W,0)
  const shades=holy?['#815123','#e2b669','#f8d899','#d0a05a','#986129']:['#cabb9a','#f6efd2','#f3ead1','#e2d6ba','#c4af95']
  shades.forEach((c,i)=>a.addColorStop(i/4,c));g.fillStyle=a;g.fillRect(0,0,W,H)
  for(let y=0;y<H;y+=2+random()*4){
   g.fillStyle=random()>.47?'#59361765':'#fffbea76';g.fillRect(0,y,W,.5+random()*1.7)
  }
  g.fillStyle='#2e171532';g.fillRect(0,0,W,7);g.fillRect(0,H-9,W,9)
 }))
 edge.roughness=holy?.37:.86;edge.metalness=holy?.28:0
 const mid=(th+.088)/2,depth=th-.092
 face(p,w-.114,depth,edge,-.011,mid,h/2-.039,0)
 face(p,h-.14,depth,edge,w/2-.045,mid,0,0).rotation.y=PI/2
 if(holy){
  // A satin ribbon bends over the board, rests on the wood, then splits into a swallowtail.
  const ribbon=deco(paint(96,128,(g,W,H)=>{
   const satin=g.createLinearGradient(0,0,W,0)
   for(const [t,c] of [[0,'#53101d'],[.1,'#a31d29'],[.34,'#d4473d'],[.86,'#871524'],[1,'#420912']])satin.addColorStop(t,c)
   g.fillStyle=satin;g.fillRect(0,0,W,H)
   g.fillStyle='#ffdbb332'
   for(let i=0;i<H;i+=3)g.fillRect(0,i,W,1)
   g.fillStyle='#ebbc70';g.fillRect(5,0,3,H);g.fillRect(W-8,0,3,H)
  }))
  ribbon.roughness=.39
  const cloth=new T.PlaneGeometry(1,1,8,18),pos=cloth.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),v=.5-pos.getY(i)
   const y=.013+.14*(1-Math.min(1,v/.84))**2+.008*Math.cos(5*u)
   pos.setXYZ(i,.15*u+.12*v*v,y,.365*v-.068*(1-2*Math.abs(u))*v**5)
  }
  cloth.computeVertexNormals()
  mesh(p,cloth,ribbon,w*.17,0,h/2-.058)
  return
 }
 const bookmark=mat(0xd64527,.72)
 const ribbon=group(p,w*.28,.099,h/2-.036)
 box(ribbon,.102,.009,.416,.003,bookmark,0,0,.017)
 for(const x of [-.041,.041])box(ribbon,.005,.003,.409,0,ivory,x,.006,.016)
}
function coverTooling(g,holy,W,H){
 g.save()
 if(holy){
  // One transparent stamp serves as both the cover artwork and the metal mask.
  const gold=g.createLinearGradient(0,H,W,0)
  for(const [t,c] of [[0,'#ca8841'],[.23,'#fff1b1'],[.39,'#cf8f3b'],[.52,'#ffde8e'],[.67,'#fff5c3'],[.82,'#c38032'],[1,'#f8dc91']])gold.addColorStop(t,c)
  g.fillStyle=g.strokeStyle=gold
  g.lineJoin='round';g.lineCap='round'
  for(const [x,y,line] of [[70,35,5],[80,45,2],[91,56,2]]){
   g.lineWidth=line;g.beginPath();g.roundRect(x,y,W-2*x+35,H-2*y,8);g.stroke()
  }
  for(const x of [92,W-57])for(const y of [57,H-57]){
   g.save();g.translate(x,y);g.scale(x<W/2?1:-1,y<H/2?1:-1)
   g.lineWidth=3
   const scroll=new Path2D('M0 176 Q5 117 55 95 C117 66 57 6 31 42 C11 73 57 86 55 57 M0 134 Q19 112 51 106 Q106 92 117 40 Q125 11 171 0')
   const leaf=new Path2D('M9 9 Q50 10 22 33 Q12 29 9 9 M20 90 Q6 60 9 41 Q22 46 20 90 M50 73 Q29 61 46 54 Q61 52 50 73 M64 116 Q109 130 111 84 Q72 84 64 116')
   for(let i=0;i<2;i++){g.stroke(scroll);g.fill(leaf);g.transform(0,1,1,0,0,0)}
   g.restore()
  }
  g.translate(402,299)
  for(let i=0;i<64;i++){
   g.rotate(PI/32)
   const r=i%2?110:i%4?138:154
   g.beginPath();g.moveTo(0,r);g.lineTo(2,54);g.lineTo(-2,54);g.fill()
  }
  g.fill(new Path2D('M-22 -142 Q0 -134 22 -142 L13 -16 L103 -22 Q95 0 103 22 L13 16 L22 181 Q0 173 -22 181 L-13 16 L-103 22 Q-95 0 -103 -22 L-13 -16Z'))
  g.save();g.lineWidth=3;g.strokeStyle='#814119'
  g.stroke(new Path2D('M0 -128 V166 M-90 0 H90'))
  g.restore()
  g.textAlign='center'
  g.font='bold 86px Georgia,serif';g.fillText('Holy Bible',0,310,540)
  g.font='30px Georgia,serif';g.fillText('K I N G   J A M E S',0,393)
  g.font='italic 46px Georgia,serif';g.fillText('Proverbs',0,555)
  for(const y of [456,609]){
   for(const x of [-1,1]){
    g.save();g.translate(0,y);g.scale(x,1)
    g.fill(new Path2D('M0 0 L12 -8 L23 0 L12 8Z M32 0 Q43 -21 64 -11 L143 0 L64 -4 Q36 -3 48 12 Q32 10 32 0'))
    g.restore()
   }
  }
 }else{
  const crease=g.createLinearGradient(0,0,82,0)
  for(const [t,c] of [[0,'#fff2'],[.18,'#0002'],[.45,'#0006'],[.59,'#fff2'],[.7,'#fff0']])crease.addColorStop(t,c)
  g.fillStyle=crease;g.fillRect(0,0,82,H)
  g.fillStyle='#d34f37';g.fillRect(86,357,116,4)
  g.fillStyle='#d6c9ad';g.font='24px monospace';g.fillText('RACE JOURNAL',85,418)
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)if((i+j)%2===0)g.fillRect(425+16*i,894+16*j,16,16)
 }
 g.restore()
}

// Draw the function row as monochrome key legends on every platform.
function functionKey(g,j,x,y){
 const paths=[
  'M0 -7a7 7 0 1 0 .1 0 M0 -14v2 M0 12v2 M-14 0h2 M12 0h2 M-10 -10l2 2 M8 8l2 2 M-10 10l2 -2 M8 -8l2 -2',
  'M0 -9a9 9 0 1 0 .1 0 M0 -19v4 M0 15v4 M-19 0h4 M15 0h4 M-14 -14l3 3 M11 11l3 3 M-14 14l3 -3 M11 -11l3 -3',
  'M-16 -12h32v24h-32z M-10 -6h9v6h-9z M4 -6h6v12h-6z M-10 6h9',
  'M-3 -14a11 11 0 1 0 .1 0 M5 5l10 10',
  'M-6 -9a6 6 0 0 1 12 0v9a6 6 0 0 1 -12 0z M-11 0a11 11 0 0 0 22 0 M0 11v5',
  'M0 -15a15 15 0 1 0 15 16A14 14 0 0 1 0 -15z',
  'M0 -11L-16 0 0 11z M16 -11L0 0 16 11z',
  'M-16 -12L1 0 -16 12z M6 -12h3v24h-3z M14 -12h3v24h-3z',
  'M0 -11L16 0 0 11z M-16 -11L0 0 -16 11z',
  'M-13 -5h6l9 -7v24l-9 -7h-6z M8 -4l8 8 M8 4l8 -8',
  'M-13 -5h6l9 -7v24l-9 -7h-6z M8 -6q6 6 0 12',
  'M-16 -5h6l9 -7v24l-9 -7h-6z M5 -6q6 6 0 12 M11 -11q10 11 0 22'
 ]
 g.save();g.translate(x,y-11)
 g.strokeStyle=g.fillStyle;g.lineWidth=3;g.lineCap='round';g.lineJoin='round'
 const path=new Path2D(paths[j-1])
 if(j>=7&&j<=9)g.fill(path)
 else g.stroke(path)
 g.restore()
}
