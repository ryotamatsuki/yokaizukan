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

// Rights state, material element, and actual use must all agree.
// Location text is not a map asset. Map/quotation are separate elements only.
const elementUses = {
  body:['original_text'], lead:['original_text'], quiz:['original_text'],
  mission:['original_text'], location:['original_text'], image:['image','original_image'],
  'image-caption':['original_text'], map:['map'], quotation:['quotation'], 'source-fact':['facts'],
};
const allowedStateUse = (state,useKind) => allowed[state]?.includes(useKind) === true;
const allowedElementUse = (elementId,useKind) => Object.hasOwn(elementUses,elementId) && elementUses[elementId].includes(useKind);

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
    const releasing = p.status !== 'draft';
    if (releasing) {
      assert(c.disposition === 'accepted', p.id + ': not accepted');
      assert(text(p.approvalRef), p.id + ': approval required');
      const review=p.selectionReview;
      assert(review && text(review.reviewer) && text(review.producer) && review.reviewer!==review.producer && text(review.date) && text(review.recordRef), 'independent selection review missing');
      for (const k of ['independence','localSpecificity','evidence','rights','geography','editorial']) assert.equal(review.decisions?.[k], 'pass', 'selection gate not passed: '+k);
      const scores=review.editorialScores;
      assert(scores && ['localSpecificity','evidence','originality','childReadability','structure'].every(k=>[1,2].includes(scores[k])), 'editorial rubric incomplete');
      assert(['localSpecificity','evidence','originality','childReadability','structure'].reduce((sum,k)=>sum+scores[k],0)>=8, 'editorial score below 8');
      assert(p.approval && p.approval.ref===p.approvalRef && text(p.approval.date) && text(p.approval.approver) && p.approval.articleId===p.id, 'user approval record not tied to article');
    }
    for (const key of ['evidenceSourceIds','claimIds','elementIds','rightsIds']) {
      assert(Array.isArray(p[key]) && p[key].every(text) && new Set(p[key]).size === p[key].length, p.id + ': invalid or duplicate ' + key);
    }
    assert(Array.isArray(p.evidenceSourceIds) && p.evidenceSourceIds.length, 'evidence required');
    const evidence = new Set(p.evidenceSourceIds);
    for (const sid of evidence) {
      const s = lookup(sources, sid, 'source');
      assert(s.role === 'evidence' && text(s.locator) && text(s.verifiedScope), 'evidence metadata incomplete: ' + sid);
      if (releasing) assert(s.verified===true,'evidence not verified: '+sid);
    }
    assert(Array.isArray(p.claimIds) && p.claimIds.length, 'claims required');
    assert.deepEqual(new Set(p.claimIds), new Set(data.claims.filter(x=>x.articleId===p.id).map(x=>x.id)), 'claim manifest must cover all registered claims');
    for (const cid of p.claimIds) {
      const cl = lookup(claims, cid, 'claim');
      assert(cl.articleId === p.id && text(cl.statement) && text(cl.reviewNote), 'claim structure invalid');
      if (releasing) assert(cl.verificationStatus==='verified' && text(cl.reviewer) && cl.reviewer!==p.selectionReview.producer && text(cl.reviewedAt),'claim not independently verified');
      assert(Array.isArray(cl.sourceIds) && cl.sourceIds.length, 'claim without evidence');
      for (const sid of cl.sourceIds) assert(evidence.has(sid) && text(cl.locatorBySource?.[sid]), 'claim locator absent or discovery');
    }
    assert(Array.isArray(p.elementIds) && p.elementIds.length, 'elements required');
    assert(Array.isArray(p.rightsIds) && p.rightsIds.length, 'rights required');
    const elements = new Set();
    for (const rid of p.rightsIds) {
      const r = lookup(rights, rid, 'rights');
      assert(r.articleId === p.id && text(r.basis) && text(r.checkedAt) && text(r.reviewer), 'rights metadata missing');
      if (releasing) {
        assert(r.reviewed===true && r.reviewer!==p.selectionReview.producer,'independent rights review missing');
        assert(allowedStateUse(r.state,r.useKind), 'rights use prohibited: ' + rid);
        assert(allowedElementUse(r.elementId,r.useKind), 'rights element/use mismatch: ' + rid);
        if(r.elementId==='image') assert(text(r.assetPath) && /^[a-f0-9]{64}$/.test(r.assetSha256??''),'reviewed image rights missing asset identity: '+rid);
      }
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
    if(releasing) {
      assert(loc.reviewed===true && text(loc.reviewer) && loc.reviewer!==p.selectionReview.producer && text(loc.reviewedAt), 'location independent review missing');
      if(loc.precision==='unknown') assert(loc.lat==null && loc.lng==null,'unknown location must not have invented pin');
    }
  }
  return { candidates: candidates.size, publication: articles.size };
}

