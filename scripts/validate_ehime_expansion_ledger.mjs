import assert from 'node:assert/strict';

const text = (x) => typeof x === 'string' && x.trim().length > 0;
const unique = (arr, label) => {
  assert(Array.isArray(arr), label + ': expected array');
  const map = new Map();
  for (const row of arr) {
    assert(text(row.id), label + ': missing id');
    assert(!map.has(row.id), label + ': duplicate id ' + row.id);
    map.set(row.id, row);
  }
  return map;
};
const lookup = (map, id, label) => {
  assert(map.has(id), label + ': missing ' + id);
  return map.get(id);
};
const allowed = {
  facts_only: ['facts','original_text'],
  original_verified: ['original_text','original_image'],
  public_domain_verified: ['facts','quotation','image','map'],
  licensed_verified: ['facts','quotation','image','map'],
  permission_verified: ['facts','quotation','image','map'],
  quotation_reviewed: ['quotation'],
};

export function validateLedger(data) {
  const candidates = unique(data.candidates, 'candidates');
  const sources = unique(data.sources, 'sources');
  const claims = unique(data.claims, 'claims');
  const rights = unique(data.rights, 'rights');
  const locations = unique(data.locations, 'locations');
  const articles = unique(data.publication.map(x => ({...x,id:x.articleId})), 'publication');
  for (const p of articles.values()) {
    const c = lookup(candidates, p.candidateId, 'candidate');
    assert(['draft','approved','published'].includes(p.status), p.id + ': invalid publication status');
    if (p.status === 'draft') continue;
    assert(c.disposition === 'accepted', p.id + ': not accepted');
    assert(text(p.approvalRef), p.id + ': approval required');
    for (const key of ['evidenceSourceIds','claimIds','elementIds','rightsIds']) {
      assert(Array.isArray(p[key]) && p[key].every(text) && new Set(p[key]).size === p[key].length, p.id + ': invalid or duplicate ' + key);
    }
    assert(Array.isArray(p.evidenceSourceIds) && p.evidenceSourceIds.length, 'evidence required');
    const evidence = new Set(p.evidenceSourceIds);
    for (const sid of evidence) {
      const s = lookup(sources, sid, 'source');
      assert(s.role === 'evidence' && s.verified === true && text(s.locator) && text(s.verifiedScope), 'evidence not verified: ' + sid);
    }
    assert(Array.isArray(p.claimIds) && p.claimIds.length, 'claims required');
    assert.deepEqual(new Set(p.claimIds), new Set(data.claims.filter(x=>x.articleId===p.id).map(x=>x.id)), 'claim manifest must cover all registered claims');
    for (const cid of p.claimIds) {
      const cl = lookup(claims, cid, 'claim');
      assert(cl.articleId === p.id && cl.verificationStatus === 'verified' && text(cl.statement) && text(cl.reviewNote), 'claim not verified');
      assert(Array.isArray(cl.sourceIds) && cl.sourceIds.length, 'claim without evidence');
      for (const sid of cl.sourceIds) assert(evidence.has(sid) && text(cl.locatorBySource?.[sid]), 'claim locator absent or discovery');
    }
    assert(Array.isArray(p.elementIds) && p.elementIds.length, 'elements required');
    assert(Array.isArray(p.rightsIds) && p.rightsIds.length, 'rights required');
    const elements = new Set();
    for (const rid of p.rightsIds) {
      const r = lookup(rights, rid, 'rights');
      assert(r.articleId === p.id && r.reviewed === true && text(r.basis) && text(r.checkedAt) && text(r.reviewer), 'rights review missing');
      assert(allowed[r.state]?.includes(r.useKind), 'rights use prohibited: ' + rid);
      assert(p.elementIds.includes(r.elementId), 'rights element missing from manifest');
      assert(!elements.has(r.elementId), 'duplicate rights element');
      elements.add(r.elementId);
    }
    assert.deepEqual(new Set(p.rightsIds), new Set(data.rights.filter(x=>x.articleId===p.id).map(x=>x.id)), 'rights manifest must cover all registered elements');
    assert.deepEqual(elements, new Set(p.elementIds), 'rights coverage incomplete');
    const loc = lookup(locations,p.locationId,'location');
    assert(loc.articleId === p.id && text(loc.reviewNote) && text(loc.checkedAt) && ['exact','site','locality','municipality','regional','broad_historical_area','marine','multiple_locations','unknown'].includes(loc.precision), 'location precision invalid');
    assert(loc.sourceIds?.length && loc.sourceIds.every(x=>evidence.has(x)), 'location lacks evidence');
    assert(loc.coordinateRole !== 'municipal_office_as_legend', 'office cannot be legend site');
  }
  return { candidates: candidates.size, publication: articles.size };
}

