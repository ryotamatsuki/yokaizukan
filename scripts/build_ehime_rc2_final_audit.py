"""Deterministic documentary inventory. Never grants a semantic or rights approval."""
import argparse, hashlib, json, re
from pathlib import Path
from PIL import Image
P=Path('docs/ehime-expansion'); O=P/'rc2-final'
def read(n): return json.loads((P/(n+'.json')).read_text())
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(n,x):
    path=O/(n+'.json'); value=json.dumps(x,ensure_ascii=False,indent=2)+'\n'
    if args.check: assert path.read_text()==value, f'{path} stale'
    else: path.write_text(value)
args=argparse.ArgumentParser();args.add_argument('--check',action='store_true');args=args.parse_args()
pilot=read('pilot-ledger'); extra=read('priority-draft-ledger')
merged={k:pilot[k]+extra[k] for k in pilot}
sources={s['id']:s for s in merged['sources']}
assets={a['articleId']:a for a in read('pilot-image-manifest')['assets']}
sections={}
for name in ['pilot-drafts','priority-drafts']:
    path=P/(name+'.md')
    for m in re.finditer(r'^## (P\d+) [^\n]*?[（(]([\w-]+)[）)]\n(.*?)(?=^## |\Z)',path.read_text(),re.M|re.S):
        sections[m[2]]=(m[1],str(path),digest(path),m[3].strip())
assert len(sections)==19
claims=[];rights=[];articles=[];geo=[];images=[]
for pub in merged['publication']:
    aid=pub['articleId']; no,path,version,body=sections[pub['candidateId']]
    asset=assets.get(aid)
    c=[x for x in merged['claims'] if x['articleId']==aid]
    rr=[x for x in merged['rights'] if x['articleId']==aid]
    ss=[sources[x] for x in pub['evidenceSourceIds']]
    loc=next(l for l in merged['locations'] if l['id']==pub['locationId'])
    candidate=next(x for x in merged['candidates'] if x['id']==pub['candidateId'])
    assert set(loc['municipalityCodes'])==set(candidate['municipalityCodes'])
    assert not any(loc.get(k) is not None for k in ['lat','lng','mapPosition'])
    assert all(x['verificationStatus']=='pending' for x in c)
    assert all(x['state']=='pending' and not x['reviewed'] for x in rr)
    for x in c:
        claims.append({**x,'draftFile':path,'draftSha256':version,'sourceRecords':[sources[i] for i in x['sourceIds']], 'independentSemanticReview':'未確認'})
    paras=[x for x in body.split('\n\n') if not x.startswith('- ')]
    lead=next((x for x in paras if '仮の導入' in x), paras[0])
    parts={'body':'\n\n'.join(paras),'lead':lead,'quiz':'\n'.join(x for x in body.splitlines() if x.startswith('- クイズ')),'mission':'\n'.join(x for x in body.splitlines() if x.startswith('- ミッション')),'location':'\n'.join(x for x in body.splitlines() if x.startswith('- 地理')),'image':asset['path'] if asset else None,'image-caption':asset['caption'] if asset else None}
    for x in rr:
        e=x['elementId']; ap=Path(asset['path']) if asset and e=='image' else None
        rights.append({**x,'sourceRecords':ss,'actualUse':parts[e], 'targetFile':str(ap) if ap else path,'targetSha256':digest(ap) if ap else version,'creatorOrPublisher':[s['authorOrEditor'] for s in ss], 'actualRightsHolder':'未確定','policyEvidence':'既存basisUrlは調査入口であり許諾ではない','specificLocators':[s['locator'] for s in ss], 'adaptationRisk':'原表現との個別比較・独立審査未完了','independentReviewer':None,'confirmedAt':'2026-12-31','confirmedBy':'制作担当（台帳整備のみ）','judgment':'保留','residual':'権利者・利用条件・表現独立性の確認。画像は原版未取得、独立類似性審査待ち。' if e=='image' else '実利用範囲と権利根拠の独立確認待ち','assetManifest':asset if e in ['image','image-caption'] else None})
    articles.append({'number':no,'articleId':aid,'file':path,'sha256':version,'draftTextInventory':body,'claimIds':[x['id'] for x in c], 'fullExtraction':'未確認','semanticCoverage':'未確認','duplicateReview':candidate['firstPassDuplicateAudit'],'independentReview':None,'publication':'not_approved'})
    geo.append({**loc,'number':no,'candidateId':pub['candidateId'],'codeMatch':True,'sourceRecords':[sources[i] for i in loc['sourceIds']],'pinAllowed':False,'semanticReview':'未確認'})
    if asset:
        with Image.open(asset['path']) as im:
            im.load(); assert im.format=='WEBP' and im.size==(900,900)
        assert digest(Path(asset['path']))==asset['sha256'] and Path(asset['path']).stat().st_size==asset['bytes']<=300000
        images.append({'articleId':aid,'decoded':True,'size':[900,900],'sha256':asset['sha256'],'bytes':asset['bytes'],'alt':asset['alt'],'caption':asset['caption'],'originalVerified':False,'independentReview':None})
