"""Build a pending review inventory, not a semantic claim verifier.

Run from the repo: python scripts/inventory_ehime_core_review.py
Reviewers resolve each field via JSON pointer, split compound assertions and
record evidence locators; exact same text in different UI surfaces is retained.
"""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public' / 'data'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output-dir', type=Path, default=ROOT / 'test-results' / 'ehime-core-review')
OUT = parser.parse_args().output_dir
OUT.mkdir(parents=True, exist_ok=True)
FILES = {
    'legends': 'legends', 'articles': 'articles', 'locations': 'locations',
    'ehime_research_v2': 'items', 'evidence_check_table': 'legendEvidence',
    'courses': 'courses', 'sources': 'sources',
}
docs = {k: json.loads((DATA / (k + '.json')).read_text()) for k in FILES}
indexes = {k: {r.get('id', r.get('legendId')): (i, r)
               for i, r in enumerate(docs[k][v])} for k, v in FILES.items()}
rows = []


def add(article_id, category, doc, idx, path, text, refs=(), scope='article-level candidates only'):
    """Retain field identity and sentence hash; no implicit evidence assertion."""
    if not isinstance(text, str) or not text.strip():
        return
    pointer = '/' + FILES[doc] + '/' + str(idx) + '/' + path
    source_text = text.strip()
    parts = [s.strip() for s in re.findall(r'[^。！？]+[。！？]*|[。！？]+', source_text) if s.strip()]
    if not parts:
        parts = [source_text]
    for j, p in enumerate(parts, 1):
        rows.append({
            'articleId': article_id, 'category': category, 'file': doc + '.json',
            'pointer': pointer, 'sentenceIndex': j,
            'sentenceSha256': hashlib.sha256(p.encode()).hexdigest(),
            'textPreview': p, 'candidateSourceIds': '|'.join(dict.fromkeys(refs)),
            'candidateScope': scope,
            'reviewStatus': 'pending_split_and_semantic_review',
        })


