import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-zygote']});
const rows=JSON.parse(fs.readFileSync('animation-manifest.json'));
const items=JSON.parse(fs.readFileSync('revised-articles.json')).articles;
const issues=[];
async function open(width,port=4174,reduce=false){
  const page=await browser.newPage({viewport:{width,height:width<600?844:940},hasTouch:width<600,reducedMotion:reduce?'reduce':'no-preference'});
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>{issues.push(e.message);console.error('pageerror',e.message)});
  page.on('response',r=>{if(r.status()>=400)issues.push(r.url())});
  const l=s=>page.locator(s).first();
  const click=async s=>width<600?l(s).tap():l(s).click();
  const nav=t=>click('nav [data-target-view="'+t+'"]');
  await page.goto('http://127.0.0.1:'+port+'/ehime.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'スキップ',exact:true}).click();
  await l('#ehimeOpening').waitFor({state:'hidden'});
  await l('#legendGrid .legend-card').waitFor({state:'attached'});
  assert.equal(await page.locator('#legendGrid .legend-card').count(),port===4174?28:11);
  await nav('encyclopedia');return {page,l,click,nav};
}
async function inspect(width,mode){
 const {page,l,click,nav}=await open(width,4174,mode==='reduce');
 const overflow=async()=>assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.legend-modal__panel'),document.querySelector('#detailContent')].filter(Boolean).every(e=>e.scrollWidth<=e.clientWidth+1)),'overflow '+width);
 await overflow();
 const targets=mode==='small'?[rows[11],rows[23]]:rows;
 for(const [i,r] of targets.entries()){
  const x=items.find(v=>v.articleId===r.id);
  if(mode==='full'){
    if(x)await l('#ehimeSearch').fill(x.title);
    await l('#legendGrid [data-open-detail="'+r.id+'"]').waitFor({state:'visible'});
  }
  await click('#legendGrid [data-open-detail="'+r.id+'"]');
  await l('.rc-stage img').evaluate(img=>img.decode());await overflow();
  const stage=l('.rc-stage');
  if(mode==='full'||mode==='reduce'){
   await click('.rc-stage');
   const state=()=>stage.getAttribute('data-state');
   assert.equal(await state(),mode==='reduce'?'static':'tap');
   await click('.rc-tools button:nth-child(2)');assert.equal(await state(),'static');assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
   await click('.rc-tools button:first-child');assert.equal(await state(),mode==='reduce'?'static':'playing');
   assert.equal(await stage.locator('.rc-atmosphere').getAttribute('data-kind'),r.atmosphere.kind);
   assert.equal(await stage.locator('.rc-atmosphere-particle').count(),4);
   const effects=await stage.locator('.rc-atmosphere').evaluate(el=>el.getAnimations({subtree:true}).length);
   assert.equal(effects,mode==='reduce'?0:4);
   if(mode==="full")await page.waitForFunction(()=>document.querySelector(".rc-stage").dataset.state==="idle");
   if(mode==="full")assert.equal(await state(),"idle");
   if(mode==="full")await stage.screenshot({path:'screenshots/'+width+'-'+r.id+'.jpg',type:'jpeg',quality:76});
   await click('.rc-tools button:nth-child(2)');
   await click('.rc-tools button:first-child');assert.equal(await state(),mode==='reduce'?'static':'playing');
   assert.equal(await l('.rc-link').locator('..').locator(':scope > h3').textContent(),r.storyHeading);
   await click('.rc-link');assert.equal(await state(),mode==='reduce'?'static':'playing');
   if(mode==='full'){
    // Capture a drawn path near the midpoint, not the just-triggered empty stroke.
    await page.waitForFunction(()=>{
      const a=document.querySelector('.rc-stage path')?.getAnimations().find(a=>a.effect.getKeyframes().some(k=>k.strokeDasharray));
      return a && a.currentTime >= a.effect.getTiming().duration*.63 && a.currentTime < a.effect.getTiming().duration*.85;
    });
    await stage.screenshot({path:'screenshots/'+width+'-playing-'+r.id+'.jpg',type:'jpeg',quality:76});
   }
   if(mode==='reduce')assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
   if(mode==='full'&&x){
    await click('.rc-study summary');assert.ok(await page.locator('.rc-claims li').count()>0);
    const sourceLinks=page.locator('.rc-sources a.rc-source-link');
    assert.equal(await sourceLinks.count(),x.research.sourceRecords.length);
    for(const [index,source] of x.research.sourceRecords.entries()){
      const anchor=sourceLinks.nth(index);
      assert.equal(await anchor.getAttribute('href'),new URL(source.url).href);
      assert.equal(await anchor.getAttribute('target'),'_blank');
      assert.match(await anchor.getAttribute('rel'),/noopener/);
      assert.ok(await anchor.isVisible());
    }
    assert.match(await l('.rc-location').innerText(),new RegExp(x.research.location.municipalities[0]));
    await overflow();
    await page.getByRole('button',{name:x.body.quiz.answer,exact:true}).click();
    assert.equal(await l('#detailContent output').textContent(),'正解！');
   }
   if(mode==='full'&&!x)await click('[data-ehime-research-v2] summary');
   await click('.rc-tools button:first-child');
  }
  if(i===0||i===11)await page.screenshot({path:'screenshots/'+width+'-'+mode+'-'+i+'.jpg',quality:75});
  await click('.legend-modal__close');
  assert.equal(await page.locator('.rc-stage').count(),0);
  assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.effect?.target?.closest('.rc-stage')).length),0);
  if(mode==='full'&&x)await l('#ehimeSearch').fill('');
  console.log('PASS',width,mode,r.id);
 }
 await l('#ehimeSearch').fill('ドンコ');await l('#legendGrid .legend-card').waitFor();assert.match(await l('#legendGrid').innerText(),/ドンコ/);
 const firstFiltered=await l('#legendGrid .legend-card').elementHandle();
 await l('#ehimeSearch').fill('RC28___NO_MATCH___');assert.equal(await page.locator('#legendGrid .legend-card').count(),0);
 await l('#ehimeSearch').fill('ドンコ');await l('#legendGrid .legend-card').waitFor();
 assert.ok(await firstFiltered.evaluate(el=>el===document.querySelector('#legendGrid .legend-card')),'cached card identity after filter reset');
 await l('#ehimeSearch').fill('');assert.equal(await page.locator('#legendGrid .legend-card').count(),28);
 // Offscreen cards remain real DOM and can be reached without a search.
 if(mode==='full'){
  const last=page.locator('#legendGrid .legend-card').last();
  await last.scrollIntoViewIfNeeded();
  await last.locator('img').evaluate(img=>img.decode());
  const finalId=await last.locator('[data-open-detail]').getAttribute('data-open-detail');
  await click('#legendGrid [data-open-detail="'+finalId+'"]');
  await l('.rc-stage img').evaluate(img=>img.decode());
  await overflow();
  await click('.legend-modal__close');
  assert.equal(await page.locator('.rc-stage').count(),0);
  await l('#legendGrid .legend-card').scrollIntoViewIfNeeded();
 }
 await nav('map');assert.equal(await page.locator('#mapLegendList button').count(),28);
 assert.equal(await page.locator('#ehimeMap .map-marker').count(),11);
 await click('#mapLegendList button:nth-child(12)');await click('.legend-modal__close');
 for(const [view,selector] of [['courses','#courseGrid'],['notebook','#notebookList']]){
  await nav(view);await click(selector+' [data-open-detail="'+rows[11].id+'"]');await click('.legend-modal__close');
 }
 await nav('quiz');await click('#quizPanel .quiz-choice');await l('#quizFeedback').waitFor();
 await overflow();await page.close();console.log('PASS navigation',mode,width);
}
async function inspectAccessibility(width){
 const {page,l}=await open(width);
 const x=items[0],id=x.articleId;
 const search=l('#ehimeSearch');
 await search.fill(x.title);await search.focus();
 const tabbable=async(selector)=>{
  for(let i=0;i<60;i++){
   if(await page.evaluate(sel=>document.activeElement?.matches(sel),selector))return;
   await page.keyboard.press('Tab');
  }
  throw Error('Keyboard focus unreachable: '+selector);
 };
 await tabbable('#legendGrid [data-open-detail="'+id+'"]');
 await page.keyboard.press('Enter');
 await l('#detailTitle').waitFor();
 assert.equal(await l('#detailTitle').textContent(),x.title);
 assert.ok(await page.evaluate(()=>document.activeElement.matches('.legend-modal__close')));
 await page.keyboard.press('Shift+Tab');
 assert.ok(await page.evaluate(()=>document.activeElement.closest('.legend-modal__panel')&&!document.activeElement.matches('.legend-modal__close')));
 await page.keyboard.press('Tab');
 assert.ok(await page.evaluate(()=>document.activeElement.matches('.legend-modal__close')));
 await tabbable('.rc-stage');await page.keyboard.press('Enter');
 const stage=l('.rc-stage');
 assert.equal(await stage.getAttribute('data-state'),'tap');
 await tabbable('.rc-tools button:first-child');
 await page.keyboard.press('Enter');
 assert.equal(await stage.getAttribute('data-state'),'playing');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&document.querySelector('.rc-stage').dataset.state==='static');
 assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
 await page.keyboard.press('Enter');
 assert.equal(await stage.getAttribute('data-state'),'static');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 await page.keyboard.press('Enter');
 assert.equal(await stage.getAttribute('data-state'),'playing');
 // Let the asynchronous policy event arrive; a valid replay must continue.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await stage.getAttribute('data-state'),'playing');
 // Scroll to Research below the artwork; no forced click or DOM manipulation.
 await l('.rc-study summary').scrollIntoViewIfNeeded();
 await page.getByRole('button',{name:x.body.quiz.answer,exact:true}).scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('.rc-stage').dataset.state==='static');
 assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
 assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.legend-modal__panel'),document.querySelector('#detailContent')].filter(Boolean).every(e=>e.scrollWidth<=e.clientWidth+1)));
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('.rc-stage').count(),0);
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.openDetail),id);
 await page.screenshot({path:'screenshots/'+width+'-keyboard.jpg',quality:75});
 await page.close();
 console.log('PASS keyboard, dynamic reduced motion, offscreen cancellation, focus restore, reflow',width);
}
try{
 for(const arg of process.argv.slice(2)){const [width,mode]=arg.split('-');if(mode==='a11y')await inspectAccessibility(+width);else await inspect(+width,mode)}
 assert.deepEqual(issues,[]);console.log('PASS zero page or resource errors');
}finally{await browser.close()}
