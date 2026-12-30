// Runs inside a fresh ?lang=zz test page in each engine.
export async function inspect() {
  const $=s=>document.querySelector(s)
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const until=async test=>{
    for(let i=0;i<120;i++){if(test()) return;await sleep(40)}
    throw Error(String(test))
  }
  const unmarked=new Set(),states=[]
  function check(s) {
    const text=s?.trim()
    if (text && !(text.startsWith('⟦') && text.endsWith('⟧'))) unmarked.add(text)
  }
  const scan=state=>{
    states.push(state)
    check(document.title)
    for(const meta of document.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:image:alt"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"],meta[name="twitter:image:alt"]')) check(meta.content)
    for(const e of document.body.querySelectorAll('*')) {
      if (e.matches('script,style')) continue
      for(const node of e.childNodes) if (node.nodeType===3) check(node.textContent)
      for(const attr of ['aria-label','title','placeholder','alt']) check(e.getAttribute(attr))
      if(e.matches('#fields input'))check(e.value)
    }
  }
  if (document.querySelector('main.missing')) {
    scan('missing')
    return {states,unmarked:[...unmarked]}
  }
  const click=async selector=>{$(selector).click();await sleep(70)}
  scan('home')
  window.dispatchEvent(new Event('beforeprint'))
  scan('sheet')
  window.dispatchEvent(new Event('afterprint'))
  for(const [opener,id] of [['guide','help'],['privacy','promise'],['print','printer'],['names','labels'],['zoom','view'],['edit','editor'],['forget','clear']]) {
    await click('#'+opener)
    if (!$('#'+id).open) throw Error(opener)
    if (id==='view') await click('#in')
    if (id==='editor') {
      await click('#enlarge')
      await click('#reset')
      await click('#undo')
    }
    if (id==='labels') {
      const input=$('#fields input'),name=input.value
      input.value=' '
      input.checkValidity()
      check(input.validationMessage)
      input.value=name
      input.dispatchEvent(new Event('input'))
    }
    scan(id)
    await click('#'+id+' .close')
  }
  if (navigator.mediaDevices) {
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw Error('Denied')}})
    await click('#camera')
    await until(()=>!$('#error').hidden)
    scan('denied')
  }
  await click('#collection')
  await until(()=>!$('#shelf').hasAttribute('aria-busy'))
  scan('emptyShelf')
  await click('#keep')
  await until(()=>$('#maps button.flat'))
  scan('saved')
  await click('#maps button.flat')
  await until(()=>!$('#recover').hidden)
  scan('removed')
  await click('#recover')
  await until(()=>$('#recover').hidden)
  scan('recovered')
  await click('#shelf .close')
  function drop(file) {
    const t=new DataTransfer()
    t.items.add(file)
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:t}))
  }
  for (const [name,size] of [['bad.txt',5],['bad.riceworld',4],['big.png',26*1024*1024]]) {
    $('#error').hidden=true
    drop(new File([new Uint8Array(size)],name))
    await until(()=>!$('#error').hidden)
    scan(name)
  }
  const image=async canvas=>new File([await new Promise(resolve=>canvas.toBlob(resolve))],'rice.png',{type:'image/png'})
  drop(await image(document.createElement('canvas')))
  await until(()=>$('#editor').open)
  scan('blank')
  $('#marks').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))
  scan('oneMark')
  await click('#editor .close')
  drop(await image($('#rice')))
  await until(()=>$('#editor').open)
  scan('review')
  await click('#finish')
  scan('accepted')
  await click('#forget')
  await click('#confirm')
  await until(()=>!$('#clear').open)
  scan('cleared')
  const status=$('#status')
  if (getComputedStyle(status).pointerEvents!=='none') throw Error('Notice can block footer taps')
  await click('#restore')
  if (!status.hidden || status.textContent) throw Error('Clear notice survived undo')
  scan('restore')
  return {states,unmarked:[...unmarked]}
}
