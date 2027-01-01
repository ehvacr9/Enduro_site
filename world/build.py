"""Rebuild the Linkou base layers from local MOI ZIPs and the Taiwan OSM extract."""
import base64, gzip, hashlib, json, sys, zipfile
from pathlib import Path
from collections import Counter, defaultdict
import numpy as np
from pyproj import Transformer

root=Path(__file__).resolve().parent/'linkou'
cache=Path('test-results/geo')
E,N,W,H=270000,2786000,30000,32000
step,span=20,2000
nx,ny=W//span,H//span
tm=Transformer.from_crs(4326,3826,always_xy=True)
anchors={'forest':[121.361296,25.033748],'coast':[121.31760658433923,25.119673608101554]}
def encode(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def pack(file,raw):
    data=base64.b64encode(gzip.compress(raw,compresslevel=6,mtime=0)).decode()
    file.write_text("document.currentScript.dataset.payload='"+data+"';\n",encoding='ascii')
def digest(f):
    with open(f,'rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()

def terrain():
    heights=np.full((H//step+1,W//step+1),-2147483648,dtype='<i4')
    sources={}
    for city in ['桃園市','新北市','臺北市']:
        path=cache/(city+'.zip')
        count=0
        with zipfile.ZipFile(path) as z:
            for name in sorted(z.namelist()):
                if not name.lower().endswith('.grd'):continue
                hdr=z.read(name[:-3]+'hdr').decode('cp950',errors='replace').splitlines()
                assert hdr[2].startswith('TWD97') and hdr[3]=='TWVD2001' and hdr[5:7]==['20','20']
                x,y=map(int,hdr[10:12])
                if x>E+W or y>N or x+5000<E or y+5000<N-H:continue
                a=np.fromstring(z.read(name),sep=' ').reshape(-1,3)
                assert np.isfinite(a).all()  # Some sheets include an extra edge column beyond the declared count.
                e,n,h=a.T
                keep=(e>=E)&(e<=E+W)&(n<=N)&(n>=N-H)&(h>-100)&(h<4000)
                if not np.any(keep):continue
                assert np.all(e[keep]%step==0) and np.all(n[keep]%step==0)
                u,v=(e[keep].astype(int)-E)//step,(N-n[keep].astype(int))//step
                heights[v,u]=np.rint(h[keep]*100).astype(int)
                count+=1
        sources[city]=[count,digest(path)]
    valid=heights!=-2147483648
    print(sources,valid.sum(),heights[valid].min(),heights.max())
    # Adjacent tiles share the last sample. Keep no-data separate from sea-level zero.
    (root/'terrain').mkdir(exist_ok=True)
    for j in range(ny):
        for i in range(nx):
            tile=heights[j*100:j*100+101,i*100:i*100+101]
            pack(root/'terrain'/f'{i}-{j}.js',tile.tobytes())
    pack(root/'overview.js',heights.tobytes())
    meta=dict(east=E,north=N,width=W,height=H,span=span,step=step,anchors=anchors,valid=int(valid.sum()),sources=sources)
    (root/'terrain.json').write_bytes(encode(meta))
    for loc,pt in anchors.items():
        x,y=tm.transform(*pt);print(loc,x,y,heights[round((N-y)/20),round((x-E)/20)])
    for j in range(ny):
        print(''.join(' .:-=+*#%@'[round(9*valid[j*100:j*100+100,i*100:i*100+100].mean())] for i in range(nx)))

if __name__=='__main__' and 'terrain' in sys.argv:terrain()



def roads():
    import osmium as osm
    src=cache/'roads.osm.pbf'
    assert digest(src)=='bc2ead7c6909adc707ab1da6d0c4e1f3156f1c0958c68c937d1a26da103a3f3d'
    # Preserve OSM connectivity by node ID. Do not merge overpasses based on XY.
    tiles=defaultdict(list)
    highway=Counter()
    overview=[]
    selected=set()
    node_ids=set()
    kept='highway name name:zh ref surface tracktype smoothness access vehicle motor_vehicle motorcycle oneway oneway:motorcycle junction lanes width maxspeed bridge tunnel layer service construction area incline ford'.split()
    major=set('motorway trunk primary secondary tertiary motorway_link trunk_link primary_link secondary_link tertiary_link'.split())
    transform=tm.transform
    def tile_range(a,b,c,d):
        for j in range(max(0,min(b,d)//span),min(ny-1,max(b,d)//span)+1):
            for i in range(max(0,min(a,c)//span),min(nx-1,max(a,c)//span)+1):
                yield i,j
    proc=osm.FileProcessor(str(src)).with_locations('sparse_mem_array').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway'))
    for w in proc:
        if len(w.nodes)<2:continue
        # Cheap conservative Taiwan-wide rejection before the metric projection.
        first=w.nodes[0]
        if not first.location.valid():raise ValueError(w.id)
        if not (121.10<first.lon<121.60 and 24.80<first.lat<25.30):
            if not any(121.18<n.lon<121.51 and 24.88<n.lat<25.20 for n in w.nodes):continue
        pairs=[]
        for n in w.nodes:
            e,north=transform(n.lon,n.lat)
            pairs.append((n.ref,round((e-E)*100),round((N-north)*100)))
        occupied=set()
        for (_,x,z),(_,a,b) in zip(pairs,pairs[1:]):
            occupied.update(tile_range(x//100,z//100,a//100,b//100))
        if not occupied:continue
        tags={k:w.tags[k] for k in kept if k in w.tags}
        key=tags['highway']
        highway[key]+=1;selected.add(w.id)
        node_ids.update(n[0] for n in pairs)
        row=[w.id,tags,pairs]
        for ij in occupied:tiles[ij].append(row)
        if key in major:
            overview.append([key,[v for _,x,z in pairs for v in (round(x/100),round(z/100))]])
    print('ways',len(selected),'nodes',len(node_ids),highway,flush=True)
    restrictions=[]
    for r in osm.FileProcessor(str(src),osm.osm.RELATION).with_filter(osm.filter.KeyFilter('restriction','restriction:motorcycle')):
        if any(m.type=='w' and m.ref in selected for m in r.members):
            restrictions.append([r.id,dict(r.tags),[[m.type,m.ref,m.role] for m in r.members]])
    (root/'roads').mkdir(exist_ok=True)
    for j in range(ny):
        for i in range(nx):pack(root/'roads'/f'{i}-{j}.js',encode(tiles[i,j]))
    pack(root/'arteries.js',encode(overview))
    pack(root/'restrictions.js',encode(restrictions))
    (root/'roads.json').write_bytes(encode(dict(ways=len(selected),nodes=len(node_ids),counts=highway,restrictions=len(restrictions),source=digest(src))))

if __name__=='__main__' and 'roads' in sys.argv:roads()
