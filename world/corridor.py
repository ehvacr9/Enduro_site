"""Build the one-way game corridor and its offline elevation cache."""
import json,gzip,base64,heapq,math
import numpy as np
from pathlib import Path

root=Path(__file__).resolve().parent/'linkou'


def read(name):
    return gzip.decompress(base64.b64decode((root/(name+'.js')).read_text().split("'")[1]))


def permitted_directions(t,a,b):
    if t.get('oneway')=='-1':
        return [(b,a)]
    if t.get('oneway') in ('yes','1') or t.get('junction')=='roundabout':
        return [(a,b)]
    return [(a,b),(b,a)]


# Keep original OSM node IDs to avoid joining grade-separated roads.
edges={}
xy={}
seen=set()
for i in range(4,10):
    for j in range(2,10):
        for wid,t,line in json.loads(read(f'roads/{i}-{j}')):
            if wid in seen:continue
            seen.add(wid)
            if t['highway'] not in 'primary secondary tertiary residential unclassified service track living_street'.split():continue
            if t.get('area')=='yes':continue
            if any(t.get(k) in ['private','no','customers','destination','agricultural'] for k in ['motorcycle','motor_vehicle','access','vehicle']):continue
            for n,x,z in line:xy[n]=(x/100,z/100)
            for (a,*_),(b,*_) in zip(line,line[1:]):
                w=math.dist(xy[a],xy[b])*(2 if t['highway'] in ('track','service') else 1)
                for u,v in permitted_directions(t,a,b):
                    edges.setdefault(u,[]).append((v,w,t.get('name',t['highway']),wid))

# Dinghu Lane 76 to the west entrance track. Penalize unpaved and service roads.
a,b=5537916991,7369407640
queue=[(0,a,None)]
prev={}
while queue:
    d,n,last=heapq.heappop(queue)
    if n in prev:continue
    prev[n]=last
    if n==b:break
    for v,w,name,wid in edges.get(n,[]):
        if v not in prev:heapq.heappush(queue,(d+w,v,n))
if b not in prev:raise ValueError('No connected route between entrance nodes')
route=[b]
while route[-1]!=a:route.append(prev[route[-1]])
route.reverse()
print(len(route),sum(math.dist(xy[u],xy[v]) for u,v in zip(route,route[1:])))
print(list(dict.fromkeys(next(e[2] for e in edges[u] if e[0]==v) for u,v in zip(route,route[1:]))))

dem=np.frombuffer(read('overview'),dtype='<i4').reshape(1601,1501)
tiles={}
points=[]
for u,v in zip(route,route[1:]):
    x,z=xy[u]
    name,wid=next(e[2:] for e in edges[u] if e[0]==v)
    points.append([x,z,name,wid])
    for i in range(int(x//400)-2,int(x//400)+3):
        for j in range(int(z//400)-2,int(z//400)+3):
            key=f'{i}-{j}'
            if key in tiles:continue
            arr=dem[j*20:j*20+21,i*20:i*20+21]
            tiles[key]=base64.b64encode(np.where(arr==-2147483648,0,np.rint(arr/10)).astype('<i2').tobytes()).decode()
points.append([*xy[b],name,wid])
out=root.parents[1]/'src/data/corridor.js'
out.write_text('// © OpenStreetMap contributors, ODbL 1.0. MOI 2026 DTM. See world/README.md\nconst corridorData='+json.dumps(dict(points=points,tiles=tiles),ensure_ascii=False,separators=(',',':'))+';\n', encoding='utf8')
print(len(tiles),out.stat().st_size)
