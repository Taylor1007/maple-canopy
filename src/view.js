const $=id=>document.getElementById(id)
const icons={
  download:'M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
  codex:'M7 20a5.8 5.8 0 0 1-2.6-10.9A7.7 7.7 0 0 1 19 8.7 5.8 5.8 0 0 1 17.4 20Z M7.7 10l3 2.7-3 2.8m5.3-.1h3.7',
  panel:'M5 3.8h14a2 2 0 0 1 2 2v12.4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.8a2 2 0 0 1 2-2M9 4v16',
  new:'M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5M9 15l.8-4L18 2.8a2.25 2.25 0 0 1 3.2 3.1l-8.3 8.3L9 15',
  chat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 3v-3a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2M8 9h8m-8 4h5',
  moon:'M20.8 14.1a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
  sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 1.6V4m0 16v2.4M1.6 12H4m16 0h2.4M4.6 4.6l1.7 1.7m11.4 11.4 1.7 1.7m0-14.8-1.7 1.7M6.3 17.7l-1.7 1.7',
  wind:'M3 8h9a3 3 0 1 0-3-3m-7 7h17a2.8 2.8 0 1 0-2.8-2.8M5 16h8a2.7 2.7 0 1 1-2.7 2.7',
  pause:'M8 5v14m8-14v14',
  play:'M7 4.5v15L20 12 7 4.5Z',
  up:'M12 20V4m-7 7 7-7 7 7',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  shrink:'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
  close:'M6 6l12 12M6 18 18 6',
  copy:'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2M4 15H3V5a2 2 0 0 1 2-2h10v1',
  tune:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0'
}
function icon(el,name){
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>')
}
for(const el of document.querySelectorAll('[data-icon]'))icon(el,el.dataset.icon)
const root=document.documentElement,body=document.body
const desktop=body.dataset.mode==='desktop'
const scenic=desktop||location.hash!=='#demo'
body.classList.toggle('scenic',scenic)
if(!scenic){
  $('switch').textContent='返回壁纸'
  $('switch').href='#wallpaper'
}
if(!desktop)window.addEventListener('hashchange',()=>location.reload())
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const defaults=()=>({dark:false,fps:reduced.matches?0:30,wind:100,light:100})
let prefs=defaults()
try{Object.assign(prefs,JSON.parse(localStorage.getItem('whole-prefs-1')))}catch{}
if(reduced.matches)prefs.fps=0
const scene=new Maple({...autumn})
const canvas=$('canopy'),forest=$('forest')
let renderer,failed=false,raf=0,last=0,nextFrame=0,slow=0,scale=1,lastMode=30
function resize(){
  const ww=innerWidth,wh=innerHeight
  const ratio=ww/wh
  const cw=min(W,H*ratio*(ratio<1.6?1.21:1.1))
  const ch=min(H,W/ratio*1.07)
  const left=(W-cw)*.58,top=(H-ch)*.78
  scene.crop=[left,top,cw,ch]
  Object.assign(forest.style,{left:(-left/cw*100)+'%',top:(-top/ch*100)+'%',width:(W/cw*100)+'%',height:(H/ch*100)+'%',objectFit:'fill'})
  if(!renderer)return
  const budget=prefs.fps===15?1080000:2350000
  const k=min(devicePixelRatio,1.55,sqrt(budget/(ww*wh)))*scale
  renderer.size(max(1,Math.round(ww*k)),max(1,Math.round(wh*k)))
  renderer.render(scene,0)
}
function tick(now){
  if(!renderer||!prefs.fps||document.hidden)return
  raf=requestAnimationFrame(tick)
  if(now+1<nextFrame)return
  const goal=1000/prefs.fps
  const delta=last?now-last:goal
  if(delta>goal*1.45)slow++
  else slow=max(0,slow-1)
  if(slow>20&&scale>.65){scale*=.82;slow=0;resize()}
  last=now
  nextFrame=nextFrame&&nextFrame>now-goal?nextFrame+goal:now+goal
  renderer.render(scene,min(.09,delta/1000))
}
function schedule(){
  cancelAnimationFrame(raf)
  nextFrame=last=0
  if(prefs.fps&&!document.hidden&&renderer)raf=requestAnimationFrame(tick)
}
function sync(){
  root.classList.toggle('dark',prefs.dark)
  icon($('appearance'),prefs.dark?'sun':'moon')
  const run=prefs.fps&&!failed
  if(run)lastMode=prefs.fps
  icon($('pause'),run?'pause':'play')
  $('pause').ariaLabel=$('pause').title=run?'暂停动画':'播放动画'
  $('pause').disabled=$('wind').disabled=failed
  $('motion').disabled=$('gust').disabled=failed
  icon($('motion'),run?'pause':'play')
  $('motion').ariaLabel=$('motion').title=run?'暂停 · Pause (Space)':'播放 · Play (Space)'
  $('rate').textContent=failed?'当前设备无法使用 WebGL 2，已显示静态画面。':run?'目标 '+prefs.fps+' FPS · 窗口隐藏时自动暂停':'已暂停动画'
  for(const b of $('fps').children){b.setAttribute('aria-pressed',Number(b.value)===prefs.fps);b.disabled=failed}
  for(const [id,key] of [['breeze','wind'],['sunlight','light']]){
    $(id).value=prefs[key]
    $(id).disabled=failed
    $(id).previousElementSibling.querySelector('output').value=prefs[key]+'%'
    scene.weather[key]=prefs[key]/100
  }
  $('themeText').hidden=true
  try{localStorage.setItem('whole-prefs-1',JSON.stringify(prefs))}catch{}
}
function setRate(n){
  prefs.fps=n;scale=1;slow=0
  sync();resize();schedule()
}
function fallback(e){
  console.warn('Canopy static fallback',e)
  renderer=null;failed=true;canvas.hidden=true;forest.hidden=false
  schedule();sync()
}
async function start(){
  try{
    await Promise.all([forest.decode(),$('botanical').decode()])
    renderer=new ForestGL(canvas,[forest,$('botanical')])
    failed=false
    resize()
    canvas.hidden=false;forest.hidden=true
    sync();schedule()
  }catch(e){fallback(e)}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('context lost')})
