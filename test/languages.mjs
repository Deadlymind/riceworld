// Runs only against the packed files on the runner's loopback Caddy.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {languages,loadPack} from '../tools/packs.mjs'

const host='https://riceworld.deadlymind.com/'
const browser=await chromium.launch({args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']})
const sizes=[[320,568],[390,844],[1440,900]]
const trips=new Set(['ar','ja','ru','de','hi'])
const errors=[]

async function exercise(look,lang) {
  const modern=look==='new'
  const {words}=await loadPack(lang)
  const query='?look='+(modern?'new-kept':'classic')+'&lang='+lang
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,reducedMotion:'reduce',colorScheme:'light'})
  try {
    const p=await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if (/^https?:/.test(r.url()) && !r.url().startsWith(host)) errors.push(r.url())})
    await p.addInitScript(()=>{
      // A fake camera using the generated example, never a hardware camera.
      navigator.mediaDevices.getUserMedia=async()=>{
        const c=document.createElement('canvas')
        c.width=960;c.height=640
        const stream=c.captureStream(5)
        c.getContext('2d').drawImage(document.querySelector('#rice'),0,0)
        return stream
      }
    })
    const click=selector=>p.locator(selector).click()
    const wait=code=>p.waitForFunction(code=>document.body?.dataset.ready && document.documentElement.lang===code &&
      document.querySelector('[data-language]')?.value===code && !document.documentElement.hasAttribute('data-arriving') &&
      !!navigator.serviceWorker.controller,code)
    const change=async (code,selector='[data-language]')=>{
      await p.locator(selector).selectOption(code)
      await wait(code)
      assert.equal(new URL(p.url()).searchParams.get('lang'),code)
      assert.equal(await p.evaluate(()=>localStorage.getItem('loadout.language')),code)
    }
    const close=async (selector='dialog[open] .close')=>{
      await click(selector)
      await p.waitForFunction(()=>!document.querySelector('dialog[open]') && !history.state?.rice)
    }
    const picture=async name=>{
      const stats=await p.evaluate(async()=>{
        await document.fonts.ready
        const page=document.documentElement
        const dialog=document.querySelector('dialog[open]')
        if (dialog) dialog.scrollTop=0
        else window.scrollTo(0,0)
        const boxes=[...document.querySelectorAll('button,a,h1,h2,dialog[open],p,li,label,select#style')]
        return {overflow:page.scrollWidth-innerWidth,dir:page.dir,
          cut:boxes.filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+3 &&
          (el.matches('dialog') || ['hidden','clip'].includes(getComputedStyle(el).overflowX))).map(el=>el.id||el.textContent)}
      })
      const path='checks/'+look+'/'+lang+'-'+p.viewportSize().width+'-'+name+'.png'
      await p.screenshot({path,fullPage:true})
      assert(stats.overflow<=0,path+' overflow '+stats.overflow)
      assert.deepEqual(stats.cut,[],path+' clipped '+stats.cut)
      assert.equal(stats.dir,['ar','ur'].includes(lang)?'rtl':'ltr')
    }
    const response=await p.goto(host+query)
    const source=await response.text()
    assert.equal(response.status(),200)
    assert(source.includes('lang="'+lang+'"'))
    assert.equal((source.match(/hreflang=/g)||[]).length,21)
    assert(source.includes(lang==='en'?'/share.png':'/social/'+lang+'.jpg'))
    await wait(lang)
    assert.equal(await p.title(),words.page)
    assert.equal(await p.locator('meta[name=description]').getAttribute('content'),words.description)
    assert.equal(await p.locator('#preview img').getAttribute('alt'),words.riceAlt)
    assert.equal(await p.locator('[data-language] option').count(),20)
    assert.equal(await p.locator('html').getAttribute('data-look')==='new',modern)
    const canonical=new URL(await p.locator('[rel=canonical]').getAttribute('href'))
    assert.equal(canonical.searchParams.get('lang')||'en',lang)
    assert.equal(canonical.searchParams.get('look')||'classic',look)
    const dimensions=await p.evaluate(async()=>{
      const image=new Image()
      image.src=document.querySelector('meta[property="og:image"]').content
      await image.decode()
      return [image.width,image.height]
    })
    assert.deepEqual(dimensions,[1200,630])
    const forms=await p.evaluate(async()=>{
      const {count}=await import('/src/i18n.js')
      return [count(1),count(2),count(5)]
    })
    if (['ru','uk','pl'].includes(lang)) {
      const {forms:extra}=await loadPack(lang)
      assert.equal(forms[1],extra.marksOther.few.replace('{count}','2'))
    }

    for (const [width,height] of sizes) {
      await p.setViewportSize({width,height})
      await picture('start')
      for (const [opener,id] of [['#guide','help'],['#privacy','promise'],['#collection','shelf'],['#names','labels'],
        ['#zoom','view'],['#print','printer'],['#forget','clear'],['#camera','lens']]) {
        await click(opener)
        await p.waitForSelector('#'+id+'[open]')
        if (id==='shelf') await p.waitForSelector('#shelf:not([aria-busy])')
        if (id==='lens') await p.waitForSelector('#shoot:enabled')
        await picture(id)
        await close()
      }
      await click('#edit')
      await p.locator('#marks').press('Enter')
      await picture('editor')
      await close('#finish')
      await p.selectOption('#style','chart')
      await picture('result')
      await click('#restore')
      await click('#restore')
      await p.evaluate(async()=>await (await import('/src/storage.js')).draft().then(()=>true))
    }

    if (trips.has(lang)) {
      const rice=await p.evaluate(()=>document.querySelector('#rice').toDataURL().split(',')[1])
      await p.setInputFiles('#file',{name:'rice.png',mimeType:'image/png',buffer:Buffer.from(rice,'base64')})
      await p.waitForSelector('#editor[open]')
      await p.locator('#marks').press('Enter')
      const count=await p.textContent('#editStatus')
      await change('en','#editor select')
      assert(await p.isEnabled('#undo'))
      await change(lang,'#editor select')
      assert.equal(await p.textContent('#editStatus'),count)
      await close('#finish')
      const title=words.headline
      await click('#names')
      await p.locator('#fields input').first().fill(title)
      await p.locator('#fields input').nth(1).fill('البحر')
      await change('en','#labels select')
      assert.equal(await p.locator('#fields input').first().inputValue(),title)
      await change(lang,'#labels select')
      await close('#rename button')
      await p.selectOption('#style','winter')
      const labels=await p.evaluate(()=>{
        dispatchEvent(new Event('beforeprint'))
        const result=[...document.querySelectorAll('#sheet svg text')].map(n=>n.textContent)
        dispatchEvent(new Event('afterprint'))
        return result
      })
      for (const text of [title,'البحر',words.north]) assert(labels.includes(text),text)
      const save=async selector=>{
        const [download]=await Promise.all([p.waitForEvent('download'),click(selector)])
        return readFile(await download.path())
      }
      const png=await save('#save')
      const size=await p.evaluate(()=>{const c=document.querySelector('#map');return [c.width,c.height]})
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size)
      await click('#collection')
      await p.waitForSelector('#shelf:not([aria-busy])')
      await click('#keep')
      await p.waitForSelector('#maps small')
      await picture('saved')
      const file=await save('#pack')
      const start=file.indexOf(10)
      const header=JSON.parse(file.subarray(0,start).toString())
      assert.equal(header.title,title)
      assert.equal(header.names[0],'البحر')
      assert.equal(header.style,'winter')
      assert.equal(file.length-start-1,header.width*header.height*4)
      await close()
      await click('#again')
      await click('#collection')
      await p.setInputFiles('#project',{name:'saved.riceworld',mimeType:'application/octet-stream',buffer:file})
      await p.waitForFunction(async title=>{
        const m=await import('/src/storage.js')
        return !document.querySelector('dialog[open]') && (await m.draft())?.title===title
      },title)
      await ctx.setOffline(true)
      await change('en')
      await change(lang)
      await p.reload()
      await wait(lang)
      assert((await p.getAttribute('#map','aria-label')).includes(title))
      assert.equal(await p.inputValue('#style'),'winter')
      await ctx.setOffline(false)
    }
    const missing=await p.goto(host+'missing'+query)
    assert.equal(missing.status(),404)
    assert.equal(await p.title(),words.missingTitle)
    assert.equal(await p.textContent('.missing a'),words.goHome)
    console.log(look,lang,'three widths, dialogs, result, preview and 404 passed')
  } finally {await ctx.close()}
}
async function startup() {
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,locale:'ja-JP',serviceWorkers:'block'})
  try {
    const p=await ctx.newPage()
    await p.addInitScript(()=>Object.defineProperty(navigator,'languages',{value:['xx','ja-JP']}))
    const tables=[]
    p.on('request',r=>{if (r.url().includes('/locales/')) tables.push(new URL(r.url()).pathname)})
    const check=async (path,lang)=>{
      await p.goto(host+path)
      await p.waitForSelector('body[data-ready]')
      assert.equal(await p.locator('html').getAttribute('lang'),lang)
      assert.equal(await p.title(),(await loadPack(lang)).words.page)
    }
    await check('','ja')
    assert.deepEqual(tables,['/locales/ja.json'])
    await p.evaluate(()=>localStorage.setItem('loadout.language','hi'))
    await check('','hi')
    await check('?lang=ur','ur')
    // Even a stalled request that ignores AbortSignal cannot block the editor.
    await p.addInitScript(()=>{
      const original=fetch
      window.fetch=(...args)=>String(args[0]).includes('/locales/')?new Promise(()=>{}):original(...args)
    })
    await check('?lang=de','en')
    assert(await p.isVisible('#choose'))
  } finally {await ctx.close()}
}
try {
  await startup()
  for (const look of ['classic','new']) for (const lang of languages) await exercise(look,lang)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
