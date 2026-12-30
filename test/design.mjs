import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';

const home='https://riceworld.deadlymind.com/';
const other='https://another-app.deadlymind.com/';
for(const engine of [chromium,firefox,webkit]){
  // The short-lived Caddy container issues a local certificate on the runner.
  const browser=await engine.launch(engine===chromium?{args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']}:{});
  try {
    for(const [width,height] of [[390,844],[1440,900]]) {
      const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:width===390});
      try {
        const page=await ctx.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('requestfailed',r=>console.log(engine.name(),r.url(),r.failure()?.errorText));
        page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250));});
        await page.addInitScript(()=>{
          const original=navigator.serviceWorker.register.bind(navigator.serviceWorker);
          navigator.serviceWorker.register=(...args)=>original(...args).catch(error=>{console.error(String(error));throw error;});
        });
        page.on('request',r=>{if(r.url().startsWith('https:')&&![home,other].some(s=>r.url().startsWith(s)))errors.push(r.url());});
        page.setDefaultTimeout(18000);
        async function ready(mode){
          await page.waitForFunction(mode=>(document.documentElement.dataset.look||'classic')===mode && document.body?.dataset.ready && !!navigator.serviceWorker.controller,mode);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          if(mode==='new')assert.equal(await page.locator('.emblem').count(),1);
        }
        await page.goto(home);
        await ready('classic');
        const rename=async title=>{
          await page.click('#names');
          await page.locator('#fields input').first().fill(title);
          await page.click('#rename button');
          await page.waitForFunction(async t=>(await (await import('/src/storage.js')).draft())?.title===t,title);
        };
        const name=()=>page.getAttribute('#map','aria-label');
        const saveCopy=async()=>{
          await page.click('#collection');
          await page.waitForSelector('#shelf:not([aria-busy])');
          await page.click('#keep');
          await page.waitForSelector('#shelf:not([aria-busy])');
          await page.click('#shelf .close');
        };
        await rename('Bay of rice');
        await saveCopy();
        let expected=await name();
        const check=async()=>{
          assert.equal(await name(),expected);
          assert.equal(new URL(page.url()).searchParams.has('look'),false);
        };
        const switchTo=async mode=>{
          await page.locator('[data-switch]').click();
          await ready(mode);
          await check();
        };
        await switchTo('new');
        const chosen=(await ctx.cookies(other)).find(c=>c.name==='loadout-look');
        assert.equal(chosen.value,'new');
        assert(chosen.expires>Date.now()/1000+360*86400);
        assert.equal((await page.request.get(other)).status(),200);
        assert.match(await (await page.request.get(other)).text(),/data-look="new"/);
        const theme=()=>page.locator('html').getAttribute('data-theme');
        const before=await theme();
        await page.locator('[data-theme-toggle]').click();
        assert.notEqual(await theme(),before);
        await page.click('#collection');
        await page.waitForSelector('#maps button:first-child');
        assert.match(await page.textContent('#maps'),/Bay of rice/);
        await page.click('#shelf .close');
        await page.selectOption('#style','winter');
        await rename('Windward Islands');
        expected=await name();
        const file=page.waitForEvent('download');
        await page.click('#save');
        assert.equal((await file).suggestedFilename(),'RiceWorld.png');
        const marks=await page.evaluate(()=>{
          dispatchEvent(new Event('beforeprint'));
          const count=document.querySelectorAll('#sheet svg path').length;
          const labels=Array.from(document.querySelectorAll('#sheet svg text'),n=>n.textContent);
          dispatchEvent(new Event('afterprint'));
          return {count,labels};
        });
        assert(marks.count>100 && marks.labels.includes('Windward Islands'));
        const last=()=>page.waitForFunction(async()=>await (await caches.match('/__last-view'))?.text()==='new');
        await last();
        const cachedDesigns=await page.evaluate(async()=>{
          const pages=await Promise.all(['/','/?look=new'].map(async path=>(await window.caches.match(path)).text()));
          return pages.map(page=>page.includes('data-look="new"'));
        });
        assert.deepEqual(cachedDesigns,[false,true]);
        await ctx.setOffline(true);
        await page.reload();await ready('new');await check();
        assert.notEqual(await theme(),before);
        assert.equal(await page.inputValue('#style'),'winter');
        await switchTo('classic');
        assert.equal(await page.inputValue('#style'),'winter');
        await switchTo('new');
        await ctx.setOffline(false);
        await switchTo('classic');
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        await page.goto(home+'?look=new');await ready('new');await check();
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        const missing=await page.goto(home+'missing?look=new');
        assert.equal(missing.status(),404);
        assert.equal(await page.locator('html').getAttribute('data-look'),'new');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'shared draft, shelf, relief, print, cookie, offline switch and 404 passed');
      } catch (error) {
        console.log(engine.name(),width,await ctx.pages()[0]?.evaluate(async()=>({
          url:location.href,body:document.body.innerText.slice(0,260),cookie:document.cookie,
          sw:(await navigator.serviceWorker.getRegistrations()).map(r=>r.active?.state||r.installing?.state),keys:await caches.keys()
        })).catch(()=>null));
        throw error;
      } finally {await ctx.close();}
    }
  } finally {await browser.close();}
}
