// Offline production-admission boundary. No generation/signing of real approvals.
// The deployment operator must provision the two keys and expected reviewed commit
// outside the candidate repository. Until that exists, there is no release.
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { payloadHash, previewMerge, previewPartial28 } from './prototype_ehime_release_pack.mjs';

const CORE_HASH = '8545d2b2927fb587148631440fb92c666c9ab993e0ff34fa1314be5cbebccf60';
const sha = /^[a-f0-9]{64}$/;
const commit = /^[a-f0-9]{40}$/;
const timestamp = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/;
const realDate = s => typeof s === 'string' && timestamp.test(s) && Number.isFinite(Date.parse(s));
const key = pem => {
  const k = createPublicKey(pem);
  assert.equal(k.asymmetricKeyType, 'ed25519');
  return k;
};
export const attestationMessage = record => Buffer.from('ehime-expansion-approval-v1:' + payloadHash(record), 'utf8');

// Only a trusted release service may call this with its provisioned config.
// A candidate-provided key or target commit MUST NOT be used. No keys are
// enrolled in RC2, and the browser still admits only the fixed core.
function verifyAdmission(input, envelopes, externalTrust, partial28) {
  // The core digest is release-code-owned, never supplied by the candidate.
  if (payloadHash(input.core) !== CORE_HASH) return {ok:false,data:null,error:'protected core changed'};
  input = {...input, expectedCoreHash: CORE_HASH};
  const preview=partial28?previewPartial28:previewMerge;
  let registry;
  try {
    assert(externalTrust && commit.test(externalTrust.targetCommit), 'no externally selected reviewed commit');
    assert(partial28 ? externalTrust.releaseMode==='partial28' : externalTrust.releaseMode==null || externalTrust.releaseMode==='full30', 'wrong externally selected release mode');
    const reviewer = key(externalTrust.reviewerPublicKey);
    const owner = key(externalTrust.ownerPublicKey);
    assert.notDeepEqual(reviewer.export({type:'spki',format:'der'}), owner.export({type:'spki',format:'der'}), 'roles must have distinct keys');
    assert(externalTrust.reviewerId && externalTrust.ownerId && externalTrust.reviewerId !== externalTrust.ownerId, 'distinct identities required');
    assert(Array.isArray(envelopes) && envelopes.length === input.manifest.entries.length, 'missing/extra signed approvals');
    registry = new Map();
    for (const e of envelopes) {
      const r = e.record;
      assert(r && r.schemaVersion === 1 && r.targetCommit === externalTrust.targetCommit && sha.test(r.bundleHash), 'wrong signed version');
      assert(r.reviewerId === externalTrust.reviewerId && r.ownerId === externalTrust.ownerId, 'wrong signer');
      assert(realDate(r.reviewedAt) && realDate(r.approvedAt) && Date.parse(r.reviewedAt) <= Date.parse(r.approvedAt), 'invalid approval chronology');
      const p = input.ledger.publication.find(p => p.articleId === r.articleId);
      assert(p && p.approvalRef === r.approvalRef && p.approval.approver === r.ownerId && p.selectionReview.reviewer === r.reviewerId, 'record identity mismatch');
      assert(p.approval.date === r.approvedAt && p.selectionReview.date === r.reviewedAt, 'record date mismatch');
      assert(!registry.has(r.approvalRef), 'duplicate signed approval');
      const message = attestationMessage(r);
      assert(verify(null, message, reviewer, Buffer.from(e.reviewerSignature, 'base64')), 'invalid independent-review signature');
      assert(verify(null, message, owner, Buffer.from(e.ownerSignature, 'base64')), 'invalid user signature');
      registry.set(r.approvalRef, {articleId:r.articleId,bundleHash:r.bundleHash,approval:p.approval,selectionReview:p.selectionReview});
    }
  } catch (error) {
    const fallback = preview(input);
    return {...fallback,error: String(error.message)};
  }
  return preview(input, registry);
}

export function verifiedAdmission(input,envelopes,externalTrust) {
  return verifyAdmission(input,envelopes,externalTrust,false);
}
export function verifiedPartial28Admission(input,envelopes,externalTrust) {
  return verifyAdmission(input,envelopes,externalTrust,true);
}
