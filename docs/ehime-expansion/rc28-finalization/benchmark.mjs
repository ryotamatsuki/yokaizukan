import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-zygote']});
const result={browser:browser.version(),platform:process.platform,node:process.version,cache:'new context, loopback HTTP, alternating order, nine samples per viewport/arm; first measurement set retained separately',units:'ms; transferBytes includes completed navigation and resources through detail; fps via requestAnimationFrame over 2s',samples:[],comparison:{}};
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
async function collect(width,port){
 const count=port===4174?28:11;
 const page=await browser.newPage({viewport:{width,height:width===390?844:800}});
 const row={width,count},errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const l=s=>page.locator(s).first();
 const measure=async(name,f)=>{const start=performance.now();await f();row[name]=+(performance.now()-start).toFixed(2)};
 const nav=t=>l('nav [data-target-view="'+t+'"]').click();
 await measure('initial',async()=>{
  await page.goto('http://127.0.0.1:'+port+'/ehime.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'スキップ',exact:true}).waitFor();
 });
 await measure('skip',async()=>{
  await page.getByRole('button',{name:'スキップ',exact:true}).click();
  await l('#ehimeOpening').waitFor({state:'hidden'});
  await l('#legendGrid .legend-card').waitFor({state:'attached'});
  assert.equal(await page.locator('#legendGrid .legend-card').count(),count);
 });
 // Additional diagnostic: native event delivery and synchronous handler work.
 // Keep list/search end-to-end measurements; do not replace them with the shorter metrics.
 await page.evaluate(()=>{
   const trace=window.__rc28ListSearchTiming={listStart:performance.now()};
   const matches=(e,selector)=>e.target.closest?.(selector);
   document.addEventListener('click',e=>{if(matches(e,'nav [data-target-view="encyclopedia"]'))trace.listEvent=performance.now()},{capture:true});
   document.addEventListener('click',e=>{if(matches(e,'nav [data-target-view="encyclopedia"]'))trace.listDone=performance.now()});
   document.addEventListener('input',e=>{if(matches(e,'#ehimeSearch'))trace.searchEvent=performance.now()},{capture:true});
   document.addEventListener('input',e=>{if(matches(e,'#ehimeSearch'))trace.searchDone=performance.now()});
 });
 await measure('list',async()=>{await nav('encyclopedia');await l('#legendGrid .legend-card').waitFor()});
 await page.evaluate(()=>{window.__rc28ListSearchTiming.searchStart=performance.now()});
 await measure('search',async()=>{await l('#ehimeSearch').fill('牛鬼');assert.match(await l('#legendGrid').innerText(),/牛鬼/);assert.ok(await page.locator('#legendGrid .legend-card').count()<count)});
 const listSearch=await page.evaluate(()=>window.__rc28ListSearchTiming);
 for(const key of ['list','search']){
   const start=listSearch[key+'Start'],event=listSearch[key+'Event'],done=listSearch[key+'Done'];
   assert.ok(Number.isFinite(start)&&Number.isFinite(event)&&Number.isFinite(done)&&event>=start&&done>=event);
   row[key+'EventWait']=+(event-start).toFixed(2);
   row[key+'Handler']=+(done-event).toFixed(2);
 }
 await measure('map',async()=>{await nav('map');await l('#ehimeMap .map-marker').waitFor();assert.equal(await page.locator('#mapLegendList button').count(),count)});
 // Retain the historical combined detail+Research interaction; additionally
 // record its two components without changing the user click sequence.
 // Capture the real pointer event and detail event on the same page clock.
 // This distinguishes Playwright's natural actionability/scroll wait from app rendering.
 await page.evaluate(()=>{
   const timing=window.__rc28DetailTiming={start:performance.now()};
   document.addEventListener('click',e=>{
     if(e.target.closest?.('#ehimeMap .map-marker'))timing.click=performance.now();
   },{capture:true,once:true});
   document.addEventListener('ehime:detail-opened',()=>{
     timing.event=performance.now();
     requestAnimationFrame(()=>requestAnimationFrame(()=>timing.paint=performance.now()));
   },{once:true});
 });
 const detailStart=performance.now();
 await measure('detailOpen',async()=>{await l('#ehimeMap .map-marker').click();await l('#detailTitle').waitFor()});
 await measure('researchExpand',async()=>{await l('.ehime-research-v2 summary').click();await page.locator('.ehime-research-v2').getByRole('link',{name:'資料を見る'}).first().waitFor()});
 row.detail=+(performance.now()-detailStart).toFixed(2);
 await l('.detail-media img').evaluate(i=>i.decode());
 row.detailWithImage=+(performance.now()-detailStart).toFixed(2);
 await page.waitForFunction(()=>window.__rc28DetailTiming?.paint!=null);
 const timing=await page.evaluate(()=>window.__rc28DetailTiming);
 assert.ok(Number.isFinite(timing.click)&&timing.event>=timing.click&&timing.paint>=timing.event);
 row.detailPressWait=+(timing.click-timing.start).toFixed(2);
 row.detailRender=+(timing.event-timing.click).toFixed(2);
 row.detailPaint=+(timing.paint-timing.click).toFixed(2);
 row.transferBytes=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e)=>n+e.transferSize,0));
 if(count===28)await l('.rc-tools button').click();
 row.fps=await page.evaluate(()=>new Promise(resolve=>{
   let first,n=0;function frame(t){first??=t;if(t-first>=2000)resolve(+(1000*n/(t-first)).toFixed(1));else{n++;requestAnimationFrame(frame)}}requestAnimationFrame(frame)
 }));
 assert.deepEqual(errors,[]);await page.close();result.samples.push(row);console.log(JSON.stringify(row));
}
try{
 for(const w of [390,1280]){
  for(let i=0;i<9;i++)for(const port of i%2?[4174,4175]:[4175,4174])await collect(w,port);
  const table=result.comparison[w]={};
  for(const key of ['initial','skip','list','search','listEventWait','listHandler','searchEventWait','searchHandler','map','detail','detailOpen','researchExpand','detailWithImage','detailPressWait','detailRender','detailPaint','transferBytes','fps']){
   const [base,preview]=[11,28].map(n=>median(result.samples.filter(r=>r.width===w&&r.count===n).map(r=>r[key])));
   table[key]={base,preview,ratio:base===0?null:+(preview/base).toFixed(4)};
  }
 }
 fs.writeFileSync('performance-comparison.json',JSON.stringify(result,null,2)+'\n');
}finally{await browser.close()}
