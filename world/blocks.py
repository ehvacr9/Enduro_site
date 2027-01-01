"""Extract building rings and street furniture by 400 m tile, packaged in 4 km blocks."""
from pathlib import Path
import json,osmium as osm
from collections import defaultdict,Counter
from pyproj import Transformer
transform=Transformer.from_crs(4326,3826,always_xy=True).transform
blocks=defaultdict(lambda:defaultdict(list))
stats=Counter()
def xy(p):
    x,z=transform(p.lon,p.lat)
    return round(x-270000),round(2786000-z)
def put(x,z,record):
    i,j=x//400,z//400
    blocks[f'{i//10}_{j//10}'][f'{i}_{j}'].append(record)
    stats[record[0]]+=1
def inside(p):return 121.12<p.lon<121.69 and 24.83<p.lat<25.21
class Scene(osm.SimpleHandler):
    def node(self,n):
        h=n.tags.get('highway')
        k={'traffic_signals':1,'crossing':2,'street_lamp':3,'bus_stop':4}.get(h)
        if k and inside(n):
            x,z=xy(n)
            put(x,z,[k,x,z])
    def way(self,w):
        if not w.tags.get('building') or len(w.nodes)<4 or not w.is_closed() or not inside(w.nodes[0]):return
        pts=list(dict.fromkeys(map(xy,w.nodes)))
        if len(pts)<3:return
        x,z=map(lambda v:round(sum(v)/len(v)),zip(*pts))
        try:h=float(w.tags.get('height','').rstrip(' m')) or None
        except ValueError:h=None
        try:levels=float(w.tags.get('building:levels',''))
        except ValueError:levels=0
        if not h:h=levels*3.3 if levels else (4 if w.tags['building'] in ('shed','garage','industrial','roof') else 6+w.id%5*3)
        put(x,z,[0,round(max(2,min(h,510))),w.id%7,[v for pt in pts for v in pt]])
Scene().apply_file('test-results/geo/roads.osm.pbf',locations=True,idx='sparse_mem_array')
out=Path('src/blocks')
out.mkdir(exist_ok=True)
for key,tiles in sorted(blocks.items()):
    (out/(key+'.js')).write_text('document.currentScript.tiles='+json.dumps(tiles,separators=(',',':'))+';\n',encoding='utf8')
(out/'index.json').write_text(json.dumps(sorted(blocks)))
print(stats,len(blocks))
