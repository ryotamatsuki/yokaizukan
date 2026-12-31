// Non-runtime, in-memory prototype for M0.5 design validation.
// Never writes a public pack, changes core files, or grants approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validateLedger } from './validate_ehime_expansion_ledger.mjs';

const nonempty = x => typeof x === 'string' && x.trim().length > 0;
const sha256 = data => createHash('sha256').update(data).digest('hex');
const canonical = x => {
  if (Array.isArray(x)) return '[' + x.map(canonical).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',') + '}';
  assert(x !== undefined && (typeof x!=='number' || Number.isFinite(x)), 'non-JSON value');
  return JSON.stringify(x);
};
export const payloadHash = value => sha256(canonical(value));
const index = (items,key,label) => {
  assert(Array.isArray(items), label+': missing array');
  const map=new Map();
  for (const i of items) {
    assert(i && nonempty(i[key]) && !map.has(i[key]), label+': missing/duplicate key');
    map.set(i[key],i);
  }
  return map;
};
const keys = {legends:'id',articles:'id',locations:'id',courses:'id',sources:'id',evidence:'legendId',research:'id'};
const exact = (a,b,label) => assert.deepEqual([...a].sort(),[...b].sort(),label);
const refs = (ids, allowed, label, required=true) => {
  assert(Array.isArray(ids) && (!required || ids.length) && new Set(ids).size===ids.length, label+': invalid references');
  assert(ids.every(id=>allowed.has(id)), label+': unapproved reference');
};
const owned = ['body','lead','quiz','mission','location','image','image-caption'];
const permittedLayers = ['festival_tradition','literary_legend','early_modern_yokai_book','folklore_collection','myth_or_local_text','temple_legend','calendar_custom'];
const noPrivate = x => {
  if (!x || typeof x!=='object') return;
  for (const [k,v] of Object.entries(x)) {
    assert(!['approval','approvalRef','selectionReview','reviewer','reviewNote','verificationStatus','rightsIds','claimIds','disposition','sourceHints','discoveryUrls'].includes(k), 'private review metadata in public payload: '+k);
    noPrivate(v);
  }
};
const coordinates = (location,reviewed) => {
  // Render-specific integration is postponed: only classify what may become a point.
  assert(location.precision===reviewed.precision, 'location precision mismatch');
  assert(location.coordinateRole!=='municipal_office_as_legend', 'office is not a tradition pinpoint');
  const {lat,lng}=location;
  assert((lat==null)===(lng==null),'partial coordinate');
  if (['exact','site'].includes(location.precision)) {
    assert(Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat)<=90 && Math.abs(lng)<=180,'site coordinates required');
    assert.equal(lat,reviewed.lat,'reviewed latitude mismatch');
    assert.equal(lng,reviewed.lng,'reviewed longitude mismatch');
    assert(!location.mapPosition,'legacy mapPosition not permitted for added site');
  } else {
    assert(lat==null && lng==null && !location.mapPosition,'nonpoint precision cannot invent a legacy pin');
  }
};
const sourceShape = s => {
  assert(nonempty(s.title)&&nonempty(s.organization)&&nonempty(s.url),'public source metadata incomplete');
  const u=new URL(s.url);
  assert(['https:','http:'].includes(u.protocol) && !u.username && !u.password,'unsafe source URL');
};
const approvedPath = p => /^public\/assets\/ehime\/expansion\/[a-z0-9-]+\.webp$/.test(p);
const itemSnapshot = (extra,p,asset) => ({
  legend:extra.legends.find(x=>x.id===p.articleId),
  article:extra.articles.find(x=>x.id===p.articleId),
  research:extra.research.find(x=>x.id===p.articleId),
  evidence:extra.evidence.find(x=>x.legendId===p.articleId),
  location:extra.locations.find(x=>x.id===extra.legends.find(l=>l.id===p.articleId)?.locationId),
  sources:extra.sources.filter(s=>p.evidenceSourceIds.includes(s.id)).sort((a,b)=>a.id.localeCompare(b.id)),
  asset
});
export const articlePayloadHash = (extra,p,asset) => payloadHash(itemSnapshot(extra,p,asset));
// Hash every reviewed record, not only the renderable article. Exclude just the
// self-referential hashes. Unexpected record fields are included, fail closed.
const withoutContentHash = x => Object.fromEntries(Object.entries(x??{}).filter(([key])=>key!=='contentHash'));
const byId = (rows,ids) => rows.filter(row=>ids.includes(row.id)).sort((a,b)=>a.id.localeCompare(b.id));
export function reviewBundleHash(extra,ledger,p,asset) {
  return payloadHash({
    version:2, item:itemSnapshot(extra,p,asset),
    publication:{...p,approval:withoutContentHash(p.approval),selectionReview:withoutContentHash(p.selectionReview)},
    candidate:ledger.candidates.find(x=>x.id===p.candidateId),
    sources:byId(ledger.sources,p.evidenceSourceIds),
    claims:byId(ledger.claims,p.claimIds),
    rights:byId(ledger.rights,p.rightsIds),
    location:ledger.locations.find(x=>x.id===p.locationId)
  });
}

