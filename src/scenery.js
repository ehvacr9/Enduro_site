function groundMap(){
 let cn=canvas(768,1536),g=cn.getContext('2d');
 g.fillStyle='#f5eee3';g.fillRect(0,0,768,1536);
 for(let j=0;j<5500;j++){
  let x=rand()*768,y=rand()*1536,r=range(1,6);
  g.fillStyle=pick(['#71411c2a','#542d2224','#ffffff5b','#83593f35']);
  g.beginPath();g.moveTo(x,y);g.lineTo(x+r,y+r*.45);g.lineTo(x+.46*r,y+r*1.44);g.fill()
 }

 let t=texture(cn);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
// 只以浮點暫存計算法線。所有地塊共用兩種尺寸，保留原始高度和索引。
const normalScratch=new Map();
function tileNormals(geo){
 const count=geo.attributes.position.count;
 if(!normalScratch.has(count))normalScratch.set(count,new T.BufferAttribute(new Float32Array(count*3),3));
 const temp=normalScratch.get(count);
 const packed=geo.attributes.normal??new T.BufferAttribute(new Int8Array(count*3),3,true);
 geo.setAttribute('normal',temp);geo.computeVertexNormals();
 for(let i=0;i<temp.array.length;i++)packed.array[i]=round(127*temp.array[i]);
 geo.setAttribute('normal',packed);packed.needsUpdate=true
}
function terrainTileBuilder(){
 const lod=new Uint8Array(rows*cols);
 // All tiles at one resolution have the same triangle topology.
 const indices=new Map();
 function tileIndex(n){
  if(!indices.has(n)){
   const data=new Uint16Array(6*(n-1)**2);
   let k=0;
   for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
    const r=j*n+i;
    data[k++]=r;data[k++]=r+n;data[k++]=r+1;
    data[k++]=r+1;data[k++]=r+n;data[k++]=r+n+1;
   }
   indices.set(n,new T.BufferAttribute(data,1))
  }
  return indices.get(n)
 }
 const c=new T.Color();
 const asphalt=C(0x515557),lot=C(0xb59974),shoulder=C(0x765f45),litter=C(0x785535),whiteRock=C(0xbcbab1),red=C(0x995e3b),yellow=C(0xe1ac72),moss=C(0x607a38),bank=C(0x997039),grassy=C(0x455f33),mud=C(0x76462d),dirt=C(0xa59074);
 return function buildTile(i,j){

  // 林道保留 0.5 m 細節。離路較遠處使用 2 m 網格，邊界以相鄰低解析度的邊線收口。
  const dense=(i,j)=>{
   if(i<0||i>=cols||j<0||j>=rows)return false;
   const id=j*cols+i;if(lod[id])return lod[id]===1;
   for(let a=0;a<=64;a+=8)for(let b=0;b<=64;b+=8)if(D[i*64+a+(j*64+b)*N]<10.4){lod[id]=1;return true}
   lod[id]=2;return false
  };
  const step=dense(i,j)?1:4,rowSize=64/step+1,west=!dense(i-1,j),east=!dense(i+1,j),north=!dense(i,j-1),south=!dense(i,j+1);
  const nearPad=landings.some(([x,z])=>abs(x-X0-i*32-16)<31&&abs(z-Z0-j*32-16)<31);
  const count=rowSize*rowSize,geo=new T.BufferGeometry();
  const pos=new Float32Array(count*3),clr=new Uint8Array(count*4);
  let index=0;
  for(let v=0;v<=64;v+=step)for(let u=0;u<=64;u+=step){
   let a=i*64+u,b=j*64+v,k=a+b*N,x=X0+a*.5,z=Z0+b*.5,h=H[k],dist=D[k],s=S[k],id=roadID(s),roadWidth=width(s),pad=nearPad?towerPad(x,z):0;
   if(step===1){
    if(u===0&&west||u===64&&east){let f=v%4;if(f)h=mix(H[k-f*N],H[k+(4-f)*N],f/4)}
    if(v===0&&north||v===64&&south){let f=u%4;if(f)h=mix(H[k-f],H[k+4-f],f/4)}
   }
   let canopy=0,light=range(.90,1.09)*(.94+.08*sin(x*.5+z*.44)+.052*cos(z*.91));
   if(dist<10.5){
    let cover=trailCover(s),dry=leafSlope(s),trail=single(s),edge=dist-roadWidth+.155*sin(x*3+z*2.95)+.14*cover;
    canopy=(.36+.48*cover+.24*dry)*(1-smooth(6.8,10.5,dist))*smooth(start+12,start+41,s)*(1-pad);
    c.copy(red).lerp(yellow,.26+.18*sin(.039*s)+.09*trail);
    if(trail>.32)c.lerp(mud,.23*trail*(1-smooth(.02,.49,dist)));
    if(s<start+26)c.lerp(dirt,1-smooth(start+12,start+25,s));
    for(let [from,to] of stones)if(s>from-3&&s<to+3)c.lerp(whiteRock,.57*smooth(from-3,from+1,s)*smooth(to+3,to-1,s));
    if(!id&&segment(s)===5)c.lerp(mud,.71);
    if(id===11&&s<span(11,.32))c.lerp(yellow,.29*(1-smooth(.21,.88,dist)));
    if((id===13&&s>tracks[13].pins[9])||(id===14&&s<tracks[14].pins[4]))c.lerp(yellow,.34);
    if(!id&&s>=marks[61]&&s<marks[62])c.lerp(grassy,.63*splitGroove(s)*(1-smooth(.02,.32,dist)));
    if(id===1)c.lerp(mud,.24);
    if(id===11&&s>span(11,.65)||id===12&&s<span(12,.08))c.lerp(dirt,.42);
    if(id===6||!id&&s>pin.base&&s<marks[60])c.lerp(yellow,.4);
    if(!id&&s>=marks[114]&&s<marks[118]||id>=26&&id<=30){
     const face=id===26?.8:id?0:kidsFace(s);
     c.lerp(yellow,.27+.28*face);
     c.lerp(mud,(.22+.17*face)*(1-smooth(.09,.5,dist)));
     if(!id&&s>marks[117])c.lerp(grassy,.82*smooth(.3,.9,dist)*patchZone(s,marks[117]+3,marks[118]-1,2))
    }
    if(id===10)c.lerp(grassy,smooth(.41,.93,dist)*.62);
    if(!id&&s>finish-6)c.lerp(dirt,.84*smooth(finish-6,finish-2,s));
    if(edge>-.38){
     c.lerp(bank,smooth(-.38,.32,edge)*.86);
     c.lerp(id===3||!id&&[3,4].includes(segment(s))?bank:moss,smooth(.04,1.1,edge)*.94);
     c.lerp(grassy,smooth(1.4,6.5,edge)*.96)
    }
    if(dry>0)c.lerp(litter,dry*smooth(-.64,.21,edge)*.91);
    if(cover>0)c.lerp(grassy,cover*smooth(-.12,.91,edge)*.68);
    let lane=glassLane(s),rockFan=fan(s);
    if(rockFan)c.lerp(yellow,.69*rockFan*(1-smooth(-.3,.7,edge)));
    if(lane){
     canopy*=1-lane*.86;
     c.lerp(yellow,.86*lane);
     c.lerp(grassy,lane*smooth(.24,.71,dist+.083*sin(s*.93)))
    }
    if(gorge(s)>.01)c.lerp(grassy,gorge(s)*smooth(.34,.94,dist)*.77)
   }else c.copy(grassy);
   if(z>-14&&z<27&&abs(x)<16){
    const d=abs(x+.224*z),area=(1-smooth(4.4,6.3,d))*smooth(-14,-8,z)*(1-smooth(16,26,z));
    if(area){
     c.lerp(lot,area*.91).lerp(shoulder,area*smooth(1.6,4.6,d)*.87);
     canopy=mix(canopy,.65+.14*cos(.72*z+.6*x),area);
     c.lerp(asphalt,.35*area*(1-smooth(.6,2.1,d))*(1-smooth(9,21,z)));
     light*=1+area*(.07*sin(x*3+z)*cos(2*z)-.06)
    }
   }
   // 入口落葉止於單轍兩側。回程從窄線下到同一片壓實的土坪。
   if(!id&&(s<marks[3]||s>marks[118]-3)){
    const belt=s<marks[3]?patchZone(s,marks[2]-3,marks[2]+4,4):patchZone(s,marks[118],finish-5,2);
    c.lerp(s<marks[3]?shoulder:grassy,belt*smooth(.35,.92,dist)*.83);
    c.lerp(lot,(1-smooth(.36,.78,dist))*belt*.75);
    if(s>finish-6)c.lerp(lot,.9*smooth(finish-6,finish-2,s)*(1-smooth(1.8,4.8,dist)))
   }
   // 坡頂兩條短轍繞過樹島，過樹後匯回同一條窄線。
   if(z>24.8&&z<34&&x>13&&x<21){
    const k=(z-24.8)/9.2,spur=abs(x-(14.89-.84*k+3.94*sin(PI*k)));
    c.lerp(lot,.83*(1-smooth(.19,.59,spur)))
   }
   if(x>0&&panelOpening(x,z))c.lerp(lot,(1-smooth(.61,1.13,abs(x-2.55)))*smooth(14,18,z)*(1-smooth(26,29,z)));
   if(x>-14&&x<1&&z>12&&z<27){
    const patch=(1-smooth(3.7,5.9,abs(z-20+.14*(x+6))))*(1-smooth(3.5,5.8,abs(x+6)));
    c.lerp(lot,.6*patch).lerp(asphalt,.48*patch);light*=1+.54*patch;
   }
   if(id===33){
    const u=tracks[33].pins,apron=loadingApron(s,u);
    if(apron&&dist>roadWidth-.35){
     const q=at(s),left=q.fz*(x-q.x)-q.fx*(z-q.z);
     if(left>0)c.lerp(whiteRock,apron*(1-smooth(8.7,10.18,dist)))
    }
    // 巷內柏油鋪到牆腳，北側裝卸區與巷內水泥地採用不同明度。
    const paved=1-smooth(roadWidth+.08,roadWidth+.85,dist);
    c.lerp(asphalt,paved);
    if(paved){
     const trees=s<u[5]||s>u[17]+14;
     const shade=trees?.76+.17*sin(z*.87-x*.57)*cos(z*.48+x*.77):.93;
     light=mix(light,shade,paved*.74)
    }
   }else if(id>=31&&dist<roadWidth+.4){
    const shoulder=1-smooth(roadWidth-.3,roadWidth+.25,dist+.07*sin(2*x+z));
    const paved=id===32?1:smooth(launchS-4.85,launchS-3.12,s);
    const apron=id===31?1-smooth(-15,-11.5,z):0;
    c.lerp(lot,shoulder).lerp(asphalt,shoulder*(paved+.31*apron*(1-paved)));
    light*=1+.69*apron*shoulder*(1-paved);
    light*=1-.09*paved*shoulder*(1-smooth(.12,.59,abs(dist-1.03)));
   }
   clr[index*4+3]=round(canopy*255);
   if(dist>roadWidth+1.04)c.lerp(litter,smooth(-.14,.34,litterField(x,z))*.79*smooth(1.04,2.35,dist-roadWidth));
   if(x>335&&z<-124){
    const d=dinghu.lateral(x,z),t=dinghu.along(x,z);
    const road=1-smooth(-.22,.22,dinghu.edge(d,t));
    if(road){c.lerp(asphalt,road);clr[index*4+3]*=1-road;light=mix(light,.98,road*.64)}
   }
   if(dist>4&&insideYard(x,z)){
    yardGravel(x,z,c,dirt,whiteRock,asphalt,grassy);
    light*=.91;clr[index*4+3]=0
   }
   if(dist>1&&pad>0)c.lerp(yellow,pad*.74);
   clr[index*4]=round(255*clamp(c.r*light));
   clr[index*4+1]=round(255*clamp(c.g*light));
   clr[index*4+2]=round(255*clamp(c.b*light));
   pos[index*3]=x;pos[index*3+1]=h;pos[index*3+2]=z;
   index++;
  }
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  // 第四通道保留樹蔭遮蔽量。與 RGB 共用一份四位元組對齊的頂點資料。
  geo.setAttribute('color',new T.BufferAttribute(clr,4,true));
  geo.setIndex(tileIndex(rowSize));
  tileNormals(geo);geo.computeBoundingSphere();
  let patch=mesh(world,geo,trailMat);patch.receiveShadow=true;chunks.push(patch)
 }
}
let trackMat;
function rutTexture(){
 let c=canvas(64,256),g=c.getContext('2d');
 let grad=g.createLinearGradient(0,0,64,0);grad.addColorStop(0,'#39190800');grad.addColorStop(.32,'#361c124e');grad.addColorStop(.69,'#42251a4e');grad.addColorStop(1,'#3a221400');
 g.fillStyle=grad;g.fillRect(0,0,64,256);
 for(let i=0;i<16;i++){g.fillStyle='#2817115f';g.fillRect(21,i*16,23,4);g.fillRect(i%2?16:41,7+i*16,8,4)}
 let t=texture(c);t.wrapT=T.RepeatWrapping;return t
}
// 在各林道起點恢復獨立的植被亂數序列，避免改動兒童坡連帶改變別段的樹幹與碎石。
const terrainSeeds=[710307079,3621266125,3512814457,3212975251,3979505784,3746658011,3336773998,4122223812,4152664798,4292546926,3111594989,2287807456,3728221053,2103453510,189741222,1368518310,2573052330,3793725363,448223919,185263308,3142140735,2521062691,716449792,4120261143,4207882511,1147393045,3836995036,2297449696,4074537505,4057640500,4023771602];
const mainForestSeeds=[710307079,76192671,3510376097,3911384415,2658552285,2880505007,286683801,778002779,2858050080,1372449274,209068138,3812516322,2860843558,1776449054,2053605259,1461517323,1328738381,2415724549,3553596196,2340514713,3258760919,1789189858,1476408561,3847740603,511654531,4011487085,2891263638,245786333,3538131308,2156056931,3089394373,2029036227,2149166403,2857455734,1646065229,1100642614,4090846992,3680807753,2183853640,2935281505,4163424697,3513045810,4249466086,3674595050,4089984184,2760844397,2466923326,3973515931,2561238284,4278586085,41369058,4183390855,3298467671,1581255103,1189338702,4172275166,2617290288,2452809361,2403025580,1521784537,372563130,2064757021,208713126,3658966127,856849221,3526682295,762613200,2964670339,2831513678,3604995973,1305380477,772117037,2173555618,1933706310,1792133795,3506207007,4236041576,857162133,35355092,4152014378,228863451,2759766579,4184356461,3150873444,98829392,1960454587,4054544461,2739595192,2448418658,2425366571,2734738255,3550662173,3944617124,64743276,4142094495,3787363161,3913081078,2241780902,1481066459,3701364745,2347499760,3307863302,4119426625,1004051626,3718195698,1328427548,116216867,382364881,1366749300,911922188,2966959194,3808963961,1128239702,3782289292,2409774992];
function ground(A,B){
 if(A<STRIDE&&Number.isInteger(A/34)&&A/34<mainForestSeeds.length)seed=mainForestSeeds[A/34];
 else if(A===tracks[roadID(A)].from)seed=terrainSeeds[roadID(A)];
 let detail=new Batch(),ruts=new Batch(),n=Math.ceil((B-A)*2.6);
 for(let sign of [-1,1]){
  let last;
  for(let i=0;i<=n;i++){
   let s=mix(A,B,i/n),space=gauge(s);
   if(sign>0&&space<.065){last=null;continue}
   let d=sign*space+rutOffset(s),r=.222+.036*cutStrength(s),a=xyz(s,d-r,.014),b=xyz(s,d+r,.014);
   if(last){let [x,y,t]=last,c=C(0xffffff);
    ruts.tri(x,y,a,c,[0,t/1.8,1,t/1.8,0,s/1.8]);ruts.tri(y,b,a,c,[1,t/1.8,1,s/1.8,0,s/1.8])
   }
   last=[a,b,s]
  }
 }
 ruts.finish(trackMat);
 for(let i=1;i<=n;i++){
  let s=mix(A,B,i/n);


  let count=gravel(s)?10:3;
  if(s>start+16){
   let dry=leafSlope(s),leaves=round((4+4*single(s)+10*dry)*(1-.94*glassLane(s)));
   if(dry>.35&&rand()<.43){
    let w=pick([-1,1]),a=range(.81,1.65),off=width(s)*w*a;
    let fr=xyz(s,off,.014),to=xyz(s+range(.18,.64),off+range(-.34,.34),.009);
    detail.log(fr,to,.014,.005,0x594134,3)
   }
   for(let j=0;j<leaves;j++){
    let d=width(s)*pick([-1,1])*range(.65-.35*dry,1.57+.43*dry),[x,y,z]=xyz(s,d,.018),l=range(.04,.127);
    let a=range(-1,1);
    detail.tri([x-l,y,z-l*a],[x+.01,y+.024,z+.041],[x+l,y+.004,z+l*a],pick([0xb99061,0xa37752,0x865c38,0xd6b57f,0x6b4934,0x976643]))
   }
  }
  for(let j=0;j<count;j++){
   let d=range(-1,1)*width(s),p=xyz(s,d,.009),r=range(.02,gravel(s)?(roadID(s)===2?.21:.142):.075);
   if(water(s,d)||glassLane(s)>.57&&j>0)continue;
   let color=gravel(s)?pick([0x75746e,0xb9b3a5,0xe2ded2,0x93948a]):pick([0x906040,0xaa7f50,0x765239,0xe8b479,0x775131]);
   if(fan(s)>.05)color=pick([0x99724d,0xaa8456,0xcda375,0x926640,0xdeba87]);
   if(j<1||gravel(s)&&j<4){
    const h=r*range(.2,.55),rot=rand()*3;
    if(handheld&&r<.08){
     // 小碎石只保留隆起的兩面，較大石塊仍使用原外形。
     const [x,y,z]=p,a=[x-r,y,z],b=[x+r,y,z],top=[x,y+h,z+r*.38],back=[x,y,z-r];
     detail.tri(a,top,back,color);detail.tri(top,b,back,color)
    }else detail.rock(p,r,h,r*.83,color,rot)
   }
   else detail.tri(p,[p[0]+r,p[1]+.016,p[2]+r],[p[0]-r,p[1]+.01,p[2]+r],color)
  }
 }
 // 延續原林道每個水坑的亂數序列，以保留舊版沿線樹木位置。水面由天候系統產生。
 for(let [s] of pools)if(s>=A&&s<B)for(let j=0;j<320;j++)rand();
 let bed=detail.finish();if(bed&&bed.userData)bed.userData.bed=true
}
function skyWorld(){
 world.background=C(0xfbe9c9);world.fog=new T.FogExp2(0xe4ebce,.0167);
 let sky=new T.Mesh(new T.SphereGeometry(202,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;void main(){vec3 d=normalize(v);float t=smoothstep(-.08,.62,d.y);vec3 c=mix(vec3(.99,.91,.75),vec3(.41,.72,.84),t);float a=distance(d,normalize(vec3(.47,.39,-.89)));c+=.19*exp(-a*5.)+.46*(1.-smoothstep(.057,.062,a));gl_FragColor=vec4(c,1.);}'
 }));
 world.add(sky);
 horizon(sky);
 return sky
}