function fixture() {
  return {candidates:[{id:'fixture',disposition:'accepted'}],
    sources:[{id:'s',role:'evidence',verified:true,locator:'p1',verifiedScope:'fixture'}],
    claims:[{id:'c',articleId:'a',statement:'synthetic claim',sourceIds:['s'],locatorBySource:{s:'p1'},verificationStatus:'verified',reviewNote:'fixture'}],
    rights:[{id:'r',articleId:'a',elementId:'body',state:'facts_only',useKind:'original_text',basis:'synthetic',checkedAt:'fixture',reviewer:'fixture',reviewed:true}],
    locations:[{id:'l',articleId:'a',precision:'regional',sourceIds:['s'],reviewNote:'fixture',checkedAt:'fixture'}],
    publication:[{articleId:'a',candidateId:'fixture',status:'approved',approvalRef:'synthetic',evidenceSourceIds:['s'],claimIds:['c'],elementIds:['body'],rightsIds:['r'],locationId:'l'}]};
}
if (process.argv.includes('--self-test')) {
  validateLedger(fixture());
  const matrix = {facts_only:['facts','original_text'], original_verified:['original_text','original_image'], public_domain_verified:['facts','quotation','image','map'], licensed_verified:['facts','quotation','image','map'], permission_verified:['facts','quotation','image','map'], quotation_reviewed:['quotation'], pending:[], blocked:[], unknown:[]};
  const kinds = ['facts','quotation','image','map','original_text','original_image'];
  let matrixCases = 0;
  for (const [state, valid] of Object.entries(matrix)) {
    for (const useKind of kinds) {
      const x = fixture(); Object.assign(x.rights[0], {state,useKind});
      if (valid.includes(useKind)) validateLedger(x); else assert.throws(()=>validateLedger(x),state + '/' + useKind);
      matrixCases++;
    }
  }
  console.log('PASS: rights state/use matrix ' + matrixCases + ' cases');
  const rejectionTests = [
    ['pending rights',x=>x.rights[0].state='pending'],
    ['blocked rights',x=>x.rights[0].state='blocked'],
    ['facts_only cannot copy image',x=>x.rights[0].useKind='image'],
    ['discovery not evidence',x=>x.sources[0].role='discovery'],
    ['unread source',x=>x.sources[0].verified=false],
    ['missing locator',x=>delete x.claims[0].locatorBySource.s],
    ['unknown source',x=>x.claims[0].sourceIds=['missing']],
    ['unapproved candidate',x=>x.candidates[0].disposition='pending'],
    ['missing approval',x=>delete x.publication[0].approvalRef],
    ['unreviewed claim',x=>x.claims[0].verificationStatus='pending'],
    ['unregistered rights',x=>x.publication[0].elementIds.push('image')],
    ['duplicate claim id',x=>x.claims.push(x.claims[0])],
    ['office as site',x=>x.locations[0].coordinateRole='municipal_office_as_legend'],
    ['location without evidence',x=>x.locations[0].sourceIds=[]],
    ['unrecognized publication status',x=>x.publication[0].status='public'],
    ['duplicate manifest claim',x=>x.publication[0].claimIds.push('c')],
    ['unlisted rights record',x=>x.rights.push({...x.rights[0],id:'r2',elementId:'hidden'})],
  ];
  for (const [label, mutate] of rejectionTests) {
    const x=fixture(); mutate(x); assert.throws(()=>validateLedger(x),label); console.log('PASS reject: '+label);
  }
  console.log('PASS: positive synthetic fixture and ' + rejectionTests.length + ' rejection tests');
}
