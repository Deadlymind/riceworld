import {copy,t,savedDate} from './i18n.js'
import {encode,decode} from './map-file.js'
import {listMaps,getMap,saveMap,deleteMap} from './storage.js'

export function download(blob,filename) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

export function collection({$,on,show,error,replace,map,current}) {
  const shelf=$('#shelf'),removed=[]
  function shelfIssue(text='') {
    $('#fileIssue').textContent=text
    $('#fileIssue').hidden=!text
  }
  async function shelfAction(action) {
    if (shelf.hasAttribute('aria-busy')) return
    shelf.setAttribute('aria-busy','true')
    shelfIssue()
    $('#shelfStatus').textContent=''
    try {
      const result=await action()
      if (!shelf.open) return
      const cards=await listMaps()
      $('#maps').replaceChildren(...cards.sort((a,b)=>b.time-a.time).map(cardRow))
      $('#recover').hidden=!removed.length
      $('#shelfStatus').textContent=result||(!cards.length?copy.noMaps:'')
    } catch {shelfIssue(copy.unavailable)}
    finally {shelf.removeAttribute('aria-busy')}
  }
  function cardRow(card) {
    const row=document.createElement('div'),img=document.createElement('img')
    const open=document.createElement('button'),remove=document.createElement('button')
    const info=document.createElement('span'),date=document.createElement('small')
    const {name,time,thumbnail,id}=card
    img.alt=''
    img.src=thumbnail
    info.dir='auto'
    info.textContent=name
    date.dir=document.documentElement.dir
    date.dataset.time=time
    date.textContent=savedDate(time)
    info.append(date)
    open.append(img,info)
    open.setAttribute('aria-label',t('openMap',{name}))
    remove.setAttribute('aria-label',t('removeMap',{name}))
    open.onclick=()=>shelfAction(async()=>{
      const value=await getMap(id)
      if (!value) throw Error()
      if (shelf.open) {shelf.close();error();replace(value)}
    })
    remove.className='flat'
    remove.textContent=copy.remove
    remove.onclick=()=>shelfAction(async()=>{
      const value=await deleteMap(id)
      if (!value) throw Error()
      removed.push({card,map:value})
      return copy.removed
    }).then(()=>$('#recover').focus())
    row.append(open,remove)
    return row
  }
  window.addEventListener('loadout-language',()=>{
    for (const date of document.querySelectorAll('#maps small')) {
      const open=date.closest('button'),remove=open.nextElementSibling
      const name=date.parentElement.firstChild.textContent
      date.dir=document.documentElement.dir
      date.textContent=savedDate(Number(date.dataset.time))
      open.ariaLabel=t('openMap',{name})
      remove.ariaLabel=t('removeMap',{name})
      remove.textContent=copy.remove
    }
  })
  on('#collection',()=>{
    show(shelf)
    shelfAction(()=>{})
  })
  on('#keep',()=>shelfAction(async()=>{
    const c=document.createElement('canvas')
    c.width=144
    c.height=Math.round(144*map.height/map.width)
    c.getContext('2d').drawImage(map,0,0,c.width,c.height)
    const {state,world}=current()
    const card={name:world.title,id:crypto.randomUUID(),thumbnail:c.toDataURL('image/webp',.8),time:Date.now()}
    await saveMap({card,map:state})
    return copy.saved
  }))
  on('#recover',()=>shelfAction(async()=>{
    if (!removed.length) return
    await saveMap(removed.at(-1))
    removed.pop()
    return copy.recovered
  }).then(()=>$('#keep').focus()))
  on('#pack',()=>download(encode(current().state),copy.brand+'.riceworld'))
  on('#unpack',()=>$('#project').click())
  $('#project').onchange=e=>{
    openFile(e.target.files[0])
    e.target.value=''
  }
  let loading=false
  async function openFile(file) {
    if (!file || loading) return
    loading=true
    const fromShelf=shelf.open
    error()
    shelfIssue()
    try {
      const next=await decode(file)
      if (fromShelf && !shelf.open) return
      shelf.close()
      replace(next)
    } catch {
      if (shelf.open) shelfIssue(copy.badMap)
      else error(copy.badMap)
    } finally {loading=false}
  }
  return openFile
}
