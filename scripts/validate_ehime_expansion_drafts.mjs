import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validateLedger } from './validate_ehime_expansion_ledger.mjs';

const read = name => JSON.parse(fs.readFileSync('docs/ehime-expansion/' + name, 'utf8'));
const baseline = read('baseline.json');
const candidates = read('candidate-discovery.json').candidates;
const municipal = read('municipality-research.json').municipalities;
const priority = read('priority-research.json');
const draft = read('pilot-ledger.json');
const byId = new Map(candidates.map(c => [c.id, c]));
assert.equal(byId.size, candidates.length, 'duplicate candidate id');
assert.equal(municipal.length, 20);
assert.equal(new Set(municipal.map(m=>m.code)).size, 20);
for (const m of municipal) {
  assert.deepEqual(new Set(m.candidateIds), new Set(candidates.filter(c=>c.municipalityCodes.includes(m.code)).map(c=>c.id)), 'municipal coverage mismatch '+m.code);
}
assert(candidates.every(c=>c.disposition === 'pending' && c.publication === 'not_approved' && c.rights === 'pending'));
for (const c of candidates) {
  const a = c.firstPassDuplicateAudit;
  assert(a.scope && a.note && c.dispositionReason && c.discoveryUrls.length && c.sourceHints.length);
  assert(a.coreIdsOfConcern.every(id=>baseline.coreIds.includes(id)));
  assert(a.legacyIdsOfConcern.every(id=>baseline.oldAuditIds.includes(id)));
  assert(a.otherCandidateIdsOfConcern.every(id=>byId.has(id) && id!==c.id));
}
assert.equal(priority.status,'research_priority_only_not_approval');
assert.equal(priority.priority.length, 19);
assert.equal(new Set(priority.priority.map(c=>c.candidateId)).size, 19);
for (const row of priority.priority) {
  const c=byId.get(row.candidateId);
  assert(c && c.firstPassRecommendation==='priority_for_research' && c.observations.length);
  assert.equal(row.disposition,'pending');
}
assert(municipal.every(m=>m.alternativeResultStatus==='individual_section_or_card_observed' && m.alternativeLocator && m.independentPathScope));
assert(municipal.filter(m=>!m.indexListed).every(m=>m.indexOmission && m.fallbackPaths?.length>=2));
assert(candidates.filter(c=>c.firstPassRecommendation!=='regional_record_or_merge_review').length>=40);
const additional = [...fs.readFileSync('docs/ehime-expansion/priority-drafts.md','utf8').matchAll(/^## P\d+ .*? \(([a-z-]+)\)$/gm)].map(m=>m[1]);
assert.equal(additional.length,14);
assert.deepEqual(new Set(additional),new Set(priority.priority.slice(5).map(x=>x.candidateId)));
const extra=read('priority-draft-ledger.json');
validateLedger(extra);
assert.equal(extra.publication.length,14);
assert.deepEqual(new Set(extra.publication.map(x=>x.candidateId)),new Set(additional));
assert(extra.rights.every(x=>x.state==='pending' && !x.reviewed));
assert(extra.claims.every(x=>x.verificationStatus==='pending'));
for (const row of extra.publication) {
  assert(row.status==='draft' && !row.approvalRef);
  const copy=structuredClone(extra);
  copy.publication.find(x=>x.articleId===row.articleId).status='published';
  assert.throws(()=>validateLedger(copy));
}
console.log('PASS 14 additional draft ledger records and publication rejection 14/14');
const images = read('pilot-image-manifest.json');
assert.equal(images.status,'draft_only');
assert.deepEqual(new Set(images.assets.map(x=>x.articleId)),new Set(draft.publication.map(x=>x.articleId)));
assert.equal(images.assets.length,5);
for (const i of images.assets) {
  assert(i.path.startsWith('docs/ehime-expansion/pilot-images/') && i.path.endsWith('.webp'));
  const data=fs.readFileSync(i.path);
  assert.equal(data.subarray(0,4).toString(),'RIFF');
  assert.equal(data.subarray(8,12).toString(),'WEBP');
  assert.equal(data.length,i.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),i.sha256);
  assert(i.bytes<=300000 && i.width===900 && i.height===900 && i.caption && i.alt);
  assert(i.referenceImages.length===0 && i.rights==='pending' && !i.reviewed);
}
// RC2: a draft's original illustration has no third-party text-policy URL
// as its purported permission; location is only a text description, not a map.
const validateDraftUtilization = (rights, assets) => {
  for (const row of rights) {
    if (row.elementId === 'location') assert.equal(row.useKind, 'original_text', 'location description is not map material');
    if (['image','image-caption'].includes(row.elementId)) assert.equal(row.basisUrl, null, 'text source policy is not generated-image provenance');
  }
  const normalize = text => text.normalize('NFKC').replace(/\s+/g, '');
  for (const image of assets) {
    assert.notEqual(normalize(image.alt), normalize(image.caption), 'alt and caption must describe different information');
  }
};
const allRights = [...draft.rights, ...extra.rights];
validateDraftUtilization(allRights, images.assets);
const rightsCopy = structuredClone(allRights);
rightsCopy.find(x=>x.elementId==='image').basisUrl='https://example.invalid/text-policy';
assert.throws(()=>validateDraftUtilization(rightsCopy, images.assets));
const locationCopy = structuredClone(allRights);
locationCopy.find(x=>x.elementId==='location').useKind='map';
assert.throws(()=>validateDraftUtilization(locationCopy, images.assets));
const imageCopy = structuredClone(images.assets);
imageCopy[0].alt=imageCopy[0].caption;
assert.throws(()=>validateDraftUtilization(allRights, imageCopy));
console.log('PASS RC2 utilization separation and alt/caption, negative tests 3/3');
console.log('PASS provisional discovery pathways 20/20, extra drafts 14/14, draft image integrity 5/5');
validateLedger(draft);
assert.equal(draft.publication.length, 5);
assert(draft.publication.every(x=>x.status==='draft' && !x.approvalRef));
assert(draft.rights.every(x=>x.state==='pending' && !x.reviewed));
assert(draft.claims.every(x=>x.verificationStatus==='pending'));
for (const row of draft.publication) {
  const copy=structuredClone(draft);
  copy.publication.find(x=>x.articleId===row.articleId).status='published';
  assert.throws(()=>validateLedger(copy));
  console.log('PASS reject premature publishing: '+row.articleId);
}
console.log('PASS draft integrity: '+candidates.length+' candidates, '+municipal.length+' municipal records, '+priority.priority.length+' research priorities, '+draft.publication.length+' pilot drafts; no public candidates');
