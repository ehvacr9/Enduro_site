"""Prepare the Wanhua approach and both routes' roadside scenery from the local OSM extract."""
import sys
shopping="--shops" in sys.argv
import math,heapq,base64,gzip,json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from pyproj import Transformer
cache=Path('test-results/geo')
root=Path(__file__).resolve().parent
tm=Transformer.from_crs(4326,3826,always_xy=True)
def proj(lon,lat):
    x,y=tm.transform(lon,lat)
    return round(x-270000,2),round(2786000-y,2)
def read():
    for file in (['shops','shop-signals'] if shopping else ['ways','signals']):
        with (cache/(file+'.jsonl')).open(encoding='utf8') as f:
            for row in f:yield json.loads(row)
edges={};xy={};ways={};signals=set()
for wid,t,line in read():
    h=t.get('highway')
    if h=='traffic_signals':signals.add(wid)
    if h not in 'primary secondary tertiary residential unclassified service living_street primary_link secondary_link tertiary_link'.split():continue
    if any(t.get(k) in ['private','no','customers','destination'] for k in ['motorcycle','motor_vehicle','access']):continue
    for n,x,z in line:xy[n]=proj(x,z)
    ways[wid]=t
    for (a,*_),(b,*_) in zip(line,line[1:]):
        d=math.dist(xy[a],xy[b])
        if d<.001:continue
        w=d*dict(service=3,residential=1.6,unclassified=1.35).get(h,1)
        if t.get('oneway')!='-1':edges.setdefault(a,[]).append((b,w,wid))
        if t.get('oneway') not in ['yes','1'] and t.get('junction')!='roundabout':edges.setdefault(b,[]).append((a,w,wid))
def search(a,b):
    queue=[(0,a,0,0)];prev={}
    while queue:
        d,n,last,wid=heapq.heappop(queue)
        if n in prev:continue
        prev[n]=(last,wid)
        if n==b:break
        for v,w,wid in edges.get(n,[]):
            if v not in prev:heapq.heappush(queue,(d+w,v,n,wid))
    if b not in prev:raise RuntimeError('unreachable')
    path=[]
    while b!=a:
        last,wid=prev[b];path.append((last,b,wid));b=last
    return path[::-1]

path=(search(4420689409,2421985414)+search(2421985414,2175223184)) if shopping else search(4420689409,5537916991)
points=[[*xy[a],ways[w].get('name','市區道路'),w] for a,b,w in path]
points.append([*xy[path[-1][1]],*points[-1][2:]])
print(len(points),sum(math.dist(xy[a],xy[b]) for a,b,w in path))
print(list(dict.fromkeys(p[2] for p in points)))
print(points[:4],points[-5:])
import zipfile
dem=np.full((1601,1701),-2147483648,dtype='<i4')
dem[:,:1501]=np.frombuffer(gzip.decompress(base64.b64decode((root/'linkou/overview.js').read_text().split("'")[1])),dtype='<i4').reshape(1601,1501)
for city in ['新北市','臺北市']:
    with zipfile.ZipFile(cache/(city+'.zip')) as z:
        for name in z.namelist():
            if not name.endswith('.grd'):continue
            hdr=z.read(name[:-3]+'hdr').decode('cp950',errors='replace').splitlines()
            x,y=map(int,hdr[10:12])
            if x<295000 or x>304000 or y<2757000 or y>2775000:continue
            e,n,h=np.fromstring(z.read(name),sep=' ').reshape(-1,3).T
            keep=(e>300000)&(e<=304000)&(n<=2786000)&(n>=2754000)&(h>-100)&(h<4000)
            dem[((2786000-n[keep])/20).astype(int),((e[keep]-270000)/20).astype(int)]=np.rint(h[keep]*100).astype(int)
old=[] if shopping else json.loads((root.parent/'src/data/corridor.js').read_text(encoding='utf8').split('corridorData=')[1].strip()[:-1])['points']
def samples(line):
    for (x,z,*_),(a,b,*_) in zip(line,line[1:]):
        count=math.ceil(math.hypot(x-a,z-b)/6)
        for k in range(count):yield x+(a-x)*k/count,z+(b-z)*k/count
tiles={}
for x,z in samples(points):
    for i in range(int(x//400)-1,int(x//400)+2):
        for j in range(int(z//400)-1,int(z//400)+2):
            key=f'{i}-{j}'
            if key in tiles:continue
            arr=dem[j*20:j*20+21,i*20:i*20+21]
            tiles[key]=base64.b64encode(np.where(arr==-2147483648,0,np.rint(arr/10)).astype('<i2').tobytes()).decode()
tree=cKDTree(list(samples(points))+list(samples(old)))
selected=set(p[3] for p in points+old)
features={}
def add(x,z,data):
    key=f'{int(x//400)}-{int(z//400)}'
    features.setdefault(key,[]).append(data)
def dist(x,z):return tree.query([x,z])[0]
def near(x,z):return (x,z) in cross
cross=set()
for wid,t,line in read():
    if wid in selected:
        for n,lon,lat in line:
            x,z=proj(lon,lat)
            if dist(x,z)<6:cross.add((x,z))
stats=[0]*5
for wid,t,line in read():
    _,lon,lat=line[0]
    x,z=proj(lon,lat)
    if dist(x,z)>400:continue
    if wid in signals and len(line)==1:
        if dist(x,z)<12:add(x,z,[2,x,z]);stats[2]+=1
        continue
    if 'building' in t:
        if dist(x,z)>125:continue
        pts=[proj(lon,lat) for n,lon,lat in line[:-1]]
        if len(pts)<3:continue
        ht=t.get('building:levels','')
        floor=int(ht) if ht.isdigit() else (2 if t['building']=='industrial' else 3+wid%4)
        add(x,z,[0,min(40,max(1,floor)),wid%7,[round(v*2)/2 for p in pts for v in p]])
        stats[0]+=1
    if wid in selected:continue
    h=t.get('highway','')
    width={'primary':14,'secondary':11,'tertiary':9,'residential':6,'unclassified':6,'service':4,'living_street':5}.get(h)
    if not width or 'tunnel' in t or 'bridge' in t:continue
    pts=[proj(lon,lat) for n,lon,lat in line]
    for a,b in zip(pts,pts[1:]):
        x,z=a
        if dist(x,z)>75 or math.dist(a,b)>210:continue
        add(x,z,[1,*a,*b,width]);stats[1]+=1
        if width>=6 and (a in cross or b in cross):
            p=a if a in cross else b
            add(*p,[3,*p,t.get('name','')]);stats[3]+=1
for p in points+old:
    t=ways.get(p[3],{})
    if 'bridge' in t or '橋' in p[2]:add(*p[:2],[4,*p[:2]]);stats[4]+=1
print('features',stats,'tiles',len(tiles),'spawn height cm',dem[768,1534],len(signals))
assert dem[768,1534]>0 and stats[2]>10
out=root.parent/('src/data/shopping.js' if shopping else 'src/data/city.js')
out.write_text('// © OpenStreetMap contributors, ODbL 1.0. MOI 2026 DTM. See world/README.md\nconst '+('shoppingData' if shopping else 'cityData')+'='+json.dumps(dict(points=points,tiles=tiles,features=features),ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(out.stat().st_size)
