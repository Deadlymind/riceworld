import { en } from './en.js'
import { atlas } from './atlas.js'
import { examplePhoto, openPhoto, capture, photo, toggle } from './photos.js'
import { draft, Conflict } from './storage.js'
import { draw } from './draw.js'


const $=selector=>document.querySelector(selector)
const on=(selector,fn)=>$(selector).addEventListener('click',fn)
const map=$('#map'), editor=$('#editor'), marks=$('#marks')
const initialSeed=84
let state, world, working, edits=[], cursor, ready=false, pending=false, dirty=false
const previous=[]
let notice, busy=false, drawId=0

function error(text='') {
  $('#error').textContent=text
  $('#error').hidden=!text
}
function toast(text) {
  const box=$('#status')
  clearTimeout(notice)
  box.hidden=!text
  box.textContent=text
  notice=setTimeout(()=>{box.hidden=true},2600)
}
function issue(text='') {
  for (const el of [$('#issue'),$('#editIssue')]) {
    el.textContent=text
    el.hidden=!text
  }
}
async function store(value=state) {
  try {
    await draft(value)
    issue()
    return true
  } catch (e) {
    issue(e instanceof Conflict?en.conflict:value===null?en.failedDelete:en.storage)
    return false
  }
}
function replace(next,save=true) {
  if (previous.length>=10) previous.shift()
  previous.push(state)
  $('#recovery').hidden=false
  state=next
  render(save)
}
on('#restore',()=>{
  if (!previous.length) return
  error()
  state=previous.pop()
  $('#recovery').hidden=!previous.length
  render()
  if (!previous.length) $('#edit').focus()
})

// Give a modal its own history entry. Reloading reuses a restored editor entry.
const dialogs=[]
let returning=false
function show(dialog) {
  if (dialog.open) return
  if (!returning && history.state?.rice!==dialog.id)
    history.pushState({rice:dialog.id},'')
  dialogs.push(dialog)
  dialog.showModal()
}
window.addEventListener('popstate',()=>{
  if (returning) {
    returning=false
    const current=dialogs.at(-1)
    if (current?.open && current.id!==history.state?.rice) history.pushState({rice:current.id},'')
    return
  }
  const top=dialogs.at(-1)
  if (top?.open && top.id!==history.state?.rice) top.close()
})
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close',()=>{
    const i=dialogs.indexOf(dialog)
    if (i>=0) dialogs.splice(i,1)
    if (history.state?.rice===dialog.id && !returning) {
      returning=true
      history.back()
    }
  })
}
function render(save=true) {
  photo($('#rice'),state,false)
  $('#origin').textContent=state.example?en.sample:en.yours
  $('#again span').textContent=state.example?en.scatter:en.replace

  world=atlas(state)
  draw(map,world)
  paper()
  map.setAttribute('aria-label',en.mapAlt(world))
  const none=!state.points.length
  for (const el of ['#names','#print','#save','#zoom']) $(el).disabled=none
  if (none) error(en.empty)
  if (save) store()
  const id=++drawId
  if (ready && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    map.animate([{opacity:.5,clipPath:'inset(0 0 16%)'},{opacity:1,clipPath:'inset(0 0 0)'}],{duration:420,easing:'ease-out'})
  }
  requestAnimationFrame(()=>{
    if (id===drawId) {
      document.body.dataset.ready='true'
      ready=true
    }
  })
}
for (const close of document.querySelectorAll('.close')) {
  close.onclick=()=>close.closest('dialog').close()
}