for aid, (li, legend) in indexes['legends'].items():
    ai, article = indexes['articles'][legend['articleId']]
    ri, research = indexes['ehime_research_v2'][aid]
    oi, location = indexes['locations'][legend['locationId']]
    ei, evidence = indexes['evidence_check_table'][aid]
    refs = list(dict.fromkeys(legend['sourceIds'] + article['sourceIds'] + research['sourceIds']))
    for field in ('name', 'region', 'municipality', 'type', 'traditionType',
                  'evidenceLabel', 'shortDescription', 'childDescription', 'notes'):
        add(aid, 'legend', 'legends', li, field, legend.get(field), refs)
    for mi, mission in enumerate(legend.get('missions', [])):
        add(aid, 'mission_safety_and_grounding', 'legends', li, f'missions/{mi}', mission, refs)
    for vi, value in enumerate(legend.get('visualFeatures', [])):
        add(aid, 'visual_feature_interpretation', 'legends', li, f'visualFeatures/{vi}', value, refs)
    for qi, quiz in enumerate(legend.get('quiz', [])):
        for field in ('question', 'answer', 'explanation'):
            add(aid, 'quiz', 'legends', li, f'quiz/{qi}/{field}', quiz[field], refs)
        for ci, choice in enumerate(quiz.get('choices', [])):
            add(aid, 'quiz_choice_check_not_assertion', 'legends', li, f'quiz/{qi}/choices/{ci}', choice, refs)
    for field in ('title', 'lead'):
        add(aid, 'article', 'articles', ai, field, article.get(field), article['sourceIds'])
    for si, section in enumerate(article['sections']):
        add(aid, 'article_heading', 'articles', ai, f'sections/{si}/heading', section['heading'], article['sourceIds'])
        for pi, p in enumerate(section['body']):
            add(aid, 'article_body', 'articles', ai, f'sections/{si}/body/{pi}', p, article['sourceIds'])
    add(aid, 'research_lead', 'ehime_research_v2', ri, 'childLead', research.get('childLead'), research['sourceIds'])
    for field in ('region', 'municipality'):
        add(aid, 'research_location', 'ehime_research_v2', ri, f'locality/{field}', research['locality'].get(field), research['sourceIds'])
    for pi, p in enumerate(research['locality'].get('specificPlaces', [])):
        add(aid, 'research_location', 'ehime_research_v2', ri, f'locality/specificPlaces/{pi}', p, research['sourceIds'])
    for bi, record in enumerate(research.get('regionalRecords', [])):
        for field in ('place', 'summary'):
            add(aid, 'research_record', 'ehime_research_v2', ri, f'regionalRecords/{bi}/{field}', record[field], record['sourceIds'], 'existing nested refs; not verified')
    for ci, claim in enumerate(research.get('claims', [])):
        for field in ('label', 'text'):
            add(aid, 'research_claim', 'ehime_research_v2', ri, f'claims/{ci}/{field}', claim[field], claim['sourceIds'], 'existing nested refs; not verified')
    for field in ('checked', 'needsFollowUp'):
        for fi, value in enumerate(evidence.get(field, [])):
            add(aid, 'evidence_note', 'evidence_check_table', ei, f'{field}/{fi}', value, refs)
    for field in ('name', 'region', 'municipality', 'summary', 'locationPrecision'):
        add(aid, 'map_location_text', 'locations', oi, field, location.get(field), refs)
    for ci, course in enumerate(docs['courses']['courses']):
        if aid not in course['legendIds']:
            continue
        course_refs = list(dict.fromkeys(sid for lid in course['legendIds'] for sid in indexes['legends'][lid][1]['sourceIds']))
        for field in ('title', 'time', 'forKids', 'summary'):
            add(aid, 'course_review', 'courses', ci, field, course.get(field), course_refs, 'course-level candidates only; duplicated association')
        for si, stop in enumerate(course['stops']):
            if stop['legendId'] == aid:
                for field in ('title', 'note'):
                    add(aid, 'course_stop_review', 'courses', ci, f'stops/{si}/{field}', stop.get(field), refs)
    for sid in refs:
        si, source = indexes['sources'][sid]
        for field in ('title', 'organization', 'note', 'articleOrSection'):
            add(aid, 'source_display_metadata', 'sources', si, field, source.get(field), [sid], 'registered source self-reference; not verified')
    # Caption/alt are generated by the UI; coordinate values are checked separately.

assert len(indexes['legends']) == 11
keys = {(r['articleId'], r['file'], r['pointer'], r['sentenceIndex']) for r in rows}
assert len(keys) == len(rows)
for r in rows:
    obj = docs[r['file'].removesuffix('.json')]
    for part in r['pointer'].split('/')[1:]:
        obj = obj[int(part)] if isinstance(obj, list) else obj[part]
    assert isinstance(obj, str)
    assert all(s in indexes['sources'] for s in r['candidateSourceIds'].split('|') if s)
# No K05 numerator or denominator is inferred from the mechanically enumerated rows.
with (OUT / 'core-review-inventory.tsv').open('w', encoding='utf-8', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=list(rows[0]), delimiter='\t', lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
stats = {
    'articleCount': len(indexes['legends']),
    'fieldOccurrenceCount': len({(r['articleId'], r['file'], r['pointer']) for r in rows}),
    'sentenceOccurrenceCount': len(rows),
    'byCategory': dict(sorted(Counter(r['category'] for r in rows).items())),
    'byArticle': dict(Counter(r['articleId'] for r in rows)),
    'reviewedClaims': 0, 'verifiedClaims': 0, 'K05Denominator': None,
    'sourceBlobSha256': {k + '.json': hashlib.sha256((DATA / (k + '.json')).read_bytes()).hexdigest() for k in FILES},
}
(OUT / 'core-review-inventory-summary.json').write_text(json.dumps(stats, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(stats, ensure_ascii=False, indent=2))
