import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const base = 'docs/ehime-expansion/';
const read = (p) => JSON.parse(fs.readFileSync(base+p,'utf8'));
const pack = read('rights-ready/articles.json');
const legacyClaims = read('rc2-final/claim-audit.json').articles;
const legacyRights = read('rc2-final/rights-audit.json').elements;
const hash = (a) => {
  const { revisionSha256, ...content } = a;
  return crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex');
};
const ids = (rows, key) => rows.map(x=>x[key]).sort();
function check(p) {
  assert.equal(p.schemaVersion,1);
  assert.equal(p.releaseAllowed,false);
  assert.equal(p.articles.length,19);
  assert.deepEqual(ids(p.articles,'articleId'),ids(legacyClaims,'articleId'));
  assert.deepEqual(ids(p.articles,'number'),ids(legacyClaims,'number'));
  assert.equal(p.reconciliation.length,133);
  assert.deepEqual(ids(p.reconciliation,'legacyId'),ids(legacyRights,'id'));
  assert.equal(p.mapDispositions.length,19);
  assert.deepEqual(ids(p.mapDispositions,'articleId'),ids(legacyClaims,'articleId'));
  for (const a of p.articles) {
    assert.equal(a.revisionSha256,hash(a));
    const held = a.number==='P04';
    assert.equal(a.status,held?'hold_original_unread':a.number==='P18'?'hold_duplicate_review':'pending_independent_review');
    for(const k of ['published','independentApproved','userApproved']) assert.equal(a[k],false);
    assert.deepEqual(a.assets,[]);
    assert.deepEqual(a.quotations,[]);
    assert.equal(a.coordinates,null);
    assert.equal(a.rights.independentReviewer,null);
    assert.equal(a.rights.approval,null);
    for(const k of ['thirdPartyTextCopied','thirdPartyImagesUsed','thirdPartyMapDataUsed']) assert.equal(a.rights[k],false);
    assert.equal(a.source.access,held?'index_only_original_unread':'web_text_observed');
    assert.equal(a.source.notOriginal,true);
    assert.ok(a.source.locator && a.source.checkedAt && a.remaining);
    const old = legacyRights.find(e=>e.articleId===a.articleId);
    assert.ok(old.sourceRecords.some(s=>s.id===a.source.id&&s.url===a.source.url&&s.title===a.source.title));
    assert.equal(a.rights.method,held?'no_public_content':'original_explanation_of_facts');
    if (held) {assert.deepEqual(a.facts,[]);assert.equal(a.editorial,null);assert.equal(a.region,null);}
    else {
      assert.ok(a.facts.length&&a.region&&a.editorial.lead&&a.editorial.quiz.question&&a.editorial.quiz.answer&&a.editorial.mission);
      assert.equal(new Set(ids(a.facts,'id')).size,a.facts.length);
      for(const f of a.facts) {assert.equal(f.sourceId,a.source.id);assert.ok(f.text);}
      assert.ok(a.editorial.quiz.claimIds.length);
      for(const id of a.editorial.quiz.claimIds) assert.ok(a.facts.some(f=>f.id===id));
    }
  }
  const fields={body:'facts',lead:'editorial.lead',quiz:'editorial.quiz',mission:'editorial.mission',location:'region'};
  for(const r of p.reconciliation) {
    const old=legacyRights.find(e=>e.id===r.legacyId);
    assert.equal(r.articleId,old.articleId);assert.equal(r.elementId,old.elementId);
    const a=p.articles.find(a=>a.articleId===r.articleId);
    const d=a.number==='P04'?'held_no_content':fields[r.elementId]?'replaced_pending_review':'omitted';
    assert.equal(r.disposition,d);
    assert.equal(r.replacement,d==='replaced_pending_review'?'articles/'+a.number+'/'+fields[r.elementId]:null);
    assert.equal(r.independentApproved,false);
  }
  for(const m of p.mapDispositions) {assert.equal(m.disposition,'omitted_no_map_data_or_pin');assert.equal(m.independentApproved,false);}
}
check(pack);
const failures=[
 ['public flag',x=>x.releaseAllowed=true],
 ['article approval',x=>x.articles[0].independentApproved=true],
 ['user approval',x=>x.articles[0].userApproved=true],
 ['quotation',x=>x.articles[0].quotations.push('sample')],
 ['image',x=>x.articles[0].assets.push('external.jpg')],
 ['coordinates',x=>x.articles[0].coordinates=[1,2]],
 ['source URL substitution',x=>x.articles[0].source.url='https://example.com'],
 ['claim edit',x=>x.articles[0].facts[0].text+=' changed'],
 ['original unread promotion',x=>x.articles[3].status='pending_independent_review'],
 ['duplicate hold promotion',x=>x.articles[17].status='pending_independent_review'],
 ['missing legacy right',x=>x.reconciliation.pop()],
 ['map approval',x=>x.mapDispositions[0].independentApproved=true],
 ['missing article',x=>x.articles.pop()]
];
for(const [name,mutate] of failures){const changed=structuredClone(pack);mutate(changed);if(name!=='claim edit')for(const a of changed.articles)a.revisionSha256=hash(a);assert.throws(()=>check(changed),name);console.log('PASS reject '+name);}
console.log('PASS 19 IDs; 133 legacy elements; 19 map dispositions; 18 draft texts; 17 pending, 2 held; 0 approvals; 13/13 negative tests');
console.log('Scope: structural and revision checks only; not legal clearance, semantic review, or release approval.');

