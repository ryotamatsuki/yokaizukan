import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const read = path => JSON.parse(fs.readFileSync(path,'utf8'));
const data = name => read('public/data/'+name+'.json');
const drafts = ['pilot-ledger','priority-draft-ledger'].flatMap(f=>read('docs/ehime-expansion/'+f+'.json').publication);
const ids = drafts.map(x=>x.articleId);
const mark = 'RC2未承認注入';
const specs = {legends:['legends','id'],articles:['articles','id'],locations:['locations','id'],courses:['courses','id'],sources:['sources','id'],evidence_check_table:['legendEvidence','legendId'],ehime_research_v2:['items','id']};

for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
  test('RC2 real 19 unapproved IDs excluded on all public paths '+viewport.width,async({page})=>{
    test.setTimeout(90000);
    await page.setViewportSize(viewport);
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    const core=data('legends').legends;
    await page.addInitScript(ids=>localStorage.setItem('ehimeLegendNotebook',JSON.stringify([ids[0],...ids,'uwajima_ushioni_cluster'])),ids);
    for (const [file,[prop,key]] of Object.entries(specs)) {
      await page.route('**/public/data/'+file+'.json',async route=>{
        const original=data(file); const base=original[prop][0];
        for(const id of ids) {
          const row={...structuredClone(base),[key]:id,name:mark+id,title:mark+id,summary:mark+id};
          if(file==='legends') Object.assign(row,{articleId:id,locationId:id,sourceIds:[id],courseIds:[id],shortDescription:mark,childDescription:mark,quiz:[{question:mark,choices:['A','B'],answer:'A',explanation:mark}]});
          if(file==='courses') Object.assign(row,{legendIds:[id],stops:[{legendId:id,title:mark,note:mark}]});
          original[prop].push(row);
        }
        // A forged duplicate of a protected identity must not override the actual core.
        original[prop].unshift({...structuredClone(base),name:mark,title:mark,summary:mark});
        if(file==='courses') original[prop][0].stops=[{legendId:ids[0],title:mark,note:mark}];
        await route.fulfill({json:original});
      });
    }
    const clean=async()=>{await expect(page.locator('body')).not.toContainText(mark);await expect(page.locator(ids.map(id=>'[data-open-detail="'+id+'"],[data-notebook="'+id+'"]').join(','))).toHaveCount(0);};
    // Unknown direct navigation + parameter, with forged feed.
    await page.goto('/ehime.html?id='+encodeURIComponent(ids[0])+'#'+encodeURIComponent(ids[1]),{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'スキップ'}).click();
    await expect(page.locator('#legendGrid .legend-card')).toHaveCount(11);
    await expect(page.locator('#todayLegend [data-open-detail]')).toHaveCount(1);
    await clean();
    await page.getByRole('button',{name:'図鑑',exact:true}).click();
    await page.locator('#ehimeSearch').fill(mark);
    await expect(page.locator('#legendGrid .legend-card')).toHaveCount(0);
    await page.locator('#ehimeSearch').fill('');
    await expect(page.locator('#legendGrid .legend-card')).toHaveCount(11);
    // All eleven protected records actually enter detail and return.
    for(const row of core){
      await page.locator('#legendGrid [data-open-detail="'+row.id+'"]').click();
      await expect(page.locator('#detailTitle')).toHaveText(row.name);
      await clean();
      await page.keyboard.press('Escape');
      await expect(page.locator('#legendModal')).toBeHidden();
    }
    // Existing real dynamic control with injected target: same actual click handler.
    const control=page.locator('#legendGrid [data-open-detail]').first();
    await control.evaluate((el,id)=>el.dataset.openDetail=id,ids[0]);
    await control.click();
    await expect(page.locator('#legendModal')).toBeHidden();
    await control.evaluate((el,id)=>el.dataset.openDetail=id,core[0].id);
    const beforeNotebook=await page.evaluate(()=>JSON.parse(localStorage.getItem('ehimeLegendNotebook')));
    expect(new Set(beforeNotebook)).toEqual(new Set(core.map(r=>r.id)));
    const book=page.locator('#legendGrid [data-notebook]').first();
    await book.evaluate((el,id)=>el.dataset.notebook=id,ids[1]);
    await book.click();
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ehimeLegendNotebook')))).toEqual(beforeNotebook);
    await book.evaluate((el,id)=>el.dataset.notebook=id,core[0].id);
    await page.getByRole('button',{name:'地図',exact:true}).click();
    await expect(page.locator('#mapLegendList button')).toHaveCount(11);
    await expect(page.locator('#ehimeMap .map-marker')).toHaveCount(11);
    await clean();
    await page.getByRole('button',{name:'コース',exact:true}).click();
    await expect(page.locator('#courseGrid .course-card')).toHaveCount(data('courses').courses.length);
    await clean();
    await page.getByRole('button',{name:'手帳',exact:true}).click();
    await expect(page.locator('#notebookList .notebook-card')).toHaveCount(11);
    await clean();
    await page.getByRole('button',{name:'クイズ',exact:true}).click();
    await expect(page.locator('#quizPanel')).not.toBeEmpty();
    await clean();
    await page.getByRole('button',{name:'出典',exact:true}).click();
    await clean();
    await page.getByRole('button',{name:'図鑑',exact:true}).click();
    await page.screenshot({path:'test-results/rc2-injection-'+viewport.width+'.png',fullPage:true});
    expect(errors).toEqual([]);
  });
}

