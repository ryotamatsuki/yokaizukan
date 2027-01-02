import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const read = path => JSON.parse(fs.readFileSync(path,'utf8'));
const data = name => read('public/data/'+name+'.json');
// Synthetic IDs: no candidate metadata or draft files in this public release.
const ids = Array.from({length:19},(_,i)=>'unapproved-test-'+(i+1));
const mark = 'RC2未承認注入';
const specs = {legends:['legends','id'],articles:['articles','id'],locations:['locations','id'],courses:['courses','id'],sources:['sources','id'],evidence_check_table:['legendEvidence','legendId'],ehime_research_v2:['items','id']};

for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
  test('RC2 synthetic 19 unapproved IDs excluded on all public paths '+viewport.width,async({page})=>{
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
    await page.screenshot({path:'test-results/rc2-injection-synthetic-'+viewport.width+'.png',fullPage:true});
    expect(errors).toEqual([]);
  });
}
