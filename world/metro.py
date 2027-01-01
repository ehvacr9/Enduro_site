"""Build a connected playable arterial mesh from the Taiwan OSM and MOI DTM caches."""
import osmium as osm, json, math, zipfile
from pathlib import Path
from collections import defaultdict, Counter
from pyproj import Transformer
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
cache=Path('test-results/geo')
out=Path('src/data')
to=Transformer.from_crs(4326,3826,always_xy=True)
def project(x,y):
    a,b=to.transform(x,y)
    return round(a-270000),round(2786000-b)
ways=[];express=[];extras=[]
for w in osm.FileProcessor(str(cache/'roads.osm.pbf')).with_locations('sparse_mem_array').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway')):
    h=w.tags['highway']
    if h not in 'motorway motorway_link trunk trunk_link living_street primary secondary tertiary primary_link secondary_link tertiary_link unclassified residential service'.split():continue
    if any(w.tags.get(k) in ('no','private','customers') for k in ('access','motor_vehicle')):continue
    if w.tags.get('service') in ('parking_aisle','driveway','drive-through'):continue
    restricted=h.startswith(('motorway','trunk')) or w.tags.get('motorcycle')=='no'
    bridge=w.tags.get('bridge','no')!='no'
    tunnel=w.tags.get('tunnel','no')!='no'
    try:level=int(w.tags.get('layer','0'))
    except ValueError:level=0
    level=max(-2,min(3,level or (1 if bridge else -1 if tunnel else 0)))
    if not len(w.nodes):continue
    p=w.nodes[0]
    if not (121.12<p.lon<121.69 and 24.83<p.lat<25.21):continue
    minor=h in ['residential','service','unclassified','living_street']
    extra=minor and not any(math.hypot(p.lon-x,p.lat-y)<.008 for x,y in [(121.502,25.043),(121.507,24.993),(121.494,24.954),(121.362,25.037),(121.318,25.122)])
    pts=[project(n.lon,n.lat) for n in w.nodes]
    if len(pts)<2:continue
    name=w.tags.get('name',w.tags.get('ref','街道'))
    if restricted:
        express.append((level,pts))
    else:(extras if extra else ways).append((name,int(minor),pts,level))
print(len(ways),'ways',flush=True)
def load(n):return json.loads((out/(n+'.js')).read_text(encoding='utf8').split('Data=')[1].strip()[:-1])
city,link,shops=[load(n)['points'] for n in ('city','corridor','shopping')]
for points in [city,link,shops]:
    for (x,z,name,*_),(u,v,*_) in zip(points,points[1:]):
        ways.append((name,0,[(round(x),round(z)),(round(u),round(v))],0))
ways.extend(extras)
ids={};roads={};names={};layers={}
def index(p):return ids.setdefault(p,len(ids))
for name,minor,pts,level in ways:
    for p,q in zip(pts,pts[1:]):
        d=math.dist(p,q)
        if d<1 or d>2000:continue
        n=math.ceil(d/75)
        a=index(p)
        for k in range(1,n+1):
            b=index(tuple(round(x+(y-x)*k/n) for x,y in zip(p,q)))
            pair=min(a,b),max(a,b)
            if pair not in roads or level:
                roads[pair]=(names.setdefault(name,len(names)),minor,level)
            if level:
                for node in pair:
                    if abs(layers.get(node,0))<abs(level):layers[node]=level
            a=b
u,v=np.array(list(roads)).T
_,labels=connected_components(coo_matrix((np.ones(len(u)),(u,v)),shape=(len(ids),len(ids))),directed=False)
start=ids[(30682,15350)]
keep=labels==labels[start]
coords=np.array(list(ids))[keep]
remap=np.cumsum(keep)-1
edges=[[int(remap[a]),int(remap[b]),n,m,l] for (a,b),(n,m,l) in roads.items() if keep[a]]
print(len(coords),len(edges),coords.min(0),coords.max(0),flush=True)
dem=np.full((2801,3401),np.nan,dtype='f')
for cityname in ['臺北市','桃園市','新北市']:
    with zipfile.ZipFile(cache/(cityname+'.zip')) as z:
        for name in z.namelist():
            if not name.endswith('.grd'):continue
            e,n,h=np.fromstring(z.read(name),sep=' ').reshape(-1,3).T
            valid=(e>=258000)&(e<=326000)&(n>=2740000)&(n<=2796000)&(h>-20)&(h<4000)
            dem[((2796000-n[valid])/20).astype(int),((e[valid]-258000)/20).astype(int)]=h[valid]
heights=dem[np.clip(np.rint((coords[:,1]+10000)/20).astype(int),0,2800),np.clip(np.rint((coords[:,0]+12000)/20).astype(int),0,3400)]
bad=np.isnan(heights)
heights[bad]=heights[~bad][cKDTree(coords[~bad]).query(coords[bad])[1]]
offset=np.array([layers.get(i,0) for i in np.flatnonzero(keep)])
heights+=offset*6.5
# Limit abrupt DTM steps around bridges and viaducts.
a,b=np.array(edges).T[:2]
length=np.linalg.norm(coords[a]-coords[b],axis=1)
for i in range(60):
    delta=heights[a]-heights[b]
    diff=delta-np.clip(delta,-length*.13,length*.13)
    shift=np.zeros(len(coords))
    np.add.at(shift,a,-diff);np.add.at(shift,b,diff)
    heights+=shift/np.maximum(2,np.bincount(np.r_[a,b]))
places=[]
for name,p in [('安',(30682,15350)),('Emo多中和',(31202,20861)),('Emo多安坑',(29894,25231)),('光華坑',(16459,16416)),('水牛坑',(12028,6929))]:
    d,i=cKDTree(coords).query(p);print(name,d);assert d<12
    places.append([name,int(i)])
# Coarse relief for tiles beyond the original high resolution corridor.
relief=np.nan_to_num(dem[::5,::5]).round().astype(int)
print('levels',Counter(offset),'restricted',len(express))
data=dict(express=express,relief=relief.tolist(),points=np.column_stack([coords,np.rint(heights*10).astype(int)]).tolist(),edges=edges,names=list(names),places=places)
print(round(length.sum()/1000),'km',sum(bad),'interpolated')
(out/'metro.js').write_text('// © OpenStreetMap contributors, ODbL 1.0. MOI 20m DTM. See world/README.md\nconst metroData='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
