// Run in Actions after installing Playwright on the hosted runner.
import assert from 'node:assert/strict'
import {chromium,firefox,webkit} from 'playwright'
import {server} from '../tools/serve.mjs'

const endpoint='http://127.0.0.1:4401/'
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
    for(const width of [390,360,1440]) {
      await page.setViewportSize({width,height:850})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.click('#zoom')
      await page.click('#in')
      await page.click('#view .close')
      await page.waitForSelector('#mapDock canvas')
    }
    const labels=()=>page.locator('#fields input').evaluateAll(fields=>fields.map(f=>f.value))
    const name=()=>page.getAttribute('#map','aria-label')
    const initial=await name()
    await page.click('#names')
    const before=await labels()
    assert.ok(before.length>=3)
    await page.locator('#fields input').first().fill('Moon Isles')
    await page.locator('#fields input').nth(1).fill('My port')
    await page.click('#rename button')
    assert.match(await name(),/Moon Isles.*My port/)
    await page.reload()
    await ready()
    assert.match(await name(),/Moon Isles.*My port/)
    await page.click('#names')
    assert.deepEqual((await labels()).slice(2),before.slice(2))
    await page.click('#labels .close')

    // Use the rendered source photo as a file. Detect it twice to catch
    // changes caused by the clock, a previous map or a random seed.
    const pixels=await page.evaluate(()=>document.querySelector('#rice').toDataURL('image/png').split(',')[1])
    const file={name:'rice.png',mimeType:'image/png',buffer:Buffer.from(pixels,'base64')}
    await page.setInputFiles('#file',{name:'oops.txt',mimeType:'text/plain',buffer:Buffer.from('bad')})
    await page.waitForSelector('#error:not([hidden])')
    await page.setInputFiles('#file',file)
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
    await page.waitForFunction(v=>document.querySelector('#map').getAttribute('aria-label')===v,initial)

    const download=page.waitForEvent('download')
    await page.click('#save')
    const png=await download
    assert.equal(png.suggestedFilename(),'RiceWorld.png')
    assert.equal(await png.failure(),null)
    await page.evaluate(()=>{window.print=()=>{window.printed=true}})
    for (const size of ['a4','letter']) {
      await page.click('#print')
      await page.click('#'+size)
      assert.ok(await page.evaluate(()=>window.printed))
      assert.ok((await page.textContent('#paper')).includes(size))
    }
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.reload()
    await ready()
    assert.equal(await name(),initial)
    await page.click('#forget')
    await page.click('#confirm')
    assert.equal(await page.textContent('#origin'),'Generated example')
    assert.deepEqual(errors,[])
    console.log(engine.name(),'passed')
  } finally {await browser.close()}
}
try {
  for (const engine of [chromium,firefox,webkit]) await exercise(engine)
} finally { server.close() }
