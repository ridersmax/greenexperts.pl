const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const files=['','en','de'].flatMap(dir=>fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.html')).map(f=>dir?`${dir}/${f}`:f));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const site='https://greenexperts.pl/';
const canonical=f=>site+(f.endsWith('index.html')?f.slice(0,-10):f);
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(m=>[m[1],m[2]]));
const schema=html=>[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));

for(const file of files){
  test(`${file}: local links, assets and fragment targets exist`,()=>{
    const html=read(file);
    for(const tag of html.match(/<(?:a|link|script|img)\b[^>]*>/g)||[]){
      const a=attrs(tag), raw=a.href||a.src;
      if(!raw||/^(?:tel:|mailto:|data:|javascript:)/i.test(raw))continue;
      const url=new URL(raw,new URL(file,site));
      if(url.origin!==new URL(site).origin)continue;
      const target=decodeURIComponent(url.pathname.slice(1))||'index.html';
      const filename=target.endsWith('/')?`${target}index.html`:target;
      assert.ok(fs.existsSync(path.join(root,filename)),`${raw} → missing ${filename}`);
      if(url.hash&&filename.endsWith('.html')){
        const ids=[...read(filename).matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
        assert.ok(ids.includes(decodeURIComponent(url.hash.slice(1))),`${raw} → missing fragment`);
      }
    }
  });
  test(`${file}: language, canonical, hreflang, schema and scripts are valid`,()=>{
    const html=read(file);
    const language=file.includes('/')?file.split('/')[0]:'pl';
    assert.match(html,new RegExp(`<html lang="${language}"`));
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,'duplicate IDs');
    const links=(html.match(/<link\b[^>]*>/g)||[]).map(attrs);
    assert.equal(links.find(x=>x.rel==='canonical')?.href,canonical(file));
    const page=file.replace(/^(?:en|de)\//,'');
    for(const lang of ['pl','en','de']){
      const expected=canonical(lang==='pl'?page:`${lang}/${page}`);
      assert.equal(links.find(x=>x.hreflang===lang)?.href,expected,`hreflang ${lang}`);
    }
    schema(html);
    for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
      const a=attrs(match[1]);
      if(a.src||a.type==='application/ld+json')continue;
      assert.doesNotThrow(()=>new vm.Script(match[2]),'invalid inline JS');
    }
  });
}
test('sitemap lists every public HTML page exactly once',()=>{
  const locations=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(new Set(locations).size,locations.length);
  assert.deepEqual(locations.sort(),files.map(canonical).sort());
});
test('quote buttons in the top navigation use the archived glass design, not the green variant',()=>{
  let navigationCount=0;
  for(const file of files){
    const menu=read(file).match(/<div class="menu">([\s\S]*?)<\/div>/)?.[1];
    if(!menu)continue;
    const quote=(menu.match(/<a\b[^>]*>/g)||[]).map(attrs).find(x=>/^(?:index\.html)?#(?:wycena|angebot)$/.test(x.href));
    assert.ok(quote,`${file}: quote link missing`);
    assert.ok(quote.class.split(/\s+/).includes('btn-glass'),`${file}: glass style missing`);
    assert.ok(!quote.class.split(/\s+/).includes('btn-dark'),`${file}: green style must not override glass`);
    navigationCount++;
  }
  assert.equal(navigationCount,33);
});
test('new guides are discoverable in every language and preserve publication dates',()=>{
  for(const lang of ['','en/','de/']){
    for(const slug of ['blog-pompa-ciepla-zima-2026.html','blog-magazyn-energii-backup-2026.html']){
      const html=read(lang+slug);
      const article=schema(html).flatMap(x=>x['@graph']||[x]).find(x=>x['@type']==='Article');
      assert.equal(article?.datePublished,'2026-12-06');
      assert.match(read(lang+'blog.html'),new RegExp(`href="${slug}"`));
      assert.match(read(lang+'index.html'),new RegExp(`href="${slug}"`));
    }
    const archive=read(lang+'blog-dotacje-magazyny-energii-2026.html');
    const article=schema(archive).flatMap(x=>x['@graph']||[x]).find(x=>x['@type']==='Article');
    assert.equal(article.datePublished,'2026-07-27');
    assert.equal(article.dateModified,'2026-12-06');
    assert.match(archive,/https:\/\/przydomowemagazyny\.gov\.pl\//);
  }
});
