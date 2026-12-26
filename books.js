// A single notebook shared by the desk, phone and Mac.
const notes=[
 ['goals','Goals','01   /   THE PLAN', 'Prepare for the AI Olympiad.\n\nSolve a Python problem, then explain every line without looking.\n\nBuild a vibration classifier for Stražar and test it on the ESP32.\n\nShip a small iOS app I use every day.','Djordje K.'],
 ['code','Code','02   /   PYTHON','Split before fitting.\n\nfrom sklearn.model_selection import train_test_split\n\nX_train, X_test, y_train, y_test = (\n    train_test_split(\n        X, y, test_size=0.2,\n        random_state=42\n    )\n)\n\n# Fit on training data only.','Machine learning'],
 ['math','Math','03   /   CALCULUS','Tangent at x₀ = 2\n\nf(x) = x² + 1\nf(2) = 5     →     P(2, 5)\n\nf′(x) = 2x\nk = f′(2) = 4\n\ny − 5 = 4(x − 2)\ny = 4x − 3','Normal slope   −1/4'],
 ['race','Race notes','04   /   APEX GP','Brake on the straight. Ease off as I turn in.\n\nLook for the next apex before I reach the last one.\n\nCompare lap times after three clean laps.','Car 26  /  Practice'],
 ['note0','About me','05   /   PROFILE','I’m Djordje, a developer in Belgrade. I build AI tools, native iOS apps and interactive web experiences.\n\nFor TerrainLab, I trained a neural network to fill in missing elevation data. Cove is my experiment in interactive water.','Djordje Kartaljevic'],
 ['note1','Ideas','06   /   NEXT UP','Try a new portfolio palette in Code.\n\nSketch the first version on paper.\n\nCompare two models on the same test set.','Fieldwork'],
 ['note2','Scratchpad','07   /   DRAFTS','','Personal notes'],
 ['blank','New page','08   /   DRAFTS','','Belgrade']
]
const unsavedNotes=new Map()
function noteValue(n){return unsavedNotes.get(n)??read(notes[n][0],notes[n][3])}
function writeNote(n,val){
 if(save(notes[n][0],val))unsavedNotes.delete(n)
 else{
  if(!unsavedNotes.has(n))notify('Storage unavailable. Export this page from Notes to keep it.')
  unsavedNotes.set(n,val)
 }
 $$('[data-note="'+n+'"]').forEach(t=>{if(t.value!==val)t.value=val})
}
let sheet=0,turning=false
const singlePage=()=>matchMedia('(max-aspect-ratio:1/1), (max-width:950px) and (max-height:560px)').matches
function leaf(n){
 const [,title,no,,caption]=notes[n]
 return '<article class="paperLeaf n'+n+'"><small>'+no+'</small><h2>'+title+'</h2>'+
 (n===3?'<div class="ticket"><img src="apex.jpg" alt="Apex open-wheel race car"><span>26</span></div>':'')+
 '<textarea spellcheck="false" aria-label="Edit '+title+'" data-note="'+n+'" placeholder="Write here…"></textarea><footer>'+caption+'</footer></article>'
}
function renderNotes(){
 const step=singlePage()?1:2
 sheet=Math.floor(sheet/step)*step
 const host=$('#spread')
 host.innerHTML=leaf(sheet)+(step===1?'':leaf(sheet+1))
 host.querySelectorAll('textarea').forEach(t=>{
  const n=Number(t.dataset.note)
  t.value=noteValue(n);t.oninput=()=>writeNote(n,t.value)
 })
 $('#pagenum').textContent=String(1+sheet/step).padStart(2,'0')+'   /   '+String(notes.length/step).padStart(2,'0')
 $('#prevpage').disabled=!sheet;$('#nextpage').disabled=sheet+step>=notes.length
}
function pages(d){
 const one=singlePage(),next=sheet+(one?1:2)*d
 if(turning||next<0||next>=notes.length)return
 const host=$('#spread')
 const old=host.children[one||d<0?0:1]
 function frozen(el){
  const copy=el.cloneNode(true),p=document.createElement('div')
  p.className='inkText';p.textContent=el.querySelector('textarea').value
  copy.querySelector('textarea').replaceWith(p);copy.inert=true;return copy
 }
 const front=frozen(old)
 sheet=next;renderNotes()
 if(reduced.matches)return
 sound(205);turning=true
 if(one){
  const a=host.animate([{transform:'translateX('+(15*d)+'%) rotateY('+(d*18)+'deg)',opacity:.4},{transform:'none',opacity:1}],{duration:400,easing:'cubic-bezier(.16,.76,.34,1)'})
  a.onfinish=a.oncancel=()=>turning=false;return
 }
 // Hinged strips curl progressively, then settle flat on the other side.
 const back=frozen(host.children[d>0?0:1]),flip=document.createElement('div')
 flip.className='curl';flip.inert=true;host.append(flip)
 const width=host.clientWidth/2,count=16,unit=width/count,strips=[]
 for(let i=0;i<count;i++){
  const node=document.createElement('div')
  node.className='strip';node.style.width=(unit+1.1)+'px'
  const a=front.cloneNode(true),b=back.cloneNode(true)
  for(const page of [a,b])page.style.width=width+'px'
  const offset=d>0?unit*i:width-unit*(i+1)
  a.style.left=-offset+'px'
  a.style.setProperty('--left',offset+'px')
  a.style.setProperty('--right',Math.max(0,width-offset-unit-1.1)+'px')
  b.style.left=-(width-offset-unit)+'px'
  const reverse=document.createElement('div');reverse.className='reverseInk';reverse.append(b)
  node.append(a,reverse);flip.append(node);strips.push(node)
 }
 const start=performance.now()
 function roll(now){
  const t=Math.min(1,Math.max(0,(now-start)/790))
  let x=width,z=0
  strips.forEach((s,i)=>{
   const f=Math.max(0,Math.min(1,t*1.24-.24*(1-i/count)))
   const r=PI*f*f*(3-2*f)
   s.style.transformOrigin=d>0?'left center':'right center'
   s.style.transform='translate3d('+(x-(d<0?unit:0))+'px,0,'+z+'px) rotateY('+(-d*r)+'rad)'
   // Shading the strip itself would flatten its two faces into one.
   s.firstElementChild.style.filter=s.lastElementChild.style.filter='brightness('+(1-.18*Math.sin(r))+')'
   s.style.zIndex=100+Math.round(z)
   x+=Math.cos(r)*unit*d;z+=Math.sin(r)*unit
  })
  if(t<1&&flip.isConnected)requestAnimationFrame(roll)
  else{flip.remove();turning=false}
 }
 requestAnimationFrame(roll)
}
$('#prevpage').onclick=()=>pages(-1);$('#nextpage').onclick=()=>pages(1)
function swipeBook(el,change){
 let start
 el.addEventListener('pointerdown',e=>{
  start=null
  if(!e.isPrimary||e.button!==0||e.target.closest('button,select'))return
  // Let the user select text or adjust a caret without turning the page.
  if(e.pointerType==='mouse'&&e.target.closest('textarea,p')||e.target.matches('textarea:focus'))return
  start=[e.clientX,e.clientY,e.pointerId]
 })
 el.addEventListener('pointercancel',()=>start=null)
 el.addEventListener('pointerup',e=>{
  if(!start||start[2]!==e.pointerId)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null
  if(Math.abs(dx)>54&&Math.abs(dx)>Math.abs(dy)*1.6)change(dx>0?-1:1)
 })
}
swipeBook($('#spread'),pages)
renderNotes()

