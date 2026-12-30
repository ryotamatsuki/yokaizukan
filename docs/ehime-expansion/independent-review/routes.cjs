const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu']});
try{for(const [width,height] of [[1280,800],[390,844]]){
const p=await b.newPage({viewport:{width,height}}),errors=[];p.setDefaultTimeout(10000);
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
await p.goto('http://127.0.0.1:4173/ehime.html');
await p.locator('#ehimeOpening').waitFor({state:'hidden',timeout:45000});
await p.getByRole('button',{name:'図鑑',exact:true}).click();
for(const {id,name} of JSON.parse(fs.readFileSync('public/data/legends.json')).legends){
try{
await p.locator('#ehimeSearch').fill(name);
await p.locator('#legendGrid [data-open-detail="'+id+'"]').click();
assert.equal(await p.locator('#detailTitle').innerText(),name);
await p.locator('.ehime-research-v2 summary').click();
const a=p.locator('.ehime-research-v2 a[href^="https://"]').first();await a.waitFor();
assert((await p.locator('.detail-media p:not(.generated-image-note)').first().innerText()).trim());
await p.locator('.detail-media img').first().evaluate(x=>x.decode());
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
console.log(width,id,'PASS')}catch(e){console.log(width,id,e.message.slice(0,100))}
await p.keyboard.press('Escape')}
console.log(width,errors);await p.close()}}finally{await b.close()}})()
