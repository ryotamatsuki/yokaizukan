"""Loopback-only integration harness. No preview switch in production."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import json,subprocess,sys
here=Path(__file__).resolve().parent
root=here.parents[2]
subprocess.run([sys.executable,str(here/'verify.py')],check=True)
def read(name):return json.loads((here/(name+'.json')).read_text())
items=read('revised-articles')['articles']
profiles=read('animation-manifest')
assert len(profiles)==len({x['id'] for x in profiles})==28
claims=read('evidence-audit')['claims']
for x in items:
    x['image']['url']='/'+(here/x['image']['path']).resolve().relative_to(root).as_posix()
    x['claims']=[c for c in claims if c['number']==x['number'] and c['status']=='supported']
def replace(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
html=(root/'ehime.html').read_text().replace('11 TALES','28 TALES').replace('11の','28の')
html=replace(html,'</head>','<link rel="stylesheet" href="/scene.css"></head>')
js=(root/'js/ehime.js').read_text()
js=replace(js,'ehimeLegendNotebook','rc28-test-notebook')
js=replace(js,'await loadAllData();','await loadAllData();\n      installPreview(state);')
# Non-point candidates never participate in map marker creation.
js=replace(js,'const placements = getMapMarkerPlacements(state.legends);','const placements = getMapMarkerPlacements(state.legends.filter(legend => !legend.preview));')
marker_block='''      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "map-marker";
      positionMapMarker(marker, location, placements.get(legend.id));
      marker.textContent = legend.name.replace("と", "と ");
      marker.addEventListener("click", () => openDetail(legend.id));
      markerLayer.appendChild(marker);'''
js=replace(js,marker_block,'      if (!legend.preview) {\n'+marker_block+'\n      }')
# View changes should reach the next interactive screen immediately. No production edit.
js=replace(js,'$("#ehimeMain")?.scrollIntoView({ behavior: "smooth", block: "start" });','$("#ehimeMain")?.scrollIntoView({ behavior: "instant", block: "start" });')
# Candidate-only grid reuse: the preview dataset is fixed for the lifetime of the page.
# Cache immutable card elements and their listeners; detach non-matches so DOM counts
# and keyboard traversal continue to represent exactly the current filter.
grid_block='''    grid.innerHTML = state.filteredLegends.map((legend) => legendCardHtml(legend)).join("");
    bindDynamicActions(grid);'''
js=replace(js,grid_block,'''    const cache = grid.__rc28CardCache ??= new Map();
    const cards = state.filteredLegends.map(legend => {
      if (!cache.has(legend.id)) {
        const tpl = document.createElement("template");
        tpl.innerHTML = legendCardHtml(legend).trim();
        const card = tpl.content.firstElementChild;
        bindDynamicActions(card);
        cache.set(legend.id, card);
      }
      return cache.get(legend.id);
    });
    grid.replaceChildren(...cards);''')
# Decode images off the main interaction path; detail tests still await actual decode.
js=replace(js,'loading="lazy" onerror=','loading="lazy" decoding="async" onerror=')
js=replace(js,'    addNotebook(id, false);','    rememberDetailFocus(id);\n    addNotebook(id, false);')
js=replace(js,'function closeDetail() {','function closeDetail() {\n    endScene();')
js=replace(js,'      content.innerHTML = "";\n    }\n  }','      content.innerHTML = "";\n    }\n    restoreDetailFocus();\n  }')
js='(() => {\nconst [items,profiles]='+json.dumps([items,profiles],ensure_ascii=False)+';\n'+(here/'scene.js').read_text()+'\n'+js+'\n})();'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k):super().__init__(*a,directory=str(root),**k)
    def do_GET(self):
        if self.headers.get('Host')!='127.0.0.1:4174':return self.send_error(403)
        path=self.path.split('?')[0]
        pages={'/ehime.html':(html,'text/html'),'/js/ehime.js':(js,'text/javascript'),'/scene.css':((here/'scene.css').read_text(),'text/css')}
        if path in pages:
            data,kind=pages[path];data=data.encode()
            self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8')
            self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        target=Path(self.translate_path(self.path)).resolve()
        if not target.is_file() or not target.is_relative_to(root) or target.relative_to(root).parts[0] not in ['css','public','js','image','docs']:return self.send_error(404)
        if target.is_relative_to(root/'docs') and target.suffix!='.webp':return self.send_error(404)
        super().do_GET()
    def do_HEAD(self):self.send_error(405)
ThreadingHTTPServer(('127.0.0.1',4174),Handler).serve_forever()
