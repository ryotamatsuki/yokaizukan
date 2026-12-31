"""RC2 G1/D1: independently sourced code reference, cross-file and derived counts.

Default is read-only validation. --refresh regenerates only machine-derived
progress fields and a bounded Markdown block. Review/approval is never inferred.
"""
import argparse
import copy
import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'docs' / 'ehime-expansion'
BEGIN = '<!-- EXPANSION-PROGRESS-COUNTS:START -->'
END = '<!-- EXPANSION-PROGRESS-COUNTS:END -->'
FILES = ('candidate-discovery', 'municipality-research', 'priority-research',
         'pilot-ledger', 'priority-draft-ledger', 'municipality-code-reference',
         'candidate-municipality-preflight', 'progress')


def read(name):
    return json.loads((BASE / (name + '.json')).read_text())


def rows_by_id(rows, field):
    result = {r[field]: r for r in rows}
    assert len(result) == len(rows), f'duplicate {field}'
    return result


def check_geo(data):
    codes = data['municipality-code-reference']['codes']
    assert len(codes) == 20 and len(set(codes.values())) == 20
    refs = rows_by_id(data['candidate-municipality-preflight']['rows'], 'candidateId')
    candidates = rows_by_id(data['candidate-discovery']['candidates'], 'id')
    municipalities = rows_by_id(data['municipality-research']['municipalities'], 'code')
    assert set(municipalities) == set(codes), 'missing/unknown municipality'
    assert set(refs) == set(candidates), 'candidate geography audit coverage'
    for cid, c in candidates.items():
        ref = refs[cid]
        names = c['municipality'].split('・')
        assigned = c['municipalityCodes']
        assert len(assigned) == len(set(assigned)) and all(code in codes for code in assigned), f'invalid codes: {cid}'
        assert [codes[code] for code in assigned] == names, f'official code/name mismatch: {cid}'
        assert names == ref['names'] and assigned == ref['expectedCodes'], f'candidate geography preflight changed: {cid}'
    for code, row in municipalities.items():
        assert row['municipality'] == codes[code], f'municipality name mismatch: {code}'
        ids = row['candidateIds']
        assert len(ids) == len(set(ids)), f'duplicate reverse index: {code}'
        assert set(ids) == {cid for cid,c in candidates.items() if code in c['municipalityCodes']}, f'reverse index mismatch: {code}'
    priority = rows_by_id(data['priority-research']['priority'], 'candidateId')
    assert set(priority) == {cid for cid,c in candidates.items() if c['firstPassRecommendation']=='priority_for_research'}
    assert all(row['municipality']==candidates[cid]['municipality'] for cid,row in priority.items()), 'priority municipality differs'
    ledger_ids = set()
    for key in ('pilot-ledger','priority-draft-ledger'):
        ledger = data[key]
        cs = rows_by_id(ledger['candidates'],'id')
        loc = rows_by_id(ledger['locations'],'id')
        for pub in ledger['publication']:
            cid = pub['candidateId']
            assert cid in cs and cid in priority and cid not in ledger_ids, f'unknown or duplicate draft candidate: {cid}'
            ledger_ids.add(cid)
            c = candidates[cid]
            for field in ('municipality','municipalityCodes','historicalPlace'):
                assert cs[cid][field] == c[field], f'ledger candidate mismatch: {cid}/{field}'
            assert loc[pub['locationId']]['municipalityCodes'] == c['municipalityCodes'], f'ledger location code mismatch: {cid}'
            # A location may be more specific than the discovery candidate (P02).
            # Corrected historical-place strings are fixed together for this review.
            if c.get('municipalityCodeCorrection'):
                assert loc[pub['locationId']]['historicalPlace'] == c['historicalPlace'], f'corrected location mismatch: {cid}'
        assert set(cs) == {r['candidateId'] for r in ledger['publication']}, f'orphan candidate: {key}'
        assert set(loc) == {r['locationId'] for r in ledger['publication']}, f'orphan location: {key}'
    assert ledger_ids == set(priority), 'priority/draft mismatch'