// 樹根與倒木的關節各自貼合地表。圓截面、分叉與末端切面共用碰撞資料。
function timberArt(){
 for(let run of woodRuns){
  let b=new Batch(),{type,strands,sign}=run;
  for(let line of strands){
   let prev;
   for(let j=0;j<line.length;j++){
    let a=line[j],q=line[min(j+1,line.length-1)],r=line[max(j-1,0)],ang=atan2(q.z-r.z,q.x-r.x);
    let cross=(theta,k=1,cap=0)=>[a.x-sin(ang)*a.r*k*sin(theta)+cap*cos(ang),a.y+a.r*k*cos(theta),a.z+cos(ang)*a.r*k*sin(theta)+cap*sin(ang)];
    let count=type?12:9,ring=[];
    for(let i=0;i<count;i++)ring.push(cross(TAU*i/count,1+.045*sin(21*i+j*.31)));
    if(prev)for(let i=0;i<count;i++){
     let n=(i+1)%count,tint=type?[0x81502d,0x6d442a,0x533121,0x75523a,0x67412d,0x513021]:[0x8a623d,0x724c30,0x604129,0x825035,0x684129];
     let color=type&&j<line.length*.42&&i%5===0?0x687438:tint[(i+floor(j/7))%tint.length];
     b.tri(prev[i],prev[n],ring[i],color);b.tri(ring[i],prev[n],ring[n],color)
    }
    if(j===line.length-1||j===0)for(let i=0;i<count;i++){
     let n=(i+1)%count;
     b.tri([a.x,a.y,a.z],ring[i],ring[n],type?0xf1bd77:0x684629);
     if(type){
      let dir=j===0?-1:1;
      for(let rad of [.47,.85]){
       let f=(ii,k)=>cross(TAU*ii/count,k,dir*.002);
       b.tri(f(i,rad),f(n,rad),f(i,rad+.08),0xb5733c);b.tri(f(n,rad),f(n,rad+.08),f(i,rad+.08),0xb5733c)
      }
     }
    }
    prev=ring;
    if(type&&j>0&&j%8===1){
     let v=[a.x,a.y,a.z],tip=[a.x+.069,a.y+a.r*1.2,a.z+.11];
     b.log(v,tip,a.r*.34,.014,0x604029);
     b.rock(tip,.02,.017,.023,0xc09662)
    }
   }
  }
  let a=strands[0][0];
  if(!type){
   // 一小段向上收尖的樹幹連接外露的板根。
   let x=a.x,z=a.z,y=a.g;
   let bot=[x,y-.36,z],top=[x+.26*sign,y+5.64,z+.31];
   b.log(bot,top,.239,.107,0x56412e,8);trunk(bot,top,.239,.107);
   b.rock(top,2.51,1.66,2.35,0x476128);
   for(let j=0;j<6;j++){
    let u=j*1.06,ex=x+.73*sin(u),ez=z+.77*cos(u);
    b.log([x,y+.39,z],[ex,getHeight(ex,ez)-.037,ez],.126,.048,0x69442a,6)
   }
  }else{
   b.rock([a.x,a.g+.05,a.z],.36,.28,.34,0x553521);
   for(let i=0;i<6;i++){
    let v=i*1.043,xx=a.x+.38*sin(v),zz=a.z+.38*cos(v);
    b.log([a.x,a.y,a.z],[xx,getHeight(xx,zz)+.06,zz],.112,.017,0x543926,5)
   }
  }
  // Shade the soil-facing underside before packing. No per-fragment height queries.
  for(let i=0;i<b.p.length;i+=3){
   const ao=.59+.41*smooth(-.04,.19,b.p[i+1]-getHeight(b.p[i],b.p[i+2]));
   for(let j=0;j<3;j++)b.c[i+j]=round(ao*b.c[i+j])
  }
  const root=b.finish(woodGrain);root.castShadow=root.receiveShadow=true
 }
}
// 合併的草葉使用頂點屬性保存根部，車輪掃過後在短時間內回彈。
let brushMaterial=flat.clone();
const rockGrain=flat.clone(),woodGrain=flat.clone();
rockGrain.onBeforeCompile=s=>surfaceFinish.grove(s,true);
woodGrain.onBeforeCompile=s=>surfaceFinish.grove(s);
let brushPath=Array.from({length:6},()=>new T.Vector3(999,999,0)),lastBend=-1;
const wheelCenter=new T.Vector2(),wheelSpan=new T.Vector2();
brushMaterial.onBeforeCompile=shader=>{
 canopyMaterial.onBeforeCompile(shader);
 shader.uniforms.wheelTrail={value:brushPath};
 shader.uniforms.wheelCenter={value:wheelCenter};shader.uniforms.wheelSpan={value:wheelSpan};
 shader.vertexShader='uniform vec2 wheelCenter,wheelSpan;uniform vec3 wheelTrail[6];\n'+shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.a=1.;').replace('#include <begin_vertex>',`
 #include <begin_vertex>
 float bladeFlex=color.a;
 vec2 blade=(modelMatrix*vec4(position,1.)).xz;
 if(bladeFlex>0.&&all(lessThan(abs(blade-wheelCenter),wheelSpan))){
  float flex=bladeFlex*1.35/length(modelMatrix[0].xyz);
  vec2 spread=vec2(0.);
  for(int i=0;i<6;i++){
   vec2 q=blade-wheelTrail[i].xy;
   if(dot(q,q)>1.7424) continue;
   float d=length(q);
   float gain=(1.-smoothstep(.12,1.32,d))*wheelTrail[i].z;
   spread+=q/max(.2,d)*gain;
  }
  float force=length(spread);
  transformed.xz+=flex*.71*spread/max(1.,force);
  transformed.y-=flex*.59*min(1.,force);
 }
 `)
};
function bendBrush(){
 let now=performance.now()*.001;
 if(now-lastBend>.069){
  for(let i=5;i>0;i--)brushPath[i].copy(brushPath[i-1]);
  lastBend=now
 }
 brushPath[0].set(p.x+.61*sin(p.heading),p.z-.61*cos(p.heading),1);
 // 超出最近六次輪跡的包圍盒就略過彎折計算。
 const front=brushPath[0];
 wheelCenter.set(front.x,front.y);wheelSpan.set(0,0);
 for(let i=1;i<6;i++){
  const w=brushPath[i];
  if(!w.z)w.copy(front);
  w.z=.58*(1-i/6);
  wheelSpan.x=max(wheelSpan.x,abs(w.x-front.x));
  wheelSpan.y=max(wheelSpan.y,abs(w.y-front.y))
 }
 wheelSpan.addScalar(1.32);
}
function softMesh(batch){
 let o=batch.finish(brushMaterial);if(!o)return;
 // 草葉彎折係數同樣使用第四通道，避免為每一片林地多綁一個緩衝區。
 const g=o.geometry,a=g.attributes.position,rgb=g.attributes.color.array,rgba=new Uint8Array(a.count*4);
 for(let j=0;j<a.count;j++){
  rgba[4*j]=rgb[3*j];rgba[4*j+1]=rgb[3*j+1];rgba[4*j+2]=rgb[3*j+2];
  rgba[4*j+3]=round(255*clamp((a.getY(j)-getHeight(a.getX(j),a.getZ(j)))/1.35))
 }
 g.setAttribute('color',new T.BufferAttribute(rgba,4,true));o.receiveShadow=true;o.castShadow=true
}
// 白色板牆之間的入口接回林地。清除會擋住開口的隨機樹幹和林下植被。
function panelOpening(x,z){return z>14&&z<29&&(x>.4&&x<4.84||x>-15&&x<-.6&&z<25)}
// 北側原先整排留白，現在只保留場坪、工廠、幹道和兩側的裝卸空間。
function northClearing(x,z){
 if(insideYard(x,z))return true;
 if(x>=-4&&x<=382&&z<-346&&z>-405)return true;
 if(x>=-12&&x<18&&z<-78&&z>=-350)return true;
 if(x>=0&&x<357&&z>=-350&&z<-12&&x>max(-z*.043,0)&&z<min(-12,southWall(min(146,x))))return true;
 if(x>315&&z<-111){
  const d=dinghu.lateral(x,z),t=dinghu.along(x,z);
  if(t>-37&&t<275&&abs(d)<(d<0?39:42)||abs(t)<21&&d<=0&&d>-67)return true
 }
 // 76 巷外側的廠房與轉角。樹冠不覆蓋淺色屋頂。
 return x>321&&x<410&&z>-180&&z<-58
}
function foliageFloor(i,j,north=false){
 // 林道之外仍可騎乘。為遠處林冠建樹幹，保留林下通行空間。
 {
  let far=new ForestBatch();
  for(let u=0;u<4;u++)for(let v=0;v<4;v++){
   let x=X0+(i+(u+range(.17,.83))/4)*32,z=Z0+(j+(v+range(.17,.83))/4)*32;
   if(x>-74&&x<-34&&z>1001&&z<1075){
    const q=nearest(x,z,true);
    if(glassLane(q.s)>.01&&q.d>0&&q.dist<22)continue
   }
   if(panelOpening(x,z)||(north?northClearing(x,z):x>-2&&x<eastEnd&&z<southWall(x)||insideYard(x,z)))continue;
   if(D[round((x-X0)*2)+round((z-Z0)*2)*N]<10.2||rand()<.24||towerPad(x,z)>.14)continue;
   let y=getHeight(x,z),h=range(5.7,10),a=[x,y-.6,z],b=[x+range(-.7,.7),y+h,z+range(-.65,.65)],r=range(.18,.38);
   far.log(a,b,r,.096,0x594332,6);trunk(a,b,r,.096);
   far.rock(b,range(3.2,4.7),h*.37,range(3.4,4.6),pick([0x2e522d,0x436633,0x335435,0x6c8539,0x597338]),rand()*6);
   if(litterField(x,z)>.08)for(let l=0;l<5;l++){
    let px=x+range(-2,2),pz=z+range(-2,2),py=getHeight(px,pz)+.016;
    far.tri([px-.11,py,pz],[px+.1,py+.02,pz-.05],[px,py,pz+.07],pick([0xab7935,0x985e28,0xb29a48]))
   }
  }
  let o=far.finish(canopyMaterial);if(o)o.castShadow=true
 }
}


// 遠景丘陵、林下底色與環境反光
function horizon(sky){
 for(let j=0;j<3;j++){
  let ring=new Batch(),D=83+j*45;
  function point(i,y){
   let a=TAU*i/144,s=sin(a*3+j)+.51*sin(a*7-j*2)+.37*cos(a*15+j)+.17*sin(a*38+j);
   return [D*sin(a),y?D*((j-1)*.087+.055+.057*s): -60,D*cos(a)]
  }
  for(let i=0;i<144;i++){
   let a=point(i,1),b=point(i+1,1),c=point(i,0),d=point(i+1,0),t=C([0x87a494,0xa8bbb0,0xd3d9bd][j]);
   ring.tri(a,b,c,t);ring.tri(b,d,c,t)
  }
  let o=ring.finish(new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}));chunks.pop();sky.add(o)
 }
}
const ripple={value:0},mirror=new T.PerspectiveCamera(),reflection=new T.WebGLRenderTarget(384,216,{depthBuffer:true}),
 projection={value:new T.Matrix4()},reflectFactor={value:0},clipWater=new T.Plane(),waterPlane=new T.Vector4(),
 waterFrustum=new T.Frustum(),waterView=new T.Matrix4(),mirrorLook=V(),skyHome=V();
let reflectedPool=null,waterStamp=-Infinity;
function visiblePool(eye){
 let closest=29,body=null;
 for(let i=0;i<pools.length;i++){
  const w=pools[i];
  let distance;
  if(eye===camera)distance=abs(w[0]-p.s);
  else{
   const centre=at(w[0]);
   distance=hypot(centre.x-eye.position.x,centre.z-eye.position.z)
  }
  if(distance>=closest)continue;
  if(!body){
   eye.updateMatrixWorld();
   waterFrustum.setFromProjectionMatrix(waterView.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  }
  if(!waterFrustum.intersectsObject(pondGroup.children[i]))continue;
  closest=distance;body=w
 }
 reflectFactor.value=1-smooth(16,29,closest);
 return body
}
function reflectTrail(now,preload=false,viewCamera=camera,delay=1){
 const body=visiblePool(viewCamera);
 if(!body&&!preload){reflectedPool=null;return}
 // 起點附近沒有水面時，以相機下方的平面預繪一次，避免首次靠近水坑才建立繪圖資源。
 let y=body?at(body[0]).y+.008+wx.level*.152:viewCamera.position.y-1.5;
 if(viewCamera.position.y<=y+.07){
  reflectFactor.value=0;reflectedPool=null;
  if(!preload)return;
  y=viewCamera.position.y-1.5
 }
 // 同一水坑才可借用上一張倒影，儀表上傳或繪製吃緊時最多多等約一幀。
 if(!preload&&body===reflectedPool){
  const period=secondaryPeriod(rideScale<.75?100:66,4,150);
  if(now-waterStamp<period+min(rideFrameMs,period*(delay-1)))return;
  // Let an overdue mirror or shadow go first, but never postpone new water.
  if(handheld&&now-waterStamp<period+2*rideFrameMs&&
     (mode==='ride'&&mirrorDue(now)&&now-mirrorStamp>=mirrorInterval()*1.5||
      renderer.shadowMap.enabled&&now-shadowStamp>=205))return
 }
 const eye=mirror.position.copy(viewCamera.position);
 eye.y=2*y-eye.y;
 viewCamera.getWorldDirection(mirrorLook);mirrorLook.y*=-1;
 mirror.up.set(0,1,0).applyQuaternion(viewCamera.quaternion);mirror.up.y*=-1;
 mirror.lookAt(mirrorLook.add(eye));mirror.updateMatrixWorld();
 // 將水面設為倒影相機的斜近裁切面。只改投影矩陣的深度列，
 // 避免開關全域 clippingPlanes 使整片林道重新編譯另一套材質。
 mirror.projectionMatrix.copy(viewCamera.projectionMatrix);
 clipWater.setComponents(0,1,0,-y+.015).applyMatrix4(mirror.matrixWorldInverse);
 const n=clipWater.normal,c=waterPlane.set(n.x,n.y,n.z,clipWater.constant),a=mirror.projectionMatrix.elements;
 const dot=(abs(c.x)+c.x*a[8])/a[0]+(abs(c.y)+c.y*a[9])/a[5]-c.z+c.w*(1+a[10])/a[14];
 if(dot<.0001){reflectFactor.value=0;reflectedPool=null;return}
 c.multiplyScalar(2/dot);
 a[2]=c.x;a[6]=c.y;a[10]=c.z+1;a[14]=c.w;
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
 projection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 const auto=renderer.shadowMap.autoUpdate,target=renderer.getRenderTarget(),visible=liquid.visible;
 skyHome.copy(sky.position);
 try{
  liquid.visible=false;sky.position.copy(eye);sky.updateMatrixWorld();renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(reflection);drawMirror(mirror);
  reflectedPool=body;waterStamp=now
 }finally{
  renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=auto;
  sky.position.copy(skyHome);sky.updateMatrixWorld();liquid.visible=visible
 }
}
// 每輪保留最近約半秒的入水點，與反射共用水面材質。
const tyreRipples={value:Array.from({length:8},()=>new T.Vector4(0,0,1,0))};
let rippleIndex=0;
function waterMat(){
 let m=new T.MeshPhongMaterial({vertexColors:true,shininess:40,side:T.DoubleSide,transparent:true,opacity:.95});
 m.onBeforeCompile=shader=>{
  forestLight.shade(shader);Object.assign(shader.uniforms,weatherUniform);shader.uniforms.tyreRipples=tyreRipples;shader.uniforms.clockTime=ripple;shader.uniforms.refMap={value:reflection.texture};shader.uniforms.refProj=projection;shader.uniforms.amount=reflectFactor;
  shader.vertexShader='attribute float poolDepth;varying float deep;varying vec3 pond;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npond=position;deep=poolDepth;');
  shader.fragmentShader='varying float deep;varying vec3 pond;uniform vec4 tyreRipples[8];uniform float clockTime,night,rain,mud;uniform sampler2D refMap;uniform mat4 refProj;uniform float amount;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(cameraPosition-pond);
   float swirl=sin(pond.x*5.+cos(pond.z*4.-clockTime))*2.+sin(pond.z*12.+clockTime);
   float waves=sin(pond.z*19.+pond.x*3.+clockTime*1.7+swirl)+cos(pond.x*11.+clockTime*1.5+pond.z*27.+sin(pond.x*14.))*.39;
   waves+=rain*(sin(pond.x*41.-clockTime*13.)+sin(pond.z*37.+clockTime*11.));
   float foam=0.;
   for(int i=0;i<8;i++){
    vec4 wake=tyreRipples[i];
    if(wake.z>=.64)continue;
    float r=distance(pond.xz,wake.xy)-.08-1.85*wake.z;
    float crest=wake.w*(1.-smoothstep(.04,.29,abs(r)))*(1.-smoothstep(.06,.64,wake.z));
    waves+=3.6*crest*sin(28.*r);
    foam+=crest;
   }
   vec3 norm=normalize(vec3(.021*waves,1.,.016*cos(pond.z*21.+clockTime)));
   vec3 ref=reflect(-eye,norm);
   float sheen=pow(1.-abs(dot(eye,norm)),2.);
   float skyEdge=smoothstep(.12,.28,ref.y+.135*sin(ref.x*21.+ref.z*10.)+.057*waves);
   vec3 reflected=mix(vec3(.065,.108,.065),vec3(.72,.82,.76),skyEdge);
   vec4 projected=refProj*vec4(pond,1.);
   vec2 uv=projected.xy/projected.w*.5+.5+vec2(waves*.002,swirl*.002+waves*.009);
   vec3 trees=texture2D(refMap,clamp(uv,vec2(.001),vec2(.999))).rgb;
   reflected=mix(reflected*mix(vec3(.53),vec3(.92,.42,.23),duskMix),trees,amount);
   float glint=pow(max(dot(ref,forestSun),0.),148.);
   reflected+=sunColor*glint*1.42;
   reflected=mix(outgoingLight*vec3(.65,.48,.31),reflected,.21+.79*deep);
   float flashes=deep*smoothstep(1.31,1.39,waves)*smoothstep(.1,1.,sin(pond.x*7.+pond.z*1.77));
   outgoingLight=mix(outgoingLight*vec3(.95,.82,.79),reflected*(1.-.69*night),.32+sheen*.53-mud*.084)+vec3(.33,.27,.19)*(flashes+min(1.,foam)*.82)*(1.-night*.89);
   #include <opaque_fragment>
  `)
 };
 return m
}
let shadowMoved=true;
const sunFocus=V(),sunOffset=forestLight.sun.clone().multiplyScalar(33);
function followSun(eye=camera,yaw=sightYaw){
 let v=shadowLight.target.position,focus=sunFocus.set(sin(yaw)*8,-1.6,-cos(yaw)*8).add(eye.position);
 if(v.distanceToSquared(focus)>6.25||(camReset&&eye===camera)||!renderer.shadowMap.enabled){
  shadowMoved=true;v.copy(focus);forestLight.snap(v);
  shadowLight.position.copy(v).add(sunOffset);
  shadowLight.target.updateMatrixWorld()
 }
 ripple.value=performance.now()*.001
}


