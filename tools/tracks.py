"""Generate tram geometry from the same OSM ways cached by tools/berlin.py.
Usage after the Berlin extract step: python3 tools/tracks.py tmp/osm/berlin.osm.pbf
Only geographic polylines and stop flags are retained. The game's service is simulated.
"""
import json
import math
import pickle
import sys
from pathlib import Path
import osmium as osm

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'tmp/osm/berlin.osm.pbf')
# Only load extract.cache created locally by our own Berlin importer.
ways, *_ = pickle.loads((source.parent / 'extract.cache').read_bytes())
tracks = {i: pts for i, tags, pts in ways if tags.get('railway') == 'tram'}
relations = {}
for rel in osm.FileProcessor(str(source), osm.osm.RELATION).with_filter(osm.filter.TagFilter(('route','tram'))):
    line = [m.ref for m in rel.members if m.type == 'w' and m.ref in tracks]
    stops = [m.ref for m in rel.members if m.type == 'n' and m.role.startswith('stop')]
    if len(line)>1:
        relations[rel.id] = (line, set(stops))

# Prefer continuous through services. Assign shared stretches only once.
services = [28270,1981932,2014012,2014013,2015440,2015441,
            2076228,2076231,2077031,2077032,2012421,2012423]
used, out = set(), []
total = 0
for rid in services:
    line, stops = relations[rid]
    groups = []
    prev = None
    for j,k in enumerate(line):
        p = tracks[k]
        if (j+1<len(line) and p[0] in tracks[line[j+1]]) or p[-1] == prev:
            p = p[::-1]
        prev = p[-1]
        if k in used:
            continue
        used.add(k)
        if groups and groups[-1][-1]==p[0]:
            groups[-1].extend(p[1:])
        else:
            groups.append(p[:])
    for g in groups:
        d=sum(math.dist(p[1:],q[1:]) for p,q in zip(g,g[1:]))
        if d < 400:
            continue
        out.append([[x,z,1] if i in stops else [x,z] for i,x,z in g])
        total+=d
game = json.loads(Path('data/berlin.json').read_text())
Path('data/tracks.json').write_text(json.dumps(dict(lines=out,source=game['source'],
    credit=game['credit']),ensure_ascii=False,separators=(',',':')))
print(len(out),'directed sections,',round(total/1000,1),'km of track,',
    sum(v[2]==1 for line in out for v in line if len(v)>2),'stop markers')