let chapter=Math.min(30,Math.max(0,Number(read('chapter'))||0)),readingSize=Number(read('readingSize'))||0,onlySaved=false
let marks=[]
try{marks=JSON.parse(read('bookmarks','[]'))}catch{}
const chapterMenu=$('#chapter')
proverbs.forEach((_,i)=>chapterMenu.add(new Option('Chapter '+(i+1),i)))
function renderBible(){
 const host=$('#verses')
 chapterMenu.value=chapter
 $('#prevChap').disabled=chapter===0;$('#nextChap').disabled=chapter===30
 $('#bookmarks').textContent=onlySaved?'★':'☆'
 $('#bookmarks').setAttribute('aria-pressed',onlySaved)
 $('#edition').textContent=onlySaved?'Saved verses':'PROVERBS  ·  KJV'
 host.innerHTML=''
 const list=onlySaved?marks.slice().sort((a,b)=>a-b):proverbs[chapter].map((_,i)=>chapter*100+i)
 if(!list.length)host.innerHTML='<p>Tap a verse number to save it. Tap the star again to return.</p>'
 const half=Math.ceil(list.length/2)
 for(let i=0;i<2;i++){
  const side=document.createElement('div')
  for(const id of list.slice(i*half,(i+1)*half)){
   const ch=Math.floor(id/100),verse=id%100
   const para=document.createElement('p'),mark=document.createElement('button')
   mark.textContent=(onlySaved?(ch+1)+':':'')+(verse+1)
   mark.setAttribute('aria-label','Bookmark Proverbs '+(ch+1)+':'+(verse+1))
   function highlight(){mark.setAttribute('aria-pressed',marks.includes(id));para.classList.toggle('marked',marks.includes(id))}
   mark.onclick=()=>{
    if(marks.includes(id))marks=marks.filter(v=>v!==id);else marks.push(id)
    save('bookmarks',JSON.stringify(marks))
    if(onlySaved)renderBible();else highlight()
   }
   highlight();para.append(mark,proverbs[ch][verse]);side.append(para)
  }
  host.append(side)
 }
 host.scrollTop=0;host.style.setProperty('--size',[1,1.18,1.38][readingSize])
}
function changeChapter(d){
 chapter=Math.min(30,Math.max(0,chapter+d));onlySaved=false
 save('chapter',chapter);renderBible()
 if(!reduced.matches)$('#verses').animate([{opacity:.35,transform:'translateX('+(d*18)+'px)'},{opacity:1,transform:'none'}],{duration:340})
}
chapterMenu.onchange=()=>{chapter=+chapterMenu.value;changeChapter(0)}
$('#prevChap').onclick=()=>changeChapter(-1);$('#nextChap').onclick=()=>changeChapter(1)
$('#bookmarks').onclick=()=>{onlySaved=!onlySaved;renderBible()}
$('#fontSize').onclick=()=>{readingSize=(readingSize+1)%3;save('readingSize',readingSize);$('#verses').style.setProperty('--size',[1,1.18,1.38][readingSize])}
swipeBook($('#verses'),changeChapter)
