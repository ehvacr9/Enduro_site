// 林口水牛坑。地形與路線來源、蝙蝠洞定位限制見 docs/shuiniukeng.md。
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
  // Datum coordinates are registered to the west gate (−90,44). North is −Z.
  const grid=typeof skElevation==='undefined'?require('./elevation'):skElevation;
  const ways=new Map(typeof skWays==='undefined'?require('./tracks'):skWays);
  // 內插高程時連續銜接兩側坡度，在局部峰谷處限制超越。
  function cubic(a,b,c,d,t){
    const m=(c-a)*.5,n=(d-b)*.5;
    const y=lerp(b,c,t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n);
    return min(max(b,c),max(min(b,c),y))
  }
  function row(a,i,t){return cubic(a[i-1]??a[i],a[i],a[i+1],a[i+2]??a[i+1],t)}
  function datum(x,z){
    const u=(x+478.19)/20,v=(z+365.38)/20,i=floor(u),j=floor(v);
    return .1*cubic(row(grid[j-1],i,u-i),row(grid[j],i,u-i),
      row(grid[j+1],i,u-i),row(grid[j+2]??grid[j+1],i,u-i),v-j)
  }
  // 20 m 格網無法分出崖腳及土脊。西口、採掘扇與坡頂依影像分別整平。
  const start=[-90,44,12.4,'西口集結地'],fork=[21,4,14],top=[89,5,20.4],spur=[102,4,21.4];
  const split=[9,3,14,'尖峰三坡'],join=[-11,66,21.5],saddle=[9,63,22.7,'山腰草徑'];
  const controls=[
    start,[-63,21,12.9],[-36,1,13.6,'黃土峽谷'],[-13,-2,13.9],
    split,fork,[36,4,14],[49,4,14.4],[67,5,19.6],top,
    spur,[118,-10,24],[130,-32,29],[141,-61,25.7,'臨海稜線'],
    [151,-87,19.3],[141,-106,14.5],[113,-113,11.1],[87,-97,9.8],
    [59,-83,9.5],[39,-85,9.2,'池畔彎道'],[17,-89,8.9],[-5,-97,8.8],[-19,-117,8.9],
    [-43,-120,9.1],[-56,-101,9.3,'海風草徑'],[-60,-81,9.7],[-83,-67,10.1],
    [-97,-44,10.5],[-104,-14,11],[-116,17,11.6],[-114,44,12.1],[-104,50,12.3]
  ];
  const paths=[],sectors=[],anchors=new Map();
  // Each junction is one shared control. Stations can run into another branch at either end.
  function trace(nodes,width,deadEnd=false){
    const id=paths.length,line=[],last=nodes.length-1,closed=!id;
    let current=anchors.get(nodes[0])?.sector??0,length=0;
    function value(i,k,t){
      const at=d=>nodes[closed?(i+d+nodes.length)%nodes.length:max(0,min(last,i+d))];
      const a=at(-1),b=at(0),c=at(1),d=at(2);
      const span=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]),step=span(b,c);
      if(!step)return b[k];
      const m=(c[k]-a[k])*step/(step+span(a,b)),n=(d[k]-b[k])*step/(step+span(c,d));
      return lerp(b[k],c[k],t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n);
    }
    const from=anchors.get(nodes[0]),to=anchors.get(nodes[last]);
    for(let i=0;i<nodes.length;i++){
      const node=nodes[i],[x,z,y,name]=node,stop=!closed&&i===last;
      const next=nodes[(i+1)%nodes.length],count=stop?1:Math.ceil(hypot(x-next[0],z-next[1])/1.12);
      for(let k=0;k<count;k++){
        const t=k/count,a={x:value(i,0,t),z:value(i,1,t),y:value(i,2,t),path:id,width};
        const prev=line.at(-1);
        if(prev)length+=hypot(a.x-prev.x,a.z-prev.z,a.y-prev.y);
        if(!k&&!anchors.has(node)){
          if(name){current=sectors.length;sectors.push({name,d:length,x,z,y,path:id})}
          anchors.set(node,{d:length,sector:current,path:id})
        }
        a.sector=stop&&to?to.sector:current;a.d=length;line.push(a)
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
    if(!closed&&(!from||(!to&&!deadEnd)))throw Error('Disconnected coast path '+id);
    paths.push({line,length,end,deadEnd,from:from?.d,fromPath:from?.path,to:to?.d,toPath:to?.path});
    return id
  }
  trace(controls,2.25);
  trace([fork,[36,-4,14],[49,-7,14.6],[66,-6,19.5],[77,-3,20],top],1.32);
  trace([fork,[36,13,14.2],[49,16,15.1],[66,17,19.5],[78,14,20.2],top],1.42);
  const east=[102,51,26.8],west=[-68,87,16.4],corner=[21,81,20.8],cross=[21,37,18.3];
  const ledge=trace([spur,[117,18,24.1],[119,33,26],east,[78,63,25.1],
    [41,76,22.4],corner,saddle,join,[-36,81,19.1],west,[-97,79,14.2],[-106,62,13.2],start],1.3);
  const {line:route,length}=paths[0];
  const steps=trace([split,[22,10,14.1],[28,19,14.5],[27,28,16.3],cross,
    [19,43,19.5],[12,50,21.1],saddle],1.48);
  const apronWest=[-49,21,13.1],apronEast=[-24,12,13.6];
  trace([controls[1],apronWest,[-36,18,13.4],apronEast,[-12,6,13.8],split],1.18);
  trace([controls[18],[42,-72,9.7],[28,-68,10],[9,-69,10.2],[-11,-74,10],[-31,-78,9.7],controls[25]],1.38);
  const shelfEast=[-25,66,19.8],shelfWest=[-52,58,15.9];
  trace([join,shelfEast,[-40,64,18],shelfWest,[-61,43,14.1],[-76,36,12.9],start],1.06);
  trace([apronWest,[-45,30,13.2],[-43,38,13.5],[-46,48,14.5],shelfWest],1.23);
  trace([apronEast,[-28,21,13.7],[-27,31,14.3],[-21,44,16.4],[-20,53,17.4],shelfEast],1.17);
  // 林下步道的短折角按道路寬度順平，抽取 20 m 高程，限制路床縱坡。
  function way(id,count){return ways.get(id).slice(0,count).map(([x,z])=>[x,z,datum(x,z)])}
  function grade(nodes){
    for(let n=0;n<4;n++)for(const reverse of [false,true]){
      const dir=reverse?-1:1;
      for(let i=reverse?nodes.length-2:1;i>0&&i<nodes.length-1;i+=dir){
        const a=nodes[i-dir],b=nodes[i],c=nodes[i+dir];
        const slope=.275*hypot(b[0]-a[0],b[1]-a[1]);
        b[2]=max(a[2]-slope,min(a[2]+slope,.16*a[2]+.68*b[2]+.16*c[2]))
      }
    }
    return nodes
  }
  // 狹小折角留出迴轉半徑，端點仍為同一個路口。
  function soften(nodes){
    for(let n=0;n<3;n++){
      const points=nodes.map(([x,z])=>[x,z]);
      for(let i=1;i<nodes.length-1;i++)for(let axis=0;axis<2;axis++){
        nodes[i][axis]=.5*points[i][axis]+.25*(points[i-1][axis]+points[i+1][axis])
      }
    }
    return nodes
  }
  const lane=way(602680576),ridge=way(944600038),cut=way(944600037),valley=way(715060135);
  const bend=ridge[44],ford=valley[17],river=valley[20],grass=valley[14];
  lane[20][3]='溪橋岔口';ridge[5][3]='南側林徑';ridge[29][3]='林間草嶺';grass[3]='嘉寶溪谷';
  const south=trace(grade([start,...lane.slice(0,23).reverse().filter(q=>q!==lane[8]),[-331,491,52],[-330,507,53],
    ...ridge.slice(0,45),...soften([bend,...cut.slice(1,-1),ford]).slice(1,-1),ford,...valley.slice(9,17).reverse(),corner]),1.66);
  // 座標為依溪線及影像推估的洞口，內側僅重建可見的暗段。
  const cave={x:257,z:432,y:29.8,angle:-2.24};
  const ca=cos(cave.angle),sa=sin(cave.angle);
  const cavePoint=(u,v)=>[cave.x+ca*u+sa*v,cave.z-sa*u+ca*v];
  const entrance=[...cavePoint(0,28),29.72,'蝙蝠洞'];
  river[2]=27.3;
  const grotto=trace([ford,[169,373,25.6],[189,398,26.8],river,[210,407,28.5],[...cavePoint(0,36),29.48],entrance,
    [...cavePoint(0,16),29.8],[...cavePoint(0,7),29.8],[...cavePoint(0,2),29.8]],1.95,true);
  for(const segment of paths[grotto].line)segment.sector=segment.next=sectors.length-1;
  const hill=way(944600046,16);
  trace(grade(soften([bend,...ridge.slice(45,-1),...hill.slice(1,16).reverse(),river])),1.35);
  trace(grade([west,[-58,96,17.7],...way(909710222).slice(2),[54,252,21],grass]),1.68);
  const fans=way(788215105);
  fans[3][2]=20.2;
  trace([east,[90,38,23.5],fans[3],[62,41,21.4],[53,47,21.8],[43,52,22.6],[30,59,22.9],saddle],1.24);
  const cutback=way(909710216);
  trace([cross,[...cutback[5].slice(0,2),17.2],[41,26,16.6],[49,23,16.2],[56,23,17.5],[65,25,19.5],fans[3]],1.14);
  const north=way(715060134);
  trace(grade(soften([controls[2],...north.slice(9,15).reverse(),[67,-54,12],controls[18]])),1.36);
  function point(a,t){
    return {x:a.x+t*a.dx,z:a.z+t*a.dz,y:a.y+t*a.dy,d:a.d+t*a.span,path:a.path,
      sector:t>=1-1e-6?a.next:a.sector,heading:Math.atan2(a.dx,-a.dz)};
  }
  function sample(d,path=0){
    const track=paths[path],line=track.line;
    if(path){
      if(d<0)return sample(track.from+d,track.fromPath);
      if(d>=track.length)return track.deadEnd?point(line.at(-1),1):sample(track.to+d-track.length,track.toPath);
    }else{d%=length;if(d<0)d+=length}
    let lo=0,hi=line.length;
    while(hi-lo>1){const m=(lo+hi)>>1;if(line[m].d<=d)lo=m;else hi=m}
    const a=line[lo];return point(a,(d-a.d)/a.span);
  }
  // 近場只查相鄰的路段。飛行或山坡上距離較遠時仍可定位最近道路。
  const cell=(x,z)=>floor((x+500)/24)+64*floor((z+400)/24),cells=new Map();
  const edges=paths.flatMap(path=>path.line);
  for(const a of edges){
    const key=cell(a.x,a.z);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(a)
  }
  function nearest(x,z){
    let best=Infinity,seg,u;
    function scan(list){
      if(!list)return;
      for(const a of list){
        const dx=x-a.x,dz=z-a.z,t=clamp((dx*a.dx+dz*a.dz)*a.inv);
        const ds=(dx-a.dx*t)**2+(dz-a.dz*t)**2;
        if(ds<best){best=ds;seg=a;u=t}
      }
    }
    const key=cell(x,z);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)scan(cells.get(key+64*j+i));
    if(best>20*20)scan(edges);
    return {...point(seg,u),distance:sqrt(best)};
  }
  // 溪水橫切洞前礫灘。地表、動畫與輪胎泥水共用同一個斷面。
  const creekCenter=t=>20+1.05*sin(.32*t)+.28*sin(1.2*t);
  function creek(x,z){
    if(x<215||x>249||z<408||z>449)return null;
    const d=(x-cave.x)*sa+(z-cave.z)*ca;
    const t=(x-cave.x)*ca-(z-cave.z)*sa;
    if(abs(t)>15.01)return null;
    return {u:d-creekCenter(t),y:29.76-.017*t}
  }
  function inWall(x,z){
    const dx=x-cave.x,dz=z-cave.z,u=abs(dx*ca-dz*sa),v=dx*sa+dz*ca;
    return v>-16&&v<5&&(v< -8&&u<4.3||u>2.26+max(0,v)*.27&&u<4.5+max(0,v)*.27)
  }
  const step=1.25,x0=-460,z0=-345,nx=737,nz=801,N=nx*nz;
  const nearX=411,nearZ=606;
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
  const puddles=[{x:-2,z:11,w:14,d:4,y:13.38},{x:-17,z:15,w:6,d:2.9,y:13.38},
    {x:6,z:17,w:8,d:2.4,y:13.38}];
  const pools=[pond,...puddles];
  const radius=(x,z,p)=>((x-p.x)/p.w)**2+((z-p.z)/p.d)**2;
  const mudFlat={x:-3,z:14,w:24,d:10,y:puddles[0].y};
  const wet=(x,z)=>depth(x,z)>.005;
  function depth(x,z){
    const stream=creek(x,z);
    if(stream&&abs(stream.u)<2.9)return max(0,stream.y-height(x,z));
    return abs(z-mudFlat.z)<mudFlat.d&&abs(x-mudFlat.x)<mudFlat.w?max(0,mudFlat.y-height(x,z)):0
  }
  const inPond=(x,z)=>radius(x,z,pond)<1.8&&height(x,z)<4.26;
  for(let j=0,n=0;j<nz;j++)for(let i=0;i<nx;i++,n++){
    const x=x0+i*step,z=z0+j*step;
    const broad=noise(x,z,48),ridges=noise(x,z,15),grit=noise(x,z,4);
    const u=x+3*ridges+1.3*grit,v=z+4*noise(x+427,z,23)+1.1*noise(x,z+133,5);
    const edge=v+.42*u-76;
    // 西口朝東的開挖扇面，谷底平而寬。南面兩道階地從碎石扇逐步抬升至山麓。
    const flat=ease(-138,-72,u)*ease(108,70,u)*ease(-39,-28,v)*ease(4,-32,edge);
    let h=8.2+3*broad+1.1*ridges+.35*grit;
    h=lerp(h,13.86+.011*x+.19*ridges+.09*grit,flat);
    const apron=ease(-120,-32,u)*ease(165,106,u);
    h+=apron*(6*ease(-46,-32,edge)+9.2*ease(-30,-11,edge)+
      1.4*ease(-57,-37,edge)*ease(-17,-43,edge)*sin(.59*u+v*.34));
    const hill=ease(-155,-70,u)*ease(-1,91,z+.42*x-76+3.1*ridges);
    h+=hill*(45+8*broad+1.6*ridges)+ease(112,203,z)*(23+10*broad);
    h+=ease(189,275,abs(x))*ease(-133,-18,z)*(25+9*broad);
    h+=13.8*ease(72,147,u)*ease(-122,-48,v)*ease(12,-20,edge);
    // 海側留下的狹長土脊。南面近直立，北面下切至池塘，頂緣在東端收成尖峰。
    const rim=v+1.3*grit+24+.04*u+2*sin(u*.09);
    const spine=ease(-91,-65,u)*ease(114,89,u)*ease(9,4,rim)*ease(-27,-6,rim);
    const tooth=max(0,1-hypot((u-132)/37,(v+21)/22));
    // 裸露礫層沿水蝕溝斷開，尖峰與斜頂之間保留鞍部。
    const gully=abs(sin(.29*u+.13*ridges+.035*v));
    const notch=7.3*ease(19,1,abs(u-49))+3.6*ease(12,0,abs(u+18));
    const cap=27-notch-2.8*ease(.32,.025,gully)+3.6*noise(x,z,16)+2*grit+3*sin(.12*x)-4*ease(-42,45,x);
    const peak=24+22*tooth**1.24+grit;
    h=max(h,lerp(h,cap,spine),lerp(h,peak,ease(0,.21,tooth)));
    // 三道爬坡的草包與頂端緩台。
    const practice=ease(23,39,u)*ease(93,78,u)*ease(-16,-8,v)*ease(25,15,v);
    h=lerp(h,14+6.1*ease(43,70,x)+1.15*ease(38,50,x)*ease(80,70,x)+.18*grit,practice);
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
    h=lerp(h,12.4+.05*grit,1-ease(12,23,yard));
    // 沿路網以外的 20 公尺高程銜接山谷。採掘區使用局部斷面與沖溝。
    const inland=max(ease(75,134,z),ease(125,198,-x)*ease(-70,65,z),ease(127,209,x)*ease(-131,-85,z));
    h=lerp(h,datum(x,z)+.6*ridges+.14*grit,inland);
    const forest=ease(104,176,z);
    const du=x-cave.x,dv=z-cave.z,a=du*ca-dv*sa,b=du*sa+dv*ca;
    // 將洞口前方切成淺灘，隧道兩側仍貼合原有山腹。
    const throat=ease(10,4,abs(a))*ease(-18,-13,b)*ease(35,18,b);
    h=lerp(h,cave.y+.038*grit,throat);
    const distance=abs(offset[n]),track=width[n];
    const mud=abs(distance-.69)<.4?.036:0;
    const shoulder=lerp(track*2+3.25,track+8,forest);
    const surface=bed[n]+grit*.067+noise(x,z,1.7)*.03-mud;
    h=lerp(surface,h,ease(track+.42,shoulder,distance));
    const stream=creek(x,z);
    if(stream)h=lerp(h,stream.y-.079+.025*grit,ease(2.9,.72,abs(stream.u)));
    H[n]=lerp(h,cave.y+.02*grit,ease(4.4,3.1,abs(a))*ease(-16,-12,b)*ease(11,4,b));
    const forestOpening=ease(.65,-.38,noise(x,z,55)+.36*ridges);
    clearing[n]=roundByte(max((1-inland)*max(flat*ease(52,15,x)*ease(-23,-44,edge),ease(7,3,driveway),lane*ease(6,4,abs(west))),
      ease(22,10,yard),ease(5,16,shore)*ease(-36,-65,road)*ease(198,95,abs(x)),throat,stream?ease(5,1,abs(stream.u)):0));
    const thicket=ease(40,74,z)*ease(97,75,z)*ease(-115,-64,x)*ease(54,18,x);
    woods[n]=roundByte(lerp(max(thicket*(.58+.34*ridges),ease(.01,.54,hill),ease(180,226,abs(u))*ease(-123,-20,v),.82*spine*ease(-2,-7,rim)),
      (.24+.76*forestOpening)*(1-.83*throat),forest));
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
    parked,inParking,cave,cavePoint,creek,creekCenter,depth,inWall,south,grotto,paths,ledge,steps,noise,hash,coast,highway,access,route,sectors,length,sample,nearest};
}
if(typeof module!=='undefined')module.exports=buildShuiniukeng;
