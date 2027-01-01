// Shared TWD97 offsets. Stations above the training ground address individual regional edges.
const metro=(()=>{
 const {points,edges,names,places}=metroData,X=90000,Z=16000,base=120*STRIDE;
 const highways=new Map(),cells=new Map(),tiles=new Map(),heights=new Float32Array(points.length);
 const head=new Int32Array(points.length).fill(-1),next=new Int32Array(edges.length*2);
 const size=new Float32Array(edges.length);
 let ready=false;
 const key=(i,j)=>i*4096+j;
 const add=(map,id,k)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(k)};
 function elevation(x,z){
  const u=clamp((x+X+12000)/100,0,679.999),v=clamp((z+Z+10000)/100,0,559.999);
  const i=floor(u),j=floor(v),rows=metroData.relief;
  const line=row=>mix(row[i],row[i+1],u-i);
  return mix(line(rows[j]),line(rows[j+1]),v-j)
 }
 function build(main){
  if(ready)return;
  for(const [layer,line] of metroData.express){
   for(let n=1;n<line.length;n++){
    const [x,z]=line[n-1],[u,v]=line[n];
    if(x===u&&z===v)continue;
    add(highways,key(floor((x+u)/800),floor((z+v)/800)),[x-X,z-Z,u-X,v-Z,layer])
   }
  }
  const raised=new Uint8Array(points.length);
  for(const [a,b,,,layer] of edges)if(layer)raised[a]=raised[b]=1;
  for(let i=0;i<points.length;i++){
   const [x,z,y]=points[i],q=x>16000&&x<32000&&z>9000&&z<24000?main(x-X,z-Z):null;
   heights[i]=!raised[i]&&q&&q.dist<40?mix(q.y,y/10,smooth(8,40,q.dist)):y/10
  }
  for(let i=0;i<edges.length;i++){
   const [a,b]=edges[i],[x,z]=points[a],[u,v]=points[b];
   size[i]=hypot(u-x,v-z);
   for(let k=0;k<2;k++){
    const n=k?b:a,e=i*2+k;next[e]=head[n];head[n]=e
   }
   add(tiles,key(floor((x+u)/800),floor((z+v)/800)),i);
   for(let l=floor((min(x,u)-32)/100);l<=floor((max(x,u)+32)/100);l++)
    for(let j=floor((min(z,v)-32)/100);j<=floor((max(z,v)+32)/100);j++)add(cells,key(l,j),i)
  }
  ready=true
 }
 const is=s=>s>=base;
 const edge=s=>floor((s-base)/128);
 const valid=s=>is(s)&&edge(s)<edges.length&&(s-base)%128<=size[edge(s)]+.01;
 function point(s){
  const i=edge(s),[a,b,name]=edges[i],[x,z]=points[a],[u,v]=points[b],l=size[i],d=clamp((s-base)%128,0,l);
  const fx=(u-x)/l,fz=(v-z)/l,rise=(heights[b]-heights[a])/l;
  return {s,layer:edges[i][4],minor:edges[i][3],x:x-X+d*fx,z:z-Z+d*fz,y:heights[a]+d*rise,fx,fz,rise,heading:atan2(fx,-fz),name:names[name],size:l,metres:d}
 }
 function project(x,z,main,reference){
  const u=x+X,v=z+Z;
  if(main&&reference!=null&&abs(main.y-reference)>3.6)main=null;
  let r=main?main.dist**2:Infinity,best=-1,t=0;
  if(r<2.25)return main;
  for(const i of cells.get(key(floor(u/100),floor(v/100)))||[]){
   const [a,b]=edges[i],A=points[a],B=points[b],dx=B[0]-A[0],dz=B[1]-A[1];
   const k=clamp(((u-A[0])*dx+(v-A[1])*dz)/(size[i]**2));
   const dist=(u-A[0]-dx*k)**2+(v-A[1]-dz*k)**2;
   if(reference!=null&&abs(mix(heights[a],heights[b],k)-reference)>3.6)continue;
   if(dist<r){r=dist;best=i;t=k}
  }
  if(best<0)return main;
  const q=point(base+best*128+t*size[best]);
  q.head=q.heading;q.dist=sqrt(r);q.d=(z-q.z)*q.fx-(x-q.x)*q.fz;
  return q
 }
 function location(n){
  const id=places[n][1],e=head[id],i=e>>1;
  const q=point(base+i*128+(e%2?size[i]:0));
  return {...q,name:places[n][0],heading:q.heading+(e%2?PI:0),city:true,poi:n}
 }
 function closest(x,z){
  const q=project(x,z,null);
  if(!q)return null;
  const i=edge(q.s);
  return edges[i][q.metres>size[i]/2?1:0]
 }
 // Bidirectional riding graph. Each estimate follows real segments, including their slopes.
 function legs(start,finish){
  const a=closest(start.x,start.z),b=closest(finish.x,finish.z);
  if(a==null||b==null)return [{distance:hypot(start.x-finish.x,start.z-finish.z),grade:0}];
  const d=new Float64Array(points.length).fill(Infinity),prev=new Int32Array(points.length).fill(-1);
  // A* on the shared road graph. Straight-line distance is a lower bound.
  const queue=[],closed=new Uint8Array(points.length);d[a]=0;
  const [tx,tz]=points[b];
  function push(n){
   const [x,z]=points[n],cost=d[n]+hypot(x-tx,z-tz);
   let i=queue.length;
   while(i){
    const j=(i-1)>>1;if(queue[j].cost<=cost)break;
    queue[i]=queue[j];i=j
   }
   queue[i]={n,cost}
  }
  function pop(){
   const n=queue[0].n,tail=queue.pop();
   if(queue.length){
    let i=0;
    while(i*2+1<queue.length){
     let j=i*2+1;
     if(j+1<queue.length&&queue[j+1].cost<queue[j].cost)j++;
     if(queue[j].cost>=tail.cost)break;
     queue[i]=queue[j];i=j
    }
    queue[i]=tail
   }
   return n
  }
  push(a);
  while(queue.length){
   const u=pop();if(u===b)break;
   if(closed[u])continue;closed[u]=1;
   for(let e=head[u];e>=0;e=next[e]){
    const k=e>>1,v=edges[k][1-e%2],value=d[u]+size[k];
    if(value>=d[v])continue;
    d[v]=value;prev[v]=u;push(v)
   }
  }
  const result=[];
  function join(q,n){const [x,z]=points[n];return {distance:hypot(x-X-q.x,z-Z-q.z),grade:0}}
  if(hypot(start.x-finish.x,start.z-finish.z)<1)return [];
  result.push(join(finish,b));
  for(let v=b;prev[v]>=0;v=prev[v]){
   const u=prev[v],distance=d[v]-d[u];result.push({distance,grade:(heights[v]-heights[u])/distance})
  }
  result.push(join(start,a));return result.reverse()
 }
 function draw(i,j,parent,solid,label,primary){
  const {quad,block}=solid;
  function deck(x,z,u,v,y,h,w,layer,express){
   const l=hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l;
   const pt=(end,r,b)=>[(end?u:x)-dz*r,(end?h:y)+b,(end?v:z)+dx*r];
   function slab(a,b,c,d,color){quad(pt(false,a,c),pt(false,b,d),pt(true,b,d),pt(true,a,c),color)}
   if(express){
    slab(-w,w,0,0,0x464c50);
    for(const side of [-1,1])slab(side*(w-.4),side*(w-.4)+.14,.04,.04,0xe5e4cd)
   }
   for(const side of [-1,1]){
    slab(side*w,side*w,-.8,layer<0?5:1,0xaaa99f);
    slab(side*w,side*w,.56,.74,0xf7b339)
   }
   if(layer<0){slab(-w,w,5,5,0x62686a);slab(-.16,.16,4.94,4.94,0xffefbf)}
   else if(layer){
    slab(-w,w,-.8,-.8,0x868784);
    const g=elevation(x,z),road=project(x,z,null,g);
    if(l>12&&y-g>3&&(!road||road.dist>5))block(x,g-3,z,2.2,y-g+2.4,2.2,0,0x99968b)
   }
  }
  for(const [x,z,u,v,layer] of highways.get(key(i,j))||[]){
   const lift=layer*6.5+.08;
   deck(x,z,u,v,elevation(x,z)+lift,elevation(u,v)+lift,5.2,layer,true)
  }
  for(const k of tiles.get(key(i,j))||[]){
   const [a,b,,minor,layer]=edges[k],p=points[a],q=points[b],x=p[0]-X,z=p[1]-Z,u=q[0]-X,v=q[1]-Z;
   const dx=(u-x)/size[k],dz=(v-z)/size[k],w=minor?2.55:4.6;
   if(!layer&&primary((x+u)/2,(z+v)/2)?.dist<1.7)continue;
   if(layer)deck(x,z,u,v,heights[a],heights[b],w+.3,layer,false);
   const corner=(end,r,h)=>{
    const t=end?1:-1;return [(end?u:x)+dx*t*1.6-dz*r,heights[end?b:a]+h,(end?v:z)+dz*t*1.6+dx*r]
   };
   const strip=(l,r,h,c)=>quad(corner(false,l,h),corner(false,r,h),corner(true,r,h),corner(true,l,h),c);
   if(!layer)strip(-w-.65,w+.65,-.12,0x948e80);strip(-w,w,0,0x4b5155);
   if(!minor){
    strip(-.075,.075,.026,0xffc252);
    for(const side of [-1,1])strip(side*(w-.4)-.06,side*(w-.4)+.06,.022,0xe6e3d6)
   }
  }
  for(const n of [1,2]){
   const q=location(n);
   if(floor((q.x+X)/400)!==i||floor((q.z+Z)/400)!==j)continue;
   const h=q.heading,x=q.x+cos(h)*10+sin(h)*18,z=q.z+sin(h)*10-cos(h)*18;
   block(x,q.y-.2,z,5,6,12,h,0x29373a);
   block(x-cos(h)*2.6,q.y+3,z-sin(h)*2.6,1,1.3,12,h,0xd45528);
   label(parent,'Emo多',x-cos(h)*3.2,q.y+3.65,z-sin(h)*3.2,h+PI/2,6,1.32,'#b94418');
   label(parent,'Emo多',x+cos(h)*2.6,q.y+3.65,z+sin(h)*2.6,h-PI/2,6,1.32,'#b94418');
   for(const side of [-1,1]){
    label(parent,'Emo多',x+side*sin(h)*6.1,q.y+3.6,z-side*cos(h)*6.1,h+(side===1?PI:0),4.95,1.6,'#b94418')
   }
   for(let j=-2;j<=2;j++)block(x-cos(h)*2.51+j*sin(h)*2,q.y+.1,z-sin(h)*2.51-j*cos(h)*2,.1,2.7,1.8,h,0x6a9094)
  }
 }
 function nearby(x,z,w,h,visit){
  for(let i=floor((x-w/2-80)/400);i<=floor((x+w/2+80)/400);i++)
   for(let j=floor((z-h/2-80)/400);j<=floor((z+h/2+80)/400);j++)
    for(const k of tiles.get(key(i,j))||[]){
     const [a,b,,minor]=edges[k];if(minor)visit(points[a],points[b])
    }
 }
 function ink(g,f){
  const x=f.x+X,z=f.z+Z,r=hypot(f.w,f.h)/f.s/2+90;
  const path=new Path2D();
  for(let i=floor((x-r)/400);i<=floor((x+r)/400);i++)for(let j=floor((z-r)/400);j<=floor((z+r)/400);j++)
   for(const k of tiles.get(key(i,j))||[]){
    const [a,b,,minor]=edges[k];if(minor&&f.s<.1)continue;const u=points[a],v=points[b];path.moveTo(u[0]-X,u[1]-Z);path.lineTo(v[0]-X,v[1]-Z)
   }
  geoStroke(g,path,f.s,'#0a2023ce',5,'#d8e6de',2)
 }
 return {X,Z,elevation,build,point,project,draw,is,valid,location,legs,ink,nearby}
})();