code=read('municipality-code-reference'); rows=read('candidate-municipality-preflight')['rows']
assert len(code['codes'])==20 and len(rows)==54
assert all(sorted(code['codes'][c] for c in r['expectedCodes'])==sorted(r['names']) for r in rows)
assert len(claims)==75 and len(rights)==133 and len(images)==5
dump('claim-audit',{'status':'暫定抽出・独立意味審査未完了','counts':{'registered':len(claims),'approved':0,'completeStatementDenominator':None},'articles':articles,'claims':claims})
dump('rights-audit',{'status':'審査準備・承認0','counts':{'registered':len(rights),'approved':0,'completeSubstantiveReview':0,'plannedSeparateMapData':19},'elements':rights,'uncreatedMapElements':[{'articleId':a['articleId'],'elementId':'map-data','actualUse':None,'state':'pending','reason':'新規地図データ未作成・公開不可。採用確定後、位置・境界出典と利用条件を個別審査。'} for a in articles],'images':images,'policyResearch':{'discoveryOnly':'https://j-folklore.com/ronko/theme/oni/zenkoku','note':'既存参照URLやサイト規約は転載許諾と同義ではない。原資料との権利関係を確定するまで公開不可。'}})
dump('geographic-audit',{'codeReference':code,'candidateCodeRows':rows,'priorityLocations':geo,'counts':{'officialCodes':20,'candidateCodeMatches':54,'priorityLedgerCodeMatches':19,'independentLocationApprovals':0,'newPins':0},'note':'登録名称の照合。旧地名・伝承範囲・精度の独立判断とは別。'})
progress=read('progress')
assert progress['allDraftCounts']=={'drafts':19,'sources':27,'claimRows':75,'rightsElements':133,'locationProposals':19,'approved':0}
print('PASS audit inventory 19 articles, 75 claim rows, 133 rights rows, 19 planned map rows, 20/54/19 code matches, 5 decoded images; no semantic approvals')
# Cross-check machine-counted acceptance rows and progress summary against
# the ledger/logs; subjective judgments intentionally remain outside inference.
matrix=json.loads((O/'acceptance-matrix.json').read_text())
rows={r['id']:r for r in matrix['rows']}
assert len(rows)==len(matrix['rows'])
assert {f'M0.{i}' for i in range(1,6)} | {f'K{i:02d}' for i in range(1,19)} <= rows.keys()
assert all(r['status'] in ['達成','部分達成','未達','未確認','対象外'] for r in rows.values())
final=progress['rc2Final']
assert final['counts']==progress['allDraftCounts'] and final['judgment']==matrix['judgment']
pairs={'C1-matrix':'rightsMatrix','C2-negative':'bindingNegative','C2-signature':'signatureNegative','T1-legacy':'browserExisting','T1-inject':'browserAdded'}
for k,v in pairs.items():
    assert [rows[k]['numerator'],rows[k]['denominator']]==[final[v]['passed'],final[v]['total']]
assert rows['F1-source-link']['denominator']==len(claims)
assert rows['R1-elements']['denominator']==len(rights)
assert rows['G1-codes']['numerator']==final['officialCodes']==len(code['codes'])
assert rows['G1-candidates']['numerator']==final['candidateCodeMatches']==len(read('candidate-municipality-preflight')['rows'])
assert rows['G1-locations']['numerator']==final['priorityLocationRecords']==len(geo)
assert final['independentApproval']==final['userApproval']==0
summary=f"RC2 Final（制作担当）: 既存{final['browserExisting']['passed']}/{final['browserExisting']['total']}、追加{final['browserAdded']['passed']}/{final['browserAdded']['total']}（初回失敗を記録）、権利{final['rightsMatrix']['passed']}/{final['rightsMatrix']['total']}、結合{final['bindingNegative']['passed']}/{final['bindingNegative']['total']}、署名{final['signatureNegative']['passed']}/{final['signatureNegative']['total']}、自治体コード{final['officialCodes']}/{len(code['codes'])}・候補{final['candidateCodeMatches']}/{len(read('candidate-municipality-preflight')['rows'])}・位置台帳{final['priorityLocationRecords']}/{len(geo)}。独立承認{final['independentApproval']}、ユーザー承認{final['userApproval']}。A{matrix['judgment']['A']}、B{matrix['judgment']['B']}、C{matrix['judgment']['C']}。詳細 [acceptance-matrix.json](rc2-final/acceptance-matrix.json)。"
assert summary in (P/'progress.md').read_text()
assert '36 passed' in (O/'test-logs/browser.log').read_text()
assert '2 passed' in (O/'test-logs/browser-injection-retest.log').read_text()
assert '594 cases' in (O/'test-logs/static.log').read_text()
assert '55/55' in (O/'test-logs/static.log').read_text()
assert 'signed rejections 13/13' in (O/'test-logs/static.log').read_text()
print('PASS acceptance/progress/ledger/log counts and five-state status contract')
