import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
const d='docs/ehime-expansion/rc28-review/';
const raw=p=>fs.readFileSync(d+p);
const read=p=>JSON.parse(raw(p));
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sha=p=>crypto.createHash('sha256').update(raw(p)).digest('hex');
const p=read('articles.json'), im=read('image-manifest.json'), rights=read('rights-audit.json'), claims=read('claim-audit.json'), geo=read('geographic-audit.json'), m=read('manifest.json');
const codes=read('../municipality-code-reference.json').codes;
const nums=Array.from({length:19},(_,i)=>'P'+String(i+1).padStart(2,'0')).filter(x=>!['P04','P18'].includes(x));
const types=['title','body','lead','quiz','mission','location','image','image-caption'];
function check(pack, images, r, c, g, manifest) {
 assert.equal(pack.releaseAllowed,false); assert.equal(manifest.releaseAllowed,false);
 assert.equal(manifest.independentApproval,null); assert.equal(manifest.userApproval,null);
 assert.equal(pack.targetTotal,28); assert.equal(pack.fullPhase1Target,30); assert.equal(pack.coreCount,11);
 assert.deepEqual(pack.articles.map(a=>a.number).sort(),nums);
 assert.deepEqual(pack.held.map(a=>a.number).sort(),['P04','P18']);
 assert.equal(new Set(pack.articles.map(a=>a.articleId)).size,17);
 assert.deepEqual(images.images.map(a=>a.number).sort(),nums);
 assert.equal(r.approved,0); assert.equal(c.semanticApprovalCount,0); assert.equal(g.approved,0);
 assert.equal(r.total,136); assert.equal(r.elements.length,136); assert.equal(c.claims.length,79);
 assert.equal(g.articles.length,17); assert.equal(r.mapDispositions.length,17);
 const expectedCounts=[6,3,3,6,4,4,5,6,5,4,4,4,6,5,4,5,5];
 assert.equal(new Set(c.claims.map(x=>x.id)).size,79);
 assert.equal(new Set(r.elements.map(x=>x.id)).size,136);
 for(const a of pack.articles){
  assert.equal(a.claims.length,expectedCounts[nums.indexOf(a.number)]);
  assert(a.title.trim()&&a.body.lead.trim()&&a.body.editorial.trim()&&a.body.mission.trim());
  assert(a.body.story.length>=2);
  const storyIds=new Set();
  for(const section of a.body.story){assert(section.heading.trim()&&section.text.trim());assert(section.claimIds.length);for(const id of section.claimIds){assert(a.claims.some(x=>x.id===id));storyIds.add(id);}}
  assert.deepEqual([...storyIds].sort(),a.claims.map(x=>x.id).sort());
  const ledger=c.claims.filter(x=>x.articleId===a.articleId);
  assert.deepEqual(ledger,a.claims.map(x=>({articleId:a.articleId,articleRevisionSha256:a.revisionSha256,...x})));
  for(const x of a.claims){for(const z of x.additionalSources??[]){assert(a.sourceRecords.some(s=>s.id===z.sourceId&&s.locators.includes(z.locator)));}}
  if(a.number==='P05'){assert.equal(a.claims.find(x=>x.id==='P05-F03').additionalSources.length,1);assert.notEqual(a.claims.find(x=>x.id==='P05-F03').sourceId,a.claims.find(x=>x.id==='P05-F03').additionalSources[0].sourceId);}

  const {revisionSha256,...fields}=a;
  assert.equal(hash(fields),revisionSha256); assert.equal(a.published,false); assert.equal(a.reviewed,false); assert.equal(a.approved,false); assert.deepEqual(a.quotationSegments,[]);
  assert.equal(a.status,'pending_independent_review');
  for(const s of a.sourceRecords){assert.match(s.url,/^https:\/\//); assert(s.locators.length); assert.equal(s.independentReview,null);}
  assert.deepEqual(a.body.sourceFacts,a.claims.map(x=>({claimId:x.id,text:x.text})));
  for(const x of a.claims){assert(a.sourceRecords.some(s=>s.id===x.sourceId&&s.locators.includes(x.locator)));assert(c.claims.some(z=>z.articleId===a.articleId&&z.articleRevisionSha256===revisionSha256&&z.id===x.id&&z.text===x.text&&z.sourceId===x.sourceId&&z.locator===x.locator));}
  assert(a.body.quiz.choices.includes(a.body.quiz.answer)); assert(a.body.quiz.claimIds.length); assert(a.body.quiz.claimIds.every(id=>a.claims.some(x=>x.id===id)));
  const l=a.location; assert.equal(l.mapPin,false); assert.equal(l.lat,null); assert.equal(l.lng,null); assert.equal(l.reviewed,false); assert.deepEqual(l.municipalities,l.municipalityCodes.map(k=>codes[k])); assert(l.municipalities.every(Boolean)); assert.deepEqual(g.articles.find(x=>x.number===a.number),{number:a.number,articleId:a.articleId,...l});
  assert(r.mapDispositions.some(z=>z.articleId===a.articleId&&z.used===false&&z.pin===false&&z.coordinates===null));
  const image=images.images.find(x=>x.number===a.number); assert.equal(image.articleId,a.articleId); assert.equal(image.approved,false); assert.equal(image.rightsStatus,'pending_independent_review'); assert.deepEqual(image.referenceImages,[]); assert(image.prompt&&image.alt&&image.caption.includes('AI創作')&&image.alt!==image.caption); assert.equal(image.original.path,'original-images/'+a.number+'.png'); assert.equal(image.delivery.path,'images/'+a.number+'.webp');
  assert.equal(sha(image.original.path),image.original.sha256); assert.equal(sha(image.delivery.path),image.delivery.sha256); assert.equal(raw(image.original.path).length,image.original.bytes); assert.equal(raw(image.delivery.path).length,image.delivery.bytes); assert(image.delivery.bytes<=300000); assert.equal(image.delivery.width,900); assert.equal(image.delivery.height,900);
  const vals={title:a.title,body:{story:a.body.story,sourceFacts:a.body.sourceFacts,editorial:a.body.editorial},lead:a.body.lead,quiz:a.body.quiz,mission:a.body.mission,location:l,image:image.delivery,'image-caption':{alt:image.alt,caption:image.caption}};
  const elements=r.elements.filter(x=>x.articleId===a.articleId);
  assert.deepEqual(elements.map(x=>x.type).sort(),[...types].sort());
  for(const x of elements){assert.equal(x.id,a.number+'-'+x.type);assert.equal(x.approved,false);assert.equal(x.independentReviewer,null);assert.equal(x.status,'pending_independent_review');assert.equal(x.articleRevisionSha256,revisionSha256);assert.equal(x.actualFileSha256,sha(x.usedFile));assert.equal(x.valueSha256,hash(vals[x.type]));assert.deepEqual(x.value,vals[x.type]);assert(x.basis&&x.remaining);assert.deepEqual(x.sourceRecords,a.sourceRecords.map(s=>({id:s.id,title:s.title,url:s.url,locator:s.locators})));}
 }
 assert.deepEqual(Object.keys(manifest.files).sort(),['articles.json','claim-audit.json','geographic-audit.json','image-manifest.json','rights-audit.json'].sort());
 for(const [f,h] of Object.entries(manifest.files)) assert.equal(sha(f),h);
}
check(p,im,rights,claims,geo,m);
const py=spawnSync('python',['-c',`from PIL import Image
import sys
from pathlib import Path
root=Path(sys.argv[1])
for n in sys.argv[2:]:
 for f in (root/'original-images'/f'{n}.png',root/'images'/f'{n}.webp'):
  with Image.open(f) as img:
   img.load()
   assert img.width==img.height
   if f.suffix=='.webp': assert img.size==(900,900) and img.format=='WEBP'
   else: assert img.format=='PNG'
print('PASS original and delivery actual image decoding 34/34')
`,d,...nums],{encoding:'utf8'});
assert.equal(py.status,0,py.stderr); process.stdout.write(py.stdout);
const tests=[
 ['release toggle',x=>x[0].releaseAllowed=true],
 ['held injection',x=>x[0].articles[0].number='P04'],
 ['fake approval',x=>x[2].elements[0].approved=true],
 ['altered claim',x=>x[0].articles[0].claims[0].text='altered'],
 ['altered image hash',x=>x[1].images[0].delivery.sha256='0'.repeat(64)],
 ['coordinate injection',x=>x[0].articles[0].location.lat=33],
 ['missing rights',x=>x[2].elements.pop()],
 ['missing story',x=>x[0].articles[0].body.story.pop()],
 ['unbound story claim',x=>x[0].articles[0].body.story[0].claimIds.push('not-a-claim')],
 ['missing parallel source',x=>delete x[3].claims.find(c=>c.id==='P05-F03').additionalSources],
 ['altered title rights',x=>x[2].elements.find(y=>y.type==='title').value='wrong'],
 ['fake user approval',x=>x[5].userApproval='forged']
];
for(const [name,mutate] of tests){const args=structuredClone([p,im,rights,claims,geo,m]);mutate(args);assert.throws(()=>check(...args));console.log('PASS reject '+name);}
console.log('PASS 17 article revisions, 79 claim rows, 136 rights, 17 images/locations, 2 holds, 0 approvals, 12 rejection cases. Structural only; not independent semantic/legal judgment.');