def derive(data, public_count):
    c = data['candidate-discovery']['candidates']
    m = data['municipality-research']['municipalities']
    pl = data['pilot-ledger']
    ex = data['priority-draft-ledger']
    pubs = pl['publication'] + ex['publication']
    assert public_count == 11, 'RC2 is preapproval: public core must be 11'
    assert all(r['status']=='draft' and not r['approvalRef'] for r in pubs), 'RC2 cannot infer a real approval from ledger flags'
    dispositions = Counter(r['disposition'] for r in c)
    assert set(dispositions) <= {'pending','accepted','rejected','merged'}, 'unknown candidate status'
    assert dispositions['accepted'] == 0, 'RC2 no accepted candidates until explicit reviewed approval'
    rec = Counter(x['firstPassRecommendation'] for x in c)
    assert set(rec) <= {'priority_for_research','regional_record_or_merge_review','hold_for_more_evidence'}
    screened = sum(bool(r.get('firstPassDuplicateAudit') and r.get('dispositionReason') and r.get('discoveryUrls') and r.get('sourceHints')) for r in c)
    return {
        'candidates': {'preliminary':len(c),'accepted':dispositions['accepted'],'pending':dispositions['pending'],
                       'priorityForResearch':rec['priority_for_research'],'regionalOrMergeReview':rec['regional_record_or_merge_review'],
                       'holdForMoreEvidence':rec['hold_for_more_evidence'],'withRecordedObservation':sum(bool(r.get('observations')) for r in c),
                       'withDirectSourceOrNameObservation':sum(any(o['scope']=='individual source section checked' for o in r.get('observations',[])) for r in c)},
        'pilotCounts':{'drafts':len(pl['publication']),'sources':len(pl['sources']),
                       'extractedClaimsPendingIndependentReview':sum(r['verificationStatus']=='pending' for r in pl['claims']),
                       'rightsPending':sum(r['state']=='pending' for r in pl['rights']),'locationProposals':len(pl['locations'])},
        'allDraftCounts':{'drafts':len(pubs),'sources':len(pl['sources'])+len(ex['sources']),
                          'claimRows':len(pl['claims'])+len(ex['claims']),
                          'rightsElements':len(pl['rights'])+len(ex['rights']),
                          'locationProposals':len(pl['locations'])+len(ex['locations']),
                          'approved':0},
        'municipalities':len(m),'firstPassScreened':screened,'publicCount':public_count,
    }


def update_progress(p, d):
    p['candidates'] = d['candidates']
    p['pilot'].update(d['pilotCounts'])
    p['allDraftCounts'] = d['allDraftCounts']
    p['publication']['current'] = d['publicCount']
    p['publication']['newApproved'] = d['allDraftCounts']['approved']
    p['kpis']['K03'].update(status='preliminary_records_screened_not_adoption',
        numerator=d['firstPassScreened'],denominator=d['candidates']['preliminary'],
        pending=d['candidates']['pending'],firstPassScreened=d['firstPassScreened'])
    p['kpis']['K01']['numerator'] = d['publicCount']
    p['kpis']['K02']['numerator'] = d['municipalities']
    return p


def expected_block(d):
    c,p,a=d['candidates'],d['pilotCounts'],d['allDraftCounts']
    return '\n'.join([BEGIN,'## 現在の正本台帳集計（自動生成・編集禁止）',
        '',f"- 現在公開 {d['publicCount']} / 第1段階目標30。新規正式承認 {a['approved']}。",
        f"- 調査市町 {d['municipalities']}/20。候補 {c['preliminary']}、採用 {c['accepted']}、保留 {c['pending']}。",
        f"- 優先調査 {c['priorityForResearch']}、統合検討 {c['regionalOrMergeReview']}、追加資料待ち {c['holdForMoreEvidence']}、観察記録あり {c['withRecordedObservation']}（個別資料または名称の直接観察と記録されたもの {c['withDirectSourceOrNameObservation']}、再取得未確認も別計上）。",
        f"- 試作 {p['drafts']}件・資料 {p['sources']}・暫定主張 {p['extractedClaimsPendingIndependentReview']}・保留権利 {p['rightsPending']}・位置案 {p['locationProposals']}。",
        f"- 全草案 {a['drafts']}件・資料 {a['sources']}・主張台帳行 {a['claimRows']}・権利要素 {a['rightsElements']}・位置案 {a['locationProposals']}。",
        '- 台帳行数・観察記録数は意味的根拠・権利・独立審査の合格数ではない。',END])


def check_progress(data, public_count, markdown):
    d=derive(data,public_count)
    p=data['progress']
    assert p==update_progress(copy.deepcopy(p),d),'progress.json stale derived values; run --refresh'
    assert markdown.count(BEGIN)==markdown.count(END)==1,'missing or duplicate generated progress block'
    assert expected_block(d)==markdown[markdown.index(BEGIN):markdown.index(END)+len(END)],'progress.md stale generated values; run --refresh'
    return d


