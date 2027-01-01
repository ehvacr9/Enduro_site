// 林口水牛坑草模。公尺為場景單位，-Z 朝海，+X 朝八里，西側為林口電廠。控制點為試跑設計，並非 GPS。
function buildShuiniukeng(){
  const {sin,cos,abs,hypot,min,max,sqrt,floor}=Math;
  const clamp=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+(b-a)*t;
  function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  function hash(x,z){
    let n=Math.imul(x,374761393)+Math.imul(z,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function noise(x,z,s){
    x/=s;z/=s;
    const i=floor(x),j=floor(z),u=ease(0,1,x-i),v=ease(0,1,z-j);
    return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)*2-1;
  }
  // 北在 -Z，東在 +X。座標與高程為試騎設計值，交會處共用控制點。
  const start=[-90,44,10.6,'西口集結地'],fork=[21,-12,11],top=[89,-13,17.3],spur=[102,-12,17.6];
  const split=[9,-11.4,11,'尖峰三坡'],join=[-11,66,22.2];
  const controls=[
    start,[-63,21,10.7],[-36,1,10.85,'黃土峽谷'],[-13,-9,11],
    split,fork,[36,-12,11.1],[49,-12,11.7],[67,-13,16.6],top,
    spur,[118,-21,20],[130,-38,23.9],[141,-61,26.2,'臨海稜線'],
    [151,-87,22],[141,-106,16.4],[113,-113,11.1],[87,-97,7.9],
    [59,-83,7.2],[39,-85,6.8,'池畔彎道'],[17,-89,6.4],[-5,-97,6.4],[-19,-117,7.3],
    [-43,-120,7.6],[-56,-101,7.7,'海風草徑'],[-60,-81,8],[-83,-67,8.4],
    [-97,-44,8.9],[-104,-14,9.5],[-116,17,10],[-114,44,10.4],[-104,50,10.5]
  ];
  const paths=[],sectors=[],anchors=new Map();
  function trace(nodes,width,toPath=0){
    const id=paths.length,line=[],last=nodes.length-1,closed=!id;
    const marker=!closed&&nodes.slice(1,last).find(p=>p[3]);
    const branchSector=closed?0:marker?sectors.length:anchors.get(nodes[0]).sector;
    let length=0;
    function value(i,k,t){
      const at=d=>nodes[closed?(i+d+nodes.length)%nodes.length:max(0,min(last,i+d))][k];
      const a=at(-1),b=at(0),c=at(1),d=at(2);
      return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
    }
    for(let i=0;i<nodes.length;i++){
      const node=nodes[i],[x,z,y,name]=node,stop=!closed&&i===last;
      const next=nodes[(i+1)%nodes.length],count=stop?1:Math.ceil(hypot(x-next[0],z-next[1])/1.15);
      for(let k=0;k<count;k++){
        const t=k/count,a={x:value(i,0,t),z:value(i,1,t),y:value(i,2,t),path:id,width};
        const prev=line.at(-1);
        if(prev)length+=hypot(a.x-prev.x,a.z-prev.z,a.y-prev.y);
        if(!k&&name&&(closed||node===marker))sectors.push({name,d:length,x,z,y,path:id});
        a.sector=closed?sectors.length-1:branchSector;
        if(!k&&!anchors.has(node))anchors.set(node,{d:length,sector:a.sector});
        a.d=length;line.push(a);
      }
    }
    const end=closed?line[0]:line.pop();
    for(let i=0;i<line.length;i++){
      const a=line[i],b=line[i+1]||end;
      a.dx=b.x-a.x;a.dz=b.z-a.z;a.dy=b.y-a.y;
      a.span=hypot(a.dx,a.dz,a.dy);a.inv=1/(a.dx*a.dx+a.dz*a.dz);
      a.next=b.sector;
    }
    if(closed)length+=line.at(-1).span;
    paths.push({line,length,end,from:anchors.get(nodes[0]).d,to:anchors.get(nodes[last]).d,toPath});
  }
  trace(controls,2.25);
  // 峰下三道短坡和兩個草包。中線適合巡航，另外兩線可手動切入。
  trace([fork,[36,-20,11.1],[49,-23,11.8],[66,-24,16.6],[77,-21,17.1],top],1.32);
  trace([fork,[36,-4,11.1],[49,0,11.8],[66,1,16.6],[78,-4,17.2],top],1.42);
  // 山側便道接草徑。讓下坡方向能同時看見土壁、海面與煤倉。
  trace([spur,[113,-6,18.5],[113,7,21.3],[95,20,24.1],[66,32,26.3],
    [43,49,26.8],[9,63,24.9,'山腰草徑'],join,[-36,81,18.8],
    [-68,87,15.6],[-97,79,13.9],[-106,62,11.9],start],1.3);
  const {line:route,length}=paths[0];
  const ledge=paths.length-1;
  // 往山側的兩段式爬坡，上方接山腰便道。
  trace([split,[22,-5,11.1],[28,7,11.2],[27,16,11.9],[21,30,16],
    [19,36,16.8],[12,50,21.55],[3,60,24.2],join],1.48,ledge);
  const steps=paths.length-1;
  // 相片可辨識的谷底扇狀車轍、池南側並行便道與山腰窄徑。控制點為局部公尺估值。
  const apronWest=[-49,21,10.72],apronEast=[-24,9,10.75];
  trace([controls[1],apronWest,[-36,18,10.78],apronEast,[-12,1,10.83],split],1.18);
  trace([controls[18],[42,-72,7.6],[28,-68,7.9],[9,-69,7.6],[-11,-74,7.7],[-31,-78,7.9],controls[25]],1.38);
  const shelfEast=[-25,66,19.8],shelfWest=[-52,58,14.9];
  trace([join,shelfEast,[-40,64,17.1],shelfWest,[-61,43,12.5],[-76,36,10.9],start],1.06);
  // 空拍中谷地南緣有多條短切線，從碎石灘越過草坎接山腰。
  const shelfPath=paths.length-1;
  trace([apronWest,[-45,30,10.9],[-43,38,11.2],[-46,48,13.7],shelfWest],1.23,shelfPath);
  trace([apronEast,[-28,21,10.9],[-27,31,11.2],[-21,44,14.7],[-20,53,15.9],shelfEast],1.17,shelfPath);
  function point(a,t){
    return {x:a.x+t*a.dx,z:a.z+t*a.dz,y:a.y+t*a.dy,d:a.d+t*a.span,path:a.path,
      sector:t>=1-1e-6?a.next:a.sector,heading:Math.atan2(a.dx,-a.dz)};
  }
  function sample(d,path=0){
    const track=paths[path],line=track.line;
    if(path){
      if(d<0)return sample(track.from+d);
      if(d>=track.length)return sample(track.to+d-track.length,track.toPath);
    }else{d%=length;if(d<0)d+=length}
    let lo=0,hi=line.length;
    while(hi-lo>1){const m=(lo+hi)>>1;if(line[m].d<=d)lo=m;else hi=m}
    const a=line[lo];return point(a,(d-a.d)/a.span);
  }
  function nearest(x,z){
    let best=Infinity,seg,u;
    for(const {line} of paths)for(const a of line){
      const dx=x-a.x,dz=z-a.z,t=clamp((dx*a.dx+dz*a.dz)*a.inv);
      const ds=(dx-a.dx*t)**2+(dz-a.dz*t)**2;
      if(ds<best){best=ds;seg=a;u=t}
    }
    return {...point(seg,u),distance:sqrt(best)};
  }
  // 近場以 1.1 m 網格建立車轍距離場，海岸留足道路、灘地與風機之間的縱深。
  const step=1.1,x0=-297,z0=-341,nx=541,nz=501,N=nx*nz;
  const nearX=249,nearZ=155;
  const H=new Float32Array(N),offset=new Float32Array(N).fill(32),bed=new Float32Array(N);
  const width=new Float32Array(N),clearing=new Uint8Array(N),woods=new Uint8Array(N);
  for(const {line} of paths)for(const a of line){
    const cx=floor((a.x-x0)/step),cz=floor((a.z-z0)/step);
    for(let j=cz-12;j<=cz+12;j++)for(let i=cx-12;i<=cx+12;i++){
      const n=i+j*nx,dx=x0+i*step-a.x,dz=z0+j*step-a.z,t=clamp((dx*a.dx+dz*a.dz)*a.inv);
      const dd=(dx-a.dx*t)**2+(dz-a.dz*t)**2;
      if(dd<offset[n]**2){
        offset[n]=(dx*a.dz-dz*a.dx<0?-1:1)*sqrt(dd);
        bed[n]=a.y+a.dy*t;
        width[n]=a.width;
      }
    }
  }
  const coast=x=>-300+3*sin(.041*x)+2*sin(.092*x);
  const highway=x=>-159+3*sin(x*.014);
  const access=z=>-142+.22*z+3*sin(.06*z);
  const crossing=(x,z)=>hypot(max(0,x+100,-151-x),z-33-.18*(x+134));
  const pond={x:20,z:-116,w:25,d:18,y:4.1};
  const puddles=[{x:-2,z:9,w:15,d:4.4,y:10.48},{x:-17,z:15,w:6,d:2.9,y:10.48},
    {x:6,z:3,w:9,d:2.2,y:10.48}];
  const pools=[pond,...puddles];
  const radius=(x,z,p)=>((x-p.x)/p.w)**2+((z-p.z)/p.d)**2;
  const mudFlat={x:-3,z:9,w:26,d:13,y:puddles[0].y};
  const wet=(x,z)=>abs(z-mudFlat.z)<mudFlat.d&&abs(x-mudFlat.x)<mudFlat.w&&height(x,z)<mudFlat.y;
  const inPond=(x,z)=>radius(x,z,pond)<1.8&&height(x,z)<4.26;
  for(let j=0,n=0;j<nz;j++)for(let i=0;i<nx;i++,n++){
    const x=x0+i*step,z=z0+j*step;
    const broad=noise(x,z,48),ridges=noise(x,z,15),grit=noise(x,z,4);
    const u=x+3*ridges+1.3*grit,v=z+4*noise(x+427,z,23)+1.1*noise(x,z+133,5);
    const edge=v+.42*u-76;
    // 西口朝東的開挖扇面，谷底平而寬。南面兩道階地從碎石扇逐步抬升至山麓。
    const flat=ease(-138,-72,u)*ease(108,70,u)*ease(-39,-28,v)*ease(4,-32,edge);
    let h=8.2+3*broad+1.1*ridges+.35*grit;
    h=lerp(h,10.84+.003*x+.19*ridges+.09*grit,flat);
    const apron=ease(-120,-32,u)*ease(165,106,u);
    h+=apron*(6*ease(-46,-32,edge)+9.2*ease(-30,-11,edge)+
      1.4*ease(-57,-37,edge)*ease(-17,-43,edge)*sin(.59*u+v*.34));
    const hill=ease(-155,-70,u)*ease(-1,91,z+.42*x-76+3.1*ridges);
    h+=hill*(45+8*broad+1.6*ridges)+ease(112,203,z)*(23+10*broad);
    h+=ease(189,275,abs(x))*ease(-133,-18,z)*(25+9*broad);
    h+=13.8*ease(72,147,u)*ease(-122,-48,v)*ease(12,-20,edge);
    // 海側留下的狹長土脊。南面近直立，北面下切至池塘，頂緣在東端收成尖峰。
    const rim=v+1.3*grit+38+.065*u+2*sin(u*.09);
    const spine=ease(-91,-65,u)*ease(114,89,u)*ease(9,4,rim)*ease(-27,-6,rim);
    const tooth=max(0,1-hypot((u-89)/32,(v+51)/25));
    // 裸露礫層沿水蝕溝斷開，尖峰與斜頂之間保留鞍部。
    const gully=abs(sin(.29*u+.13*ridges+.035*v));
    const notch=7.3*ease(19,1,abs(u-49))+3.6*ease(12,0,abs(u+18));
    const cap=27-notch-2.8*ease(.32,.025,gully)+3.6*noise(x,z,16)+2*grit+3*sin(.12*x)-4*ease(-42,45,x);
    const peak=17.5+23*tooth**1.24+grit;
    h=max(h,lerp(h,cap,spine),lerp(h,peak,ease(0,.21,tooth)));
    // 三道爬坡的草包與頂端緩台。
    const practice=ease(23,39,u)*ease(93,78,u)*ease(-32,-24,v)*ease(14,3,v);
    h=lerp(h,11.2+6.1*ease(43,70,x)+1.15*ease(38,50,x)*ease(80,70,x)+.18*grit,practice);
    const shore=z-coast(x),road=z-highway(x);
    h=lerp(-1+.15*shore,lerp(4.4,h,ease(21,51,road)),ease(-4,31,shore));
    const farm=ease(-225,-198,x)*ease(-126,-149,x)*ease(-78,-47,z)*ease(88,48,z);
    h=lerp(h,8.6+.4*broad+.11*grit,farm);
    // 水邊低草地應朝池面放坡，避免把環線切成看不到池塘的排水溝。
    const bank=ease(-36,0,x)*ease(89,46,x)*ease(-133,-112,z)*ease(-64,-94,z);
    h=lerp(h,5.5+.061*(z+102)+.36*ridges+.16*grit,bank);
    // 聯絡路旁留一道排水溝，集結地與外側道路之間有車輛進出的緩坡。
    const west=x-access(z),driveway=crossing(x,z);
    const lane=ease(-149,-133,z)*ease(141,88,z);
    const level=4.4+5.4*ease(-140,52,z);
    h=lerp(h,level+.055*grit,lane*ease(13,4,abs(west)));
    h-=2.7*lane*ease(5,1,abs(west-9))*ease(6,12,driveway);
    h=lerp(h,9.56+ease(-136,-103,x)+.03*grit,ease(9,4,driveway));
    if(abs(x-mudFlat.x)<mudFlat.w+3&&abs(z-mudFlat.z)<mudFlat.d+3)
      h=max(h,mudFlat.y+.15+.06*grit);
    for(const p of pools){
      const r=radius(x,z,p);
      if(r>3)continue;
      const shape=r+.28*grit+.18*ridges;
      h=lerp(h,p.y-(p===pond?1.35:.135)+.05*grit,ease(2.45,.34,shape));
    }
    // 集結地通往谷底的淺沖溝。路床在後段再混合，保持車轍可通行。
    const wash=abs(z-17-3.1*sin(x*.115)-1.4*ridges);
    h-=.49*ease(-95,-73,x)*ease(-21,-40,x)*ease(3.2,.35,wash);
    const yard=hypot((x+90)*.74,z-44);
    h=lerp(h,10.6+.05*grit,1-ease(12,23,yard));
    const distance=abs(offset[n]),track=width[n];
    const mud=abs(distance-.69)<.4?.036:0;
    const surface=bed[n]+grit*.075+noise(x,z,1.7)*.035-mud;
    H[n]=lerp(surface,h,ease(track+.34,track*2+3.25,distance));
    clearing[n]=roundByte(max(flat*ease(52,15,x)*ease(-23,-44,edge),ease(7,3,driveway),lane*ease(6,4,abs(west)),
      ease(22,10,yard),ease(5,16,shore)*ease(-36,-65,road)*ease(198,95,abs(x))));
    const thicket=ease(40,74,z)*ease(97,75,z)*ease(-115,-64,x)*ease(54,18,x);
    woods[n]=roundByte(max(thicket*(.58+.34*ridges),ease(.01,.54,hill),ease(180,226,abs(u))*ease(-123,-20,v),.82*spine*ease(-2,-7,rim)));
  }
  function roundByte(v){return Math.round(255*clamp(v))}
  // 網格對角線與渲染索引一致，試騎車輪、草叢及地圖路徑才不會懸空。
  function height(x,z){
    const fx=min(nx-1,max(0,(x-x0)/step)),fz=min(nz-1,max(0,(z-z0)/step));
    const i=min(nx-2,floor(fx)),j=min(nz-2,floor(fz)),n=i+j*nx;
    const u=fx-i,v=fz-j;
    return u+v<=1 ? H[n]*(1-u-v)+H[n+1]*u+H[n+nx]*v :
      H[n+nx+1]*(u+v-1)+H[n+nx]*(1-u)+H[n+1]*(1-v);
  }
  const parked=[[-82,49,0xe4dfce],[-78,46,0x486170]];
  const inParking=(x,z)=>x>-85&&x<-75&&z>42&&z<53&&parked.some(([a,b])=>abs(x-a)<1.39&&abs(z-b)<3.1);
  return {height,H,step,nx,nz,x0,z0,nearX,nearZ,offset,width,clearing,woods,pond,mudFlat,puddles,wet,inPond,
    parked,inParking,paths,ledge,steps,noise,hash,coast,highway,access,route,sectors,length,sample,nearest};
}
if(typeof module!=='undefined')module.exports=buildShuiniukeng;
