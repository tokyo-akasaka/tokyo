const {chromium}=require(process.env.TOKYO_PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const base=process.env.TOKYO_PREVIEW_URL||'http://127.0.0.1:8021';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const touch of [false,true]){
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:touch,isMobile:touch});
   const page=await context.newPage();
   await page.route(`${base}/__embed-test__**`,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe title="TOKYO" src="${base}/${new URL(route.request().url()).searchParams.get('page')}" style="width:100%;height:800px;border:0"></iframe>`}));
   for(const path of ['index.html','menu.html?mode=carta','index_tokyo.html']){
    await page.goto(`${base}/${path}`);
    assert.equal(await page.locator('html').getAttribute('data-embedded'),'false');
    assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).touchAction),'auto');
    await page.goto(`${base}/__embed-test__?page=${encodeURIComponent(path)}`);
    const frame=page.frameLocator('iframe');
    await frame.locator('html[data-embedded=true]').waitFor({state:'attached',timeout:10000});
    assert.equal(await frame.locator('html').evaluate(e=>getComputedStyle(e).touchAction),touch?'pan-x pan-y':'auto');
    assert.equal(await frame.locator('body').evaluate(e=>getComputedStyle(e).touchAction),touch?'pan-x pan-y':'auto');
    if(touch&&path.startsWith('menu')){
     await frame.locator('#menu[aria-busy=false]').waitFor();
     assert.equal(await frame.locator('.description').first().evaluate(e=>getComputedStyle(e).fontSize),'16px');
    }
   }
   await context.close();
  }
  console.log('OK: web directa conserva gestos; marco limita zoom solo con puntero táctil; descripción 16px. Falta validación física en Google Sites.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
