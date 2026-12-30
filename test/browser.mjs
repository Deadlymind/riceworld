// Run in Actions after installing Playwright on the hosted runner.
import assert from 'node:assert/strict'
import {chromium,firefox,webkit} from 'playwright'
import {readFile} from 'node:fs/promises'
import {inspect} from './pseudo.mjs'
import {serve} from '../tools/serve.mjs'
const server=serve()

const endpoint='http://127.0.0.1:4401/'
async function deniedStorage(browser,look) {
  const page=await browser.newPage({viewport:{width:390,height:660}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.rejections=[]
    for (const type of ['unhandledrejection','rejectionhandled']) {
      addEventListener(type,e=>window.rejections.push([type,String(e.reason)]))
    }
    IDBFactory.prototype.open=()=>{throw new DOMException('No IndexedDB','SecurityError')}
  })
  await page.goto(endpoint+'?look='+look+'&lang=en')
  await page.waitForSelector('body[data-ready]')
  assert.match(await page.innerText('#issue'),/Could not save a draft/)
  await page.click('#edit')
  await page.locator('#marks').press('Enter')
  assert(await page.isEnabled('#undo'))
  assert.match(await page.innerText('#editIssue'),/Could not save a draft/)
  assert.deepEqual(await page.evaluate(()=>window.rejections),[])
  assert.deepEqual(errors,[])
  await page.close()
}