// Import and camera
async function read(file) {
  if (busy || !file) return
  busy=true
  $('#camera').disabled=$('#choose').disabled=true
  error()
  toast(en.loading)
  try {
    const next=await openPhoto(file)
    if (!document.querySelector('dialog[open]')) edit(next.points,next)
  } catch (e) {error(e.message)}
  finally {
    busy=false
    toast('')
    $('#camera').disabled=$('#choose').disabled=false
  }
}
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>{
  e.preventDefault()
  if (!document.querySelector('dialog[open]')) read(e.dataTransfer?.files[0])
})
on('#choose',()=>$('#file').click())
$('#file').onchange=e=>{
  read(e.target.files[0])
  e.target.value=''
}
const lens=$('#lens'), video=$('video')
let request=0
lens.addEventListener('close',()=>{
  request++
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
  $('#shoot').disabled=true
})
video.onloadeddata=()=>{$('#shoot').disabled=!video.videoWidth}
on('#camera',async()=>{
  error()
  const id=++request
  show(lens)
  try {
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1600}},audio:false})
    if (!lens.open || id!==request) return stream.getTracks().forEach(t=>t.stop())
    video.srcObject=stream
    await video.play()
  } catch {
    if (lens.open && id===request) {
      lens.close()
      error(en.camera)
    }
  }
})
on('#shoot',()=>{
  try {
    const next=capture(video,video.videoWidth,video.videoHeight)
    lens.close()
    history.replaceState({rice:'editor'},'')
    edit(next.points,next)
  } catch (e) {error(e.message);lens.close()}
})
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && lens.open) lens.close()
})
on('#again',()=>{
  error()
  replace(examplePhoto((state.example||initialSeed-1)+1))
})
on('#forget',()=>show($('#clear')))
on('#confirm',async()=>{
  $('#confirm').disabled=true
  error()
  toast('')
  const cleared=await store(null)
  $('#clear').close()
  if (cleared) {
    replace(examplePhoto(initialSeed),false)
    toast(en.cleared)
  }
  $('#confirm').disabled=false
})

// Opening an unchanged editor does not write. New photos and edits are
// staged beside the last accepted map so a reload can still be cancelled.
function updateMarks(save=true) {
  photo(marks,working,cursor)
  $('#undo').disabled=!edits.length
  $('#finish').disabled=!working.points.length
  $('#editStatus').textContent=working.points.length?en.count(working.points.length):en.add
  if (save) {
    dirty=true
    store(pending?{...state,candidate:working}:{...state,editing:working.points})
  }
}
function edit(points=state.points,candidate=null,restoring=false) {
  edits=[]
  cursor=null
  dirty=restoring
  pending=!!candidate
  working={...(candidate||state),points}
  $('#review').hidden=!pending
  $('#review').textContent=points.length?en.review:en.empty
  $('#enlarge').setAttribute('aria-pressed','false')
  $('#workspace').classList.remove('large')
  updateMarks(pending&&!restoring)
  show(editor)
}
on('#edit',()=>edit())
on('#preview',()=>edit())
editor.addEventListener('close',()=>{
  if (dirty) store()
  working=null
  edits=[]
})
function change(points) {
  if (edits.length>=100) edits.shift()
  edits.push(working.points)
  working.points=points
  updateMarks()
}
marks.onclick=e=>{
  const rect=marks.getBoundingClientRect()
  cursor=null
  const ratio=marks.width/rect.width
  change(toggle(working,(e.clientX-rect.left)*ratio,(e.clientY-rect.top)*ratio,9*ratio))
}
marks.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if (!delta && e.key!=='Enter' && e.key!==' ') return
  e.preventDefault()
  cursor??={x:marks.width/2,y:marks.height/2}
  if (!delta) return change(toggle(working,cursor.x,cursor.y,3))
  const step=e.shiftKey ? 20 : 3
  cursor.x=Math.max(0,Math.min(marks.width-1,cursor.x+delta[0]*step))
  cursor.y=Math.max(0,Math.min(marks.height-1,cursor.y+delta[1]*step))
  updateMarks(false)
  const workspace=$('#workspace')
  if (workspace.classList.contains('large')) {
    workspace.scrollLeft=cursor.x/marks.width*marks.clientWidth-workspace.clientWidth/2
    workspace.scrollTop=cursor.y/marks.height*marks.clientHeight-workspace.clientHeight/2
  }
}
on('#undo',()=>{
  working.points=edits.pop()
  updateMarks()
})
on('#reset',()=>change(working.original))
on('#enlarge',e=>{
  const large=$('#workspace').classList.toggle('large')
  e.currentTarget.setAttribute('aria-pressed',String(large))
})
on('#finish',()=>{
  dirty=false
  editor.close()
  error()
  replace(working)
  toast(en.ready)
})

