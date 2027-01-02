"""Run with python docs/ehime-expansion/rc28-finalization/verify.py."""
import copy, hashlib, json
from pathlib import Path
root=Path(__file__).resolve().parent
def read(name):
    return json.loads((root/name).read_text())
def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def verify(data):
    articles=data['articles']
    assert data['releaseAllowed'] is False and len(articles)==17
    assert {x['number'] for x in articles}=={f'P{i:02d}' for i in range(1,20) if i not in (4,18)}
    assert len({x['articleId'] for x in articles})==17
    rights=read('rights-audit.json')['elements']
    ev=read('evidence-audit.json')['claims']
    assert len(rights)==187 and len({r['previous'] for r in rights if r['previous']})==136
    assert len({c['id'] for c in ev})==len(ev)
    codes=read('../municipality-code-reference.json')['codes']
    for x in articles:
        n=x['number']
        b=x['body']
        assert x['published'] is False and b['quiz']['choices'].count(b['quiz']['answer'])==1
        assert b['lead'] and b['mission'] and b['background'] and all(y['text'] for y in b['story'])
        g=next(z for z in read('geographic-audit.json')['articles'] if z['number']==n)
        assert [codes[c] for c in g['municipalityCodes']]==g['municipalities']
        for loc in [g,x['research']['location']]:
            assert loc.get('lat') is None and loc.get('lng') is None and not loc.get('mapPin')
        pic=x['image']
        assert hashlib.sha256((root/pic['path']).read_bytes()).hexdigest()==pic['sha256']
        sources={s['id'] for s in x['research']['sourceRecords']}
        rows=[c for c in ev if c['number']==n]
        assert [c['id'] for c in rows]==x['research']['evidenceIds']
        assert all(c['status']=='editorial' or (c['status']=='supported' and c['sourceId'] in sources and c['locator']) for c in rows)
        values=[x['title'],b['story'],b['lead'],b['quiz'],b['mission'],x['research']['location'],pic['sha256'],pic['caption'],b['background'],pic['alt'],x['research']]
        items=[r for r in rights if r['id'].startswith(n+'-')]
        assert [digest(v) for v in values]==[r['valueHash'] for r in items]
        assert all(r['articleHash']==digest(x) and not r['approved'] for r in items)
data=read('revised-articles.json')
verify(data)
print('PASS 17 candidates, 187 uses, evidence links, geography, image hashes')
for case in ['published','coordinate','story','held','source','image']:
    d=copy.deepcopy(data)
    x=d['articles'][0]
    if case=='published':x['published']=True
    if case=='coordinate':x['research']['location']['lat']=33
    if case=='story':x['body']['lead']+='変更'
    if case=='held':x['number']='P04'
    if case=='source':x['research']['sourceRecords']=[]
    if case=='image':x['image']['sha256']='bad'
    try:verify(d)
    except AssertionError:print('PASS reject',case)
    else:raise ValueError(case)

def verify_animation(profiles, animation_uses, dataset, core):
    candidates={x['articleId']:x for x in dataset['articles']}
    core_by_id={x['id']:x for x in core['articles']}
    assert len(profiles)==28 and len({x['id'] for x in profiles})==28
    assert {x['id'] for x in profiles}==set(candidates)|set(core_by_id)
    allowed={'stomp','crowd','wings','drift','rise','trace','halt','follow','stretch','glow','echo','dive'}
    table={(row['id'],row['element']):row for row in animation_uses['uses']}
    expected={(x['id'],field) for x in profiles for field in ('path','profile','motif','asset','storyHeading','atmosphere')}
    assert len(table)==len(animation_uses['uses']) and set(table)==expected
    assert animation_uses['approved']==0
    for x in profiles:
        assert x['profile'] in allowed and x['path'].startswith('M') and x['durationMs']>0
        assert x['tapMs']>0 and x['idleMs']>0 and x['rights']=='pending'
        assert x['reducedMotion']=='static' and x['fallback'] and x['basis']
        if x['id'] in candidates:
            c=candidates[x['id']]
            headings=[s['heading'] for s in c['body']['story']]+['土地と伝承','やってみよう']
            assert set(x['sourceIds'])=={s['id'] for s in c['research']['sourceRecords']}
        else:
            headings=[s['heading'] for s in core_by_id[x['id']]['sections']]
        assert x['storyHeading'] in headings
        a=x['atmosphere']
        assert set(a)=={'kind','x','y','label','basis'}
        assert a['kind'] in {'dust','spark','mist','ripple','trail','echo','snow','leaf','glint'}
        assert 0<=a['x']<=100 and 0<=a['y']<=100 and a['label'] and a['basis']
        for field in ('path','profile','motif','asset','storyHeading','atmosphere'):
            row=table[x['id'],field]
            assert row['value']==x[field] and not row['approved']
profiles=read('animation-manifest.json')
animation_uses=read('animation-rights-audit.json')
core=read('../../../public/data/articles.json')
verify_animation(profiles,animation_uses,data,core)
print('PASS animation IDs, headings, profiles, rights inventory')
for case in ['missing','duplicate','wrong_heading','unknown_profile','bad_atmosphere','rights_approved']:
    q=copy.deepcopy(profiles); u=copy.deepcopy(animation_uses)
    if case=='missing':q.pop()
    if case=='duplicate':q[-1]['id']=q[0]['id']
    if case=='wrong_heading':q[0]['storyHeading']='存在しない'
    if case=='unknown_profile':q[0]['profile']='unknown'
    if case=='bad_atmosphere':q[0]['atmosphere']['kind']='unsupported'
    if case=='rights_approved':u['uses'][0]['approved']=True
    try:verify_animation(q,u,data,core)
    except AssertionError:print('PASS reject animation',case)
    else:raise ValueError(case)