// trust is a separate argument controlled by a trusted caller, NOT part of a
// submitted candidate/manifest/ledger. This prototype deliberately has no real
// trust loader or release integration. Only synthetic fixture records exist.
// A production loader must verify real reviewer and user's approval evidence
// independently, authenticate the records and pin the trusted registry.
function verifyTrustedRecord(trust, entry, p, hash) {
  assert(trust instanceof Map,'independent trusted approval registry required');
  const trusted=trust.get(p.approvalRef);
  assert(trusted && trusted.articleId===p.articleId,'trusted approval not found or mismatched article');
  assert.equal(trusted.bundleHash,hash,'trusted reviewed bundle mismatch');
  assert.deepEqual(trusted.approval,p.approval,'trusted user approval record mismatch');
  assert.deepEqual(trusted.selectionReview,p.selectionReview,'trusted independent review record mismatch');
  assert.equal(entry.bundleHash,hash,'manifest reviewed bundle mismatch');
}


// The 28-item partial release is a separate, fixed selection. The full 30-item
// contract remains the default and does not accept shortened manifests.
export const PARTIAL28_IDS = Object.freeze([
  'pilot-seiyo-enko-komainu','pilot-kumakogen-yamanba','pilot-tobe-donko','pilot-masaki-takihime',
  'draft-matsuyama-yugafuchi','draft-imabari-taizakihana','draft-niihama-kojoro','draft-saijo-kizaemon',
  'draft-saijo-ikigi','draft-saijo-yagedani','draft-saijo-ema','draft-saijo-hyotan','draft-kumakogen-nue',
  'draft-tobe-omori-oni','draft-ehime-headless-horse','draft-ehime-nureonago','draft-ainan-notsugo'
]);
function checkedMerge({core, expectedCoreHash, expectedCoreIds, expectedLegacyIds, extra, ledger, manifest, assetBytes}, trust, partial28=false) {
  assert.equal(payloadHash(core),expectedCoreHash,'protected core changed');
  const coreMaps={}, extMaps={};
  for(const [k,id] of Object.entries(keys)) {
    coreMaps[k]=index(core[k],id,'core '+k);
    extMaps[k]=index(extra[k],id,'extra '+k);
    for(const key of extMaps[k].keys()) assert(!coreMaps[k].has(key),'attempt to overwrite core '+k+': '+key);
  }
  exact(coreMaps.legends.keys(),expectedCoreIds,'core legend IDs mismatch');
  for(const k of ['articles','research','evidence']) exact(coreMaps[k].keys(),expectedCoreIds,'core '+k+' mismatch');
  assert(manifest.schemaVersion===2 && manifest.coreCount===11 && manifest.targetTotal===(partial28?28:30),'unexpected release contract');
  const records=index(manifest.entries,'articleId','manifest');
  assert.equal(records.size,partial28?17:19,partial28?'partial28 requires exactly 17 additional entries':'phase1 requires exactly 19 additional entries');
  if(partial28) exact(records.keys(),PARTIAL28_IDS,'partial28 approved selection differs');
  const releaseIds=new Set(records.keys());
  assert(Array.isArray(expectedLegacyIds) && ![...releaseIds].some(id=>expectedLegacyIds.includes(id)),'legacy audit ID cannot silently return as an independent article');
  exact(extMaps.legends.keys(),releaseIds,'legend does not match approved manifest');
  for(const k of ['articles','research','evidence']) exact(extMaps[k].keys(),releaseIds,k+' does not match approved manifest');
  // Course modifications are a separate review; prototype leaves this entire collection untouched.
  assert.equal(extra.courses.length,0,'new courses are not included in this reviewed prototype');
  validateLedger(ledger);
  const pubs=index(ledger.publication,'articleId','ledger publications');
  exact(ledger.publication.filter(p=>p.status!=='draft').map(p=>p.articleId),releaseIds,'approved ledger set differs from manifest');
  const usedLocations=new Set(),usedSources=new Set(),usedAssets=new Set(),usedCandidates=new Set(),usedApprovals=new Set();
  for (const id of releaseIds) {
    const p=pubs.get(id),entry=records.get(id);
    assert(p && p.status!=='draft' && entry.approvalRef===p.approvalRef,'missing matching approval');
    assert(!usedCandidates.has(p.candidateId),'candidate counted twice');usedCandidates.add(p.candidateId);
    assert(!usedApprovals.has(p.approvalRef),'approval reused');usedApprovals.add(p.approvalRef);
    assert(owned.every(k=>p.elementIds.includes(k)),'mandatory rights coverage omitted');
    const l=extMaps.legends.get(id),a=extMaps.articles.get(id),r=extMaps.research.get(id),ev=extMaps.evidence.get(id);
    assert(l.displayInList===true && l.articleId===id && nonempty(l.name)&&nonempty(l.kana)&&nonempty(l.shortDescription)&&nonempty(l.childDescription),'legend content incomplete');
    assert(Array.isArray(l.childItems)&&l.childItems.length===0&&Array.isArray(l.childItemIds)&&l.childItemIds.length===0&&!Object.hasOwn(l,'legacyChildItemIds'),'independent legend has children');
    assert(Array.isArray(l.courseIds)&&l.courseIds.length===0,'new legend must not alter core courses');
    assert(permittedLayers.includes(l.traditionLayer)&&l.traditionLayer===r.traditionType,'tradition type invalid');
    assert(nonempty(a.title)&&nonempty(a.lead)&&Array.isArray(a.sections)&&a.sections.length && a.sections.every(s=>nonempty(s.heading)&&Array.isArray(s.body)&&s.body.length&&s.body.every(nonempty)),'article missing body');
    assert(Array.isArray(l.quiz)&&l.quiz.length&&l.quiz.every(q=>nonempty(q.question)&&Array.isArray(q.choices)&&q.choices.length>=2&&new Set(q.choices).size===q.choices.length&&q.choices.includes(q.answer)&&nonempty(q.explanation)),'quiz invalid');
    assert(Array.isArray(l.missions)&&l.missions.length&&l.missions.every(nonempty),'mission invalid');
    assert(['A','B'].includes(ev.level)&&ev.level===l.evidenceLevel&&Array.isArray(ev.checked)&&ev.checked.length&&Array.isArray(ev.needsFollowUp),'evidence mismatch');
    assert(!Object.hasOwn(r,'needsFollowUp') && nonempty(r.childLead) && nonempty(r.locality?.region)&&nonempty(r.locality?.municipality) && Array.isArray(r.locality.specificPlaces),'research locality/duplication invalid');
    for(const k of ['history','regionalRecords','claims']) assert(['documented','insufficient','not_applicable'].includes(r.coverage?.[k]),'coverage not explicit');
    assert(Array.isArray(r.claims)&&Array.isArray(r.regionalRecords)&&r.claims.length&&r.coverage.claims==='documented','research claims missing');
    if(r.coverage.regionalRecords==='documented') assert(r.regionalRecords.length,'regionalRecords coverage inconsistent');
    if(r.coverage.regionalRecords==='not_applicable') assert(!r.regionalRecords.length,'regionalRecords not applicable but present');
    const allowed=new Set(p.evidenceSourceIds);
    for(const row of [l,a,r]) refs(row.sourceIds,allowed,'article source '+id);
    exact(l.sourceIds,allowed,'legend source coverage');
    for (const row of [...r.claims,...r.regionalRecords]) {
      refs(row.sourceIds,new Set(r.sourceIds),'research nested source');
      if(r.claims.includes(row)) assert(nonempty(row.text)&&nonempty(row.label)&&['A','B'].includes(row.evidenceLevel),'research claim structure');
      else assert(nonempty(row.place)&&nonempty(row.summary),'regional record structure');
    }
    for (const sid of allowed) {
      const src=extMaps.sources.get(sid);
      const reviewed=ledger.sources.find(x=>x.id===sid);
      assert(src && reviewed && src.url===reviewed.url,'source not independently registered or link changed');
      sourceShape(src);usedSources.add(sid);
    }
    const loc=extMaps.locations.get(l.locationId), reviewedLoc=ledger.locations.find(x=>x.id===p.locationId);
    assert(loc && reviewedLoc && loc.id===reviewedLoc.id && nonempty(loc.name)&&nonempty(loc.summary),'missing reviewed location');
    assert(!usedLocations.has(loc.id),'shared location requires separate precision review');
    usedLocations.add(loc.id); coordinates(loc,reviewedLoc);
    assert(approvedPath(l.imagePath)&&nonempty(l.imageAlt)&&nonempty(l.imageCaption),'missing image provenance display');
    const asset=entry.asset;
    assert(asset && asset.path===l.imagePath && /^[a-f0-9]{64}$/.test(asset.sha256) && asset.bytes>0 && asset.bytes<=300000,'image manifest invalid');
    const imageRight=ledger.rights.find(x=>p.rightsIds.includes(x.id)&&x.elementId==='image');
    assert(imageRight && imageRight.assetPath===asset.path && imageRight.assetSha256===asset.sha256,'image rights not tied to exact asset');

    const bytes=assetBytes.get(asset.path);
    assert(Buffer.isBuffer(bytes)&&bytes.length===asset.bytes&&sha256(bytes)===asset.sha256,'image bytes mismatch');
    assert(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP','not WebP header');
    assert(!usedAssets.has(asset.path),'duplicate image path');usedAssets.add(asset.path);
    noPrivate(itemSnapshot(extra,p,asset));
    const hash=articlePayloadHash(extra,p,asset);
    assert(entry.contentHash===hash && p.approval.contentHash===hash && p.selectionReview.contentHash===hash,'reviewed content hash mismatch');
    verifyTrustedRecord(trust,entry,p,reviewBundleHash(extra,ledger,p,asset));
  }
  exact(extMaps.locations.keys(),usedLocations,'extra orphan location');
  exact(extMaps.sources.keys(),usedSources,'extra orphan source');
  exact(assetBytes.keys(),usedAssets,'unapproved or orphan asset');
  // Snapshots are cloned. No disk writes and no runtime hookup.
  const data=Object.fromEntries(Object.keys(keys).map(key=>[key,structuredClone([...core[key],...extra[key]])]));
  return data;
}

// Catch every gate failure; on failure no additional row is returned.
function preview(input, trust, partial28) {
  try { return {ok:true,data:checkedMerge(input,trust,partial28),error:null}; }
  catch (err) {
    // A damaged core is not trustworthy. Return no data rather than leaking it.
    let fallback=null;
    try { if (payloadHash(input.core)===input.expectedCoreHash) fallback=structuredClone(input.core); } catch {}
    return {ok:false,data:fallback,error:String(err.message)};
  }
}

export function previewMerge(input, trust) {
  return preview(input,trust,false);
}
// Simulation only. Never writes to production. The signer boundary must
// explicitly select this release mode; candidate metadata cannot select it.
export function previewPartial28(input, trust) {
  return preview(input,trust,true);
}
