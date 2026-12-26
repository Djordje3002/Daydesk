// A local three-file playground. Nothing entered here edits the public portfolio.
const initialSource={
 'index.html':`<main>
  <div class="orbit"></div>
  <p>BELGRADE · SERBIA</p>
  <h1>Djordje<br>Kartaljevic.</h1>
  <p>AI Engineering / Full Stack / iOS</p>
  <button>Shuffle project ↗</button>
  <h2>Cove</h2>
</main>`,
 'style.css':`body {
  margin: 0;
  color: #f9f6e7;
  background: #112e30;
  font: 14px system-ui;
}
main { padding: 10%; }
h1 {
  font-size: 12vw;
  line-height: 1;
  letter-spacing: -.07em;
  margin: .4em 0;
}
p { opacity: .83; }
button {
  border: 0;
  border-radius: 50px;
  padding: 12px 18px;
  background: #ff925e;
  color: #19282c;
  cursor: pointer;
  font-weight: bold;
}
.orbit {
  height: 24vw;
  border-radius: 18px;
  background: repeating-radial-gradient(
    ellipse at 80% 130%, #ff935f 0 3px,
    transparent 4px 11px
  );
}`,
 'script.js':`const projects = [
  'Cove', 'TerrainLab', 'BetterRest',
  'Veyra Aviation', 'Aether CRM'
]
let i = 0
const button = document.querySelector('button')
button.onclick = () => {
  i = (i + 1) % projects.length
  document.querySelector('h2').textContent =
    projects[i]
  console.log(projects[i])
}`
}
const scriptFiles=Object.keys(initialSource)
const drafts=new Map()
function sourceText(name){
 return drafts.get(name)??read('source.'+name,initialSource[name])
}
function safeText(str){
 return str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
function highlight(source){
 // Match tokens once on the original input and escape every chunk before painting.
 const tokens=/(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(<\/?[\w-]+|\/?>)|(\b(?:let|async|await|const|var|function|return|for|of|if|else|true|false|document|window|new|class|this|console)\b)|(\b[\w-]+(?=\s*:)|\b\w+(?=\())|(#[\da-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|vw|rem|%)?)/g
 let html='',from=0
 for(const m of source.matchAll(tokens)){
  const n=m.slice(1).findIndex(v=>v!==undefined)
  html+=safeText(source.slice(from,m.index))+'<span class="tok'+n+'">'+safeText(m[0])+'</span>'
  from=m.index+m[0].length
 }
 return html+safeText(source.slice(from))+'\n'
}
const previewPolicy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'"
function buildPage(preview=false){
 const css=sourceText('style.css').replace(/<\/style/gi,'<\\/style')
 const js=sourceText('script.js').replace(/<\/script/gi,'<\\/script')
 const guard='<meta http-equiv="Content-Security-Policy" content="'+previewPolicy+'">'
 const channel='<script>function report(s){parent.postMessage({deskLog:String(s).slice(0,600)},"*")} console.log=(...a)=>report(a.join(" "));console.error=console.warn=console.log;onerror=(m,f,l)=>report(m+" · line "+l);onunhandledrejection=e=>report(e.reason);<\/script>'
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+(preview?guard+channel:'')+'<title>My portfolio</title><style>'+css+'</style></head><body>\n'+sourceText('index.html')+'\n<script>\n'+js+'\n<\/script></body></html>'
}
function stopPreview(){
 const frame=$('#webPreview')
 if(frame){frame.remove();$('#studio').classList.remove('split','previewOnly')}
}
window.addEventListener('message',e=>{
 const frame=$('#webPreview')
 if(!frame||e.source!==frame.contentWindow||typeof e.data?.deskLog!=='string')return
 $('#consoleLine').textContent=e.data.deskLog.slice(0,600)
})
function selectSource(name){
 $('#tabs [data-file="'+name+'"]')?.click()
}
function createEditor(panel){
 panel.innerHTML='<div id="studio">'+
 '<div class="editTools"><button id="toggleFiles" aria-label="Toggle Explorer" title="Explorer">'+icon('files')+'</button><strong>Portfolio</strong><span id="saved">Local workspace</span><button id="saveSrc" title="Save (⌘S)">Save</button><button id="exportSrc" title="Download HTML" aria-label="Download HTML">'+icon('save')+'</button><button id="playSrc" title="Run (⌘Enter)">'+icon('play')+' Run</button></div>'+
 '<div class="editSpace"><aside><b>EXPLORER</b><strong>⌄ &nbsp; PORTFOLIO</strong><div id="files"></div><button id="restoreSrc">Reset file</button></aside>'+
 '<div class="sourcePane"><div id="tabs"></div><div class="sourceBox"><pre id="lines" aria-hidden="true"></pre><pre id="highlight" aria-hidden="true"></pre><textarea id="source" wrap="off" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Code editor"></textarea></div></div>'+
 '<div class="previewPane"><div class="previewTop">Preview <button title="Close preview" aria-label="Close preview">'+icon('x')+'</button></div><div id="previewMount"></div><div id="consoleLine" role="status"></div></div></div>'+
 '<div class="editStatus"><span>⑂ main</span><span id="position"></span><span id="language"></span></div></div>'
 const studio=$('#studio'),input=$('#source'),layer=$('#highlight'),lines=$('#lines'),saved=$('#saved')
 let file='',resetId,saveId
 const selections={}
 function position(){
  const prefix=input.value.slice(0,input.selectionStart)
  $('#position').textContent='Ln '+prefix.split('\n').length+', Col '+(prefix.length-prefix.lastIndexOf('\n'))
 }
 function scroll(){
  layer.style.transform='translate('+-input.scrollLeft+'px,'+-input.scrollTop+'px)'
  lines.style.transform='translateY('+-input.scrollTop+'px)'
 }
 function render(){
  layer.innerHTML=highlight(input.value)
  lines.textContent=input.value.split('\n').map((_,i)=>i+1).join('\n')+'\n'
  scroll();position()
 }
 function persistSource(){
  clearTimeout(saveId)
  const ok=save('source.'+file,input.value)
  drafts.set(file,input.value)
  saved.textContent=ok?'Saved locally':'Storage full · Export'
 }
 function choose(name){
  if(file===name)return
  if(file)selections[file]=[input.selectionStart,input.selectionEnd,input.scrollTop,input.scrollLeft]
  file=name
  const [start,end,y,x]=selections[file]||[0,0,0,0]
  input.value=sourceText(name);input.setSelectionRange(start,end)
  input.scrollTop=y;input.scrollLeft=x
  $('#language').textContent=({html:'HTML',css:'CSS',js:'JavaScript'})[name.split('.')[1]]
  panel.querySelectorAll('[data-file]').forEach(b=>b.classList.toggle('active',b.dataset.file===name))
  clearTimeout(resetId);$('#restoreSrc').textContent='Reset file'
  studio.classList.remove('previewOnly')
  if(studio.offsetWidth<800)studio.classList.remove('showFiles')
  render()
 }
 for(const container of [$('#files'),$('#tabs')]){
  scriptFiles.forEach((name,i)=>{
   const b=document.createElement('button');b.dataset.file=name
   b.innerHTML='<em>'+['&lt;&gt;','#','JS'][i]+'</em>'+name
   b.onclick=()=>choose(name);container.append(b)
  })
 }
 choose('index.html')
 function run(){
  persistSource();stopPreview()
  const frame=document.createElement('iframe')
  frame.id='webPreview';frame.title='Isolated code preview';frame.setAttribute('sandbox','allow-scripts')
  frame.referrerPolicy='no-referrer'
  $('#consoleLine').textContent='Console'
  studio.classList.add('split','previewOnly')
  studio.classList.remove('showFiles')
  frame.srcdoc=buildPage(true);$('#previewMount').append(frame)
 }
 $('#playSrc').onclick=run;$('.previewTop button').onclick=stopPreview
 $('#saveSrc').onclick=persistSource
 $('#exportSrc').onclick=()=>downloadFile('portfolio.html',buildPage(),'text/html')
 $('#toggleFiles').onclick=()=>studio.classList.toggle(studio.offsetWidth<800?'showFiles':'hideFiles')
 $('#restoreSrc').onclick=e=>{
  const b=e.currentTarget
  if(b.textContent==='Reset file'){
   b.textContent='Confirm reset'
   resetId=setTimeout(()=>b.textContent='Reset file',3600)
  }else{
   input.value=initialSource[file];persistSource();render();b.textContent='Reset file'
  }
 }
 input.oninput=()=>{persistSource();render()}
 input.onscroll=scroll
 input.onkeyup=input.onclick=input.onselect=position
 panel.closest('.macWindow').addEventListener('keydown',e=>{
  const mod=e.ctrlKey||e.metaKey
  if(mod&&(e.key==='Enter'||e.key.toLowerCase()==='s')){
   e.preventDefault()
   if(e.key==='Enter')run();else persistSource()
   return
  }
  if(e.target!==input||e.isComposing||mod||e.altKey||e.shiftKey)return
  if(e.key==='Tab'||e.key==='Enter'){
   e.preventDefault()
   const prefix=input.value.slice(0,input.selectionStart).split('\n').pop()
   const next=e.key==='Tab'?'  ':'\n'+prefix.match(/^\s*/)[0]+(/[({[]\s*$/.test(prefix)?'  ':'')
   if(!document.execCommand('insertText',false,next)){
    input.setRangeText(next,input.selectionStart,input.selectionEnd,'end');input.oninput()
   }
  }
 })
}
