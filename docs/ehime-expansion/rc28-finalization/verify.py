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
