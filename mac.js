// Daydesk window manager. All coordinates live in the laptop's own display space.
const desktop=$('#desktop'), dock=$('#dock'), popover=$('#popover')
const catalog={
 work:['Finder','folder','Projects'],code:['Code','code','Portfolio'],notes:['Notes','note','Notes'],
 terminal:['Terminal','terminal','Terminal'],riviera:['Apex Riviera','arcade','Apex Riviera'],game:['Apex GP','arcade','Apex GP'],calendar:['Calendar','calendar','Calendar'],calc:['Calculator','calc','Calculator'],clock:['Clock','timer','Clock'],prefs:['Settings','controls','Settings'],compose:['Mail','mail','New message'],prints:['Photos','gallery','Wallpapers'],mail:['Contacts','person','Djordje Kartaljevic']
}
icons.person='M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 20a8 6 0 0 1 16 0Z'
const windows=new Map()
let zOrder=10
const currentWindow=()=>[...windows.values()].filter(w=>!w.hidden).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0]
const activeMac=()=>currentWindow()?.dataset.app
$('#active-app').setAttribute('aria-label','Application menu')
const dockButton=id=>dock.querySelector('[data-open="'+id+'"]')
const narrowMac=()=>desktop.clientWidth<670||desktop.clientHeight<=460
const clamp=(n,low,high)=>Math.min(Math.max(low,n),high)
function downloadFile(name,text,type='text/plain'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copyMail(e){
 try{await navigator.clipboard.writeText(links.mail.slice(7));notify('Email copied')}
 catch{e.currentTarget?.blur();notify(links.mail.slice(7))}
}
const downloadContact=()=>downloadFile('Djordje-Kartaljevic.vcf',[
 'BEGIN:VCARD','VERSION:3.0','FN:Djordje Kartaljevic','N:Kartaljevic;Djordje;;;','TITLE:Developer',
 'EMAIL:'+links.mail.slice(7),'URL:'+links.github,'END:VCARD',''
].join('\r\n'),'text/vcard')
// Keep the calendar's day consistent with the desk and lock screen in every timezone.
function deskDate(){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Belgrade',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date())
 const value=key=>Number(parts.find(p=>p.type===key).value)
 return new Date(value('year'),value('month')-1,value('day'),12)
}
function dockArt(id){
 if(id==='calendar'){
  const d=deskDate()
  return '<span class="calIcon"><small>'+d.toLocaleString('en',{month:'short'}).toUpperCase()+'</small>'+d.getDate()+'</span>'
 }
 if(id==='riviera')return '<img src="riviera/mark.svg" alt="">'
 if(id==='game')return '<img src="apex.jpg" alt="">'

 if(id==='work')return '<svg viewBox="0 0 64 64"><path d="M35 1Q25 15 24 36H34Q32 49 36 64H64V0Z" fill="#e5f2ff"/><path d="M16 19v6m30-6v6M14 43q18 13 36-1" fill="none" stroke="#153755" stroke-width="3" stroke-linecap="round"/></svg>'
 if(id==='code')return '<svg viewBox="0 0 64 64"><path fill="#50c5ff" d="M41 6 54 12V52L41 58 9 25 15 19 41 39Z"/><path fill="#0696ec" d="M9 39 41 6V25L15 45Z"/><path fill="#1082c4" d="M41 6 54 12V52L41 58Z"/></svg>'
 if(id==='prints')return '<svg viewBox="0 0 64 64">'+['#fb466b','#ff9134','#ebc626','#7bc232','#28ba9b','#38a4fa','#7a60dc','#b742ce'].map((c,i)=>'<ellipse fill="'+c+'" opacity=".82" cx="32" cy="17" rx="9" ry="13" transform="rotate('+i*45+' 32 32)"/>').join('')+'</svg>'
 return icon(catalog[id][1])
}
dock.innerHTML=Object.entries(catalog).filter(([id])=>id!=='clock').map(([id,[name]])=>'<button data-open="'+id+'" aria-label="'+name+'"><span>'+dockArt(id)+'</span><b>'+(id==='prefs'?'System Settings':name)+'</b></button>').join('')
function syncMac(){
 const top=activeMac()
 if(top!=='game')game?.pause()
 $('#active-app').textContent=top?catalog[top][0]:'Finder'
 for(const [id,w] of windows){
  w.classList.toggle('front',id===top)
  w.setActive?.(id===top&&!w.minimizing)
  dockButton(id)?.classList.add('running')
 }
 desktop.classList.toggle('fills',!!currentWindow()?.classList.contains('max'))
}
function raise(w){
 cancelMinimize(w)
 if(w.hidden||w!==currentWindow()||!w.style.zIndex){
  w.style.zIndex=++zOrder;w.hidden=false
 }
 syncMac()
}
function closeMac(w=currentWindow()){
 if(!w)return
 cancelMinimize(w)
 const id=w.dataset.app
 if(id==='game')stopGame()
 if(w.cleanup)w.cleanup()
 w.remove();windows.delete(id);dockButton(id)?.classList.remove('running')
 syncMac()
}
function minimize(w=currentWindow()){
 if(!w)return
 minimizeToDock(w)
}
function sleepMac(){
 localPlayer.pause()
 popover.hidden=true
 $('#tileGuide').hidden=true
 for(const w of windows.values())cancelMinimize(w)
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
 if(mode==='phone')return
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
  if(mode==='phone'||e.button||e.target.closest('button')||w.classList.contains('max')||narrowMac())return
  const r=desktop.getBoundingClientRect(),W=desktop.clientWidth,H=desktop.clientHeight
  const x=e.clientX,y=e.clientY,l=w.offsetLeft,t=w.offsetTop,a=w.offsetWidth,b=w.offsetHeight
  let snap=null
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
    const X=(m.clientX-r.left)*W/r.width,Y=(m.clientY-r.top)*H/r.height
    snap=X<24?'left':X>W-24?'right':Y<47?'max':null
    const guide=$('#tileGuide')
    guide.hidden=!snap
    guide.dataset.edge=snap||''
   }
  }
  el.onpointerup=()=>{
   if(snap==='max')maximize(w)
   else if(snap)tileMac(snap==='left'?0:1)
  }
  el.onlostpointercapture=()=>{el.onpointermove=null;$('#tileGuide').hidden=true}
 }
}
// Keep the racing renderer and keyboard handlers inside the laptop display.
// Loading on launch avoids downloading the circuit and its assets at desk startup.
function rivieraApp(panel){
 const w=panel.closest('.macWindow')
 const frame=document.createElement('iframe')
 frame.title='Apex Riviera racing game'
 frame.src='riviera/'
 frame.allow='autoplay'
 w.setActive=active=>{
  frame.inert=!active
  frame.contentWindow?.setDeskActive?.(active)
 }
 w.refresh=()=>frame.focus({preventScroll:true})
 frame.onload=()=>{
  const active=w===currentWindow()&&!w.minimizing
  w.setActive(active)
  if(active&&popover.hidden&&menu.hidden)w.refresh()
  const doc=frame.contentDocument
  doc.addEventListener('pointerdown',()=>{popover.hidden=true})
  doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&doc.body.dataset.mode==='grid'){
    e.preventDefault()
    closeMac(w)
    dockButton('riviera').focus({preventScroll:true})
   }
  })
 }
 panel.append(frame)
}
function openApp(id){
 popover.hidden=true
 if(!Object.hasOwn(catalog,id))return
 sound(460)
 if(id==='riviera'&&mode==='phone')return visit('riviera')
 const handheld=mode==='phone',target=handheld?$('#appHost'):desktop
 if(handheld){
  dismissPhoneSearch()
  $('#springboard').inert=true
  for(const other of windows.values())other.hidden=true
  $('#device').classList.add('inApp')
 }
 let w=windows.get(id)
 if(!handheld&&(!w||w.hidden))dockLaunch(id)
 if(!w){
  w=document.createElement('section')
  const [name,,title]=catalog[id]
  w.setAttribute('aria-label',name+' window')
  w.className='macWindow '+id+(['code','game','riviera'].includes(id)?' max':'')
  w.dataset.app=id
  const [a,b]={calendar:[840,546],clock:[655,498],calc:[368,543],compose:[720,542],prefs:[750,544],terminal:[750,425],mail:[620,492],notes:[816,488],prints:[900,515]}[id]||[1050,584]
  const offset=(windows.size%4)*18
  w.style.cssText='width:'+a+'px;height:'+b+'px;left:'+((1200-a)/2+offset)+'px;top:'+(64+offset)+'px'
  w.innerHTML='<div class="macTitle"><div class="lights"><button aria-label="Close '+name+'" title="Close">×</button><button aria-label="Minimize '+name+'" title="Minimize">−</button><button aria-label="Maximize '+name+'" title="Zoom">⤢</button></div><b>'+title+'</b></div><div class="macBody"></div><div class="handle"></div>'
  target.append(w)
  windows.set(id,w)
  w.onpointerdown=()=>raise(w)
  w.addEventListener('focusin',()=>{if(!w.hidden&&w!==currentWindow())raise(w)})
  const bar=w.firstElementChild
  bar.ondblclick=e=>{if(mode!=='phone'&&!e.target.closest('button'))maximize(w)}
  const lights=bar.querySelectorAll('button')
  lights[0].onclick=()=>closeMac(w)
  lights[1].onclick=()=>minimize(w)
  lights[2].onclick=()=>maximize(w)
  manipulate(bar,w);manipulate(w.lastElementChild,w,true)
  raise(w);fitMac()
  const panel=w.querySelector('.macBody')
  ;({calendar:calendarApp,clock:clockApp,calc:calculatorApp,compose:composeApp,prefs:settingsApp,work:finder,code:createEditor,notes:notesApp,mail:contactApp,prints:photosApp,riviera:rivieraApp,game:gameApp,terminal:terminalApp})[id](panel)
 }else{
  if(w.parentElement!==target)target.append(w)
  raise(w);fitMac();w.refresh?.()
 }
 if(id==='terminal')$('#cmd').focus({preventScroll:true})
}
function contactApp(panel){
 panel.innerHTML='<img width="79" src="mark.svg?v=3" alt=""><h2>Djordje Kartaljevic</h2><p>Developer in Belgrade, Serbia</p><p>AI engineering · Full stack · iOS</p><div><a data-link="mail">'+icon('mail')+' Email</a><a data-link="github">GitHub ↗</a><a data-link="linkedin">LinkedIn ↗</a></div><button>Copy email</button><button>Save contact</button>'
 connect()
 const buttons=panel.querySelectorAll('button')
 buttons[0].onclick=copyMail;buttons[1].onclick=downloadContact
}
function photosApp(panel){
 const refresh=()=>panel.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===(mode==='phone'?phoneWall:wallpaper)))
 panel.closest('.macWindow').refresh=refresh
 captions.forEach((text,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<span></span>'+text
  picture(b.firstChild,i);b.onclick=()=>{
   if(mode==='phone'){phoneWall=i;save('phoneWall',i);applyPhoneWall()}
   else{wallpaper=i;save('background',i);picture(desktop,i)}
   refresh();notify('Wallpaper updated')
  }
  panel.append(b)
 })
 refresh()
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
 panel.innerHTML='<aside></aside><div><div class="noteBar"><b></b><button>'+icon('save')+' Export</button></div><textarea aria-label="Write a note" placeholder="Write a note…"></textarea></div>'
 const field=panel.querySelector('textarea'),state=panel.querySelector('b'),aside=panel.querySelector('aside')
 let active=0
 notes.forEach((note,i)=>{
  const b=document.createElement('button')
  b.textContent=note[1]
  b.onclick=()=>{
   active=i;Array.from(aside.children).forEach(el=>el.classList.toggle('selected',el===b))
   field.value=noteValue(i);field.dataset.note=i;state.textContent=note[1]
  }
  aside.append(b)
 })
 field.oninput=()=>{writeNote(active,field.value);updateWidgets()}
 panel.querySelector('.noteBar button').onclick=()=>downloadFile(notes[active][1]+'.txt',field.value)
 panel.closest('.macWindow').selectGoals=()=>aside.firstChild.click()
 aside.firstChild.click()
}
function terminalApp(panel){
 panel.innerHTML='<div id="log"></div><form id="cli"><label for="cmd">dk ~ %</label><input autocomplete="off" autocapitalize="off" spellcheck="false" id="cmd" placeholder="help"></form>'
 const input=$('#cmd'),history=[]
 let pos=0
 const print=s=>{const line=document.createElement('div');line.textContent=s;$('#log').append(line);panel.scrollTop=panel.scrollHeight}
 const launch={play:'game',projects:'work',notes:'notes',code:'code',calendar:'calendar',clock:'clock',calc:'calc',mail:'compose',contacts:'mail',photos:'prints',settings:'prefs'}
 const help='help  whoami  ls  cat  time  contact  clear\nApps   '+Object.keys(launch).join('  ')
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
function spotlight(assistant=false){
 popover.className='searchbox'
 popover.innerHTML='<label>'+icon('search')+'<input placeholder="Search apps, files and projects" aria-label="Search apps, files and projects"></label><div></div>'
 const field=popover.querySelector('input'),results=popover.lastElementChild
 if(assistant){field.placeholder='What would you like to do?';field.setAttribute('aria-label','Desk assistant');popover.querySelector('label svg').outerHTML='<span class="prism"></span>'}
 const items=[...Object.entries(catalog).map(([id,[title,svg]])=>[title,svg,()=>openApp(id)]),
 ...scriptFiles.map(f=>[f,'code',()=>{openApp('code');selectSource(f)}]),
 ...projects.map(([name,,,repo,demo])=>[name,'out',()=>window.open(demo?'https://djordje3002.github.io/'+demo:links.github+'/'+repo,'_blank','noopener')])]
 if(assistant)items.unshift(
  ['Explore projects','folder',()=>openApp('work')],
  [dark?'Switch to daylight':'Turn on the desk lamp','sun',()=>$('#theme').click()],
  [running?'Pause focus timer':'Start a focus session','timer',toggleMacFocus],
  ['Read Proverbs','bible',()=>visit('bible')],
  ['Show desktop','laptop',showDesktop])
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
function showDesktop(){for(const w of windows.values()){cancelMinimize(w);w.hidden=true}syncMac()}
function tileMac(side){
 const w=currentWindow()
 if(!w||narrowMac())return
 w.classList.remove('max')
 const width=desktop.clientWidth/2-5
 Object.assign(w.style,{left:(4+side*(width+2))+'px',top:'44px',width:width+'px',height:(desktop.clientHeight-150)+'px'})
 syncMac()
}
desktop.addEventListener('contextmenu',e=>{
 if(e.target.closest('.macWindow'))return
 e.preventDefault()
 const app=e.target.closest('[data-open]')?.dataset.open
 if(app)dockMenu(app,e)
 else{macMenu('view');positionMenu(e)}
})
function macMenu(key){
 if(!popover.hidden&&popover.dataset.key===key){popover.hidden=true;return}
 game?.pause()
 popover.dataset.key=key;popover.hidden=false
 popover.className=''
 popover.style.left='';popover.style.top=''
 const launch=id=>[catalog[id][0],()=>openApp(id),catalog[id][1]]
 if(key==='search')return spotlight()
 if(key==='settings')return controlCenter()
 if(key==='assistant')return spotlight(true)
 if(['keyboard','power','network'].includes(key))return trayPanel(key)
 if(key==='calendar')return todayPanel()
 if(key==='windows'){
  const apps=[...windows.values()].sort((a,b)=>b.style.zIndex-a.style.zIndex)
  const list=apps.map(w=>[catalog[w.dataset.app][0]+(w.hidden?'  ·  Minimized':''),()=>openApp(w.dataset.app),catalog[w.dataset.app][1]])
  if(currentWindow()){
   list.unshift(['Minimize',()=>minimize()],['Show desktop',showDesktop])
   if(!narrowMac())list.unshift(['Tile left',()=>tileMac(0)],['Tile right',()=>tileMac(1)],['Zoom',()=>maximize()])
  }
  actionMenu(list.length?list:[launch('work'),launch('code'),launch('notes')])
 }else if(key==='about'){
  actionMenu([['About this Mac',systemPanel,'laptop'],['About Djordje',()=>openApp('mail'),'laptop'],['Browse projects',()=>openApp('work'),'folder'],['Settings',()=>openApp('prefs'),'controls'],['Show desktop',showDesktop,'laptop'],['Back to desk',()=>home(),'left']])
 }else if(key==='apps')actionMenu(Object.keys(catalog).map(launch))
 else if(key==='file')actionMenu([['Open portfolio code',()=>openApp('code'),'code'],launch('compose'),launch('notes'),['Close window',()=>closeMac(),'x']])
 else if(key==='go')actionMenu([launch('work'),launch('terminal'),launch('prefs'),['Open notebook',()=>visit('journal'),'journal'],['Draw on paper',()=>visit('sketch'),'sketch'],['Book of Proverbs',()=>visit('bible'),'bible']])
 else if(key==='view')actionMenu([[$('#laptop').classList.contains('immersive')?'Exit large display':'Larger display',toggleWorkspace,'expand'],launch('prints'),[$('#deskWidgets').hidden?'Show widgets':'Hide widgets',toggleWidgets,'grid'],...(currentWindow()?[['Minimize window',()=>minimize()],...(narrowMac()?[]:[['Zoom window',()=>maximize()],['Tile left',()=>tileMac(0)],['Tile right',()=>tileMac(1)]])]:[])])
}
desktop.addEventListener('click',e=>{
 const target=e.target.closest('[data-menu],[data-open]')
 if(target?.dataset.open){
  openApp(target.dataset.open)
  if(target.closest('#deskWidgets')&&target.dataset.open==='calendar')currentWindow().selectToday()
  return
 }
 if(target?.dataset.menu){
  const key=target.dataset.menu
  macMenu(key)
  if(!popover.hidden&&!['search','calendar','settings','assistant','keyboard','power','network'].includes(key)){
   const desk=desktop.getBoundingClientRect(),rect=target.getBoundingClientRect()
   popover.style.left=clamp((rect.left-desk.left)*desktop.clientWidth/desk.width,7,desktop.clientWidth-popover.offsetWidth-7)+'px'
  }
  return
 }
 if(!e.composedPath().includes(popover))popover.hidden=true
})
window.addEventListener('keydown',e=>{
 if(mode!=='laptop'||!body.classList.contains('ready')||!menu.hidden)return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();macMenu('search')
 }
})
