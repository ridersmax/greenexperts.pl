/* Local-only visual and keyboard regression checks. Never contacts a CRM. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=process.env.SITE_SCREENSHOTS;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const target=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
  if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(target,(error,data)=>{
    if(error){res.writeHead(404).end();return;}
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(target)]||'application/octet-stream');
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const browser=await chromium.launch({channel:'msedge',headless:true});
  let checks=0;
  try{
    if(output)fs.mkdirSync(output,{recursive:true});
    for(const width of [390,1440])for(const locale of ['','en/','de/']){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      await context.route('https://**/*',route=>route.abort());
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      for(const file of ['index.html','blog.html','blog-pompa-ciepla-zima-2026.html','blog-magazyn-energii-backup-2026.html','blog-dotacje-magazyny-energii-2026.html','fotowoltaika.html']){
        await page.goto(base+locale+file);
        await page.locator('h1').waitFor();
        const quote=page.locator('.menu .btn-glass');
        assert.equal(await quote.count(),1,`${locale}${file}: quote must use the glass variant`);
        const glass=await quote.evaluate(el=>{const style=getComputedStyle(el);return {background:style.backgroundImage,blur:style.backdropFilter,radius:style.borderRadius};});
        assert.match(glass.background,/rgba\(120,\s*134,\s*76,\s*0\.28\)/,'archived glass tint');
        assert.match(glass.background,/rgba\(74,\s*84,\s*44,\s*0\.22\)/,'archived transparency');
        assert.match(glass.blur,/blur\(26px\)/,'archived glass blur');
        assert.equal(glass.radius,'999px');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${locale}${file} overflows at ${width}px`);
        await page.locator('.language-switcher-button').waitFor();
        await page.locator('.logo').first().focus();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.logo').first().evaluate(el=>el===document.activeElement),true,'Escape must not move focus into a closed language selector');
        if(width===390){
          const toggle=page.locator('.mobile-toggle');
          await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        }
        await page.locator('.language-switcher-button').click();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.language-switcher-button').getAttribute('aria-expanded'),'false');
        assert.equal(await page.locator('.language-switcher-button').evaluate(el=>el===document.activeElement),true);
        if(file==='fotowoltaika.html'){
          await page.locator('.zoom-button').first().click();
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('.lightbox').evaluate(el=>el.open),false);
          assert.equal(await page.locator('.zoom-button').first().evaluate(el=>el===document.activeElement),true);
        }
        if(output&&locale===''&&file!=='fotowoltaika.html'){
          await page.evaluate(()=>scrollTo(0,0));
          await page.screenshot({path:path.join(output,`${width}-${file.replace('.html','')}.png`)});
          if(file==='index.html')await page.locator('.nav').screenshot({path:path.join(output,`${width}-quote-navigation.png`)});
          if(file==='blog.html')await page.locator('.blog-grid').screenshot({path:path.join(output,`${width}-blog-cards.png`)});
          if(file==='blog-pompa-ciepla-zima-2026.html')await page.locator('.article-layout').screenshot({path:path.join(output,`${width}-article-content.png`)});
        }
        checks++;
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
    console.log(`PASS ${checks} desktop/mobile page checks: archived quote-button design, layout, menu, language selector, lightbox and JavaScript`);
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
