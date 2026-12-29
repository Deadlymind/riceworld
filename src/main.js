import { en } from './en.js'
import { atlas } from './atlas.js'
import { examplePhoto, openPhoto, capture, photo, toggle } from './photos.js'
import { draft } from './storage.js'
import { draw } from './draw.js'

document.title=en.page
document.body.innerHTML=en.template
const $=selector=>document.querySelector(selector)
const on=(selector,fn)=>$(selector).addEventListener('click',fn)
const map=$('#map'), editor=$('#editor'), marks=$('#marks')
const initialSeed=84
let state, world, working, history=[], cursor, ready=false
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
function store(value=state) {
  draft(value).catch(()=>error(en.storage))
}
function render(save=true) {
  photo($('#rice'),state,false)
  $('#origin').textContent=state.example?en.sample:en.yours
  $('#again span').textContent=state.example?en.scatter:en.replace
  $('#again').hidden=!state.example
  world=atlas(state)
  draw(map,world)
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
    state=await openPhoto(file)
    render()
    if (!state.points.length) edit()
  } catch (e) {error(e.message)}
  finally {
    busy=false
    toast('')
    $('#camera').disabled=$('#choose').disabled=false
  }
}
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
  lens.showModal()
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
    state=capture(video,video.videoWidth,video.videoHeight)
    render()
  } catch (e) {error(e.message)}
  lens.close()
  if (!state.points.length) edit()
})
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && lens.open) lens.close()
})
on('#again',()=>{
  error()
  state=examplePhoto(state.example+1)
  render()
})
on('#forget',()=>$('#clear').showModal())
on('#confirm',()=>{
  $('#clear').close()
  error()
  state=examplePhoto(initialSeed)
  store(null)
  render(false)
  toast(en.cleared)
})

// Mark editor. Restore unfinished edits after a reload, including the
// previous map so closing the dialog can still discard the changes.
function updateMarks(save=true) {
  photo(marks,working,cursor)
  $('#undo').disabled=!history.length
  $('#finish').disabled=!working.points.length
  $('#editStatus').textContent=working.points.length?en.count(working.points.length):en.add
  if (save) store({...state,editing:working.points})
}
function edit(points=state.points) {
  history=[]
  cursor=null
  working={...state,points}
  $('#enlarge').setAttribute('aria-pressed','false')
  $('#workspace').classList.remove('large')
  updateMarks()
  editor.showModal()
}
on('#edit',()=>edit())
on('#preview',()=>edit())
editor.addEventListener('close',()=>store())
function change(points) {
  if (history.length>=100) history.shift()
  history.push(working.points)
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
  working.points=history.pop()
  updateMarks()
})
on('#reset',()=>change(working.original))
on('#enlarge',e=>{
  const large=$('#workspace').classList.toggle('large')
  e.currentTarget.setAttribute('aria-pressed',String(large))
})
on('#finish',()=>{
  state=working
  editor.close()
  error()
  render()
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
  $('#labels').showModal()
  const focus=fields.querySelectorAll('input')[focusIndex]
  focus.focus()
  focus.select()
}
on('#names',()=>rename())
$('#rename').onsubmit=e=>{
  e.preventDefault()
  const [title,...names]=Array.from(document.querySelectorAll('#fields input'),input=>input.value.trim())
  state={...state,title,names}
  $('#labels').close()
  render()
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
  view.showModal()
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
on('#print',()=>$('#printer').showModal())
for (const size of ['a4','letter']) on('#'+size,()=>{
  $('#printer').close()
  const style=$('#paper')
  const wide=map.width>=map.height
  const [w,h]=size==='a4'?[210,297]:[215.9,279.4]
  const maxHeight=(wide?w:h)-23
  style.textContent='@page{margin:10mm;size:'+size+' '+(wide?'landscape':'portrait')+'} @media print{#map{max-height:'+maxHeight+'mm}}'
  window.print()
})

let restored
try {restored=await draft()} catch {error(en.storage)}
state=restored || examplePhoto(initialSeed)
const editing=state.editing
delete state.editing
render(false)
if (editing) edit(editing)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{})

