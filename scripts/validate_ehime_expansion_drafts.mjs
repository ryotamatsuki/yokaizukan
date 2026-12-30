import fs from 'node:fs';
import assert from 'node:assert/strict';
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
