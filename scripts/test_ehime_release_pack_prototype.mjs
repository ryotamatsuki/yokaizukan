// Synthetic QA only. No synthetic record, asset or approval is ever persisted or published.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { previewMerge, previewPartial28, PARTIAL28_IDS, payloadHash, articlePayloadHash, reviewBundleHash } from './prototype_ehime_release_pack.mjs';

const read = path=>JSON.parse(fs.readFileSync(path,'utf8'));
const expected=read('docs/ehime-expansion/baseline.json');
const paths={legends:['legends','legends'],articles:['articles','articles'],locations:['locations','locations'],courses:['courses','courses'],sources:['sources','sources'],evidence:['evidence_check_table','legendEvidence'],research:['ehime_research_v2','items']};
const loadCore=()=>{
  for(const [f] of Object.values(paths)) {
    const path='public/data/'+f+'.json';
    const data=fs.readFileSync(path), blob=Buffer.concat([Buffer.from('blob '+data.length+'\0'),data]);
    assert.equal(createHash('sha1').update(blob).digest('hex'),expected.protectedBlobSha[path], 'core blob mismatch '+path);
  }
  return Object.fromEntries(Object.entries(paths).map(([k,[f,prop]])=>[k,read('public/data/'+f+'.json')[prop]]));
};
const required=['body','lead','quiz','mission','location','image','image-caption'];
const synthetic = (partial28=false) => {
  const core=loadCore(), extra=Object.fromEntries(Object.keys(paths).map(k=>[k,[]]));
  const ledger={candidates:[],sources:[],claims:[],rights:[],locations:[],publication:[]};
  const manifest={schemaVersion:2,coreCount:11,targetTotal:partial28?28:30,entries:[]};
  const assetBytes=new Map(), trusted=new Map();
  const precisions=['exact','site','locality','municipality','regional','broad_historical_area','marine','multiple_locations','unknown'];
  for(let n=1;n<=(partial28?17:19);n++) {
    const id=partial28?PARTIAL28_IDS[n-1]:'synthetic-pack-test-'+n, sid=id+'-source',lid=id+'-location',cid=id+'-claim',approvalRef='SYNTHETIC-TEST-ONLY-'+n;
    const precision=precisions[(n-1)%precisions.length];
    const coord=['site','exact'].includes(precision)?{lat:33,lng:133}:{};
    const path='public/assets/ehime/expansion/'+id+'.webp';
    // A verified local pilot image is used only as in-memory bytes for this synthetic test.
    // Its actual attribution and provenance are not changed, and no copy is written.
    const bytes=fs.readFileSync('docs/ehime-expansion/pilot-images/seiyo-enko-komainu.webp');
    assetBytes.set(path,bytes);
    const asset={path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    ledger.candidates.push({id,disposition:'accepted'});
    ledger.sources.push({id:sid,role:'evidence',verified:true,locator:'synthetic p1',verifiedScope:'fixture only',url:'https://example.invalid/'+id});
    ledger.claims.push({id:cid,articleId:id,statement:'TEST ONLY',sourceIds:[sid],locatorBySource:{[sid]:'synthetic p1'},verificationStatus:'verified',reviewNote:'fixture only',reviewer:'fixture-reviewer',reviewedAt:'fixture-date'});
    for(const k of required) ledger.rights.push({id:id+'-right-'+k,articleId:id,elementId:k,state:k==='image'?'original_verified':'facts_only',useKind:k==='image'?'original_image':'original_text',...(k==='image'?{assetPath:asset.path,assetSha256:asset.sha256}:{}),basis:'fixture only',checkedAt:'fixture-date',reviewer:'fixture-reviewer',reviewed:true});
    ledger.locations.push({id:lid,articleId:id,precision,sourceIds:[sid],reviewNote:'fixture only',checkedAt:'fixture-date',reviewed:true,reviewer:'fixture-reviewer',reviewedAt:'fixture-date',...coord});
    const p={articleId:id,candidateId:id,status:'approved',approvalRef,approval:{ref:approvalRef,date:'fixture-date',approver:'fixture-user-NOT-REAL',articleId:id},selectionReview:{reviewer:'fixture-reviewer',producer:'fixture-writer',date:'fixture-date',recordRef:'SYNTHETIC-REVIEW',decisions:{independence:'pass',localSpecificity:'pass',evidence:'pass',rights:'pass',geography:'pass',editorial:'pass'},editorialScores:{localSpecificity:2,evidence:2,originality:2,childReadability:1,structure:1}},evidenceSourceIds:[sid],claimIds:[cid],elementIds:required,rightsIds:required.map(k=>id+'-right-'+k),locationId:lid};
    ledger.publication.push(p);
    extra.legends.push({id,articleId:id,displayInList:true,name:'テスト専用',kana:'てすと',shortDescription:'テスト用データ',childDescription:'テスト用データ',childItems:[],childItemIds:[],courseIds:[],traditionLayer:'folklore_collection',evidenceLevel:'B',sourceIds:[sid],locationId:lid,imagePath:path,imageAlt:'テスト用',imageCaption:'創作図版テストのみ',quiz:[{question:'TEST',choices:['A','B'],answer:'A',explanation:'TEST ONLY'}],missions:['TEST ONLY']});
    extra.articles.push({id,title:'TEST ONLY',lead:'TEST ONLY',sections:[{heading:'TEST',body:['TEST ONLY']}],sourceIds:[sid]});
    extra.research.push({id,traditionType:'folklore_collection',coverage:{history:'insufficient',regionalRecords:'not_applicable',claims:'documented'},locality:{region:'TEST',municipality:'TEST',specificPlaces:[]},childLead:'TEST ONLY',regionalRecords:[],claims:[{label:'TEST',text:'TEST ONLY',evidenceLevel:'B',sourceIds:[sid]}],sourceIds:[sid]});
    extra.evidence.push({legendId:id,level:'B',checked:['TEST ONLY'],needsFollowUp:[]});
    extra.locations.push({id:lid,name:'TEST ONLY',summary:'TEST ONLY',precision,...coord});
    extra.sources.push({id:sid,title:'SYNTHETIC TEST ONLY',organization:'NOT REAL',url:'https://example.invalid/'+id});
    const hash=articlePayloadHash(extra,p,asset);
    p.approval.contentHash=hash;p.selectionReview.contentHash=hash;
    const bundleHash=reviewBundleHash(extra,ledger,p,asset);
    manifest.entries.push({articleId:id,approvalRef,asset,contentHash:hash,bundleHash});
    // Capture the original fixture review, separately from mutable input.
    trusted.set(approvalRef,structuredClone({articleId:id,bundleHash,approval:p.approval,selectionReview:p.selectionReview}));
  }
  return {input:{core,expectedCoreHash:payloadHash(core),expectedCoreIds:expected.coreIds,expectedLegacyIds:[...expected.oldAuditIds],extra,ledger,manifest,assetBytes},trusted};
};

const {input:valid,trusted:validTrust}=synthetic(), result=previewMerge(valid,validTrust);
assert(result.ok,result.error);
assert.equal(result.data.legends.length,30);
for(const k of Object.keys(paths)) assert.deepEqual(result.data[k].slice(0,valid.core[k].length),valid.core[k],'core mutated '+k);
assert.equal(valid.core.legends.length,11);
assert.equal(result.data.courses.length,valid.core.courses.length);
console.log('PASS synthetic positive in memory: 11 core unchanged + 19 fixture articles = 30; no file output');

// Tests which should fail even if payload hash were refreshed (structural gates run first).
const rejects=[
 ['missing manifest',x=>delete x.manifest],
 ['manifest short',x=>x.manifest.entries.pop()],
 ['duplicate manifest',x=>x.manifest.entries[1]=x.manifest.entries[0]],
 ['legacy audit ID reintroduced',x=>x.expectedLegacyIds.push(x.manifest.entries[0].articleId)],
 ['candidate counted twice',x=>x.ledger.publication[1].candidateId=x.ledger.publication[0].candidateId],
 ['candidate draft',x=>x.ledger.publication[0].status='draft'],
 ['unapproved candidate',x=>x.ledger.candidates[0].disposition='pending'],
 ['rights pending',x=>x.ledger.rights[0].state='pending'],
 ['not independently reviewed',x=>x.ledger.claims[0].reviewer='fixture-writer'],
 ['approval not matching article',x=>x.ledger.publication[0].approval.articleId='wrong'],
 ['approval not matching manifest',x=>x.manifest.entries[0].approvalRef='wrong'],
 ['unapproved legend inserted',x=>x.extra.legends.push({...x.extra.legends[0],id:'unapproved-fixture'})],
 ['core overwrite attempted',x=>x.extra.articles[0].id=x.core.articles[0].id],
 ['orphan article',x=>x.extra.articles.push({...x.extra.articles[0],id:'orphan'})],
 ['missing research',x=>x.extra.research.pop()],
 ['missing evidence',x=>x.extra.evidence.pop()],
 ['missing location',x=>x.extra.locations.pop()],
 ['orphan location',x=>x.extra.locations.push({...x.extra.locations[0],id:'orphan'})],
 ['orphan source',x=>x.extra.sources.push({...x.extra.sources[0],id:'orphan'})],
 ['source unapproved',x=>x.extra.legends[0].sourceIds=['unknown']],
 ['source changed URL',x=>x.extra.sources[0].url='https://example.invalid/changed'],
 ['private review metadata leak',x=>x.extra.research[0].reviewer='private'],
 ['hidden legend',x=>x.extra.legends[0].displayInList=false],
 ['child item accidentally published',x=>x.extra.legends[0].childItems=['old-audit']],
 ['new unreviewed course',x=>x.extra.courses.push({id:'new-course'})],
 ['quiz wrong answer',x=>x.extra.legends[0].quiz[0].answer='X'],
 ['missing mission',x=>x.extra.legends[0].missions=[]],
 ['image path escape',x=>x.extra.legends[0].imagePath='../private.webp'],
 ['image missing alt',x=>delete x.extra.legends[0].imageAlt],
 ['image missing data',x=>x.assetBytes.delete(x.manifest.entries[0].asset.path)],
 ['image bytes changed',x=>x.assetBytes.set(x.manifest.entries[0].asset.path,Buffer.from('bad'))],
 ['orphan image',x=>x.assetBytes.set('orphan',Buffer.from('bad'))],
 ['office pin',x=>x.extra.locations[0].coordinateRole='municipal_office_as_legend'],
 ['site coordinate changed',x=>x.extra.locations[0].lat+=1],
 ['unknown pin',x=>Object.assign(x.extra.locations.find(loc=>loc.precision==='unknown'),{lat:33,lng:133})],
 ['regional legacy fallback',x=>x.extra.locations.find(loc=>loc.precision==='regional').mapPosition={x:50,y:50}],
 ['precision change',x=>x.extra.locations[0].precision='regional'],
 ['text after approval changed',x=>x.extra.articles[0].lead='modified after review'],
 ['review hash missing',x=>delete x.ledger.publication[0].selectionReview.contentHash],
 ['user approval hash missing',x=>delete x.ledger.publication[0].approval.contentHash],
 ['rights element omitted',x=>{const p=x.ledger.publication[0];const id=p.rightsIds.pop();p.elementIds=p.elementIds.slice(0,-1);x.ledger.rights=x.ledger.rights.filter(y=>y.id!==id)}],
 ['C1 reviewer image labeled as text',x=>Object.assign(x.ledger.rights.find(r=>r.elementId==='image'),{state:'facts_only',useKind:'original_text'})],
 ['C1 image rights path mismatch',x=>x.ledger.rights.find(r=>r.elementId==='image').assetPath='public/assets/ehime/expansion/other.webp'],
 ['C1 image rights hash mismatch',x=>x.ledger.rights.find(r=>r.elementId==='image').assetSha256='0'.repeat(64)],
 ['C1 image rights asset missing',x=>delete x.ledger.rights.find(r=>r.elementId==='image').assetSha256],
 ['C2 reviewer claim statement changed',x=>x.ledger.claims[0].statement='unreviewed statement'],
 ['C2 reviewer municipality code changed',x=>x.ledger.locations[0].municipalityCodes=['38442']],
 ['C2 reviewer approver changed',x=>x.ledger.publication[0].approval.approver=x.ledger.publication[0].selectionReview.producer],
 ['C2 source evidence locator changed',x=>x.ledger.sources[0].locator='unreviewed page'],
 ['C2 rights basis changed',x=>x.ledger.rights[0].basis='unreviewed basis'],
 ['C2 candidate municipality changed',x=>x.ledger.candidates[0].municipalityCodes=['38442']],
 ['C2 review score changed',x=>x.ledger.publication[0].selectionReview.editorialScores.childReadability=2],
 ['C2 manifest bundle hash altered',x=>x.manifest.entries[0].bundleHash='0'.repeat(64)],
 ['C2 caller rehashes changed claim',x=>{
   const p=x.ledger.publication[0],e=x.manifest.entries[0];
   x.ledger.claims[0].statement='unreviewed statement with rehash';
   e.bundleHash=reviewBundleHash(x.extra,x.ledger,p,e.asset);
 }],
 ['C2 caller rehashes both payload and approval',x=>{
   const p=x.ledger.publication[0],e=x.manifest.entries[0];
   x.extra.articles[0].lead='changed';p.approval.approver='fake approver';
   e.contentHash=p.approval.contentHash=p.selectionReview.contentHash=articlePayloadHash(x.extra,p,e.asset);
   e.bundleHash=reviewBundleHash(x.extra,x.ledger,p,e.asset);
 }]
];
for(const [label,mutate] of rejects) {
  const {input:x,trusted}=synthetic();mutate(x);const res=previewMerge(x,trusted);
  assert(!res.ok,'incorrect pass: '+label);
  if(label==='private review metadata leak') assert.match(res.error,/private review metadata/);
  if(['text after approval changed','review hash missing','user approval hash missing'].includes(label)) assert.match(res.error,/reviewed content hash mismatch/);
  if(label==='candidate counted twice') assert.match(res.error,/candidate counted twice/);
  if(label.startsWith('C1 reviewer')) assert.match(res.error,/rights element\/use mismatch/);
  if(label.startsWith('C1 image rights')) assert.match(res.error,/image rights not tied to exact asset|reviewed image rights missing asset identity/);
  if(label.startsWith('C2 ') && !label.includes('manifest bundle')) assert.match(res.error,/trusted reviewed bundle mismatch/);
  if(label.includes('manifest bundle')) assert.match(res.error,/manifest reviewed bundle mismatch/);
  assert.deepEqual(res.data,x.core,'partial leaked: '+label);
  assert.equal(res.data.legends.length,11);
  console.log('PASS reject and retain 11: '+label);
}
for(const [label,trust] of [['no trusted registry',undefined],['empty registry',new Map()]]) {
  const {input}=synthetic();const res=previewMerge(input,trust);
  assert(!res.ok && res.data.legends.length===11,label);
  assert.match(res.error,/trusted approval/);console.log('PASS reject and retain 11: '+label);
}
const {input:damaged,trusted:damagedTrust}=synthetic();damaged.core.articles[0].lead='tampered';
assert.deepEqual(previewMerge(damaged,damagedTrust).data,null,'tampered core must not be a fallback');
console.log('PASS reject corrupt core: no data returned');

// Crucial real-data case: there is currently no approved new article.
const {input:real,trusted:realTrust}=synthetic();
const ledgers=['pilot-ledger.json','priority-draft-ledger.json'].map(f=>read('docs/ehime-expansion/'+f));
real.ledger=Object.fromEntries(Object.keys(ledgers[0]).map(k=>[k,ledgers.flatMap(d=>d[k])]));
const actual=previewMerge(real,realTrust);assert(!actual.ok && actual.data.legends.length===11);assert.match(actual.error,/approved ledger set differs from manifest/);
assert(ledgers.flatMap(d=>d.publication).every(x=>x.status==='draft'&&!x.approvalRef));
console.log('PASS real 19 draft records cannot activate release');
console.log('PASS synthetic rejection cases '+rejects.length+'/'+rejects.length+' plus missing/empty trusted registry 2/2, corrupted core and real draft rejection');

// Separate cryptographic trust boundary, entirely synthetic keys/data.
const {generateKeyPairSync,sign}=await import('node:crypto');
const {verifiedAdmission,verifiedPartial28Admission,attestationMessage}=await import('./verify_ehime_approval_attestations.mjs');
const reviewerKey=generateKeyPairSync('ed25519'),ownerKey=generateKeyPairSync('ed25519');
const trustConfig={targetCommit:'a'.repeat(40),reviewerId:'fixture-reviewer',ownerId:'fixture-user-NOT-REAL',
 reviewerPublicKey:reviewerKey.publicKey.export({type:'spki',format:'pem'}),
 ownerPublicKey:ownerKey.publicKey.export({type:'spki',format:'pem'})};
const signedFixture=(partial28=false)=>{
  const {input}=synthetic(partial28);
  const envelopes=input.ledger.publication.map((p,i)=>{
    p.approval.date='2026-01-02T00:00:00Z';p.selectionReview.date='2026-01-01T00:00:00Z';
    const entry=input.manifest.entries[i];
    entry.bundleHash=reviewBundleHash(input.extra,input.ledger,p,entry.asset);
    const record={schemaVersion:1,targetCommit:trustConfig.targetCommit,articleId:p.articleId,approvalRef:p.approvalRef,
      bundleHash:entry.bundleHash,reviewerId:trustConfig.reviewerId,ownerId:trustConfig.ownerId,reviewedAt:p.selectionReview.date,approvedAt:p.approval.date};
    return {record,reviewerSignature:sign(null,attestationMessage(record),reviewerKey.privateKey).toString('base64'),
      ownerSignature:sign(null,attestationMessage(record),ownerKey.privateKey).toString('base64')};
  });
  return {input,envelopes,config:{...trustConfig,...(partial28?{releaseMode:'partial28'}:{})}};
};
let f=signedFixture();assert.equal(verifiedAdmission(f.input,f.envelopes,f.config).data.legends.length,30);
console.log('PASS signed synthetic positive, no real approvals');
const signedRejects=[
 ['missing external trust',f=>f.config=null],
 ['missing envelope',f=>f.envelopes.pop()],
 ['fake owner signature',f=>f.envelopes[0].ownerSignature=f.envelopes[0].reviewerSignature],
 ['fake reviewer signature',f=>f.envelopes[0].reviewerSignature=f.envelopes[0].ownerSignature],
 ['wrong reviewed commit',f=>f.config.targetCommit='b'.repeat(40)],
 ['same role keys',f=>f.config.ownerPublicKey=f.config.reviewerPublicKey],
 ['wrong article',f=>f.envelopes[0].record.articleId='different'],
 ['wrong date',f=>f.envelopes[0].record.approvedAt='2027-01-01T00:00:00Z'],
 ['tamper claim',f=>f.input.ledger.claims[0].statement='different'],
 ['tamper geography',f=>f.input.ledger.locations[0].municipalityCodes=['38442']],
 ['tamper rights ID',f=>f.input.ledger.rights[0].id='different'],
 ['tamper rights state',f=>f.input.ledger.rights[0].state='blocked'],
 ['tamper asset',f=>f.input.assetBytes.set(f.input.manifest.entries[0].asset.path,Buffer.from('bad'))]
];
for(const [name,mutate] of signedRejects){const f=signedFixture();mutate(f);const res=verifiedAdmission(f.input,f.envelopes,f.config);assert(!res.ok,name);assert.deepEqual(res.data,f.input.core,name);console.log('PASS signed rejection: '+name);}
console.log('PASS signed rejections '+signedRejects.length+'/'+signedRejects.length);

{const f=signedFixture();f.input.core.legends[0].name='forged core';f.input.expectedCoreHash=payloadHash(f.input.core);const r=verifiedAdmission(f.input,f.envelopes,f.config);assert(!r.ok);assert.equal(r.data,null);console.log('PASS independent core digest rejects forged fallback');}

// Separate 28-article scenario, using only synthetic texts and synthetic keys.
// Candidate IDs are the fixed selection; no actual approval is produced.
{
 const f=signedFixture(true);
 const r=verifiedPartial28Admission(f.input,f.envelopes,f.config);
 assert(r.ok,r.error);assert.equal(r.data.legends.length,28);
 assert.deepEqual(r.data.legends.slice(0,11),f.input.core.legends);
 assert(!r.data.legends.some(x=>['pilot-kihoku-tanukiiwa','draft-ehime-azukiarai'].includes(x.id)));
 assert(!verifiedAdmission(f.input,f.envelopes,f.config).ok);
 console.log('PASS synthetic signed partial28 selection, 11 unchanged, 2 held IDs excluded, default 30 contract still rejects 28');
}
for(const [label,mutate] of [
 ['no mode',f=>delete f.config.releaseMode],
 ['wrong mode',f=>f.config.releaseMode='full30'],
 ['missing signature',f=>f.envelopes.pop()],
 ['P04 injection',f=>f.input.manifest.entries[0].articleId='pilot-kihoku-tanukiiwa'],
 ['P18 injection',f=>f.input.manifest.entries[0].articleId='draft-ehime-azukiarai'],
 ['claim edit',f=>f.input.ledger.claims[0].statement='modified'],
 ['image edit',f=>f.input.assetBytes.set(f.input.manifest.entries[0].asset.path,Buffer.from('bad'))],
 ['short manifest',f=>f.input.manifest.entries.pop()]
]) {const f=signedFixture(true);mutate(f);const r=verifiedPartial28Admission(f.input,f.envelopes,f.config);assert(!r.ok,label);assert.equal(r.data.legends.length,11);console.log('PASS partial28 rejects '+label);}
{const f=signedFixture(true);assert(!previewPartial28(f.input).ok);console.log('PASS partial28 without trust returns 11');}
