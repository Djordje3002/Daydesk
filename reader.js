// The page index is derived from the measured paper. The reading position
// is stored by verse and word, so a new screen size never changes the text.
const bible=$('#bible'),paperStack=$('#verses'),chapterMenu=$('#chapter')
const verseText=id=>proverbs[Math.floor(id/100)][id%100]
const storedChapter=clamp(parseInt(read('chapter'),10)||0,0,30)
let passage={ch:storedChapter,id:Number(read('place',storedChapter*100)),word:+read('word'),saved:false}
let typeStep=clamp(parseInt(read('readingSize'),10)||0,0,2)
let marks=[]
try{marks=JSON.parse(read('bookmarks','[]')).filter(id=>Number.isInteger(id)&&proverbs[Math.floor(id/100)]?.[id%100])}catch{}
// The contents spread is a real page, sharing the reader's binding and fold.
let hasPlace=read('place')!==''
const rosette='<svg class="frontispiece" viewBox="0 0 210 152" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+
 '<path d="M105 21v84m-24-56h48" stroke-width="5"/><path d="M105 8v7m0 96v7M62 49H42m126 0h-20M81 28 68 15m61 13 13-13M82 72 68 86m60-14 14 14m-73-50-15-6m87 6 15-6M69 62 54 68m87-6 15 6"/>'+
 [1,-1].map(s=>'<g transform="translate(105 0) scale('+s+' 1)"><path d="M-13 146Q79 119 82 46m-46 79q38-1 48-24-29 3-48 24Zm21-22q32-6 40-34-25 8-40 34Zm17-34q22-20 11-46-16 23-11 46ZM18 133q27-30 18-44-18 12-18 44Zm28-23q-3-32 10-40 6 20-10 40ZM7 140q31 14 53-4-22-7-53 4Z"/></g>').join('')+'</svg>'
function contentsView(){return {contents:true,step:perSpread()}}
function directoryPage(v,k){
 const el=document.createElement('article'),single=v.step===1
 el.className='scripture indexPage '+(k?'choiceLeaf':'coverLeaf')
 const numbers=proverbs.map((_,i)=>{
  const active=hasPlace&&i===passage.ch
  const saved=marks.some(id=>Math.floor(id/100)===i)
  return '<button data-ch="'+i+'" aria-label="Chapter '+(i+1)+'"'+(active?' aria-current="location"':'')+(saved?' class="hasVerse"':'')+'>'+(i+1)+'</button>'
 }).join('')
 const resume='<button class="startLine" data-resume>'+ (hasPlace?'Continue at '+(passage.ch+1)+':'+(passage.id%100+1):'Begin with chapter 1')+icon('right')+'</button>'
 if(!k)el.innerHTML=rosette+'<small>The Book of</small><h2>Proverbs</h2><div class="ornament">✦</div><small>King James Version</small>'+(!single?resume:'')
 if(k||single)el.insertAdjacentHTML('beforeend','<h3 class="chooseLabel">Choose a chapter</h3><div class="chapters" role="group" aria-label="Chapters of Proverbs">'+numbers+'<button class="savedLink" data-saved><span aria-hidden="true">☆</span> Saved verses'+(marks.length?' · '+marks.length:'')+'</button></div>'+(single?resume:''))
 return el
}
// A shared tile keeps both sides of the turning leaves on the same paper stock.
function preparePaper(){
 if(bible.style.getPropertyValue('--fibres'))return
 const sheet=paint(192,192,(g,w,h)=>{
  const pixels=g.createImageData(w,h)
  for(let i=0;i<pixels.data.length;i+=4){
   const shade=Math.random()>.5?255:39
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=shade
   pixels.data[i+3]=Math.random()*11
  }
  g.putImageData(pixels,0,0)
  g.strokeStyle='#8853200c';g.lineWidth=.65
  for(let i=0;i<440;i++){
   const x=Math.random()*w,y=Math.random()*h
   g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*6,y+Math.random()*4-2);g.stroke()
  }
 })
 bible.style.setProperty('--fibres','url("'+sheet.toDataURL()+'")')
}
function openContents(animate=false){
 preparePaper()
 drag=null
 if(turn)stopFold()
 if(passage.saved)passage=readingPlace
 if(animate&&bookView&&!bookView.contents)turnBible(-1,contentsView())
 else paintSpread(contentsView(),false)
}
function viewAt(pos){
 const {ch,id,word,saved}=pos
 const pages=textPages(ch,saved)
 const found=pages.findIndex(lines=>lines.some(l=>l.id===id&&l.word<=word&&l.word+l.text.split(' ').length>word))
 return spreadAt(ch,saved,Math.floor(Math.max(0,found)/perSpread())*perSpread())
}
function chooseChapter(e){
 const b=e.target.closest('button')
 if(!b||turn)return
 if(b.hasAttribute('data-resume'))turnBible(1,viewAt(passage))
 else if(b.hasAttribute('data-saved')){
  readingPlace=passage
  turnBible(1,spreadAt(passage.ch,true))
 }else if(b.hasAttribute('data-ch'))turnBible(1,spreadAt(+b.dataset.ch))
}