function fixture() {
  return {candidates:[{id:'fixture',disposition:'accepted'}],
    sources:[{id:'s',role:'evidence',verified:true,locator:'p1',verifiedScope:'fixture'}],
    claims:[{id:'c',articleId:'a',statement:'synthetic claim',sourceIds:['s'],locatorBySource:{s:'p1'},verificationStatus:'verified',reviewNote:'fixture',reviewer:'reviewer',reviewedAt:'fixture'}],
    rights:[{id:'r',articleId:'a',elementId:'body',state:'facts_only',useKind:'original_text',basis:'synthetic',checkedAt:'fixture',reviewer:'reviewer',reviewed:true}],
    locations:[{id:'l',articleId:'a',precision:'regional',sourceIds:['s'],reviewNote:'fixture',checkedAt:'fixture',reviewed:true,reviewer:'reviewer',reviewedAt:'fixture'}],
    publication:[{articleId:'a',candidateId:'fixture',status:'approved',approvalRef:'synthetic',approval:{ref:'synthetic',date:'fixture',approver:'synthetic-user',articleId:'a'},selectionReview:{reviewer:'reviewer',producer:'producer',date:'fixture',recordRef:'synthetic',decisions:{independence:'pass',localSpecificity:'pass',evidence:'pass',rights:'pass',geography:'pass',editorial:'pass'},editorialScores:{localSpecificity:2,evidence:2,originality:2,childReadability:1,structure:1}},evidenceSourceIds:['s'],claimIds:['c'],elementIds:['body'],rightsIds:['r'],locationId:'l'}]};
}
if (process.argv.includes('--self-test')) {
  validateLedger(fixture());
  const matrix = {facts_only:['facts','original_text'], original_verified:['original_text','original_image'], public_domain_verified:['facts','quotation','image','map'], licensed_verified:['facts','quotation','image','map'], permission_verified:['facts','quotation','image','map'], quotation_reviewed:['quotation'], pending:[], blocked:[], unknown:[]};
  const kinds = ['facts','quotation','image','map','original_text','original_image'];
  let matrixCases = 0;
  for (const [state, valid] of Object.entries(matrix)) {
    for (const useKind of kinds) {
      assert.equal(allowedStateUse(state,useKind),valid.includes(useKind),state + '/' + useKind);
      matrixCases++;
    }
  }
  console.log('PASS: rights state/use matrix ' + matrixCases + ' cases');
  // Independent expectations, not generated from elementUses.
  const expectedElementKinds = {body:['original_text'],lead:['original_text'],quiz:['original_text'],mission:['original_text'],location:['original_text'],image:['image','original_image'],'image-caption':['original_text'],map:['map'],quotation:['quotation'],'source-fact':['facts'],unknown:[]};
  let elementCases=0;
  const validStateForKind={facts:'facts_only',quotation:'quotation_reviewed',image:'licensed_verified',map:'licensed_verified',original_text:'facts_only',original_image:'original_verified'};
  for (const [elementId,valid] of Object.entries(expectedElementKinds)) {
    for (const useKind of kinds) {
      const x=fixture();
      x.publication[0].elementIds=[elementId];
      Object.assign(x.rights[0],{elementId,useKind,state:validStateForKind[useKind],assetPath:'fixture.webp',assetSha256:'a'.repeat(64)});
      if (valid.includes(useKind)) validateLedger(x);
      else assert.throws(()=>validateLedger(x),/rights element\/use mismatch/);
      elementCases++;
    }
  }
  console.log('PASS: rights element/use matrix '+elementCases+' cases');
  let combinedCases=0;
  for(const [state,stateKinds] of Object.entries(matrix)) {
    for(const [elementId,elementKinds] of Object.entries(expectedElementKinds)) {
      for(const useKind of kinds) {
        const x=fixture();x.publication[0].elementIds=[elementId];
        Object.assign(x.rights[0],{elementId,useKind,state,assetPath:'fixture.webp',assetSha256:'a'.repeat(64)});
        if(stateKinds.includes(useKind)&&elementKinds.includes(useKind)) validateLedger(x);
        else assert.throws(()=>validateLedger(x),state+'/'+elementId+'/'+useKind);
        combinedCases++;
      }
    }
  }
  console.log('PASS: combined rights state/element/use matrix '+combinedCases+' cases');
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
    ['missing selection review',x=>delete x.publication[0].selectionReview],
    ['self selection review',x=>x.publication[0].selectionReview.reviewer='producer'],
    ['failed candidate decision',x=>x.publication[0].selectionReview.decisions.independence='hold'],
    ['editorial score under 8',x=>x.publication[0].selectionReview.editorialScores.originality=1],
    ['zero editorial rubric',x=>x.publication[0].selectionReview.editorialScores.originality=0],
    ['mismatched approval article',x=>x.publication[0].approval.articleId='other'],
    ['self claim review',x=>x.claims[0].reviewer='producer'],
    ['self rights review',x=>x.rights[0].reviewer='producer'],
    ['unreviewed location',x=>x.locations[0].reviewed=false],
    ['unknown location pin',x=>Object.assign(x.locations[0],{precision:'unknown',lat:33,lng:132})],
    ['draft dangling source',x=>{x.publication[0].status='draft';x.claims[0].sourceIds=['missing']}],
  ];
  for (const [label, mutate] of rejectionTests) {
    const x=fixture(); mutate(x); assert.throws(()=>validateLedger(x),label); console.log('PASS reject: '+label);
  }
  console.log('PASS: positive synthetic fixture and ' + rejectionTests.length + ' rejection tests');
}
