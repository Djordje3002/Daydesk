// Daydesk window manager. All coordinates live in the laptop's own display space.
const desktop=$('#desktop'), dock=$('#dock'), popover=$('#popover')
const catalog={
 work:['Finder','folder','Projects'],code:['Code','code','Portfolio'],notes:['Notes','note','Notes'],
 terminal:['Terminal','terminal','Terminal'],game:['Arcade','arcade','Slipstream'],prints:['Photos','gallery','Wallpapers'],mail:['Contacts','mail','Djordje Kartaljevic']
}
const windows=new Map()
let zOrder=10
const currentWindow=()=>[...windows.values()].filter(w=>!w.hidden).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0]
const activeMac=()=>currentWindow()?.dataset.app
$('#active-app').setAttribute('aria-label','Application menu')
const dockButton=id=>dock.querySelector('[data-open="'+id+'"]')
const narrowMac=()=>desktop.clientWidth<670
const clamp=(n,low,high)=>Math.min(Math.max(low,n),high)
function downloadFile(name,text,type='text/plain'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copyMail(e){
 try{await navigator.clipboard.writeText(links.mail.slice(7));notify('Email copied')}
 catch{e.currentTarget?.blur();notify(links.mail.slice(7))}
}
$('#vcard').onclick=()=>downloadFile('Djordje-Kartaljevic.vcf',[
 'BEGIN:VCARD','VERSION:3.0','FN:Djordje Kartaljevic','N:Kartaljevic;Djordje;;;','TITLE:Developer',
 'EMAIL:'+links.mail.slice(7),'URL:'+links.github,'END:VCARD',''
].join('\r\n'),'text/vcard')
$('.phoneHome').onclick=()=>home()
function dockArt(id){
 if(id==='work')return '<svg viewBox="0 0 64 64"><path d="M35 1Q25 15 24 36H34Q32 49 36 64H64V0Z" fill="#e5f2ff"/><path d="M16 19v6m30-6v6M14 43q18 13 36-1" fill="none" stroke="#153755" stroke-width="3" stroke-linecap="round"/></svg>'
 if(id==='code')return '<svg viewBox="0 0 64 64"><path fill="#50c5ff" d="M41 6 54 12V52L41 58 9 25 15 19 41 39Z"/><path fill="#0696ec" d="M9 39 41 6V25L15 45Z"/><path fill="#1082c4" d="M41 6 54 12V52L41 58Z"/></svg>'
 if(id==='prints')return '<svg viewBox="0 0 64 64">'+['#fb466b','#ff9134','#ebc626','#7bc232','#28ba9b','#38a4fa','#7a60dc','#b742ce'].map((c,i)=>'<ellipse fill="'+c+'" opacity=".82" cx="32" cy="17" rx="9" ry="13" transform="rotate('+i*45+' 32 32)"/>').join('')+'</svg>'
 return icon(catalog[id][1])
}
dock.innerHTML=Object.entries(catalog).map(([id,[name]])=>'<button data-open="'+id+'" aria-label="'+name+'"><span>'+dockArt(id)+'</span><b>'+name+'</b></button>').join('')
function syncMac(){
 const top=activeMac()
 if(top!=='game')game?.pause()
 $('#active-app').textContent=top?catalog[top][0]:'Finder'
 for(const [id,w] of windows){
  w.classList.toggle('front',id===top)
  dockButton(id).classList.add('running')
 }
 desktop.classList.toggle('fills',!!currentWindow()?.classList.contains('max'))
}
function raise(w){
 if(w.hidden||w!==currentWindow()||!w.style.zIndex){
  w.style.zIndex=++zOrder;w.hidden=false
 }
 syncMac()
}
function closeMac(w=currentWindow()){
 if(!w)return
 const id=w.dataset.app
 if(id==='game')stopGame()
 w.remove();windows.delete(id);dockButton(id).classList.remove('running')
 syncMac()
}
function minimize(w=currentWindow()){
 if(!w)return
 w.hidden=true
 syncMac()
}
function sleepMac(){
 popover.hidden=true
 $('#laptop').classList.remove('immersive')
 for(const w of windows.values())w.hidden=true
 stopPreview()
 syncMac()
}
function macEscape(){
 if(!popover.hidden)popover.hidden=true
 else if(currentWindow())closeMac()
 else if($('#laptop').classList.contains('immersive'))toggleWorkspace()
 else return false
 return true
}
function fitMac(){
 const W=desktop.clientWidth,H=desktop.clientHeight
 if(W<670||!H)return
 for(const w of windows.values()){
  if(w.hidden||w.classList.contains('max'))continue
  w.style.width=Math.min(parseFloat(w.style.width)||960,W-12)+'px'
  w.style.height=Math.min(parseFloat(w.style.height)||560,H-52)+'px'
  w.style.left=clamp(parseFloat(w.style.left)||0,0,W-w.offsetWidth)+'px'
  w.style.top=clamp(parseFloat(w.style.top)||44,41,H-w.offsetHeight)+'px'
 }
}
function toggleWorkspace(){
 $('#laptop').classList.toggle('immersive')
 fitMac()
}
function maximize(w=currentWindow()){
 if(!w)return
 w.classList.toggle('max');fitMac();raise(w)
}
function manipulate(el,w,resize=false){
 el.onpointerdown=e=>{
  if(e.button||e.target.closest('button')||w.classList.contains('max')||narrowMac())return
  const r=desktop.getBoundingClientRect(),W=desktop.clientWidth,H=desktop.clientHeight
  const x=e.clientX,y=e.clientY,l=w.offsetLeft,t=w.offsetTop,a=w.offsetWidth,b=w.offsetHeight
  el.setPointerCapture(e.pointerId)
  el.onpointermove=m=>{
   if(!el.hasPointerCapture(m.pointerId))return
   const dx=(m.clientX-x)*W/r.width,dy=(m.clientY-y)*H/r.height
   if(resize){
    w.style.width=clamp(a+dx,Math.min(W,535),W-l)+'px'
    w.style.height=clamp(b+dy,280,H-t)+'px'
   }else{
    w.style.left=clamp(l+dx,0,W-a)+'px'
    w.style.top=clamp(t+dy,41,H-b)+'px'
   }
  }
  el.onlostpointercapture=()=>{el.onpointermove=null}
 }
}
function openApp(id){
 popover.hidden=true
 if(!Object.hasOwn(catalog,id))return
 sound(460)
 let w=windows.get(id)
 if(!w){
  w=document.createElement('section')
  const [name,,title]=catalog[id]
  w.setAttribute('aria-label',name+' window')
  w.className='macWindow '+id+(['code','game'].includes(id)?' max':'')
  w.dataset.app=id
  const [a,b]={terminal:[750,425],mail:[620,492],notes:[816,488],prints:[900,515]}[id]||[1050,584]
  const offset=(windows.size%4)*18
  w.style.cssText='width:'+a+'px;height:'+b+'px;left:'+((1200-a)/2+offset)+'px;top:'+(64+offset)+'px'
  w.innerHTML='<div class="macTitle"><div class="lights"><button aria-label="Close '+name+'" title="Close">×</button><button aria-label="Minimize '+name+'" title="Minimize">−</button><button aria-label="Maximize '+name+'" title="Zoom">⤢</button></div><b>'+title+'</b></div><div class="macBody"></div><div class="handle"></div>'
  desktop.append(w)
  windows.set(id,w)
  w.onpointerdown=()=>raise(w)
  w.addEventListener('focusin',()=>{if(!w.hidden&&w!==currentWindow())raise(w)})
  const bar=w.firstElementChild
  bar.ondblclick=e=>{if(!e.target.closest('button'))maximize(w)}
  const lights=bar.querySelectorAll('button')
  lights[0].onclick=()=>closeMac(w)
  lights[1].onclick=()=>minimize(w)
  lights[2].onclick=()=>maximize(w)
  manipulate(bar,w);manipulate(w.lastElementChild,w,true)
  raise(w);fitMac()
  const panel=w.querySelector('.macBody')
  ;({work:finder,code:createEditor,notes:notesApp,mail:contactApp,prints:photosApp,game:gameApp,terminal:terminalApp})[id](panel)
 }else{
  raise(w);fitMac()
 }
 if(id==='terminal')$('#cmd').focus({preventScroll:true})
}
function gameApp(panel){
 panel.innerHTML='<canvas id="race" width="960" height="540"></canvas><button id="launch"></button><button id="pause" aria-label="Pause or resume">Ⅱ</button>'
 race()
}
function contactApp(panel){
 panel.innerHTML='<img width="79" src="mark.svg?v=3" alt=""><h2>Djordje Kartaljevic</h2><p>Developer in Belgrade, Serbia</p><p>AI engineering · Full stack · iOS</p><div><a data-link="mail">'+icon('mail')+' Email</a><a data-link="github">GitHub ↗</a><a data-link="linkedin">LinkedIn ↗</a></div><button>Copy email</button><button>Save contact</button>'
 connect()
 const buttons=panel.querySelectorAll('button')
 buttons[0].onclick=copyMail;buttons[1].onclick=()=>$('#vcard').click()
}
function photosApp(panel){
 const select=i=>{
  wallpaper=i;picture(desktop,i);save('background',i)
  panel.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 }
 captions.forEach((text,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<span></span>'+text
  picture(b.firstChild,i);b.onclick=()=>select(i)
  b.setAttribute('aria-pressed',i===wallpaper)
  panel.append(b)
 })
}
function finder(panel){
 const labels=['All projects','AI & ML','Web','iOS']
 panel.innerHTML='<aside><img width="50" src="mark.svg?v=3" alt=""><strong>Djordje K.</strong><small>Favourites</small>'+labels.map((v,i)=>'<button>'+icon(['folder','grid','code','phone'][i])+v+'</button>').join('')+'<button data-open="code">'+icon('files')+'My code</button></aside><div class="browser"><div class="findbar"><strong>Projects</strong><input placeholder="Search projects" type="search" aria-label="Search projects"></div><div class="projects"></div></div>'
 const search=panel.querySelector('input'),list=panel.querySelector('.projects'),buttons=panel.querySelectorAll('aside button')
 let filter=0
 function render(){
  buttons.forEach((b,i)=>b.classList.toggle('selected',filter===i))
  const filtered=projects.filter((p,i)=>(!filter||[2,1,2,1,3,2][i]===filter)&&p.join(' ').toLowerCase().includes(search.value.toLowerCase()))
  list.innerHTML=filtered.map(([name,cat,info,repo,demo,style])=>'<article><div class="thumb '+style+'">'+icon(({pool:'sun',terrain:'plant',aether:'grid',sleep:'moon',jet:'out',case:'folder'})[style])+'</div><small>'+cat+'</small><h3>'+name+'</h3><p>'+info+'</p><footer>'+(demo?'<a href="https://djordje3002.github.io/'+demo+'" target="_blank" rel="noopener">Live demo '+icon('out')+'</a>':'')+'<a href="'+links.github+'/'+repo+'" target="_blank" rel="noopener">Code '+icon('out')+'</a></footer></article>').join('')||'<p>No matching projects</p>'
  list.scrollTop=0
 }
 search.oninput=render
 labels.forEach((_,i)=>buttons[i].onclick=()=>{filter=i;search.value='';render()})
 render()
}
function notesApp(panel){
 panel.innerHTML='<aside><button>About Djordje</button><button>Project ideas</button><button>Scratchpad</button></aside><div><div class="noteBar"><b></b><button>'+icon('save')+' Export</button></div><textarea aria-label="Write a note" placeholder="Write a note…"></textarea></div>'
 const field=panel.querySelector('textarea'),state=panel.querySelector('b')
 const defaults=['Hi, I’m Djordje.\n\nI’m a developer in Belgrade. I build tools with AI, design interactive sites and write native iOS apps.\n\nFor TerrainLab I trained a neural network to reconstruct missing terrain. For Cove I built an interactive pool designer.\n\n'+links.github+'\n'+links.mail.slice(7),'Ideas to explore\n\n• Try a new colour palette in Code.\n• Sketch an interface on the desk.\n• Explore the 3D projects in Finder.','']
 const buttons=panel.querySelectorAll('aside button')
 let active=0
 buttons.forEach((b,i)=>b.onclick=()=>{
  active=i;buttons.forEach(el=>el.classList.toggle('selected',el===b))
  field.value=read('note'+i,defaults[i]);state.textContent=b.textContent
 })
 field.oninput=()=>state.textContent=save('note'+active,field.value)?'Saved on this device':'Storage full · Export to keep'
 panel.querySelector('.noteBar button').onclick=()=>downloadFile(buttons[active].textContent+'.txt',field.value)
 buttons[0].click()
}
function terminalApp(panel){
 panel.innerHTML='<div id="log"></div><form id="cli"><label for="cmd">dk ~ %</label><input autocomplete="off" autocapitalize="off" spellcheck="false" id="cmd" placeholder="help"></form>'
 const input=$('#cmd'),history=[]
 let pos=0
 const print=s=>{const line=document.createElement('div');line.textContent=s;$('#log').append(line);panel.scrollTop=panel.scrollHeight}
 const help='help  whoami  projects  ls  cat  code  notes  play  time  contact  clear'
 print('Daydesk  /  Djordje’s portfolio terminal');print(help)
 input.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault();pos=clamp(pos+(e.key==='ArrowUp'?-1:1),0,history.length);input.value=history[pos]||''
 }
 $('#cli').onsubmit=e=>{
  e.preventDefault()
  const line=input.value.trim().toLowerCase();input.value='';print('dk ~ % '+line)
  if(!line)return
  history.push(line);pos=history.length
  const [key,arg]=line.split(/\s+/)
  const launch={play:'game',projects:'work',notes:'notes',code:'code'}
  if(key==='clear')$('#log').textContent=''
  else if(Object.hasOwn(launch,key)){openApp(launch[key]);if(key==='code'&&scriptFiles.includes(arg))selectSource(arg)}
  else if(key==='ls')print(scriptFiles.join('    '))
  else if(key==='cat')print(scriptFiles.includes(arg)?sourceText(arg):'Try cat index.html')
  else print(({whoami:'Djordje Kartaljevic — AI engineering, full stack & iOS.',time:hhmm.format(new Date())+' Belgrade',contact:links.mail.slice(7),help})[line]||'Unknown command. Type help.')
 }
}
function actionMenu(list){
 popover.innerHTML=''
 for(const [label,fn,svg] of list){
  const b=document.createElement('button')
  if(svg)b.innerHTML=icon(svg)
  b.append(label);b.onclick=()=>{popover.hidden=true;fn()};popover.append(b)
 }
}
function spotlight(){
 popover.className='searchbox'
 popover.innerHTML='<label>'+icon('search')+'<input placeholder="Search apps, files and projects" aria-label="Search apps, files and projects"></label><div></div>'
 const field=popover.querySelector('input'),results=popover.lastElementChild
 const items=[...Object.entries(catalog).map(([id,[title,svg]])=>[title,svg,()=>openApp(id)]),
 ...scriptFiles.map(f=>[f,'code',()=>{openApp('code');selectSource(f)}]),
 ...projects.map(([name,,,repo,demo])=>[name,'out',()=>window.open(demo?'https://djordje3002.github.io/'+demo:links.github+'/'+repo,'_blank','noopener')])]
 field.oninput=()=>{
  results.innerHTML=''
  items.filter(([n])=>n.toLowerCase().includes(field.value.toLowerCase())).forEach(([name,svg,fn])=>{
   const b=document.createElement('button');b.innerHTML=icon(svg);b.append(name)
   b.onclick=()=>{popover.hidden=true;fn()};results.append(b)
  })
  if(!results.childNodes.length)results.textContent='No results'
 }
 field.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click()}
 field.oninput();field.focus({preventScroll:true})
}
function macMenu(key){
 if(!popover.hidden&&popover.dataset.key===key){popover.hidden=true;return}
 game?.pause()
 popover.dataset.key=key;popover.hidden=false
 popover.className=''
 const launch=id=>[catalog[id][0],()=>openApp(id),catalog[id][1]]
 if(key==='search')return spotlight()
 if(key==='settings'){
  popover.className='rightPanel'
  actionMenu([[dark?'Daylight':'Night mode',()=>$('#theme').click(),dark?'sun':'moon'],[audioFX?'Mute sound':'Enable sounds',()=>$('#audio').click(),audioFX?'mute':'audio'],launch('prints')])
  const l=document.createElement('label')
  l.innerHTML='Display brightness<input type="range" min="50" max="115" aria-label="Display brightness">'
  const slider=l.lastElementChild;slider.value=desktop.dataset.brightness||100
  slider.oninput=()=>{desktop.dataset.brightness=slider.value;desktop.style.filter='brightness('+slider.value+'%)'}
  popover.append(l)
 }else if(key==='calendar'){
  popover.className='rightPanel';actionMenu([['Start a focus session',()=>visit('timer'),'timer']])
  const label=document.createElement('p');label.textContent=today.format(new Date())+' · Belgrade';popover.prepend(label)
 }else if(key==='about'){
  actionMenu([['About Djordje',()=>openApp('mail'),'laptop'],['Browse projects',()=>openApp('work'),'folder'],['Back to desk',()=>home(),'left']])
 }else if(key==='apps')actionMenu(Object.keys(catalog).map(launch))
 else if(key==='file')actionMenu([['Open portfolio code',()=>openApp('code'),'code'],launch('notes'),['Close window',()=>closeMac(),'x']])
 else if(key==='go')actionMenu([launch('work'),launch('terminal'),['Open notebook',()=>visit('journal'),'journal'],['Draw on paper',()=>visit('sketch'),'sketch']])
 else if(key==='view')actionMenu([[$('#laptop').classList.contains('immersive')?'Exit large display':'Larger display',toggleWorkspace,'expand'],launch('prints'),...(currentWindow()?[['Minimize window',()=>minimize()],['Zoom window',()=>maximize()]]:[])])
}
desktop.addEventListener('click',e=>{
 const target=e.target.closest('[data-menu],[data-open]')
 if(target?.dataset.open)return openApp(target.dataset.open)
 if(target?.dataset.menu)return macMenu(target.dataset.menu)
 if(!popover.contains(e.target))popover.hidden=true
})
window.addEventListener('keydown',e=>{
 if(mode!=='laptop'||!body.classList.contains('ready')||!menu.hidden)return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();macMenu('search')
 }
})