// Name changes are rendered only as text and canvas labels.
function rename(focusIndex=0) {
  const fields=$('#fields')
  fields.replaceChildren()
  const labels=[world.title,...world.towns.map(t=>t.label)]
  labels.forEach((name,i)=>{
    const field=document.createElement('label'), input=document.createElement('input')
    field.textContent=i?en.town(i-1):en.rename
    input.value=name
    input.maxLength=i?18:32
    input.required=true
    input.pattern='.*\\S.*'
    input.dir='auto'
    field.append(input)
    fields.append(field)
  })
  show($('#labels'))
  const focus=fields.querySelectorAll('input')[focusIndex]
  focus.focus()
  focus.select()
}
on('#names',()=>rename())
$('#rename').onsubmit=e=>{
  e.preventDefault()
  const [title,...names]=Array.from(document.querySelectorAll('#fields input'),input=>input.value.trim())
  $('#labels').close()
  replace({...state,title,names})
}
on('#map',e=>{
  const rect=map.getBoundingClientRect()
  const x=(e.clientX-rect.left)/rect.width*world.w, y=(e.clientY-rect.top)/rect.height*world.h
  const i=world.towns.findIndex(t=>Math.abs(x-t.labelX)<t.labelWidth/2+4 && y>t.y-10 && y<t.y+16)
  if (i>=0) rename(i+1)
  else if (y<32) rename()
  else if (!$('#view').open && state.points.length) explore()
})

// Enlarged map supports native scrolling in either direction.
const view=$('#view'), expanded=$('#expanded')
let zoom=1
function resize(next) {
  const x=(expanded.scrollLeft+expanded.clientWidth/2)/map.clientWidth
  const y=(expanded.scrollTop+expanded.clientHeight/2)/map.clientHeight
  zoom=next
  map.style.width=Math.round(expanded.clientWidth*zoom)+'px'
  expanded.scrollLeft=map.clientWidth*x-expanded.clientWidth/2
  expanded.scrollTop=map.clientHeight*y-expanded.clientHeight/2
  $('#level').value=Math.round(zoom*100)+'%'
  $('#out').disabled=zoom<=1
  $('#in').disabled=zoom>=4
}
function explore() {
  show(view)
  expanded.append(map)
  map.style.width=expanded.clientWidth+'px'
  resize(expanded.clientWidth<620?2:1.5)
  expanded.focus()
}
on('#zoom',explore)
on('#out',()=>resize(zoom-.5))
on('#in',()=>resize(zoom+.5))
view.addEventListener('close',()=>{
  map.style.width=''
  $('#canvasWrap').append(map)
})

// Export the same high-resolution raster shown on screen.
on('#save',()=>{
  toast(en.saving)
  map.toBlob(blob=>{
    toast('')
    if (!blob) return error(en.saveFailed)
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download=en.filename
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  },'image/png')
})
// Keep a full print surface outside all dialogs, independent of zoom.
function paper(size='a4') {
  const wide=map.width>=map.height
  const [w,h]=size==='a4'?[210,297]:[215.9,279.4]
  const maxHeight=(wide?w:h)-23
  $('#paper').textContent='@page{margin:10mm;size:'+size+' '+(wide?'landscape':'portrait')+'} @media print{#sheet{max-height:'+maxHeight+'mm}}'
}
window.addEventListener('beforeprint',()=>{
  const sheet=$('#sheet')
  sheet.width=map.width
  sheet.height=map.height
  sheet.getContext('2d').drawImage(map,0,0)
})
window.addEventListener('afterprint',()=>{$('#sheet').width=0})
on('#print',()=>show($('#printer')))
for (const size of ['a4','letter']) on('#'+size,()=>{
  $('#printer').close()
  paper(size)
  window.print()
})

let restored
try {restored=await draft()} catch {issue(en.storage)}
state=restored || examplePhoto(initialSeed)
const {editing,candidate}=state
delete state.editing
delete state.candidate
render(false)
if (candidate || editing) edit(candidate?.points||editing,candidate,true)
else if (history.state?.rice) history.replaceState(null,'')
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{})