async function exercise(engine) {
  const browser=await engine.launch()
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{if (m.type()==='error') errors.push(m.text())})
    const ready=()=>page.waitForSelector('body[data-ready="true"]')
    await page.goto(endpoint)
    await ready()
    for(const [width,height] of [[320,568],[390,660],[390,844],[360,740],[844,390],[1024,768],[1440,900]]) {
      await page.setViewportSize({width,height})
      if (width===844) assert.ok(await page.evaluate(()=>document.querySelector('#map').getBoundingClientRect().bottom<=innerHeight))
      const small=await page.evaluate(()=>Array.from(document.querySelectorAll('a:not(.skip),button,input')).filter(el=>el.offsetWidth && (el.offsetWidth<44 || el.offsetHeight<44)).map(el=>el.id||el.textContent))
      assert.deepEqual(small,[])
      if (width<400) {
        await page.evaluate(()=>{document.documentElement.style.fontSize='200%'})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.evaluate(()=>{document.documentElement.style.fontSize=''})
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.click('#zoom')
      await page.click('#in')
      await page.click('#view .close')
      await page.waitForSelector('#mapDock canvas')
    }
    // Another instance must not overwrite a more recent draft.
    const stale=await context.newPage()
    await stale.goto(endpoint)
    await stale.waitForSelector('body[data-ready]')
    const labels=()=>page.locator('#fields input').evaluateAll(fields=>fields.map(f=>f.value))
    const name=()=>page.getAttribute('#map','aria-label')
    const initial=await name()
    await page.click('#names')
    assert.match(await page.textContent('#labels'),/32.*18/)
    assert.ok(await page.locator('#fields input').first().evaluate(el=>el.offsetHeight>=44))
    const before=await labels()
    assert.ok(before.length>=3)
    await page.locator('#fields input').first().fill('Moon Isles')
    await page.locator('#fields input').nth(1).fill('My port')
    await page.click('#rename button')
    assert.match(await name(),/Moon Isles.*My port/)
    await page.waitForFunction(async()=>(await (await import('/src/storage.js')).draft())?.title==='Moon Isles')
    await stale.click('#edit')
    await stale.locator('#marks').press('Enter')
    await stale.waitForSelector('#editIssue:not([hidden])')
    await stale.close()
    await page.reload()
    await ready()
    assert.match(await name(),/Moon Isles.*My port/)
    await page.click('#names')
    assert.deepEqual((await labels()).slice(2),before.slice(2))
    await page.click('#labels .close')

    // Use the rendered source photo as a file. Detect it twice to catch
    // changes caused by the clock, a previous map or a random seed.
    await page.click('#edit')
    await page.evaluate(()=>history.back())
    await page.waitForSelector('#editor',{state:'hidden'})
    assert.equal(page.url(),endpoint)
    await page.evaluate(()=>{
      const data=new DataTransfer()
      data.items.add(new File(['bad'],'oops.txt'))
      window.dispatchEvent(new DragEvent('drop',{dataTransfer:data,cancelable:true}))
    })
    await page.waitForSelector('#error:not([hidden])')
    const blank=await page.evaluate(()=>{
      const c=document.createElement('canvas')
      c.width=640; c.height=480
      c.getContext('2d').fillRect(0,0,640,480)
      return c.toDataURL().split(',')[1]
    })
    await page.setInputFiles('#file',{name:'empty.png',mimeType:'image/png',buffer:Buffer.from(blank,'base64')})
    await page.waitForSelector('#editor[open]')
    assert.ok(await page.isDisabled('#finish'))
    await page.waitForFunction(async()=>(await (await import('/src/storage.js')).draft())?.candidate?.width===640)
    await page.reload()
    await ready()
    await page.click('#editor .close')
    assert.match(await name(),/Moon Isles.*My port/)
    await page.click('#again')
    await page.click('#again')
    await page.click('#restore')
    await page.click('#restore')
    assert.match(await name(),/Moon Isles.*My port/)
    await page.evaluate(()=>{IDBObjectStore.prototype.delete=()=>{throw Error('blocked')}})
    await page.click('#forget')
    await page.click('#confirm')
    await page.waitForSelector('#issue:not([hidden])')
    assert.match(await name(),/Moon Isles.*My port/)
    await page.reload()
    await ready()
    assert.match(await name(),/Moon Isles.*My port/)
    for(const [launcher,dialog] of [['guide','help'],['privacy','promise']]){
      await page.click('#'+launcher)
      await page.waitForSelector('#'+dialog+'[open]')
      await page.keyboard.press('Escape')
    }
    const originalTitle=await name(), samples=new Set()
    const styled=()=>page.evaluate(()=>document.getElementById('map').getContext('2d').getImageData(300,300,3,3).data.join(','))
    samples.add(await styled())
    for(const choice of ['parchment','chart','winter']){
      await page.selectOption('#style',choice)
      samples.add(await styled())
      assert.equal(await name(),originalTitle)
      if(choice!=='chart'){
        await page.click('#collection')
        await page.waitForSelector('#shelf:not([aria-busy])')
        await page.click('#keep')
        await page.waitForSelector('#shelf:not([aria-busy])')
        await page.click('#shelf .close')
      }
    }
    assert.equal(samples.size,4)
    await page.reload()
    await ready()
    assert.equal(await page.inputValue('#style'),'winter')
    await page.click('#collection')
    await page.waitForSelector('#maps>div:nth-child(2)')
    await page.click('#maps .flat')
    await page.waitForSelector('#maps>div:nth-child(2)',{state:'detached'})
    await page.click('#recover')
    await page.waitForSelector('#maps>div:nth-child(2)')
    const project=page.waitForEvent('download')
    await page.click('#pack')
    const saved=await project
    const bytes=await readFile(await saved.path())
    assert.ok(bytes.length>960*640*4)
    await page.click('#maps>div:last-child button:first-child')
    await page.waitForSelector('#shelf',{state:'hidden'})
    assert.equal(await page.inputValue('#style'),'parchment')
    await page.click('#collection')
    const send=buffer=>page.setInputFiles('#project',{name:'map.riceworld',mimeType:'application/octet-stream',buffer})
    await send(bytes.subarray(0,-1))
    await page.waitForSelector('#fileIssue:not([hidden])')
    assert.equal(await page.inputValue('#style'),'parchment')
    await send(bytes)
    await page.waitForSelector('#shelf',{state:'hidden'})
    assert.equal(await page.inputValue('#style'),'winter')
    assert.equal(await name(),originalTitle)
    await page.selectOption('#style','atlas')
    const pixels=await page.evaluate(()=>document.querySelector('#rice').toDataURL('image/png').split(',')[1])
    const file={name:'rice.png',mimeType:'image/png',buffer:Buffer.from(pixels,'base64')}
    await page.setInputFiles('#file',{name:'oops.txt',mimeType:'text/plain',buffer:Buffer.from('bad')})
    await page.waitForSelector('#error:not([hidden])')
    await page.setInputFiles('#file',file)
    await page.waitForSelector('#review:not([hidden])')
    await page.click('#finish')
    await page.locator('#origin').filter({hasText:'Your photo'}).waitFor()
    assert.equal(await name(),initial)
    await page.click('#edit')
    const count=()=>page.textContent('#editStatus')
    const n=await count()
    await page.locator('#marks').click({position:{x:18,y:18}})
    assert.notEqual(await count(),n)
    await page.click('#undo')
    assert.equal(await count(),n)
    await page.focus('#marks')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    const modified=await count()
    assert.notEqual(modified,n)
    await page.waitForFunction(async()=>{
      const {draft}=await import('/src/storage.js')
      return (await draft())?.editing?.length===parseInt(document.querySelector('#editStatus').textContent)
    })
    await page.reload()
    await ready()
    await page.waitForSelector('#editor[open]')
    assert.equal(await count(),modified)
    await page.click('#finish')
    const editedName=await name()
    assert.notEqual(editedName,initial)
    await page.setInputFiles('#file',file)
    await page.waitForSelector('#review:not([hidden])')
    await page.click('#finish')
    await page.waitForFunction(v=>document.querySelector('#map').getAttribute('aria-label')===v,initial)

    await page.click('#zoom')
    await page.click('#in')
    if (engine===chromium) {
      const pdf=await page.pdf({preferCSSPageSize:true})
      assert.ok(pdf.length>50000)
      assert.equal((pdf.toString('latin1').match(/\/Type \/Page\b/g)||[]).length,1)
    }
    await page.click('#view .close')
    const download=page.waitForEvent('download')
    await page.click('#save')
    const png=await download
    assert.equal(png.suggestedFilename(),'RiceWorld.png')
    assert.equal(await png.failure(),null)
    await page.evaluate(()=>{window.print=()=>{window.printed=true}})
    for (const [size,dimensions] of Object.entries({a4:[297,210],letter:[279.4,215.9],a3:[420,297],a2:[594,420]})) {
      await page.click('#print')
      await page.click('#'+size)
      assert.ok(await page.evaluate(()=>window.printed))
      assert.ok((await page.textContent('#paper')).includes(dimensions.join('mm ')+'mm'))
      if (engine===chromium && ['a2','a3'].includes(size)) {
        const pdf=(await page.pdf({preferCSSPageSize:true})).toString('latin1')
        assert.equal((pdf.match(/\/Type \/Page\b/g)||[]).length,1)
        const box=pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/)
        dimensions.forEach((mm,i)=>assert.ok(Math.abs(Number(box[i+1])*25.4/72-mm)<.5))
      }
    }
    const vectors=await page.evaluate(()=>{
      window.dispatchEvent(new Event('beforeprint'))
      const svg=document.querySelector('#sheet svg')
      const count=[svg.querySelectorAll('path').length,svg.querySelectorAll('text').length]
      window.dispatchEvent(new Event('afterprint'))
      return count
    })
    assert.ok(vectors[0]>100 && vectors[1]>=3)

    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.reload()
    await ready()
    assert.equal(await name(),initial)
    await page.click('#forget')
    await page.click('#confirm')
    await page.locator('#origin').filter({hasText:'Generated example'}).waitFor()
    await page.click('#restore')
    assert.equal(await page.textContent('#origin'),'Your photo')
    assert(await page.isHidden('#status'))
    await page.click('#privacy')
    assert(await page.isVisible('#promise'))
    await page.keyboard.press('Escape')
    for (const look of ['classic','new']) await deniedStorage(browser,look)
    const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:660}})
    const still=await plain.newPage()
    await still.goto(endpoint)
    await still.waitForSelector('#canvasWrap img.still')
    await still.waitForSelector('#choose')
    await plain.close()
    const marked=await browser.newPage({viewport:{width:390,height:660},reducedMotion:'reduce'})
    await marked.addInitScript(()=>{
      const write=CanvasRenderingContext2D.prototype.fillText
      window.labels=new Set()
      CanvasRenderingContext2D.prototype.fillText=function(...args){
        window.labels.add(args[0])
        return write.apply(this,args)
      }
    })
    await marked.goto(endpoint+'?lang=zz')
    await marked.waitForSelector('body[data-ready]')
    const result=await marked.evaluate(inspect)
    assert.deepEqual(result.unmarked,[])
    assert.ok(result.states.length>=22)
    const labelsOnCanvas=await marked.evaluate(()=>[...window.labels])
    assert.ok(labelsOnCanvas.length>=8 && labelsOnCanvas.every(v=>v.startsWith('⟦')&&v.endsWith('⟧')))
    await marked.goto(endpoint+'unknown?lang=zz')
    await marked.waitForFunction(()=>document.title.startsWith('⟦'))
    assert.deepEqual(await marked.evaluate(inspect),{states:['missing'],unmarked:[]})
    await marked.close()
    if (engine===chromium) {
      const relief=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
      await relief.goto(endpoint+'?look=new&lang=zz')
      await relief.waitForSelector('body[data-ready]')
      const tested=await relief.evaluate(inspect)
      assert.deepEqual(tested.unmarked,[])
      await relief.close()
    }
    assert.deepEqual(errors,[])
    console.log(engine.name(),'passed')
  } finally {await browser.close()}
}
try {
  for (const engine of [chromium,firefox,webkit]) await exercise(engine)
} finally { server.close() }
