// Local axes in metres (east, south). Source datum and reconstructed sections in docs/zhongkeng.md.
const zhongkengMap=(()=>{
 const origin=-8000,base=80*STRIDE;
 const bounds={left:origin-346,right:origin+190,top:-46,bottom:1320};
 const route={free:true,short:'龜山中坑',title:'龜山中坑',targets:[],cp:[],
  brief:'茶園稜線、雙線練功場與林下陡坡',
  note:'茶園旁可練習過木、波浪與水泥管。沿稜線往南進入林道，西側回程較陡。部分路線依地形推估。'};
 let root,terrain,tiles,lines;
 const bins=new Map(),all=[],key=(x,z)=>floor(x/32)+100*floor(z/32);
 function project(x,z,out={}){
  x-=origin;
  let best=Infinity,near,k=0;
  const local=bins.get(key(x,z));
  for(let pass=0;pass<2;pass++){
   if(pass&&best<=32*32)break;
   const list=pass?all:local;
   if(!list)continue;
   for(let i=0;i<list.length;i++){
    const a=list[i],dx=x-a.u,dz=z-a.z,t=clamp(dx*a.fx+dz*a.fz,0,a.len);
    const r=(dx-a.fx*t)**2+(dz-a.fz*t)**2;
    if(r<best){best=r;near=a;k=t}
   }
  }
  out.s=near.s+k*lines[near.id].spacing/near.len;out.head=near.heading;out.dist=sqrt(best);
  out.d=(z-near.z)*near.fx-(x-near.u)*near.fz;out.y=near.y+k*near.rise;
  return out
 }
 function segment(s){
  const line=lines[floor((s-base)/STRIDE)];
  return line[clamp(floor((s-line[0].s)/line.spacing),0,line.length-2)]
 }
 function point(s){
  const q=segment(s),d=clamp((s-q.s)/lines[q.id].spacing)*q.len;
  const x=q.x+q.fx*d,z=q.z+q.fz*d;
  return {x,z,y:height(x,z),s:clamp(s,q.s,q.s+lines[q.id].spacing),fx:q.fx,fz:q.fz,heading:q.heading,width:q.width}
 }
 function name(s){
  const q=segment(s);
  if(q.id===9&&q.z<990)return '溪谷陡上';
  if(q.id)return q.label;
  if(q.z<180)return q.u<10?'練功場西側':'茶園入口';
  if(q.z>1090)return '南稜折返';
  if(q.u< -192)return '西稜單轍';
  if(q.z>680)return '塔下波浪坡';
  if(q.u< -58)return '楓樹坑越野道';
  return '茶園稜線'
 }
 function soil(s){
  const q=segment(s);
  if(creek(q.u,q.z))return branchSoil.creek;
  if(yard(q.u,q.z))return branchSoil.ridge;
  if(abs(q.rise)>.24)return branchSoil.clawHigh;
  return q.width<1.7?branchSoil.side:branchSoil.ridge
 }
 // Fillet the corners without cutting across switchbacks. Uniform arc stations allow O(1) lookup.
 function add(label,width,points){
  const id=lines.length,path=[],line=[];
  function push(x,z){
   const p=path.at(-1),d=p?p.d+hypot(x-p.x,z-p.z):0;
   if(!p||d>p.d+.001)path.push({x,z,d})
  }
  push(...points[0]);
  for(let j=1;j<points.length-1;j++){
   const [x,z]=points[j],[a,b]=points[j-1],[c,d]=points[j+1];
   const l=min(.35,6/hypot(a-x,b-z)),r=min(.35,6/hypot(c-x,d-z));
   for(let i=0;i<=6;i++){
    const f=l*(1-i/6)**2,g=r*(i/6)**2;
    push(x+(a-x)*f+(c-x)*g,z+(b-z)*f+(d-z)*g)
   }
  }
  push(...points.at(-1));
  const len=path.at(-1).d,n=Math.ceil(len/1.3);
  if(len>=STRIDE)throw Error('Zhongkeng station overflow');
  line.spacing=len/n;
  for(let i=0,j=1;i<=n;i++){
   const metres=i*line.spacing;
   while(j<path.length-1&&metres>path[j].d)j++;
   const a=path[j-1],b=path[j],t=(metres-a.d)/(b.d-a.d),u=mix(a.x,b.x,t),z=mix(a.z,b.z,t);
   const w=id?width:metres<1250?(z<630?2.1:1.62):1.21;
   line.push({id,label,metres,u,x:u+origin,z,s:base+id*STRIDE+metres,width:w});
  }
  for(let i=0;i<n;i++){
   const a=line[i],b=line[i+1],dx=b.x-a.x,dz=b.z-a.z;
   a.len=hypot(dx,dz);a.fx=dx/a.len;a.fz=dz/a.len;a.heading=atan2(dx,-dz);
   all.push(a);
   for(let x=floor((a.u-34)/32);x<=floor((a.u+34)/32);x++)
    for(let z=floor((a.z-34)/32);z<=floor((a.z+34)/32);z++){
     const k=x+100*z;
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(a)
    }
  }
  lines.push(line)
 }
 function network(){
  lines=[];
  const [road,west,ridge,south,east,ravine,spur,tea]=zkTracks.map(q=>q[1]);
  add('中坑林道',2,[...road.slice(2,-1),...south.slice(1,11),...ridge.slice(1,45),...west.slice(1)]);
  add('西稜捷徑',1.35,ridge.slice(44));
  add('東稜坡道',1.65,east);
  add('南稜內環',1.18,ravine);
  add('南側林徑',1.48,south.slice(10));
  add('茶園南口',1.95,spur);
  add('茶園上緣',1.62,tea);
  add('電塔橫切',1.61,road.slice(-2));
  add('中坑入口',2.4,road.slice(0,3));
  // The following links, stream bed and obstacle lanes are reconstructions, not recorded GPS tracks.
  add('溪床迴線',1.46,[south.at(-1),...channel,[-62,967],[-79,952],[-66,913]]);
  add('東林連絡徑',1.35,[east.at(-1),[108,940],[95,902],[100,878],[74,853],[60,818],[32,805],[36,788],[9,755],[33,718],spur.at(-1)]);
  add('茶園邊徑',1.45,[tea.at(-1),[22,278],[30,320],[54,351],[92,370],[105,411],[129,445],[125,486],[108,524],[84,565],[59,592],[39,636],spur.at(-1)]);
  add('練功場',2.3,[[25,88],[9,91],[-9,91],[-22,94],[-24,104],[-24,141],[-20,151],[-9,153],[2,146],[4,125],[2,100],[9,91]]);
  add('練功場 B 線',1.95,[[-9,91],[-14,102],[-14,141],[-9,153]]);
  add('練功場出口',2.2,[[2,146],[14,145],[21,135]]);
  route.lines=lines;route.nodes=lines[0];route.network=lines.flat();
  route.len=lines[0].at(-1).metres;
  route.distance=lines.reduce((d,l)=>d+l.at(-1).metres,0);
  route.stages=[{a:base,b:base+route.len,dir:1,begin:0,end:route.len}];
 }
 const x0=-448,z0=-128,nx=769,nz=1537;
 const yard=(x,z)=>x>=-35&&x<=10&&z>=84&&z<=159;
 const channel=[[-58,1092],[-67,1077],[-53,1060],[-62,1040],[-54,1016],[-65,996]];
 function stream(z){
  for(let i=1;i<channel.length;i++){
   const a=channel[i-1],b=channel[i];
   if(z>=b[1])return mix(a[0],b[0],smooth(0,1,(a[1]-z)/(a[1]-b[1])))
  }
  return channel.at(-1)[0]
 }
 const creek=(x,z)=>z>=996&&z<=1092&&abs(x-stream(z))<2.2;
 function teaRow(x,z){
  if(z<20||z>623)return false;
  if(z<101)return x>32&&x<86&&z<94;
  if(z<270)return false;
  const side=z<398?-25+(z-300)*.1:-15-max(0,z-484)*.34;
  return x>side-68&&x<side+(z<346?7:z<420?55:131)&&abs(x-side)>4&&
   (z<540||x<71-(z-540)*.63)&&(z<570||x>side)
 }
 function dem(x,z){
  const u=(x+500)/20,v=(z+240)/20,i=floor(u),j=floor(v);
  const a=zkDTM[j],b=zkDTM[j+1];
  return mix(mix(a[i],a[i+1],u-i),mix(b[i],b[i+1],u-i),v-j)*.1
 }
 const index=(x,z)=>clamp(round(x)-x0,0,nx-1)+nx*clamp(round(z)-z0,0,nz-1);
 function height(x,z){
  const u=clamp(x-origin-x0,0,nx-1.001),v=clamp(z-z0,0,nz-1.001),i=floor(u),j=floor(v),k=i+nx*j;
  const a=u-i,b=v-j,t=terrain;
  return a+b<=1?t[k]*(1-a-b)+t[k+1]*a+t[k+nx]*b:
   t[k+nx+1]*(a+b-1)+t[k+1]*(1-b)+t[k+nx]*(1-a)
 }
 function ground(){
  const H=terrain=new Float32Array(nx*nz),margin=new Float32Array(H.length).fill(12);
  // Rasterize corridors locally. Bench-cut across slopes, preserve longitudinal changes.
  for(const a of all){
   const cx=round(a.u),cz=round(a.z);
   for(let z=cz-6;z<=cz+6;z++)for(let x=cx-6;x<=cx+6;x++){
    const dx=x-a.u,dz=z-a.z,t=clamp(dx*a.fx+dz*a.fz,0,a.len);
    const d=sqrt((dx-a.fx*t)**2+(dz-a.fz*t)**2),k=index(x,z);
    if(d-a.width>=margin[k])continue;
    margin[k]=d-a.width;
    H[k]=dem(a.u+t*a.fx,a.z+t*a.fz)-.042*(1-smooth(.18,.59,abs(d-.43)))
   }
  }
  for(let j=0,k=0;j<nz;j++)for(let i=0;i<nx;i++,k++){
   const x=i+x0,z=j+z0,m=margin[k];
   let y=mix(H[k],dem(x,z),smooth(-.28,2.6,m));
   if(m<3){
    const waves=x> -196&&x< -140&&z>728&&z<782;
    y+=(waves?.31*sin(z*.81)*smooth(0,8,min(z-728,782-z)):.029*sin(z*1.35+x*.72)*cos(x*.86))*(1-smooth(0,3,m))
   }
   if(x>-48&&x<23&&z>72&&z<171){
    const dist=max(-35-x,x-10,84-z,z-159);
    const rollers=.26*(1+cos((z-113)*PI/3))*smooth(0,4,min(z-107,137-z))*(1-smooth(1.4,3.3,abs(x+14)));
    y=mix(248.1-.012*(z-110)+rollers,y,smooth(0,11,dist))
   }
   if(creek(x,z))y-=.14*(1-smooth(.36,2.2,abs(x-stream(z))))*smooth(0,5,min(z-996,1092-z));
   H[k]=y
  }
  for(const l of lines){
   for(const a of l)a.y=height(a.x,a.z);
   for(let i=0;i<l.length-1;i++)l[i].rise=(l[i+1].y-l[i].y)/l[i].len;
   const a=l.at(-2);Object.assign(l.at(-1),{heading:a.heading,fx:a.fx,fz:a.fz,rise:a.rise})
  }
  route.margin=margin
 }
 function relief(){
  const tile=canvas(nx,nz),g=tile.getContext('2d'),data=g.createImageData(nx,nz),H=terrain;
  for(let k=0;k<H.length;k++){
   const v=H[k],slope=(H[k-1]??v)+(H[k-nx]??v)-2*v;
   const contour=floor(v/5)!==floor(H[k-1]/5)||floor(v/5)!==floor(H[k-nx]/5);
   const tone=clamp(24+26*slope+(v-220)*.32,1,51)+(contour?22:0);
   const x=k%nx+x0,z=floor(k/nx)+z0,tea=teaRow(x,z);
   data.data[4*k]=8+tone+(tea?12:0);data.data[4*k+1]=34+tone+(tea?9:0);
   data.data[4*k+2]=creek(x,z)?110:33+tone*.72;data.data[4*k+3]=round(255*smooth(0,95,min(x-x0,x0+nx-x,z-z0,z0+nz-z)))
  }
  g.putImageData(data,0,0);
  route.relief=ctx=>{
   // The regional 10 m tile is centred on Guanghua. Both origins are on the same TM2 grid.
   if(regionalMap.naturalWidth){
    const span=regionalMap.naturalWidth*10;
    ctx.drawImage(regionalMap,origin+1339.405-span/2,-124.205-span/2,span,span)
   }
   ctx.drawImage(tile,origin+x0,z0,nx,nz)
  };
  route.roads=new Path2D();
  for(const l of lines){
   route.roads.moveTo(l[0].x,l[0].z);
   for(const q of l)route.roads.lineTo(q.x,q.z)
  }
 }
 function load(){
  if(route.nodes)return route;
  network();ground();relief();
  route.spots=[[12,-24,105,'練功場・原木與水泥管'],[13,-14,105,'練功場・連續波浪'],[8,5,11,'中坑入口'],
   [0,-24,310,'茶園稜線'],[0,-56,594,'南茶園岔路'],[0,-167,715,'電塔波浪坡'],[2,-19,826,'東稜彎道'],
   [9,-58,1092,'溪床入口'],[0,-208,1199,'南稜折返'],[0,-220,636,'西稜單轍'],[0,-128,531,'楓樹坑越野道']
  ].map(([i,x,z,name])=>{
   const d=q=>(q.u-x)**2+(q.z-z)**2;
   const q=lines[i].reduce((a,b)=>d(a)<d(b)?a:b);
   return {...point(q.s),name}
  });
  route.spawn=route.spots[0];route.venue=zhongkengMap;
  garageRoutes.push(route);return route
 }
 function show(active){
  if(active&&!root){
   root=group(world,0,0,0);
   tiles=buildZhongkengScene(root,{route,height,terrain,origin,x0,z0,nx,nz,teaRow,yard,creek,stream,index});
   root.updateMatrixWorld(true)
  }
  if(root)root.visible=!!active
 }
 function frame(h,cam){if(root?.visible)tiles(cam)}
 function fence(){
  const x=clamp(p.x,bounds.left,bounds.right),z=clamp(p.z,bounds.top,bounds.bottom);
  if(p.x===x&&p.z===z)return;
  p.x=x;p.z=z;p.v=p.vx=p.vz=p.walk.speed=0
 }
 function depth(x,z){
  return creek(x-origin,z)?.085*(1-smooth(.45,1.72,abs(x-origin-stream(z)))):0
 }
 function surface(x,z,d,s){
  if(depth(x,z)>.002)return 2;
  if(yard(x-origin,z))return 0;
  if(d>segment(s).width)return 5;
  return z>680&&z<747||z>970&&x>origin-120?1:0
 }
 return {load,route,show,frame,fence,point,project,name,height,width:s=>segment(s).width,soil,surface,depth,bounds,base,
  center:{x:origin-75,z:630},span:[450,1310]}
})();