canvas.addEventListener('webglcontextrestored',start)
document.addEventListener('visibilitychange',schedule)
window.addEventListener('resize',resize)
reduced.onchange=e=>{if(e.matches)setRate(0)}
$('pause').onclick=()=>setRate(prefs.fps?0:lastMode)
$('appearance').onclick=()=>{prefs.dark=!prefs.dark;sync()}
$('reset').onclick=()=>{prefs=defaults();setRate(prefs.fps);$('palette').lastChild.textContent='复制 Codex 配色'}
for(const b of $('fps').children)b.onclick=()=>setRate(Number(b.value))
for(const [id,key] of [['breeze','wind'],['sunlight','light']])$(id).oninput=e=>{
  prefs[key]=Number(e.target.value);sync()
  if(!prefs.fps)renderer?.render(scene,0)
}
$('wind').onclick=()=>{
  if(!renderer)return
  if(!prefs.fps)setRate(lastMode)
  if(!prefs.wind){prefs.wind=100;sync()}
  scene.gust(true)
}
for(const [id,target] of [['tune','settings'],['panel','drawer']]){
  const dialog=$(target)
  $(id).onclick=()=>dialog.showModal()
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    const b=dialog.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
  }
}
function palette(dark){
  const theme={accent:dark?'#FF8266':'#AE392A',accentSource:'custom',contrast:48,
    fonts:{ui:null,code:null},ink:dark?'#F6EDE6':'#342D26',opaqueWindows:false,
    semanticColors:{diffAdded:dark?'#72C4AB':'#12705E',diffRemoved:dark?'#FF8178':'#B43131',skill:dark?'#E8B978':'#8A5321'},
    surface:dark?'#26221F':'#F9F5EC'}
  return 'codex-theme-v1:'+JSON.stringify({codeThemeId:'codex',theme,variant:dark?'dark':'light'})
}
$('palette').onclick=async()=>{
  const txt=palette(prefs.dark)
  try{
    await navigator.clipboard.writeText(txt)
    $('palette').lastChild.textContent='已复制'+(prefs.dark?'深':'浅')+'色配色'
    setTimeout(()=>$('palette').lastChild.textContent='复制 Codex 配色',2500)
  }catch{
    $('themeText').value=txt;$('themeText').hidden=false;$('themeText').select()
  }
}
const sessions=[]
let current=null
function show(session){
  $('drawer').close()
  current=session
  $('history').replaceChildren()
  $('stream').hidden=!session
  body.classList.toggle('reading',!!session)
  for(const entry of session||[]){
    const item=document.createElement(entry.type==='code'?'pre':'div')
    item.className=entry.type;item.textContent=entry.text
    $('history').append(item)
  }
  $('recents').replaceChildren()
  if(!sessions.length)$('recents').textContent='暂无对话'
  for(const s of sessions){
    const b=document.createElement('button')
    b.textContent=s[0].text
    b.onclick=()=>show(s)
    $('recents').append(b)
  }
  $('prompt').value='';fit()
  $('stream').scrollTop=$('stream').scrollHeight
}
function sample(){
  let demo=sessions.find(s=>s[0].example)
  if(!demo){
    demo=[{type:'question',text:'怎样让枫叶在风里飘得更自然？',example:true},
      {type:'answer',text:'让同一阵风从左向右掠过树冠。靠近树干的枝条只动一点，末梢的叶片再晚半拍跟上。落叶脱离枝头后，空气阻力会让它慢慢接近稳定的下落速度。'},
      {type:'code',text:'// 根据风和空气阻力更新枫叶的位置\nconst drag = 1 - Math.exp(-3 * dt)\nleaf.vx += (wind - leaf.vx) * drag\nleaf.vy += (terminalSpeed - lift - leaf.vy) * drag\nleaf.x += leaf.vx * dt\nleaf.y += leaf.vy * dt'},
      {type:'answer',text:'点击「吹阵风」或按 W，观察光束里缓缓翻转的枫叶。'}]
    sessions.unshift(demo)
  }
  show(demo)
}
$('fresh').onclick=$('newChat').onclick=()=>show(null)
$('example').onclick=$('showChat').onclick=sample
function fit(){
  const field=$('prompt')
  field.style.height='auto';field.style.height=field.scrollHeight+'px'
  $('submit').disabled=!field.value.trim()
}
new ResizeObserver(()=>root.style.setProperty('--dock-height',($('composer').offsetHeight+34)+'px')).observe($('composer'))
$('prompt').oninput=fit
$('prompt').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('composer').requestSubmit()}
}
$('composer').onsubmit=e=>{
  e.preventDefault()
  const value=$('prompt').value.trim()
  if(!value)return
  if(!current){current=[];sessions.unshift(current)}
  current.push({type:'question',text:value},{type:'answer',text:'这是本地排版预览。消息未发送到 Codex。'})
  show(current);$('prompt').focus()
}
let hide
function reveal(){
  if(!body.classList.contains('zen'))return
  body.classList.add('active')
  clearTimeout(hide);hide=setTimeout(()=>body.classList.remove('active'),1800)
}
document.addEventListener('pointermove',reveal)
document.addEventListener('pointerdown',reveal)
function zen(on){
  $('ui').inert=on
  $('exit').hidden=!on
  body.classList.toggle('zen',on)
  if(on)reveal()
}
$('zen').onclick=()=>zen(true)
$('exit').onclick=()=>zen(false)
const toolbar=$('toolbar')
let idle
function wake(){
  if(desktop||!scenic)return
  toolbar.classList.add('awake')
  clearTimeout(idle)
  idle=setTimeout(()=>toolbar.classList.remove('awake'),2600)
}
if(scenic&&!desktop){
  document.addEventListener('pointermove',wake)
  document.addEventListener('pointerdown',wake)
  $('gust').onclick=()=>$('wind').click()
  $('motion').onclick=()=>$('pause').click()
  $('options').onclick=()=>$('tune').click()
  $('full').hidden=!document.fullscreenEnabled
  $('full').onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await root.requestFullscreen()
  }
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement
    icon($('full'),full?'shrink':'expand')
    $('full').ariaLabel=$('full').title=full?'退出全屏 · Exit (F)':'全屏 · Fullscreen (F)'
  })
  wake()
}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(scenic){
    if(e.code==='KeyW')$('wind').click()
    if(e.code==='KeyF'&&!desktop&&!$('full').hidden)$('full').click()
    if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();$('pause').click()}
    return
  }
  if(e.key==='Escape'){if(body.classList.contains('zen'))zen(false);else $('prompt').blur();return}
  if(e.target.matches('textarea,input'))return
  if(e.code==='KeyF')zen(!body.classList.contains('zen'))
  if(e.code==='KeyW')$('wind').click()
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();$('pause').click()}
})
show(null);sync();resize();start()