const leafCache=new Map()
let bookView,turn=null,drag=null,layoutKey='',readingPlace
const perSpread=()=>singlePage()?1:2
function passageLine(line,saved){
 const p=document.createElement('p'),id=line.id,number=(saved?Math.floor(id/100)+1+':':'')+(id%100+1)
 if(marks.includes(id))p.className='marked'
 if(line.word===0){
  const b=document.createElement('button')
  b.type='button';b.dataset.verse=id;b.textContent=number
  b.setAttribute('aria-label','Bookmark Proverbs '+(Math.floor(id/100)+1)+':'+(id%100+1))
  b.setAttribute('aria-pressed',marks.includes(id))
  p.append(b)
 }
 p.append(line.text)
 return p
}
function textPages(ch,saved){
 const key=saved?'saved':ch
 if(leafCache.has(key))return leafCache.get(key)
 const ids=saved?marks.slice().sort((a,b)=>a-b):proverbs[ch].map((_,i)=>100*ch+i)
 const test=document.createElement('article')
 test.className='scripture measuring'
 test.inert=true;paperStack.append(test)
 const result=[[]]
 const next=()=>{result.push([]);test.replaceChildren()}
 // Fit whole verses first. Split long verses only if a page can't contain one.
 for(const id of ids){
  const words=verseText(id).split(' ')
  let word=0
  while(word<words.length){
   const line={id,word,text:words.slice(word).join(' ')}
   const p=passageLine(line,saved)
   test.append(p)
   if(test.scrollHeight<=test.clientHeight+1){result.at(-1).push(line);break}
   if(result.at(-1).length){next();continue}
   let lo=word+1,hi=words.length
   while(hi-lo>1){
    const mid=Math.floor((lo+hi)/2)
    p.lastChild.textContent=words.slice(word,mid).join(' ')
    if(test.scrollHeight<=test.clientHeight+1)lo=mid
    else hi=mid
   }
   line.text=words.slice(word,lo).join(' ')
   result.at(-1).push(line);word=lo
   if(word<words.length)next()
  }
 }
 test.remove();leafCache.set(key,result)
 return result
}
function spreadAt(ch,saved=false,index=0){
 const leaves=textPages(ch,saved),step=perSpread(),last=Math.floor((leaves.length-1)/step)*step
 const page=clamp(index,0,last)
 return {ch,saved,leaves,step,last,page}
}
function neighbor(dir){
 if(bookView.contents)return dir>0?viewAt(passage):null
 const {ch,saved,page,last,step}=bookView
 if(page+dir*step>=0&&page+dir*step<=last)return spreadAt(ch,saved,page+dir*step)
 if(dir<0&&!page&&(saved||!ch))return contentsView()
 if(saved||ch+dir>=proverbs.length)return null
 return spreadAt(ch+dir,false,dir<0?Infinity:0)
}
function bibleLeaf(v,k){
 if(v.contents)return directoryPage(v,k)
 const el=document.createElement('article'),entries=v.leaves[v.page+k]
 el.className='scripture '+(k?'recto':'verso')
 if(!entries?.length){
  const end=document.createElement('div')
  end.className='colophon'
  if(v.saved)end.textContent=marks.length?'Saved verses':'Tap a verse number to save it here.'
  else if(v.ch<30)end.innerHTML='<button data-advance="1">Chapter '+(v.ch+2)+' '+icon('right')+'</button>'
  else end.textContent='The end of Proverbs'
  el.append(end)
 }else for(const entry of entries)el.append(passageLine(entry,v.saved))
 return el
}
function paintSpread(v,persist=true){
 bookView=v
 if(v.contents&&passage.saved)passage=readingPlace
 bible.classList.toggle('choosing',!!v.contents)
 paperStack.inert=false
 paperStack.replaceChildren(...Array.from({length:v.step},(_,k)=>bibleLeaf(v,k)))
 if(v.contents)return
 const {page,ch,step,leaves,saved,last}=v
 const anchor=leaves[page][0]
 passage={ch,saved,id:anchor?.id??ch*100,word:anchor?.word??0}
 if(!saved&&persist){
  hasPlace=true;save('chapter',ch);save('place',passage.id);save('word',passage.word)
 }
 $('#readerTitle').textContent=saved?'Saved verses':'Proverbs '+(ch+1)
 $('#prevChap').setAttribute('aria-label',!page&&(saved||!ch)?'Choose chapter':'Previous Bible page')
 $('#nextChap').disabled=page===last&&(saved||ch===30)
 $('#bookmarks').textContent=saved?'★':'☆'
 $('#bookmarks').setAttribute('aria-pressed',saved)
 const range=step===2&&page+1<leaves.length?(page+1)+'–'+(page+2):String(page+1)
 $('#edition').textContent=(saved?'Saved':'KJV')+'   ·   '+range+' / '+leaves.length
}
function renderBible(){
 if(!paperStack.clientHeight||!paperStack.clientWidth)return
 const key=[paperStack.clientWidth,paperStack.clientHeight,perSpread(),typeStep].join('/')
 if(key!==layoutKey){leafCache.clear();layoutKey=key}
 stopFold()
 bible.style.setProperty('--type',[1,1.14,1.28][typeStep])
 paintSpread(bookView?.contents?contentsView():viewAt(passage),false)
}
function closeReader(){stopFold();drag=null}
function stopFold(){
 if(!turn)return
 cancelAnimationFrame(turn.frame);turn=null
 if(bookView)paintSpread(bookView,false)
}
// A single sheet with two printed faces, articulated about the binding.
// The outside edge lifts before the gutter and floats down after it.
function beginFold(to,dir){
 if(to.contents)bible.classList.add('choosing')
 const w=paperStack.clientWidth/bookView.step,one=bookView.step===1
 const current=Array.from(paperStack.children),next=Array.from({length:to.step},(_,k)=>bibleLeaf(to,k))
 const forward=dir>0,reverse=one&&!forward
 let front,back
 if(one){
  front=reverse?next[0]:current[0]
  back=document.createElement('article');back.className='scripture'
  paperStack.replaceChildren(reverse?current[0]:next[0])
 }else{
  front=current[forward?1:0];back=next[forward?0:1]
  paperStack.replaceChildren(forward?current[0]:next[0],forward?next[1]:current[1])
 }
 const fold=document.createElement('div'),shade=document.createElement('div')
 fold.className='fold';fold.inert=true;shade.className='cast'
 paperStack.append(shade,fold)
 const N=(bookView.contents||to.contents)?(one?10:14):one?14:22,u=w/N,side=one?1:dir,ribs=[]
 for(let i=0;i<N;i++){
  const rib=document.createElement('div')
  rib.className='rib';rib.style.width=(u+.8)+'px'
  const offset=side>0?u*i:w-u*(i+1)
  for(const [n,source] of [front,back].entries()){
   const mask=document.createElement('div'),copy=source.cloneNode(true)
   mask.className='mask';copy.style.width=w+'px'
   copy.style.left=-(n?w-u-offset:offset)+'px'
   mask.append(copy);rib.append(mask)
  }
  fold.append(rib);ribs.push(rib)
 }
 turn={to,dir,side,w,u,one,reverse,ribs,shade,t:0}
 positionFold(0)
}
function positionFold(t){
 const {side,w,u,one,reverse,ribs,shade}=turn
 turn.t=t
 const phase=reverse?1-t:t,bow=Math.sin(phase*Math.PI)
 let x=one?0:w,z=0
 for(let i=0;i<ribs.length;i++){
  const rib=ribs[i],k=i/(ribs.length-1)
  const radian=phase*Math.PI+bow*(k-.46)*(1.07+.4*Math.cos(phase*Math.PI))
  const c=Math.cos(radian),s=Math.sin(radian)
  rib.style.transform='translate3d('+(x-(side<0?u*c:0))+'px,0,'+(z+(side<0?u*s:0))+'px) rotateY('+(-side*radian)+'rad)'
  rib.style.setProperty('--shade',Math.min(.37,bow*(.09+.20*s+.07*(1-k))))
  x+=side*c*u;z+=s*u
 }
 shade.style.opacity=bow*.54
 shade.style.transform='translateX('+(x-paperStack.clientWidth/2)+'px)'
}
function settleFold(commit){
 paperStack.inert=true
 const state=turn,start=performance.now(),a=state.t,b=commit?1:0,duration=230+565*Math.abs(b-a)
 if(commit&&audioFX)paperSound()
 function slide(now){
  if(state!==turn)return
  const k=clamp((now-start)/duration,0,1)
  positionFold(a+(b-a)*k*k*(3-2*k))
  if(k<1)state.frame=requestAnimationFrame(slide)
  else{turn=null;paintSpread(commit?state.to:bookView,commit)}
 }
 state.frame=requestAnimationFrame(slide)
}
function paperSound(){
 try{
  audioContext??=new AudioContext()
  const ctx=audioContext,buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.5),ctx.sampleRate),data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length)**2*.09*deskVolume
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  source.buffer=buf;filter.type='bandpass';filter.frequency.value=1260;filter.Q.value=.78
  source.connect(filter);filter.connect(ctx.destination);source.start()
 }catch{}
}
function turnBible(dir,target){
 if(turn||!bookView)return
 const to=target||neighbor(dir)
 if(!to)return
 if(reduced.matches){paintSpread(to);return}
 beginFold(to,dir);settleFold(true)
}
paperStack.addEventListener('pointerdown',e=>{
 if(turn||bookView.contents||e.button||!e.isPrimary||e.target.closest('button')||e.shiftKey)return
 const {width,left}=paperStack.getBoundingClientRect()
 const f=(e.clientX-left)/width
 if(e.pointerType==='mouse'&&f>.105&&f<.895&&e.target.closest('p'))return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,width,edge:f<.105?-1:f>.895?1:0}
})
paperStack.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=drag.x-e.clientX,dy=e.clientY-drag.y
 if(!drag.dir){
  if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return
  const d=Math.sign(dx),target=neighbor(d)
  if(!target){drag=null;return}
  drag.dir=d;drag.to=target
  paperStack.setPointerCapture(e.pointerId)
  if(!reduced.matches)beginFold(target,d)
 }
 drag.t=clamp(dx*drag.dir/(drag.width*.83),0,1)
 if(turn)positionFold(drag.t)
})
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return
 const s=drag;drag=null
 if(s.dir){
  const ok=e.type==='pointerup'&&s.t>.16
  if(turn)settleFold(ok)
  else if(ok)paintSpread(s.to)
 }else if(e.type==='pointerup'&&s.edge&&Math.hypot(s.x-e.clientX,s.y-e.clientY)<7)turnBible(s.edge)
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])paperStack.addEventListener(type,endDrag)
// Arrow keys move between numbered chapters while the picker has focus.
paperStack.addEventListener('keydown',e=>{
 if(!bookView?.contents||turn||!e.target.matches('[data-ch]'))return
 const cols=getComputedStyle(e.target.parentElement).gridTemplateColumns.split(' ').length
 const i=+e.target.dataset.ch
 const next={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+cols,ArrowUp:i-cols,Home:0,End:proverbs.length-1}[e.key]
 if(next===undefined)return
 e.preventDefault()
 paperStack.querySelector('[data-ch="'+clamp(next,0,proverbs.length-1)+'"]').focus()
})
paperStack.onclick=e=>{
 if(turn)return
 if(bookView.contents)return chooseChapter(e)
 if(e.target.closest('[data-advance]')){turnBible(1);return}
 const b=e.target.closest('[data-verse]')
 if(!b)return
 const id=+b.dataset.verse
 marks=marks.includes(id)?marks.filter(x=>x!==id):[...marks,id]
 save('bookmarks',JSON.stringify(marks));leafCache.delete('saved')
 if(passage.saved)renderBible()
 else{b.setAttribute('aria-pressed',marks.includes(id));b.parentNode.classList.toggle('marked',marks.includes(id))}
}
chapterMenu.onclick=()=>openContents(true)
$('#prevChap').onclick=()=>turnBible(-1)
$('#nextChap').onclick=()=>turnBible(1)
$('#bookmarks').onclick=()=>{
 if(turn)return
 if(!passage.saved){readingPlace=passage;passage={...passage,saved:true,id:marks.slice().sort((a,b)=>a-b)[0],word:0}}
 else passage=readingPlace
 renderBible()
}
$('#fontSize').onclick=()=>{if(turn)return;typeStep=(typeStep+1)%3;save('readingSize',typeStep);renderBible()}
new ResizeObserver(()=>{if(document.body.dataset.mode==='bible'&&document.body.classList.contains('ready'))renderBible()}).observe(paperStack)