/* RC28 finalization: use actual revised data, not just real IDs with forged placeholder text.
 * The adapter is a test fixture, not an approved release pack or production integration.
 * Shared source identities are scoped to each candidate to leave protected core rows intact.
 */
const revised = read('docs/ehime-expansion/rc28-finalization/revised-articles.json');
const motions = read('docs/ehime-expansion/rc28-finalization/animation-manifest.json');
const claims = read('docs/ehime-expansion/rc28-finalization/evidence-audit.json').claims;
const actual = revised.articles;
const actualIds = actual.map(x=>x.articleId);
function actualRows(file,base,x) {
  const id=x.articleId,b=x.body,r=x.research,g=r.location,p=motions.find(m=>m.id===id);
  const sid=s=>id+'-pending-'+s;
  const sourceIds=r.sourceRecords.map(s=>sid(s.id));
  const media='docs/ehime-expansion/rc28-finalization/'+x.image.path;
  const pending={published:false,approvalStatus:'pending',rightsStatus:'pending'};
  if(file==='legends') return [{...base,...pending,id,articleId:id,locationId:id,name:x.title,kana:'',
    shortDescription:b.lead,childDescription:b.lead,municipality:g.municipalities.join('・'),
    region:g.municipalities.join('・'),imagePath:media,sourceIds,courseIds:[id],
    quiz:[b.quiz],animationProfile:p.profile,specialMove:p.motif,
    evidenceLevel:'審査中'}];
  if(file==='articles') return [{...base,...pending,id,title:x.title,lead:b.lead,
    sections:[...b.story.map(s=>({heading:s.heading,body:[s.text]})),
      {heading:'土地と伝承',body:[b.background]},{heading:'やってみよう',body:[b.mission]}],sourceIds}];
  if(file==='locations') return [{...base,...pending,id,name:g.historicalPlace,
    summary:g.municipalities.join('・'),lat:null,lng:null,mapPin:false,precision:g.precision}];
  if(file==='courses') return [{...base,...pending,id,title:x.title,summary:b.background,
    legendIds:[id],stops:[{legendId:id,title:x.title,note:g.historicalPlace}]}];
  if(file==='sources') return r.sourceRecords.map(s=>({...base,...s,...pending,id:sid(s.id)}));
  if(file==='evidence_check_table') return [{...base,...pending,legendId:id,
    claims:claims.filter(c=>c.number===x.number).map(c=>({...c,sourceId:c.sourceId?sid(c.sourceId):null}))}];
  if(file==='ehime_research_v2') return [{...base,...r,...pending,id,sourceIds,
    sourceRecords:r.sourceRecords.map(s=>({...s,id:sid(s.id)}))}];
  throw Error('unexpected file '+file);
}
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  test('RC28 actual revised 17 payloads remain excluded from normal publication '+viewport.width,async({page})=>{
    test.setTimeout(90000);
    expect(revised.releaseAllowed).toBe(false);
    expect(actualIds).toHaveLength(17);
    expect(new Set(actualIds).size).toBe(17);
    expect(actual.every(x=>x.published===false&&motions.some(p=>p.id===x.articleId&&p.rights==='pending'))).toBe(true);
    await page.setViewportSize(viewport);
    const errors=[],requests=[],served=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>{if(r.url().includes('/rc28-finalization/')||r.url().includes('/scene.css'))requests.push(r.url());});
    await page.addInitScript(ids=>localStorage.setItem('ehimeLegendNotebook',JSON.stringify([...ids,'uwajima_ushioni_cluster'])),actualIds);
    for(const [file,[prop]] of Object.entries(specs)){
      await page.route('**/public/data/'+file+'.json',async route=>{
        const original=data(file),base=original[prop][0];
        const additions=actual.flatMap(x=>actualRows(file,base,x));
        expect(additions.length).toBeGreaterThanOrEqual(17);
        original[prop].push(...additions);
        served.add(file);
        await route.fulfill({json:original});
      });
    }
    await page.goto('/ehime.html?id='+encodeURIComponent(actualIds[0])+'#'+encodeURIComponent(actualIds[1]),{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'スキップ'}).click();
    await expect(page.locator('#legendGrid .legend-card')).toHaveCount(11);
    const forbidden=actualIds.map(id=>'[data-open-detail="'+id+'"],[data-notebook="'+id+'"],[data-remove-notebook="'+id+'"]').join(',');
    const check=async()=>{
      await expect(page.locator(forbidden)).toHaveCount(0);
      await expect(page.locator('.rc-stage,.rc-study,.rc-atmosphere')).toHaveCount(0);
      const body=await page.locator('body').innerText();
      for(const x of actual)expect(body).not.toContain(x.body.lead);
    };
    await check();
    expect(served).toEqual(new Set(Object.keys(specs)));
    await page.getByRole('button',{name:'図鑑',exact:true}).click();
    for(const x of actual){
      await page.locator('#ehimeSearch').fill(x.title);
      await check();
    }
    await page.locator('#ehimeSearch').fill('');
    await expect(page.locator('#legendGrid .legend-card')).toHaveCount(11);
    const target=page.locator('#legendGrid [data-open-detail]').first();
    const coreId=await target.getAttribute('data-open-detail');
    await target.evaluate((el,id)=>el.dataset.openDetail=id,actualIds[0]);
    await target.click();
    await expect(page.locator('#legendModal')).toBeHidden();
    await target.evaluate((el,id)=>el.dataset.openDetail=id,coreId);
    await target.click();
    await expect(page.locator('#legendModal')).toBeVisible();
    await check();
    await page.keyboard.press('Escape');
    await expect(page.locator('#legendModal')).toBeHidden();
    for(const [view,selector,count] of [
      ['地図','#mapLegendList button',11],['コース','#courseGrid .course-card',data('courses').courses.length],
      ['手帳','#notebookList .notebook-card',1]
    ]){
      await page.getByRole('button',{name:view,exact:true}).click();
      if(view==='手帳'){
        // Detail interaction may record the selected protected article as well.
        const recorded=await page.evaluate(()=>JSON.parse(localStorage.getItem('ehimeLegendNotebook')));
        expect(recorded.every(id=>!actualIds.includes(id))).toBe(true);
        expect(recorded).toContain('uwajima_ushioni_cluster');
        await expect(page.locator(selector)).toHaveCount(recorded.length);
      }else{
        await expect(page.locator(selector)).toHaveCount(count);
      }
      await check();
    }
    await expect(page.locator('#ehimeMap .map-marker')).toHaveCount(11);
    for(const view of ['クイズ','出典']){
      await page.getByRole('button',{name:view,exact:true}).click();
      await check();
    }
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
    await page.screenshot({path:'test-results/rc28-actual-pending-injection-'+viewport.width+'.png',fullPage:true});
  });
}