function clearRoad(x,z,extra){let r=nearest(x,z,true);return r.dist>width(r.s)+extra}
// 光華坑實騎的林下單轍多半露土，濃密的蕨叢集中在路肩外。
// 以最近的路段計算可伸展半徑，岔路、內彎亦適用。縮放不消耗亂數，
// 保留原有樹木與石塊座標。spread 為葉尖相對株高的最大水平伸長。
function vergeSize(x,z,size,spread,radius){
 const {s,dist}=nearest(x,z,true),w=width(s);
 const strip=max(.34,min(.68*w,.97),gauge(s)+abs(rutOffset(s))+.16);
 const room=dist-strip;
 const patch=.72+.16*sin(.51*x+.34*z)+.12*cos(.39*z-.87*x);
 const edge=smooth(0,1.1,dist-w);
 const scale=mix(patch*(1-.24*leafSlope(s)),1,edge);
 // 車輪附近還有 33 cm 的接觸範圍，與 undergrowth 使用相同的值。
 return max(.06,min(size*scale,room/spread,(room-brushContact)/radius))
}
// The order and winding of the leaf triangles also determine the flight LOD
// and the bending masks. Share corners only within a single, same-color panel.
const fernFace=[0,1,2,2,1,3,0,2,4],leafFace=[0,1,2,1,3,2,2,3,4];
const fernBlade=[0,1,2,0,2,3,1,4,2,2,4,3],wideBlade=[0,1,2,0,2,3,2,1,4,2,4,3];
function forest(A,B){
 let forest=new ForestBatch(),small=new Batch();
 function panel(tone,points,faces){
  const base=small.p.length/3,c=batchColor(tone);
  for(const v of points)small.vertex(v[0],v[1],v[2],c);
  for(const j of faces)small.faces.push(base+j)
 }
 function tree(x,y,z,h,k,near){
  let t=pick([0x61584c,0x584938,0x454131,0x776352,0x615c51]),sx=range(-.18,.18)*h,sz=range(-.14,.14)*h;
  let a=[x,y-1.16,z],b=[x+sx*.52,y+h*.48,z+sz*.48],c=[x+sx,y+h*.87,z+sz];
  trunk(a,b,k*1.38,k*.73);trunk(b,c,k*.78,k*.32,2);forest.log(a,b,k*1.38,k*.73,t);forest.log(b,c,k*.78,k*.32,t);
  let leaf=pick([0x527633,0x709337,0x486931,0x698632,0x496828,0x406032]);
  forest.rock(c,h*.39,h*.259,h*.36,leaf,rand()*3);
  for(let j=0;j<(near?3:1);j++){
   let angle=j*2.3+sx*2,d=range(.15,.39)*h,v=[b[0]+d*cos(angle),y+h*range(.61,.89),b[2]+d*sin(angle)];
   forest.log(b,v,k*.68,.043,t,4);forest.rock(v,h*.23,h*.169,h*.24,pick([leaf,0x769336,0x385c30,0x3b632d,0x839d3b]));
   if(near)forest.log([x,y+.36,z],[x+cos(angle)*.81,y-.16,z+sin(angle)*.78],k*.8,.041,t)
  }
 }
 function bamboo(x,y,z){
  for(let j=0;j<5;j++){
   let dx=range(-1,1),dz=range(-1,1),h=range(4.5,8.3),k=range(.043,.077),X=x+dx*.33,Z=z+dz*.33;
   forest.crown([X+dx*1.18,y+h*.62,Z+dz*1.18],.95,h*.36,.95,0x698638);
   trunk([X,y-.52,Z],[X+dx*1.75,y+h,Z+dz*1.75],k,k*.6,1);
   forest.log([X,y-.52,Z],[X+dx*1.75,y+h,Z+dz*1.75],k,k*.6,pick([0x839637,0x63772e,0x64742d,0x455f25]));
   for(let n=1;n<8;n++){
    let a=.112*n,P=X+dx*a*1.75,H=y+h*a,Q=Z+dz*a*1.75;
    forest.log([P,H,Q],[P,H+.042,Q],k*1.09,k*1.09,0x344c22,4);
    if(n>2)for(let t=0;t<5;t++){
     let u=range(-1,1),v=range(-1,1);
     forest.tri([P,H,Q],[P+u*.6+.1,H+.17,Q+v*.55],[P+u*1.33,H+range(-.44,.35),Q+v*1.31],pick([0x597324,0x86a139,0x3a571e]))
    }
   }
  }
 }
 // 林下羽狀蕨。羽片從拱形中軸兩側向外張，末端向下垂。
 function fern(x,y,z,h,facing){
  h=vergeSize(x,z,h,1.27,.74);
  registerBrush(x,z,.74*h,h,.38);
  let base=range(0,TAU);
  for(let j=0;j<5;j++){
   let theta=j===0?facing+range(-.34,.34):base+j*2.4,dx=cos(theta),dz=sin(theta);
   let L=h*range(.75,1.19),rise=range(.84,1.25),tint=pick([0x497927,0x456829,0x5a8c35,0x68953a,0x326039,0x78a436]);
   let point=(u,v=0,bend=0)=>[x+L*(dx*u-dz*v),y+L*(rise*(2.37*u-1.87*u*u)-.04-bend),z+L*(dz*u+dx*v)];
   // 手機保留每株蕨的彎曲葉身，以四個三角形取代葉軸及細羽片。
   // 沿用十次羽片的亂數取樣，避免改變後方樹木與障礙物位置。
   if(handheld){
    for(let k=0;k<10;k++)rand();
    const root=point(0),left=point(.49,-.14),right=point(.49,.14),mid=point(.59,.004),tip=point(1.062,0,.026);
    panel(tint,[root,left,mid,right,tip],fernBlade);
    continue
   }
   let v=point(0),a=point(.29,-.016),b=point(.29,.016);
   small.tri(v,a,b,0x8caa56);
   for(let m=0;m<5;m++){
    let t=.29+m*.125,n=t+.125,w=.19-.021*m,c=point(n,-.011),d=point(n,.011);
    const left=point(t+range(.155,.215),-w,.043+.013*m);
    panel(tint,[a,b,c,d,left],fernFace);
    const right=point(t+range(.155,.215),w,.043+.013*m);
    small.tri(b,d,right,C(tint).multiplyScalar(1.21));
    a=c;b=d
   }
   small.tri(a,b,point(1.062,0,.026),tint)
  }
 }
 // 闊葉叢的盾形葉身往外下垂，葉脈和兩側折面在林下仍可辨認。
 function broadleaf(x,y,z,h){
  h=vergeSize(x,z,h,1.25,.73);
  registerBrush(x,z,h*.73,h*1.17,.51);
  for(let j=0;j<4;j++){
   let a=j*2.4+x,dx=cos(a),dz=sin(a),l=h*range(.73,1.23);
   const pt=(u,v,dy)=>[x+l*(dx*u-dz*v),y+l*dy,z+l*(dz*u+dx*v)];
   let root=pt(0,0,-.07),neck=pt(.33,0,1.02),mid=pt(.63,0,.978),tip=pt(1.01,0,.643);
   let col=C(pick([0x215132,0x346238,0x376728,0x4b8035,0x2d6339]));
   if(handheld){
    panel(col,[root,pt(.47,-.3,.856),neck,pt(.47,.3,.856),tip],wideBlade);
    continue
   }
   small.tri(root,pt(.37,.042,1.02),pt(.32,-.027,1.02),0x779841);
   for(let side of [-1,1]){
    let a=pt(.18,.167*side,.93),b=pt(.47,.3*side,.856),c=pt(.75,.192*side,.765);
    small.tri(neck,a,b,col);small.tri(neck,b,mid,col.clone().multiplyScalar(1.29));small.tri(mid,b,c,col);
    small.tri(mid,c,tip,col.clone().multiplyScalar(.86))
   }
   small.tri(neck,pt(.63,.021,.984),mid,0x90af61);small.tri(mid,pt(.63,.021,.984),tip,0x87ad65)
  }
 }
 function saplings(x,y,z,h){
  for(let j=0;j<3;j++){
   let dx=range(-1,1),dz=range(-1,1),a=[x+dx*.34,y-.46,z+dz*.34],b=[x+dx*1.74,y+h*range(.7,1.12),z+dz*1.74];
   forest.log(a,b,.072,.031,pick([0x605742,0x766952,0x594f38,0x5b534b]),5);trunk(a,b,.072,.031,1);
   forest.rock(b,1.45,1,1.48,pick([0x537831,0x426429,0x618638]))
  }
 }
 function bush(x,y,z,r){
  r=vergeSize(x,z,r,1,.91);
  registerBrush(x,z,r*.91,r*.96,.22+r*.42);
  for(let i=0;i<8;i++){
   let a=range(-PI,PI),h=range(.58,1.44)*r,dx=sin(a)*r,dz=cos(a)*r;
   let low=[x,y-.072,z],v=[x+dx*.34,y+h*.77,z+dz*.34];
   let top=[x+dx,y+h*.52,z+dz],q=[x+dx*.64,y+h*.85,z+dz*.64];
   let c=C(pick([0x528233,0x618a3a,0x3d652b,0x618139,0x354e22,0x729336]));
   for(let sign of [-1,1]){
    let l=sign*r*.119,wing=[x+dx*.54+cos(a)*l,y+h*.717,z+dz*.54-sin(a)*l];
    if(handheld)small.tri(low,wing,top,c);
    else panel(c,[low,v,wing,q,top],leafFace)
    c.multiplyScalar(.78)
   }
  }
 }
 // 以細木與矮樹補上路肩和高樹林之間的空隙，讓坡側仍看得見下方林線。
 function understorey(side){
  let saved=seed;seed=(11577+round(A*23)+side*2753)>>>0;
  for(let s=A;s<B;s+=range(2.5,5.25)){
   if(s<start+30||!roadID(s)&&s>finish-24||leafSlope(s)>.77)continue;
   let [x,y,z]=xyz(s,side*range(4.6,9.5));
   if(panelOpening(x,z)||glassLane(s)>.06&&side===1||!clearRoad(x,z,3.14)||towerPad(x,z)>.12)continue;
   let h=range(1.2,2.9),dx=range(-.46,.46),dz=range(-.46,.46);
   let a=[x,y-.56,z],b=[x+dx,y+h*.79,z+dz];
   forest.log(a,b,.071,.042,0x65533d,4);trunk(a,b,.071,.042,1);
   for(let j=0;j<3;j++){
    let phi=2.39*j+s,p=[b[0]+.73*cos(phi),b[1]-.44*j,b[2]+.74*sin(phi)];
    forest.rock(p,range(.81,1.6),range(.63,1.07),range(.74,1.53),pick([0x315c37,0x456c30,0x406b3a,0x597836]),phi)
   }
  }
  seed=saved
 }
 understorey(1);understorey(-1);
 // 每個岔口的兩線包住一段樹島，島上的樹木也參與碰撞。
 let road=roadID(A);
 // 兒童坡：主轍左側兩株細樹、坡肩的樹島、停車區前伸向路心的樹冠。
 if(road===26&&A===tracks[26].from){
  const saved=seed;seed=624159;
  const landmarks=[
   [83,56.25,.14,7.8],[78,55.4,.107,6.8],[76,58.5,.16,7.7],
   [66,49.5,.16,8],[61,50.8,.195,9.1],[57.5,51.25,.21,9.6],
   [56.3,55.7,.215,9.2],[36.4,55.7,.20,8.3],[27,50,.185,7.7],
   [11.45,33,.30,8.7],[16.25,30.85,.38,9.6]
  ];
  for(let [x,z,r,h] of landmarks){
   const y=getHeight(x,z),arch=x<15,a=[x,y-.52,z],b=[x+.05,y+h*.30,z+.14],c=[x+(arch?-.96:.29),y+h*.65,z+.29];
   const tone=pick([0x554638,0x675847,0x51463c]);
   function limb(u,v,r0,r1,kind=0){
    forest.log(u,v,r0,r1,tone,7);trunk(u,v,r0,r1,kind)
   }
   limb(a,b,r*1.26,r*.86);limb(b,c,r*.9,r*.62,2);
   for(let n=0;n<5;n++){
    let phi=n*2.4+x*.23,reach=1.8+rand()*1.5;
    const tip=[c[0]+cos(phi)*reach,y+h*(.79+.16*rand()),c[2]+sin(phi)*reach];
    if(arch&&n<2){tip[0]=x-4.7;tip[1]=y+4.84+n*.78;tip[2]=z-1+n*2.2}
    limb(n<2?b:c,tip,r*.58,.035,2);
    forest.rock(tip,2.12,1.49,2.22,pick([0x52712f,0x36532a,0x708b3a,0x4c692f]),phi);
    let x1=x+.92*cos(phi),z1=z+.92*sin(phi);
    if(clearRoad(x1,z1,.06))forest.log([x,y+.31,z],[x1,getHeight(x1,z1)-.055,z1],r*.75,.031,tone,5);
    if(n<2&&clearRoad(x1,z1,.23))fern(x1,getHeight(x1,z1),z1,arch?1.3:.67,phi)
   }
   if(arch||x===66||x===36.4)broadleaf(x,y,z,arch?1.56:1.03)
  }
  for(let t=marks[117]+4;t<marks[118]-1;t+=1.48){
   let side=rand()<.5?-1:1,[x,y,z]=xyz(t,side*range(1.18,1.44));
   if(clearRoad(x,z,.25))fern(x,y,z,range(.88,1.34),at(t).heading+side*1.52)
  }
  seed=saved
 }
 if(road>=6&&road<9){
  let [id,k]=twinLines[road-6],tr=tracks[id];
  for(let t of [.28,.54,.74]){
   if(span(road,t)<A||span(road,t)>=B)continue;
   let low=at(mix(tr.pins[k],tr.pins[k+1],t)),high=at(span(road,t));
   let x=(low.x+high.x)*.5,z=(low.z+high.z)*.5,y=getHeight(x,z);
   if(!clearRoad(x,z,.83))continue;
   if(road===7&&t>.52)bamboo(x,y,z);
   else tree(x,y,z,range(6,8.5),t===.54?.21:.14,true);
   if(road!==6)fern(x,y,z,.89,low.heading)
  }
 }
 for(let side of [-1,1]){
  for(let s=A;s<B;s+=range(3.15,5.25)){
   let w=width(s),cover=trailCover(s),open=(s>after(1,.48)&&s<after(1,.58))||s>after(2,.27)&&s<after(2,.345);
   for(let m=0;m<(rand()<.50?2:1);m++){
    let d=w+range(1.14,3.43)+m*range(2.8,4.06),[x,y,z]=xyz(s,d*side);
    if(panelOpening(x,z)||glassLane(s)>.06&&side===1||towerPad(x,z)>.13||!clearRoad(x,z,1.05)||open||!road&&m===0&&(s<start+5||s>finish-10))continue;
    let cane=(road===12&&s<span(12,.24)||road===11&&s>span(11,.85)||!road&&abs(s-marks[54])<22)?.76:road===1||road===7?.41:!road&&s>pin.join&&s<pin.south?.18:!road&&segment(s)===5?.13:.025;
    if(!m&&rand()<cane)bamboo(x,y,z);
    else if(rand()<cover*.32)saplings(x,y,z,range(5.7,8.4));
    else tree(x,y,z,range(6.4,10.9),range(.117,.25)*(1-.22*cover),!m)
   }
  }
  for(let s=A;s<B;s+=range(.58,1.09)){
   let cover=trailCover(s),dry=leafSlope(s),cut=cutStrength(s),bed=cover*(.71+.17*sin(.29*s+side)+.12*cos(.68*s-2*side));
   let isFern=bed>.34&&rand()<.97*bed,shoulder=isFern?range(.21,.97):range(.05,1.53);
   let d=(width(s)+shoulder)*side,p=xyz(s,d),open=(s>after(1,.48)&&s<after(1,.58))||s>after(2,.27)&&s<after(2,.345);
   if(panelOpening(p[0],p[2])||glassLane(s)>.25&&side===1||towerPad(p[0],p[2])>.15||!clearRoad(p[0],p[2],.02))continue;
   if(rand()<.14+.27*cut)small.rock(p,range(.13,.54),range(.09,.32),.37,pick([0x756a56,0x615748,0x998368,0x7a6956]));
   if(isFern){
    let h=range(.74,1.24)*(.8+.35*bed),v=at(s);
    if(sin(s*.116+side)>.57&&rand()<.51)broadleaf(...p,h*1.09);
    else fern(...p,h,atan2(-side*v.fx,side*v.fz));
   }else if(rand()>.82*dry){
    let size=range(.18,.65)*(1+cover*.57);
    if(shoulder>.39&&sin(s*.381+side*2)>.68)size*=1.82;
    bush(...p,size)
   }
   if(rand()<.32+.31*bed-.26*dry){
    let q=xyz(s,d+side*range(1.02,1.7));
    if(!panelOpening(q[0],q[2])&&clearRoad(q[0],q[2],.81)&&towerPad(q[0],q[2])<.14)bush(...q,range(.77,1.42))
   }
   // 短草斷續生長，裸土與落葉之間留空。保留原本每株的六次取樣。
   const fringe=.5+.28*sin(s*.69+side)+.22*cos(s*.31-side);
   for(let j=0;j<(open?11:5-4*dry);j++){
    const t=s+rand(),gap=range(.1,.94),growth=rand();
    const dx=range(-.16,.16),dz=range(-.12,.12),tint=pick([0x82973e,0x93b642,0x547023,0x65812b]);
    if(j>=(open?8:4-3*dry)*fringe)continue;
    const [x,y,z]=xyz(t,side*(width(t)+gap));
    if(!clearRoad(x,z,.08))continue;
    const h=(.08+.19*growth)*(open?1.7:1)*smooth(0,.53,gap);
    small.tri([x,y-.04,z],[x+.084,y-.032,z+.044],[x+dx,y+h,z+dz],tint)
   }
  }
 }
 // 低處蕨葉朝路面內探，暗處夾著弓形細枝。
 const oldSeed=seed;seed=751+round(A*41);
 for(let s=A;s<B;s+=range(.51,.88)){
  let density=gorge(s);if(density<.14)continue;
  let q=at(s);
  for(let side of [-1,1]){
   if(rand()>density*.88)continue;
   let d=side*range(1.04,1.58),a=xyz(s,d);
   if(!clearRoad(a[0],a[2],.055))continue;
   fern(...a,range(.83,1.37),atan2(-side*q.fx,side*q.fz));
   if(rand()<.062){
    let b=xyz(s,side*1.95),v=xyz(s+.92,side*.89),w=xyz(s+1.7,-side*.9);
    v[1]=b[1]+3.25;w[1]=b[1]+3.69;forest.log(b,v,.078,.068,0x67543e);
    trunk(b,v,.078,.068,1);forest.log(v,w,.069,.02,0x6d5b4a);
    forest.rock(w,1.22,.43,.9,0x416332)
   }
  }
 }
 seed=oldSeed;
 let trees=forest.finish(canopyMaterial);if(trees)trees.castShadow=true;softMesh(small)
}
function furniture(){
 let posts=group(world),wire=new Batch();posts.matrixAutoUpdate=false;
 function orient(s,d){
  let p=at(s),g=group(posts,...xyz(s,d));g.rotation.y=-p.heading;sections.push(g);return g
 }
 function board(s,d,text,dir=0){
  let g=orient(s,d);
  box(g,0x594434,0,.79,0,.112,1.88,.12);
  box(g,0x463322,0,1.51,0,1.78,.65,.12);
  box(g,0xef732c,0,1.78,.067,1.764,.075,.024);
  label(g,text,'#fffae5',0,1.48,.066,1.58,.415,0,0,'','bold 80px "Microsoft JhengHei",sans-serif');
  g.rotation.y+=dir;bake(g)
 }
 parkingArea();yardScenery();
 board(gates[1]-7.2,width(gates[1]-7.2)+.58,'右線 XC  →',-.18);
 board(gates[3]+12,-width(gates[3]+12)-.28,'陡坡慢行');
 board(gates[4]-31,-width(gates[4]-31)-.27,'保線路上坡');
 board(gates[5]+8,width(gates[5]+8)+.2,'低窪積水');
 // 灰色電桿、警示色帶與下垂的電線
 let previous;
 for(let t of [start+39,start+66]){
  let d=width(t)+.86,g=orient(t,d);
  rod(g,0x807f77,[0,-.38,0],[0,7.45,0],.157,.099);
  box(g,steel,0,6.78,0,1.94,.103,.1);
  for(let j=0;j<8;j++)rod(g,j%2?0x171a16:0xf1b729,[0,j*.2,0],[0,j*.2+.203,0],.168);
  for(let a of [-.79,0,.79]){
   rod(g,dark,[a,6.78,0],[a,7.047,0],.057);
   if(previous){
    let A=previous.clone().add(V(a,7,0)),B=g.position.clone().add(V(a,7,0)),p=A;
    for(let j=1;j<=8;j++){let q=A.clone().lerp(B,j/8);q.y-=.824*sin(PI*j/8);wire.log(p.toArray(),q.toArray(),.017,.017,dark,3);p=q}
   }
  }
  previous=g.position;bake(g)
 }
 // 依 OSM 鐵塔位置串接線段。塔腳就地貼坡，避開可騎行路寬。
 // 入口圍牆後的鋼塔為街景定位參考，獨立於林道上方的輸電線索引。
 for(const [index,[x,z]] of [...towerXY,[9,-34],[49,-37],[138,-26],[-9,41],[191,-332],[321,-325],[416,-226],[258,-34],[55,-255]].entries()){
  const baseH=getHeight(x,z),steelwork=new Batch(),height=24+(index%4)*1.56;
  if(!clearRoad(x,z,2.7))continue;
  let previousRing;
  for(let i=0;i<=9;i++){
   const h=baseH+i*height/9,w=.6+2.4*(1-i/9)**2;
   let pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+w*a,i?h:getHeight(x+w*a,z+w*b)-.32,z+w*b]);
   // 入口鋼架依實拍作相對定位。方形混凝土基腳包住四支立柱。
   if(!i&&x===-9&&z===41)for(const [u,v,w] of pts){
    steelwork.log([u,v,w],[u,v+.75,w],.51,.46,0x89877c,4);
    trunk([u,v,w],[u,v+.75,w],.46,.43)
   }
   let paint=i%2?0x939699:0x828788;
   for(let j=0;j<4;j++){
    let k=(j+1)%4;steelwork.log(pts[j],pts[k],.063,.064,paint);
    if(previousRing){
     steelwork.log(previousRing[j],pts[j],.134,.115,paint);
     if(i===1)trunk(previousRing[j],pts[j],.134,.115);
     for(let [a,b] of [[j,k],[k,j]])steelwork.log(previousRing[a],pts[b],.049,.049,paint,4)
    }
   }
   if(i>=7)for(let a of [-1,1]){
    let tip=[x+a*4.7,h-.82,z];steelwork.log([x,h,z],tip,.107,.079,paint);
    steelwork.log([x,h-.82,z],tip,.11,.083,paint);
    steelwork.log(tip,[tip[0],h-1.68,z],.099,.109,0x223033)
   }
   previousRing=pts
  }
  let tower=steelwork.finish();if(tower){tower.castShadow=true;tower.userData.mast=true}
 }
 for(let [i,j] of powerLines){
  const net=new Batch();
  const cable=(i,a,h)=>{let [x,z]=towerXY[i];return V(x+a*4.7,getHeight(x,z)+(24+(i%4)*1.56)*h/9-1.68,z)};
  for(let side of [-1,1])for(let h of [7,8,9]){
   let a=cable(i,side,h),b=cable(j,side,h),start=a;
   for(let k=1;k<=16;k++){let t=k/16,v=a.clone().lerp(b,t);v.y-=sin(PI*t)*min(7,a.distanceTo(b)*.021);
    net.log(start.toArray(),v.toArray(),.028,.028,0x383a33,3);start=v}
  }
  const aerialWire=net.finish();if(aerialWire)aerialWire.userData.mast=true
 }
 wire.finish();
 for(let s=start+37;s<finish-14;s+=13){
  if(splits.some(q=>abs(s-q.s)<18)||gates.some(g=>abs(g-s)<10))continue;
  let turn=delta(at(s+12).heading-at(s-6).heading);
  if(abs(turn)<.36)continue;
  let d=-Math.sign(turn)*(width(s)+.37),g=orient(s,d);
  box(g,dark,0,.543,-.055,.081,1.23,.082);
  box(g,0xffb227,0,1.14,0,.686,.685,.064);
  for(let a of [-1,1])box(g,dark,0,1.14+a*.123,.059,.371,.118,.031,0,0,-Math.sign(turn)*a*.769);
  bake(g)
 }
}
let sky;
async function prepare(){
 // Full rooms keep packed copies of 19 bikes. Drop unused showroom GPU
 // allocations before uploading the terrain, even on integrated desktop GPUs.
 if((handheld||publicRoom.active)&&models[selected].root.parent===garage)releaseGarageBuffers();
 if(worldReady)return;
 await paintLoading(4,"建立山稜與溪谷");seed=695;await prepareField();buildTimber();sky=skyWorld();
 trailMat=new T.MeshLambertMaterial({map:groundMap(),vertexColors:true,side:T.DoubleSide});
 liquid=waterMat();liquid.forceSinglePass=true;
 trackMat=new T.MeshBasicMaterial({map:rutTexture(),side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 trackMat.forceSinglePass=true;
 await paintLoading(18,"建立全圖地表與林木");
 await buildAllRegions();
 await paintLoading(83,"架設電塔與路標");furniture();junctions();timberArt();fieldDetails();outerRoad();
 await paintLoading(86,"設定地面材質與天氣");world.traverse(o=>{if(o.isMesh&&o.parent!==world&&o.parent!==sky&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});createGuide();shadeDirt();setSky();weatherAssets();prepareSpray();
 // Tile vertices already use world coordinates. No per-frame transform rebuild.
 for(const tile of chunks){
  if(tile.material===trailMat&&tile.geometry.attributes.position.count===65*65)tile.userData.fullIndex=tile.geometry.index;
  tile.updateMatrix();tile.matrixAutoUpdate=false
 }
 forestFx.prepare();indexScenery();packStemCells();
 await paintLoading(87,'建立乾濕車轍對照');prepareGrooves();
 await prepareFlight();
 worldReady=true
}
// Keep all border vertices to avoid cracks where the near and far tiles meet.
// Only the triangle index changes. Heights, normals and physics stay at full resolution.
function distantTileIndex(stride,n=65){
 const edge=n-1,faces=[];
 for(let z=0;z<edge;z+=stride)for(let x=0;x<edge;x+=stride){
  const a=z*n+x,b=a+stride*n,c=b+stride,d=a+stride;
  if(x&&z&&x+stride<edge&&z+stride<edge){
   faces.push(a,b,d,d,b,c);
   continue
  }
  const center=(a+c)/2;
  function side(i,j,split){
   const count=split?stride:1,step=(j-i)/count;
   for(let k=0;k<count;k++)faces.push(i+k*step,i+(k+1)*step,center)
  }
  side(a,b,!x);side(b,c,z+stride===edge);side(c,d,x+stride===edge);side(d,a,!z)
 }
 return new T.BufferAttribute(new Uint16Array(faces),1)
}
const distantIndex=distantTileIndex(2),farIndex=distantTileIndex(4);
// Cull entire cells before visiting their members. Each bound includes objects
// crossing a cell edge, so tall trees and long structures stay visible.
const cells=new Map(),lastCull=V(Infinity,0,0);
// 固定草木以地塊中心為原點，每軸量化誤差最多 0.49 mm。保留所有三角形和原碰撞資料。
function packFoliage(){
 for(const m of chunks){
  const ground=m.material===trailMat;
  const prop=(m.material===flat||m.material===rockGrain||m.material===woodGrain)&&!m.userData.mast&&!m.name&&!m.userData.bed&&!m.userData.indices;
  if(!ground&&!prop&&m.material!==canopyMaterial&&m.material!==brushMaterial)continue;
  if(m.isInstancedMesh||m.position.lengthSq()||m.quaternion.w!==1||m.scale.x!==1||m.scale.y!==1||m.scale.z!==1)continue;
  const g=m.geometry,bounds=g.boundingSphere;
  if(bounds.radius>=(ground?31:31.99)||g.userData.worldSphere)continue;
  const {array}=g.attributes.position,data=new Int16Array(array.length);
  // Neighbouring tiles must round shared vertices to the same world grid.
  const anchor=bounds.center.clone().multiplyScalar(1024).round().multiplyScalar(1/1024);
  const {x,y,z}=anchor;
  for(let i=0;i<data.length;i+=3){
   data[i]=round(1024*(array[i]-x));
   data[i+1]=round(1024*(array[i+1]-y));
   data[i+2]=round(1024*(array[i+2]-z))
  }
  g.setAttribute('position',new T.BufferAttribute(data,3));
  m.position.copy(anchor);m.scale.setScalar(1/1024);m.updateMatrix();
  // Three.js 用局部包圍球進行視錐剔除。騎乘與飛行的距離判斷則使用世界座標。
  if(ground)bounds.radius+=.5;
  g.userData.worldSphere=bounds;
  g.boundingSphere=new T.Sphere(bounds.center.clone().sub(anchor).multiplyScalar(1024),bounds.radius*1024+1)
 }
}
function tileBounds(g){return g.userData.worldSphere??g.boundingSphere}
// 騎乘時地塊不動。先按世界座標記錄包圍盒，另把長條狀的路旁林木分成連續的三角形區段。
// 只縮短前後完全在鏡頭外的範圍，中間仍一次繪完。沒有複製索引或變更三角形。
const rideTiles=[],rideHidden=[],rideTrimmed=[],rideFrustum=new T.Frustum(),rideProjection=new T.Matrix4();
function ridingBounds(m){
 const g=m.geometry,{position}=g.attributes;
 // 在 packFoliage 前取值。保留量化、車轍變形及草葉受車輪推開的餘量。
 const pad=m.material===brushMaterial?1:(m.material===trailMat||m.material===trackMat||m.userData.bed) ? .5 : .002;
 const box=new T.Box3().setFromBufferAttribute(position).expandByScalar(pad);
 const blocks=[],step=(m.userData.fullIndex?512:256)*3,index=g.index,count=index?.count??position.count;
 if((m.userData.fullIndex||m.material===canopyMaterial||m.material===brushMaterial||m.userData.bed)&&count>2*step){
  const v=V();
  for(let start=0;start<count;start+=step){
   const part=new T.Box3(),end=min(start+step,count);
   for(let j=start;j<end;j++)part.expandByPoint(v.fromBufferAttribute(position,index?index.getX(j):j));
   blocks.push(part.expandByScalar(pad))
  }
 }
 return {box,blocks,step,count}
}
// 雨天或多人主視角先送出第一批地形，讓 GPU 和 CPU 重疊工作。
// 不等待完成或讀回，倒影與後視鏡不額外送出。
let tilesUntilFlush=0;
function submitTerrainBatch(){
 if(tilesUntilFlush>0&&--tilesUntilFlush===0)renderer.getContext().flush()
}
function renderTrailView(eye=camera,tiles=rideTiles){
 if(mode!=='ride'&&mode!=='fly')return renderer.render(world,eye);
 eye.updateMatrixWorld();
 rideFrustum.setFromProjectionMatrix(rideProjection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
 const shadow=renderer.shadowMap.needsUpdate;
 try{
  if(eye===camera&&firstView&&!shadow&&model?.cockpitBounds)trimCockpit(model,rideProjection,rideTrimmed);
  for(const m of tiles){
   if(!m.visible||shadow&&m.castShadow)continue;
   const {box,blocks,step,count}=m.userData.rideBounds;
   if(!rideFrustum.intersectsBox(box)){m.visible=false;rideHidden.push(m);continue}
   // 近景地形每四列一組。遠景索引的三角形順序不同，不可套用近景的範圍。
   // 飛行中碎石和草葉可能改用較短的索引，也不能用原始順序裁切。
   if(!blocks.length||m.userData.fullIndex&&m.geometry.index!==m.userData.fullIndex||
      m.geometry.index&&m.geometry.index.count!==count)continue;
   let a=0,b=blocks.length;
   while(a<b&&!rideFrustum.intersectsBox(blocks[a]))a++;
   if(a===b){m.visible=false;rideHidden.push(m);continue}
   while(b>a+1&&!rideFrustum.intersectsBox(blocks[b-1]))b--;
   if(a||b<blocks.length){
    m.geometry.setDrawRange(a*step,(b-a)*step);rideTrimmed.push(m)
   }
  }
  const crowded=publicRoom.active&&publicRoom.actors.length>=12;
  if(eye===camera&&(wx.rain||crowded)||crowded&&mode==='fly'&&tiles===flight.nearTiles&&eye.layers.isEnabled(1))tilesUntilFlush=12;
  renderer.render(world,eye)
 }finally{
  tilesUntilFlush=0;
  for(const m of rideTrimmed)m.geometry.setDrawRange(0,Infinity);
  for(const m of rideHidden)m.visible=true;
  rideTrimmed.length=rideHidden.length=0
 }
}
function indexScenery(){
 camera.layers.enable(1);airCam.layers.enable(1);
 world.matrixAutoUpdate=false;
 for(const m of chunks){
  m.userData.rideBounds=ridingBounds(m);
  m.onAfterRender=submitTerrainBatch;
  const {center,radius}=m.geometry.boundingSphere;
  const x=64*floor(center.x/64)+32,z=64*floor(center.z/64)+32,key=x+','+z;
  if(!cells.has(key))cells.set(key,{node:group(world),x,z,r:0});
  const cell=cells.get(key);
  cell.r=max(cell.r,hypot(center.x-x,center.z-z)+radius);
  cell.node.matrixAutoUpdate=false;cell.node.add(m);
  if(m.material===brushMaterial||m.userData.bed||m.material===trackMat)m.layers.set(1)
 }
}
// 384 像素的後視鏡和水面共用遠景清單。只略過整塊都在遠處的林木與地面。
const outsideMirrors=[];
function drawMirror(eye){
 if(mode==='fly')return renderTrailView(eye,flight.nearTiles);
 if(mode!=='ride')return renderer.render(world,eye);
 try{
  for(const m of outsideMirrors)m.visible=false;
  renderTrailView(eye)
 }finally{
  for(const m of outsideMirrors)m.visible=true
 }
}
function cull(){
 followSun();sky.position.copy(camera.position);
 if(mode==='ride'&&lastCull.distanceToSquared(camera.position)<.09)return;
 lastCull.copy(camera.position);
 // 以晴天 99 公尺處的霧量為準。雨夜縮短遠景，近景與地面精度不變。
 const tier=roadBudget.tier,reach=min(99,1.66/world.fog.density),mirrorRange=max(40,reach*(.65-.07*tier));
 outsideMirrors.length=rideTiles.length=0;
 for(const {node,x,z,r} of cells.values()){
  node.visible=(x-lastCull.x)**2+(z-lastCull.z)**2<(reach+r)**2;
  if(!node.visible)continue;
  for(const m of node.children){
   const q=tileBounds(m.geometry);
   const range=m.material===brushMaterial?quality.brush-2*tier:m.userData.bed?quality.details-tier:
    m.material===canopyMaterial?reach*(1-.045*tier):reach;
   const distance=q.center.distanceToSquared(camera.position);
   m.visible=distance<(q.radius+range)**2;
   if(m.visible&&tier)m.visible=m.userData.rideBounds.box.distanceToPoint(camera.position)<range;
   if(!m.visible)continue;
   rideTiles.push(m);
   if((m.material===canopyMaterial||m.material===trailMat)&&distance>(q.radius+mirrorRange)**2)outsideMirrors.push(m);
   if(m.userData.fullIndex){
    const far=56-4*tier+(tier&&m.geometry.index!==farIndex?2:0);
    const next=distance>(q.radius+far)**2?farIndex:distance>(q.radius+quality.terrain)**2?distantIndex:m.userData.fullIndex;
    if(m.geometry.index!==next)m.geometry.setIndex(next)
   }
  }
 }
 for(let m of sections)m.visible=m.position.distanceToSquared(camera.position)<105**2
}


// 林下侵蝕留下不連續的圓石帶。碰撞與外觀來自同一批實體資料。
function fieldDetails(){
 const prev=seed;seed=730121;
 const gravelTone=[0xbc9261,0xc09c71,0xc5a279,0xa87b49,0x917453,0xa77b56,0xd3ac78];
 for(const [s0,s1,dir] of [[marks[61]-10,marks[61]+3,1],[marks[62]-5,marks[62]+7,-1],[span(3,.314),span(3,.38),1],[span(11,.32),span(11,.37),1],[span(11,.52),span(11,.56),-1],[span(9,.862),span(9,.9),1],...rockBeds]){
  const stones=new Batch(),placed=[];stones.groundRock=true;
  const pocket=s1-s0<5;
  for(let i=0;i<(pocket?34:150);i++){
   let s=range(s0,s1),w=width(s),e=dir*(.30*sin((s-s0)*.52)+.37),d=range(-1.04,1.04)*w;
   if(pocket)d=dir*range(-.11,w*.97);
   let k=smooth(.21,.89,abs(d+e)),r=range(.06,.128)+k*range(.02,.135);
   if(abs(d+e)<.37&&rand()<.84||abs(d)<.36&&r>.16)continue;
   const [x,y,z]=xyz(s,d);
   if(placed.some(q=>(x-q.x)**2+(z-q.z)**2<(.89*(q.r+r))**2))continue;
   if(logs.some(v=>abs(s-v.s)<1.4)||rootDist(s,d)<r+.26)continue;
   const height=r*range(.55,.81),sink=height*.32;
   const q={x,z,r,top:y+height*.95-sink};
   placed.push(q);indexArea(cobbleGrid,q,x,z,r+.5);
   stones.rock([x,y-sink,z],r,height,r*.95,pick(gravelTone),range(0,PI))
  }
  const deck=stones.finish(rockGrain);if(deck)deck.castShadow=deck.receiveShadow=true
 }
 // 坡上裸根旁的枯枝和褐色落葉。保留通過兩條坡線的空間。
 for(let [startAt,endAt] of [[marks[59],marks[60]],[marks[61]+5,marks[62]-6],[span(3,.2),span(3,.63)],[marks[115]+3,marks[116]],[span(26,.12),span(26,.89)]]){
  const bed=new Batch();
  for(let s=startAt;s<endAt;s+=.29){
   const side=sin(s*.36)>.07?1:-1;
   for(let j=0;j<14;j++){
    const d=side*(width(s)+range(-.41,1.67)),l=range(.061,.18),u=range(-.7,.7),t=s+range(-.18,.17);
    const a=xyz(t-l,d-u*l,.023),b=xyz(t,d+.044,.04),c=xyz(t+l,d+u*l,.026),v=xyz(t,d-.037,.027);
    bed.tri(a,b,c,pick([0x9a784a,0x865538,0xaf7749,0xad8358]));bed.tri(a,c,v,pick([0xc49560,0x9a6846,0x6e4834]))
   }
  }
  bed.finish()
 }
 farmShelter();bambooPass();rootBank();
 seed=prev
}

// 竹叢朝對面彎曲，枝幹下方保留淨高。節間與側枝共用同一條曲線。
function bambooPass(){
 const culms=new Batch(),leaf=new Batch();
 let mouth=span(11,1)-21;
 for(let side of [-1,1])for(let row=0;row<2;row++){
  let s=mouth-1.75*row+.73*side,d=side*(2.27+.3*row),q=at(s);
  for(let j=0;j<12;j++){
   const a=TAU*j/12,spread=range(.23,.88),rise=range(6.8,10.3);
   let [x,y,z]=xyz(s+spread*cos(a),d+spread*.51*sin(a));
   if(!clearRoad(x,z,.35))continue;
   let col=pick([0x576a33,0x445c32,0x7e803c,0x4d5a23,0x77824e]);
   let dx=q.fx*cos(a)*2.1-q.fz*side*sin(a)*2,dz=q.fz*cos(a)*2.1+q.fx*side*sin(a)*2;
   const node=t=>[x+t*dx+q.fz*side*2.73*t*t,y-.24+rise*t,z+t*dz-q.fx*side*2.73*t*t];
   const radius=range(.042,.076);
   for(let n=0;n<15;n++){
    let t=n/15,u=node(t),v=node(t+1/15),r=radius*(1-.47*t);
    culms.log(u,v,r,r*.967,col,6);culms.log(u,node(t+.003),r*1.2,r*1.22,0x373b24,6);
    if(n<6)trunk(u,v,r,r*.967,1);
    if(n>4&&rand()<.5){
     let stem=[v[0]+range(-1.34,1.34),v[1]+range(-.45,.39),v[2]+range(-1,1)];
     culms.log(u,stem,.016,.005,0x756138,4);
     for(let k=0;k<8;k++){
      let p=stem.map((z,i)=>mix(z,u[i],k/9)),m=range(-.44,.44),w=range(-.45,.45);
      leaf.tri(p,[p[0]+m*.4+.042,p[1]+.038,p[2]+w*.4-.042],[p[0]+m,p[1]-.16,p[2]+w],pick([0x425820,0x5d7b2f,0x71963a]))
     }
    }
   }
  }
 }
 culms.finish(canopyMaterial);leaf.finish(canopyMaterial)
}
// XC 的右壁是一小段侵蝕面，讓圓石與根系沿著壁面突出，車轍內只保留少量碎石。
function rootBank(){
 const cut=new Batch();cut.groundRock=true;
 for(let k=0;k<98;k++){
  let s=range(marks[26]-4,marks[27]+10),r=range(.08,.245);
  let a=xyz(s,width(s)+range(.35,1.42),-.04);
  cut.rock(a,r,r*1.2,r*.86,pick([0xa99176,0x7b6d5d,0x84654d,0x91816b]),s)
 }
 for(let k=0;k<17;k++){
  let s=range(marks[26],marks[27]+9),w=range(1.45,2.3);
  let p=xyz(s,width(s)+w,.036),slant=range(-.9,.9);
  for(let i=1;i<=13;i++){
   let t=i/13,a=s+slant*t+.16*sin(k+t*10),d=width(a)+w*(1-t)+.14;
   let q=xyz(a,d,.045),r=.075-.053*t;
   cut.log(p,q,r,r*.92,0x5b422d,6);
   if(i===7)cut.log(q,xyz(a+.51,d-.33,.02),.039,.009,0x624a34,5);
   p=q
  }
 }
 const face=cut.finish(rockGrain);if(face)face.receiveShadow=true
}
// 棚架沿右側田邊延伸，柱腳逐支落地。
function farmShelter(){
 const shed=new Batch(),reeds=new Batch(),posts=new Batch(),green=new Batch();
 const s0=marks[65]+3.2,s1=marks[67]-4.1,P=at(s0),Q=at(s1);
 const L=hypot(Q.x-P.x,Q.z-P.z),dx=(Q.x-P.x)/L,dz=(Q.z-P.z)/L;
 function local(u,v,h=0){
  let x=P.x+dx*u-dz*v,z=P.z+dz*u+dx*v;
  return [x,getHeight(x,z)+h,z]
 }
 const floorA=local(0,6.4)[1],floorB=local(L,6.4)[1];
 function point(u,v,h){
  let a=local(u,v);a[1]=mix(floorA,floorB,u/L)+h;return a
 }
 function quad(a,b,c,d,t){shed.tri(a,b,d,t);shed.tri(b,c,d,t)}
 const bays=16,n=18;
 for(let row=0;row<2;row++){
  const off=3.81+row*7.9;
  function arch(j,k,out=0){
   const theta=PI*k/n;
   return point(L*j/bays,off+3.79-(3.79+out)*cos(theta),1.81+(2.18+out)*sin(theta))
  }
  for(let j=0;j<=bays;j++){
   for(let i=0;i<n;i++){
    posts.log(arch(j,i,.023),arch(j,i+1,.023),.036,.036,0x767e78,6);
    if(j<bays)quad(arch(j,i),arch(j+1,i),arch(j+1,i+1),arch(j,i+1),j%3?0xc1c9bb:0xb9c3b7);
    if(!j||j===bays)shed.tri(arch(j,i),arch(j,i+1),point(L*j/bays,off+3.79,1.79),0xaab2a5)
   }
   for(const side of [0,7.58]){
    let u=j*L/bays,v=off+side;
    posts.log(local(u,v,-.44),point(u,v,1.87),.052,.049,0x737a74);
    if(j<bays){
     let b=(j+1)*L/bays;
     quad(local(u,v,-.63),point(u,v,1.8),point(b,v,1.8),local(b,v,-.63),0x8d9b87)
    }
   }
  }
  for(let end of [0,L]){
   quad(local(end,off,-.45),point(end,off,1.81),point(end,off+7.58,1.81),local(end,off+7.58,-.45),0x9da899);
   for(let k=-1;k<=1;k++)posts.log(local(end,off+3.79+k*1.25,-.22),point(end,off+3.79+k*1.25,2.91),.052,.046,0x68716b)
  }
 }
 // 圍網也參與碰撞。格網在單一批次內繪製，減少透明排序和閃爍。
 for(let j=0;j<=22;j++){
  let u=L*j/22;
  posts.log(local(u,2.76,-.24),local(u,2.76,1.69),.041,.036,j%4?0x555e50:0x795238);
  if(j===22)break;
  for(let k=0;k<9;k++){
   let h=.11+k*.174;
   posts.log(local(u,2.76,h),local(u+L/22,2.76,h),k===8?.016:.008,.008,0x4d5447,3);
   let t=u+k*(L/198);posts.log(local(t,2.76,.03),local(t,2.76,1.52),.008,.008,0x464e41,3)
  }
 }
 const solidLine=(x,z,X,Z)=>{
  let count=Math.ceil(hypot(X-x,Z-z)/.29);
  for(let j=0;j<=count;j++){
   let a=local(mix(x,X,j/count),mix(z,Z,j/count),-.5);
   trunk(a,[a[0],a[1]+3.55,a[2]],.102,.102,3)
  }
 };
 solidLine(0,2.76,L,2.76);solidLine(0,19.3,L,19.3);
 for(let u of [0,L])solidLine(u,2.76,u,19.3);
 for(let u=0;u<L;u+=.69){
  if(rand()<.46){
   const a=local(u,2.38),size=vergeSize(a[0],a[2],range(.4,1.09),.67,.59);
   green.rock([a[0],a[1]+.52*size,a[2]],.54*size,size*.79,.67*size,pick([0x658338,0x476532,0x506b38]));
   registerBrush(a[0],a[2],.59*size,size,.44)
  }
  for(let j=0;j<10;j++){
   const v=range(1.55,2.66),a=local(u+rand()*.69,v,-.036);
   const h=range(.49,1.49)*mix(.58,1,smooth(1.55,2.38,v));
   for(let k=0;k<6;k++){
    const t=range(0,TAU),X=cos(t)*h,Z=sin(t)*h;
    const b=[a[0]+X*.18,a[1]+h*.68,a[2]+Z*.18],c=[b[0]+.029,b[1],b[2]+.022];
    reeds.tri(a,b,c,0x65743b);reeds.tri(b,c,[a[0]+X*.57,a[1]+h*range(.51,1),a[2]+Z*.57],pick([0x819448,0xa79d59,0x73813d]))
   }
  }
 }
 for(let s=s0-9;s<s1+9;s+=.11)for(let side of [-1,1]){
  let d=(max(.56,width(s)*.77)+range(.03,.79)+.05*sin(s))*side;
  for(let j=0;j<4;j++){
   let [x,y,z]=xyz(s+rand()*.15,d+side*j*.124,-.04);
   const tip=[x+range(-.1,.1),y+range(.06,.18),z+range(-.08,.09)],tint=pick([0x6c8b30,0x7e943d,0x4e7630]);
   if(j<2+.97*sin(s*1.7+side))reeds.tri([x-.042,y,z],[x+.066,y,z+.04],tip,tint)
  }
 }
 posts.finish();green.finish(canopyMaterial);const roof=shed.finish();roof.castShadow=true;softMesh(reeds)
}


const twinSpurs=twinLines.map(([id,index],i)=>{
 let a=tracks[id].pins[index],b=tracks[id].pins[index+1];
 return {id:6+i,a,b,mid:at((a+b)/2),half:(b-a)*.5}
});
