"""Extract roadside features and traffic lights, using the same PBF as build.py."""
import sys
shopping="--shops" in sys.argv
import osmium as o,json
from pathlib import Path
cache=Path('test-results/geo')
src=str(cache/'roads.osm.pbf')
def inside(p):return (121.43<p.lon<121.55 and 24.93<p.lat<25.06) if shopping else 121.29<p.lon<121.52 and 25.00<p.lat<25.135
def write(out,wid,tags,line):
    out.write(json.dumps([wid,tags,line],ensure_ascii=False,separators=(',',':'))+'\n')
if __name__=='__main__':
    with (cache/('shop-signals.jsonl' if shopping else 'signals.jsonl')).open('w',encoding='utf8') as out:
        for q in o.FileProcessor(src,o.osm.NODE).with_filter(o.filter.TagFilter(('highway','traffic_signals'))):
            if inside(q):write(out,q.id,{'highway':'traffic_signals'},[[q.id,q.lon,q.lat]])
    with (cache/('shops.jsonl' if shopping else 'ways.jsonl')).open('w',encoding='utf8') as out:
        for q in o.FileProcessor(src).with_locations('sparse_mem_array').with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.KeyFilter('highway','building','addr:street','waterway','railway')):
            if len(q.nodes)<2 or not inside(q.nodes[0]):continue
            tags={k:v for k,v in q.tags if k in 'highway building building:levels height lanes name ref oneway access motor_vehicle motorcycle bridge tunnel layer addr:street addr:housenumber waterway railway'.split()}
            write(out,q.id,tags,[[n.ref,n.lon,n.lat] for n in q.nodes])