def self_test(data, public_count, markdown):
    def swap_code(d):
        c=next(x for x in d['candidate-discovery']['candidates'] if x['id']=='ehime-azukiarai')
        c['municipalityCodes'][0]='38442'
        for row in d['municipality-research']['municipalities']:
            if row['code']=='38488': row['candidateIds'].remove(c['id'])
            if row['code']=='38442': row['candidateIds'].append(c['id'])
    def swap_both(d):
        swap_code(d)
        c=next(x for x in d['candidate-discovery']['candidates'] if x['id']=='ehime-azukiarai')
        c['municipality']='伊方町・西条市'
    cases=[
        ('same wrong code in forward and reverse indexes',swap_code),
        ('code and municipality name both changed',swap_both),
        ('unknown code',lambda d:d['candidate-discovery']['candidates'][0].update(municipalityCodes=['99999'])),
        ('missing reverse index row',lambda d:d['municipality-research']['municipalities'].pop()),
        ('duplicate reverse candidate',lambda d:d['municipality-research']['municipalities'][0]['candidateIds'].append(d['municipality-research']['municipalities'][0]['candidateIds'][0])),
        ('ledger location code changed',lambda d:d['priority-draft-ledger']['locations'][0].update(municipalityCodes=['38442'])),
        ('priority municipality name changed',lambda d:d['priority-research']['priority'][0].update(municipality='伊方町')),
        ('review coverage missing',lambda d:d['candidate-municipality-preflight']['rows'].pop()),
        ('stale candidate count',lambda d:d['progress']['candidates'].update(preliminary=52)),
        ('stale pilot claim count',lambda d:d['progress']['pilot'].update(extractedClaimsPendingIndependentReview=14)),
        ('stale all-draft claim count',lambda d:d['progress']['allDraftCounts'].update(claimRows=48)),
        ('stale candidate KPI denominator',lambda d:d['progress']['kpis']['K03'].update(denominator=52)),
        ('fabricated approval',lambda d:d['pilot-ledger']['publication'][0].update(status='approved',approvalRef='fabricated')),
    ]
    for name,mutate in cases:
        other=copy.deepcopy(data);mutate(other)
        try:
            check_geo(other);check_progress(other,public_count,markdown)
        except AssertionError as error:
            print('PASS reject:',name,'—',str(error));continue
        raise AssertionError('incorrect pass: '+name)
    try:check_progress(data,public_count,markdown.replace('候補 54','候補 52',1))
    except AssertionError:print('PASS reject: stale Markdown count')
    else:raise AssertionError('incorrect pass: stale Markdown count')
    print('PASS negative tests:',len(cases)+1)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',action='store_true')
    parser.add_argument('--self-test',action='store_true')
    args=parser.parse_args()
    data={name:read(name) for name in FILES}
    # External table is pinned; updating it requires rechecking the public source.
    assert hashlib.sha256((BASE/'municipality-code-reference.json').read_bytes()).hexdigest()==REFERENCE_SHA256,'external code reference changed; re-review required'
    public_count=len(json.loads((ROOT/'public/data/legends.json').read_text())['legends'])
    check_geo(data)
    markdown=(BASE/'progress.md').read_text()
    if args.refresh:
        d=derive(data,public_count);p=update_progress(data['progress'],d)
        (BASE/'progress.json').write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
        if BEGIN in markdown and END in markdown:
            markdown=markdown[:markdown.index(BEGIN)]+expected_block(d)+markdown[markdown.index(END)+len(END):]
        elif BEGIN not in markdown and END not in markdown:
            marker='| Milestone |'
            pos=markdown.index(marker)
            markdown=markdown[:pos]+expected_block(d)+'\n\n'+markdown[pos:]
        else:raise AssertionError('broken generated progress block')
        (BASE/'progress.md').write_text(markdown)
    d=check_progress(data,public_count,markdown)
    print('PASS official municipality code/name:',len(data['candidate-discovery']['candidates']),'candidates,',d['municipalities'],'municipalities')
    print('PASS derived progress JSON and Markdown:',d)
    if args.self_test:self_test(data,public_count,markdown)


REFERENCE_SHA256 = '2ab57fcba1df4e094ca6a7239fdc2aa636ac95bf8e551bc8c45482e8a2834d4e'
if __name__=='__main__':
    main()
