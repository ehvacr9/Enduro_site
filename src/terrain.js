// 四種出發環境。降雨強度控制即時水膜；前一場雨留下的含水量可單獨存在。
const climateNames=['晴天','雨天','雨後泥濘','夜間'];
const setupRain=[0,.7,0,0];
function climateFor(id,intensity){
 // Lighting is local. Keep all four existing weather keys for scores and saves.
 const sunset=id===4;
 if(sunset)id=0;
 const rain=id===1?clamp(intensity,.1,1):id===3?clamp(intensity):0;
 const soak=id===2?1:rain>0?.16+.74*rain:0;
 const film=clamp(soak*.70+rain*.44),mire=clamp(soak*(id===2?1:.64)+rain*.19);
 return {id,sunset,rain,soak,film,mire,night:id===3,name:sunset?'晴天 · 日落':climateNames[id],level:clamp(soak*.63+rain*.54),groove:.046*mire+.012*rain}
}
let wx=climateFor(0,0),beamOn=false;
let record={bestLift:0,bestTime:0,loops:0,coat:0},treadMemory=new Map();
const dirtCurve=[.245,.161,.275,.33,.345,.382],dragCurve=[.061,.035,.31,.074,.071,.086];
function puddle(s,d){
 if(s>=80*STRIDE&&s<100*STRIDE)return zhongkengMap.depth(...offset(at(s),d));
 if(s>=60*STRIDE&&s<70*STRIDE)return coastMap.depth(...offset(at(s),d));
 for(let [q,x,l,r] of pools){
  if(abs(q-s)>l*1.28)continue;
  let scale=1+.235*wx.level,rad=((s-q)/(l*scale))**2+((d-x)/(r*scale))**2;
  if(rad<1)return (.124+.169*wx.level)*(1-smooth(.055,1,rad))
 }
 return 0
}
function treadAt(s,d,out={}){
 let deviation=s>=80*STRIDE&&s<100*STRIDE?abs(abs(d)-.43):roadID(s)>=31?1:grooveDistance(s,d);
 let key=floor(s*2)*32+clamp(round(d*4)+16,0,31);
 let pressed=treadMemory.get(key)||0;
 let track=(1-smooth(.028,.294,deviation))*(.74+.16*cos(2.1*s)+.18*cutStrength(s));
 out.key=key;out.pressed=pressed;out.deviation=deviation;
 out.depth=wx.groove*clamp(track+pressed*1.11);out.track=track;return out
}
// 供路書和輪胎模型共用的天候修正。
function paceScale(sector,climate){
 return 1-climate.level*(.08+sector.wetLoss+sector.roughness*.055)
}
// 車身與前輪可分別落在不同地面。兩者沿用同一份路段含泥量。
function soilMire(s,type,asphalt){
 if(asphalt)return 0;
 const muddy=type===0&&((!roadID(s)&&segment(s)===5)||roadID(s)===1);
 return wx.mire*(muddy||type===2?1:type===1?.38:.74)
}
function trailForces(h,v,out={rut:{}}){
 let type=p.surface,soft=type===2;
 let waterDepth=soft?puddle(p.s,p.d):0,sub=waterDepth/.293;
 let rut=treadAt(p.s,p.d,out.rut);
 const asphalt=type===0&&sectionAt(p.s)===branchSoil.road;
 let mud=soilMire(p.s,type,asphalt);
 let wetDrag=wx.film*(asphalt?.095:dirtCurve[type])+mud*.092+sub*.15+rut.depth*.93;
 // 窄轍的連續起伏使輪胎卸載並消耗動能。損失隨速度平方增加，寬闊硬地仍可拉高檔位。
 const narrow=1-smooth(1.12,2.24,width(p.s));
 const sector=type<3?sectionAt(p.s):null;
 const loose=sector?sector.loose+wx.film*sector.wetLoss:0;
 const texture=.56*narrow+.21*cutStrength(p.s)+.18*single(p.s);
 const rough=clamp((sector?.roughness?mix(texture,sector.roughness,.64):texture)+
   (type>=3?.62:type===1?.34:sub*.35)+rut.depth*2.1);
 // 跨出主轍時才有較大的側向反應，循轍直行保留抓地力。
 const channel=sector?.channel||0;
 rut.wall=channel?channel*4*exp(-32*(rut.deviation-.25)**2):0;
 // 浮土和顛簸仍會卸載輪胎。路書建議速度只供顯示，阻力依路面起伏與輪速估算。
 const bounce=smooth(4,15,v)*rough;
 const chatter=asphalt?0:rough*v*v*(.0025+.0055*bounce);
 let traction=clamp(1-wetDrag-loose-.19*bounce,.36,1);
 let slide=clamp(.50*wetDrag+.087*wx.rain+.127*sub+.68*loose);
 let viscous=(asphalt?0:dragCurve[type])*wx.mire+sub*(.21+.35*wx.level)+rut.depth*1.37+.43*loose;
 p.depth=waterDepth;p.rut=rut.depth;p.traction=traction;
 wheelWater(h,v);
 if(v>.52&&!p.air){
  if(wx.mire>.01&&type<3&&(roadID(p.s)<31||sector===branchSoil.coast||p.s>=80*STRIDE&&p.s<100*STRIDE)){
   let press=clamp(rut.pressed+h*v*(.64+.37*p.spinLoss)*wx.mire);
   treadMemory.set(rut.key,press);
  }
  let mudRate=(mud*(.0044+.005*p.spinLoss)+sub*.055+.00022*(type===0?1:0))*(.7+.3*clamp(v/9));
  if(sector!==branchSoil.road)record.coat=clamp(record.coat+h*v*mudRate);
  if(soft&&p.oldDepth<.014&&waterDepth>=.014&&v>2){p.splash+=min(1.5,.17+v*.064);p.vf+=min(.46,v*.026)}
 }
 p.oldDepth=waterDepth;
 out.traction=traction;out.slide=slide;out.viscous=viscous;out.mud=mud;out.sub=sub;
 out.rough=rough;out.chatter=chatter;out.sector=sector;out.asphalt=asphalt;return out
}
const degree=PI/180;
function ceilingAngle(){
 return (73-clamp(p.roadPitch/degree,-16,22)*.44-3.5*max(p.shiftBody,0))*degree
}
const liftMethods=['動力孤輪','站孤','彈離合器孤輪'];
const liftAngle=9*degree,standThreshold=.48;
function onRearWheel(h,brake,v,tire){
 const cg=rideTuning.rider;
 p.shiftBody=approach(p.shiftBody,p.bal,cg.wheelieHz,h);
 const rider=riderMass/b.movingMass;
 const height=b.seat*(cg.seatHeight+cg.massHeight*rider)+cg.standingHeight*rider*p.stand;
 const x=b.base*(1-cg.rearBias)-rider*(cg.wheelieOffset+cg.reach*p.shiftBody-cg.wheelieStand*p.stand);
 // 後輪接地點的力矩平衡。縱向推力經摩擦橢圓限幅。估算站姿下向後移身的幅度。
 const standMove=p.stand*max(0,p.shiftBody);
 const threshold=rideTuning.gravity*cos(p.roadPitch)*(x-cg.hip*rider*standMove)/height;
 const pop=p.impulse>.11,standing=standMove>standThreshold;
 // 只計一次輪胎實際傳遞的推力。離合器的儲能已在傳動端換算並受抓地限制。
 const pull=tire.thrust/max(.1,threshold);
 const gas=p.stalled||p.neutral?0:p.throttle*p.coupling*(p.shift>0?.35:1);
 const inertia=clamp((b.movingMass/214)**.44*(b.base/1.45)**2,.74,1.55);
 if(!p.activeLift){
  if(p.liftCool||p.air||p.rHub.gap>rideTuning.suspension.clearance||p.stun||brake||p.walk.drop||abs(p.leg)>.15||abs(p.lean)>.33||
    p.shift||gas<.46||p.shiftBody<-.2||p.spinLoss>.64||pull<1||
    (pop?v<.21:v<1.8)||(!pop&&!standing&&p.shiftBody<.16&&pull<1.14))return;
  p.activeLift=true;p.liftFromStop=pop&&p.stillPop;p.liftKind=liftMethods[pop?2:standing?1:0];
  p.pitchRate=(.68+min(.81,(pull-1)*2.1)+1.44*p.impulse+.55*standMove)/inertia;
  p.runDist=p.runTime=0
 }
 const moving=smooth(.35,3.24,p.v);
 const liftTorque=9.6*min(1.43,pull)*moving+p.shiftBody*4.25*max(.52,moving);
 const gravity=4.75+8.6*p.lift+2.25*(1-moving)-clamp(p.roadPitch*2.2,-.81,.65);
 const pastBalance=smooth(.94,1.35,p.lift)*2.36;
 const damp=4.46*sqrt(inertia)*p.pitchRate;
 let a=(liftTorque-gravity+pastBalance-damp-(brake?14.1:0)-p.depth*2.45)/inertia;
 if(p.air)a=1.55*(gas-.42)+p.shiftBody*2-p.pitchRate*1.7;
 p.pitchRate=clamp(p.pitchRate+a*h,-3.9,3.55);
 // 過線後讓前輪回落，滑行距離不併入完騎統計。
 if(p.finishShot)p.pitchRate=min(0,p.pitchRate);
 p.lift+=h*p.pitchRate;
 if(!p.finishShot&&p.lift>liftAngle&&!p.air){
  if(!plan.free)p.runTime+=h;
  p.runDist+=v*h;record.bestLift=max(record.bestLift,p.runDist);record.bestTime=max(record.bestTime,p.runTime)
 }
 if(!p.finishShot&&p.lift>ceilingAngle()){
  p.backTime=1.31;p.turnOver=p.lift;p.activeLift=false;p.throttle=0;
  p.kick=.51;p.impulse=0;p.slip=0;p.v*=.35;record.loops++;
  hit('wood',.86);tell('向後翻車　正在返回路線',1.37);camReset=true;return
 }
 if(p.lift<=0){
  if(p.pitchRate<-.75){
   let impact=clamp(-p.pitchRate*.26);p.vf+=impact*1.54;p.kick=max(p.kick,impact*.22);hit('land',impact)
  }
  if(p.runDist>6&&p.woodTime<.06)tell('孤輪 '+p.runDist.toFixed(1)+' m'+(plan.free?'':'　'+p.runTime.toFixed(1)+' 秒'),1.5);
  p.lift=p.pitchRate=0;p.activeLift=false;p.liftCool=.34;p.runDist=p.runTime=0
 }
}
function turnOverStep(h){
 p.backTime=max(0,p.backTime-h);p.v*=exp(-7*h);p.rpm=approach(p.rpm,b.idle,12,h);
 if(!p.downed&&p.backTime<.68){p.downed=true;p.kick=.944;hit('fall',1.31)}
 if(!p.backTime){
  keys.Space=false;
  if(plan.free&&!p.pilot){
   p.downed=false;p.v=p.vx=p.vz=p.lift=p.pitchRate=0;p.pitch=p.roadPitch;
   tipOver('後翻　等車身停穩',p.lean,'tip')
  }else rescue(true)
 }
}


// 同一套資料驅動地面木材的幾何、接觸高度、輪胎作用力和視覺導引。
const cobbleGrid=new Map(),forestGrid=new Map(),woodGrid=new Map(),bushGrid=new Map(),stems=[],woodPieces=[],woodRuns=[],logs=[];
const block=(x,z)=>floor(x/4)+floor(z/4)*10000,emptyCell=[];
// 建置時每格逐筆加入樹幹。完成後只留一份連續的索引，保留每格原始順序與碰撞物件身分。
// 近鄰查詢只展開最近用到的格子，避免常駐十多萬個小陣列供垃圾回收掃描。
let stemIndex;
const stemCells=new Map();
function packStemCells(){
 let count=forestGrid.size;
 for(const list of forestGrid.values())count+=list.length;
 const ids=new Map();
 for(let i=0;i<stems.length;i++)ids.set(stems[i],i);
 stemIndex=new Uint32Array(count);
 let offset=0;
 for(const [key,list] of forestGrid){
  forestGrid.set(key,offset);
  stemIndex[offset++]=list.length;
  for(const t of list)stemIndex[offset++]=ids.get(t)
 }
}
function nearby(map,x,z){
 const cell=map.get(block(x,z));
 if(typeof cell!=='number')return cell||emptyCell;
 let list=stemCells.get(cell);
 if(!list){
  list=new Array(stemIndex[cell]);
  for(let i=0;i<list.length;i++)list[i]=stems[stemIndex[cell+i+1]];
  if(stemCells.size>=128)stemCells.delete(stemCells.keys().next().value);
  stemCells.set(cell,list)
 }
 return list
}
function indexArea(map,o,x,z,r){
 for(let i=floor((x-r)/4);i<=floor((x+r)/4);i++)for(let j=floor((z-r)/4);j<=floor((z+r)/4);j++){
  let k=i+j*10000;if(!map.has(k))map.set(k,[]);map.get(k).push(o);
 }
}
// 沿路鋪設的水平牆段由平面投影求接觸點，不能用極小或負的高差去估半徑。
function obstacleFraction(t,x,y,z){
 if(t.wall)return clamp(((x-t.x)*t.dx+(z-t.z)*t.dz)/t.wall);
 return clamp((y-t.y)/max(.001,t.dy))
}
function trunk(a,b,r,end,kind=0){
 if(a[1]>b[1]){[a,b]=[b,a];[r,end]=[end,r]}
 let t={x:a[0],y:a[1],z:a[2],dx:b[0]-a[0],dy:b[1]-a[1],dz:b[2]-a[2],r,end,kind};
 if(kind===5&&hypot(t.dx,t.dz)>1)t.wall=t.dx*t.dx+t.dz*t.dz;
 stems.push(t);indexArea(forestGrid,t,t.x+t.dx*.5,t.z+t.dz*.5,2.1+r+.5*hypot(t.dx,t.dz))
}
const brushContact=.33;
function registerBrush(x,z,r,h,dense){
 if(h<.12)return;
 indexArea(bushGrid,{x,z,r,h,dense},x,z,r+.78)
}
// 抓地、煞車、驅動、速度阻力、低速滾阻、空轉。
const surfaceData=[
 ['紅土',1,1,1,.031,.61,.016],['碎石',.73,.73,.84,.048,.96,.175],['泥水',.62,.62,.82,.70,1.21,.24],
 ['雜草邊坡',.69,.70,.82,.144,1.03,.19],['草地',.57,.57,.74,.157,1.08,.28],['林下落葉',.465,.48,.69,.169,1.18,.346]
];
function surfaceAt(s,d,dist,x,z){
 if(x<-6500)return zhongkengMap.surface(x,z,dist,s);
 if(x<-2000)return coastMap.depth(x,z)?2:dist<=width(s)?0:4;
 if(s>=academy.start)return dist<=width(s)?0:4;
 let gap=dist-width(s);
 if(gap>.015){
  if(leafSlope(s)>.59&&gap<2.45)return 5;
  if(gap<1.12)return 3;
  if(litterField(x,z)>.08){
   for(let t of nearby(forestGrid,x,z))if(t.kind!==2&&(t.x-x)**2+(t.z-z)**2<15)return 5
  }
  return 4
 }
 return puddle(s,d)>.001?2:gravel(s)?1:0
}
function undergrowth(x,z,out=[]){
 let brush=0,tall=0;
 for(let l of nearby(bushGrid,x,z)){
  let dx=x-l.x,dz=z-l.z,r=l.r+brushContact,k=1-(dx*dx+dz*dz)/(r*r);
  if(k<=0)continue;
  brush+=k*l.dense;tall=max(tall,l.h*k)
 }
 out[0]=clamp(brush);out[1]=clamp(tall/1.25);return out
}
// 只在窄徑穿插短障礙。避開岔口、既有木料和水坑，保留一側車轍可繞行。
// 同一份座標交給碰撞和模型，固定間距變化不消耗植被亂數。
const rockBeds=[
 ...[[2,.44,1],[2,.49,-1],[2,.55,1],[2,.62,-1],[2,.7,1],[2,.775,-1],
     [3,.27,1],[5,.63,-1],[8,.18,1],[17,.41,1],[19,.76,-1],[21,.35,1],[22,.31,-1],[23,.68,1]]
   .map(([id,u,side])=>[span(id,u)-2,span(id,u)+2,side]),
 [span(9,.38),span(9,.38)+4,-1],[pin.base-23,pin.base-19,1],
 [span(11,.42),span(11,.42)+4,-1],[span(11,.61),span(11,.61)+4,1],
 [span(12,.66),span(12,.66)+4,-1],[span(4,.37),span(4,.37)+4,1]
];
function scatterTrailObstacles(zones,layout){
 for(const track of tracks){
  // 主線、沿牆路和鬼爪 XC 合流後保留人工配置的障礙。
  if(!track.id||track.id>=31||(track.id>=9&&track.id<=15))continue;
  let i=0;
  for(let s=track.from+31;s<track.to-19;s+=42+29*(.5+.5*sin(s*4.31))){
   const w=width(s);
   if((track.id===3&&s>=track.pins[7])||w>1.85||abs(grade(s))>.42||glassLane(s)>.1||track.pins.some(t=>abs(t-s)<6))continue;
   if(pools.some(([t,,l])=>abs(s-t)<l+5)||zones.some(([t])=>abs(s-t)<7)||layout.some(([t])=>abs(s-t)<8))continue;
   const kind=(i+roadID(s))%4,sign=kind%2?1:-1,k=sign*(.22+.2*abs(sin(s)));
   i++;
   if(kind===0){
    const side=zones.length%3===1?1:-1,[x,z]=offset(at(s+k*side*(w+.72)),side*(w+.72));
    if(clearRoad(x,z,.42))zones.push([s,k])
   }else if(kind===1)layout.push([s,1,sign,k,.053+.015*abs(cos(s))]);
   else rockBeds.push([s-2.4,s+2.4,sign])
  }
 }
}
function buildTimber(){
 if(woodRuns.length)return;
 // 依路段選定的樹根群。起點在坡肩，粗主根逐漸分成兩三股。
 const zones=roots.concat([[span(5,.61),.4],[after(1,.568),-.53],[after(2,.782),-.48],[span(2,.217),.38],[span(2,.817),-.32],[span(4,.535),.37],[span(26,.68),.37]]);
 function strand(run,points){
  run.strands.push(points);
  for(let i=1;i<points.length;i++){
   let a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
   if(len<.001)continue;
   let seg={a,b,dx,dz,len,run};woodPieces.push(seg);indexArea(woodGrid,seg,(a.x+b.x)/2,(a.z+b.z)/2,.99+len/2)
  }
 }
 function sample(s,d,r,embed){
  let [x,g,z]=xyz(s,d);
  // 留少量埋深，跨過不同地形三角形時截面下緣仍接土。
  return {x,y:g+embed*r-.009,z,r,g,s,d}
 }
 // 小枯木跨越車轍。粗木由單側伸到路心，另一側留出淨寬。
 const layout=[
  [after(1,.575),1,1,.23,.071],[after(1,.931),2,-1,-.21,.172],
  [after(2,.253),1,-1,-.38,.081],[after(2,.706),2,1,.24,.166],
  [after(3,.752),1,1,.33,.069],[after(4,.176),2,-1,-.32,.193],[after(4,.61),1,1,-.26,.085],
  [after(5,.405),1,-1,.18,.065],[span(1,.23),1,1,-.32,.075],[span(1,.769),2,-1,.34,.171],
  [span(2,.369),2,1,.28,.179],[span(2,.755),1,-1,.17,.078],
  [span(3,.222),1,1,.29,.085],[span(3,.443),2,-1,-.17,.199],
  [span(4,.254),2,1,-.28,.177],[span(4,.805),1,-1,.25,.076],
  [span(9,.816),1,-1,.27,.064],[span(12,.49),1,1,-.33,.075],[span(14,.46),2,-1,.31,.161]
 ];
 scatterTrailObstacles(zones,layout);
 for(let [i,[s,k]] of zones.entries()){
  const kidsCrest=s>marks[115]&&s<marks[116];
  let sign=i%3===1?1:-1,w=width(s),origin=sign*(w+.72),tip=-sign*w*(i%4===0?.26:i%4===2?.63:1.035);
  let run={s,type:0,k,sign,strands:[],index:woodRuns.length};
  let base=.078+.023*(.5+.5*sin(i*4.1));
  for(let j=0;j<3;j++){
   let list=[],u0=[0,.14,.42][j],end=j===0?tip:j===1?sign*w*.08:mix(origin,tip,.92);
   for(let n=0;n<=[26,15,13][j];n++){
    let f=n/[26,15,13][j],u=mix(u0,1,f),d=mix(mix(origin,tip,u0),end,f);
    let offset=k*d+.12*sin(9*u+i)+.061*sin(19*u+i*.7)+f*(j===0?0:j===1?1.13:-.79);
    let r=base*(j===0?1.18:.61)*(1-.67*u)*(.96+.07*cos(i+21*u));
    // 兒童坡頂的粗根留在樹幹旁，磨出的過車線只露出細根。模型和輪胎共用截面。
    if(kidsCrest)r*=mix(.4,1,smooth(.48,1.27,abs(d)));
    list.push(sample(s+offset,d,r,.29+.16*sin(9*u+i)-smooth(.86,1,u)*.57))
   }
   strand(run,list)
  }
  woodRuns.push(run)
 }
 for(let [s,type,sign,k,r] of layout){
  let w=width(s),to=type===2?-sign*min(.41,w-1.54):-sign*(w+.14);
  let run={s,k,sign,type,r,index:woodRuns.length,strands:[],gap:w+sign*to,avoid:type===2?(to-sign*w)*.5:0};
  let list=[],from=sign*(w+.75),n=Math.ceil(abs(to-from)/.145);
  for(let i=0;i<=n;i++){
   let t=i/n,d=mix(from,to,t),rad=r*(1-.13*t);
   list.push(sample(s+k*d+.032*sin(t*5),d,rad,.78))
  }
  strand(run,list);logs.push(run);woodRuns.push(run)
 }
}
// 球形輪緣與漸縮圓段的上方包絡，取得前後輪獨立的支撐高度。
function footprint(x,z,R,out={}){
 let y=getHeight(x,z),ground=y;
 for(let rock of nearby(cobbleGrid,x,z)){
  let d2=(x-rock.x)**2+(z-rock.z)**2,rad=rock.r+R;
  if(d2<rad*rad)y=max(y,rock.top+sqrt(rad*rad-d2)-rad)
 }
 let h=y,contact=null,touch=1,angle=0,barrier=null,closest=1;
 for(let t of nearby(woodGrid,x,z)){
  let {a,b,dx,dz,len,run}=t,u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(len*len)),
   d2=(x-a.x-dx*u)**2+(z-a.z-dz*u)**2,r=mix(a.r,b.r,u),bound=r+R;
  if(d2>bound*bound)continue;
  let top=mix(a.y,b.y,u)+sqrt(max(0,bound*bound-d2))-R;
  let c=abs((sin(p.heading)*dz+cos(p.heading)*dx)/len);
  if(run.type===2&&d2<closest&&top>y+.008){closest=d2;barrier=out.hit??={};barrier.run=run;barrier.d=sqrt(d2);barrier.c=c}
  if(top>h){
   h=top;contact=run;touch=c;
   angle=(sin(p.heading)*dx-cos(p.heading)*dz)*(cos(p.heading)*dx+sin(p.heading)*dz)/(len*len)
  }
 }
 out.y=h;out.stone=y-ground;out.wood=contact;out.penetration=h-y;
 out.touch=touch;out.angle=angle;out.barrier=barrier;return out
}
function arrowPoint(q){
 let off=0;
 for(let o of logs)if(o.type===2&&abs(q.s-o.s)<10)off+=o.avoid*(1-smooth(1.95,9.8,abs(q.s-o.s)));
 if(!off)return q;
 let [x,z]=offset(q,q.reversePath?-off:off);return {...q,x,z,d:off}
}
function warnLog(){
 if(p.logCue>0||p.distance>width(p.s)+.4)return;
 let f=at(p.s),dir=cos(f.heading-p.heading)>0?1:-1;
 for(let o of logs){
  let gap=(o.s-p.s)*dir;
  if(gap<3||gap>clamp(abs(p.v)*2.2,12,32)||o.type!==2||o===p.warned)continue;
  p.warned=o;p.logCue=2.3;
  tell(o.pipe?'水泥管　從側面繞行或抬輪越過':'粗倒木　'+(o.sign*dir>0?'靠左繞行':'靠右繞行')+' 或補油抬輪',2.3);break
 }
}


// 將前後軸間的車架視為膠囊。高速時再細分步長，防止略過細樹幹。
function trunkPush(){
 let impact=null,blocked=false;
 const l=model.l,wide=selected===5?.467:.345;
 for(let iter=0;iter<5;iter++){
  let pushed=false,fx=sin(p.heading),fz=-cos(p.heading);
  for(let t of nearby(forestGrid,p.x,p.z)){
   let height=p.height+.76;
   if(t.y>height+(t.wall?1.52:.74)||t.y+t.dy<height-(t.wall?2.16:.79))continue;
   let f=obstacleFraction(t,p.x,height,p.z),cx=t.x+t.dx*f,cz=t.z+t.dz*f;
   if(t.wall){
    const u=clamp((cx-p.x)*fx+(cz-p.z)*fz,-l,l);
    f=obstacleFraction(t,p.x+fx*u,height,p.z+fz*u);cx=t.x+t.dx*f;cz=t.z+t.dz*f
   }
   const radius=mix(t.r,t.end,f)+.046+(t.wall?0:.65*min(.44,hypot(t.dx,t.dz)/max(.001,t.dy)));
   let h=clamp((cx-p.x)*fx+(cz-p.z)*fz,-l,l);
   let dx=p.x+fx*h-cx,dz=p.z+fz*h-cz,d2=dx*dx+dz*dz;
   let required=radius+mix(wide,.31,smooth(l*.35,l,h===0?0:abs(h)));
   if(d2>=required*required)continue;
   let d=sqrt(d2),nx=d>1e-5?dx/d:-fz,nz=d>1e-5?dz/d:fx;
   let depth=required-d+.005;
   p.x+=depth*nx;p.z+=depth*nz;pushed=blocked=true;
   let vn=max(0,-(nx*p.vx+nz*p.vz));
   if(!impact||vn>impact.vn)impact={nx,nz,vn,h,t}
  }
  if(!pushed)break
 }
 if(!blocked||!impact)return false;
 if(p.hand||p.walk.speed>0)return true;
 let {nx,nz,vn}=impact,v=p.v;
 if(p.crash){
  // 滑倒後仍與樹幹、護欄和停車碰撞，只去掉深入障礙的速度。
  p.vx+=vn*nx;p.vz+=vn*nz;p.v=hypot(p.vx,p.vz);
  if(vn>1.5){p.kick=max(p.kick,clamp(vn*.12));hit('trunk',min(1.2,vn*.12))}
  return true
 }
 if(vn<.035)return true;
 let direct=clamp(vn/max(.1,v)),head=atan2(nx,-nz),away=delta(head-p.heading);
 // 斜擦時保留沿樹幹切線的速度，只消除朝樹內的速度。短時間反覆接觸不重複扣速。
 if(direct<.54&&vn<5.6&&v>.34){
  const out=vn*1.09+.06,tx=p.vx+out*nx,tz=p.vz+out*nz;
  const deflect=delta(atan2(tx,-tz)-p.heading);
  if(p.bumpLock<=0){
   p.v*=clamp(sqrt(1-direct*direct)*(1-.15*direct),.69,.99);
   const impulse=clamp(vn*.085,.064,.61);
   p.kick=max(p.kick,impulse);p.vf+=impulse*1.2;
   p.kickYaw=clamp(deflect*3.3,-1.85,1.85);p.bumpLock=.19;
   if(v>.7)hit('trunk',impulse)
  }
  p.slip=clamp(-deflect,-.65,.65);
  p.vx=p.v*sin(p.heading-p.slip);p.vz=-p.v*cos(p.heading-p.slip);
  return true
 }
 if(p.bumpLock>0&&direct<.82&&vn<5.6)return true;
 let sign=abs(abs(away)-PI)<.07?(p.steer<0?-1:1):Math.sign(away)||1;
 let heavy=vn>=4.6,crash=vn>7.1||vn>5.6&&abs(p.lean)>.4;
 p.bumpLock=.31;p.kick=max(p.kick,clamp(vn/10,.11,1));
 p.vf+=min(2.1,vn*.31);p.vr-=min(.88,vn*.14);
 p.kickYaw=sign*(.65+direct*1.7);
 p.slip*=.2;p.throttle*=.12;
 p.activeLift=false;p.lift=p.pitchRate=0;p.liftCool=.58;
 if(heavy){
  p.v=p.vx=p.vz=0;p.stun=crash?.77:.40;
  const object=impact.t.kind===3?'圍網':impact.t.kind===4?'停放車輛':impact.t.kind===5?'圍牆':'樹幹';
  hit('trunk',min(1.5,vn*.115));
  if(crash)tipOver('撞上'+object,sign);
  else tell('撞上'+object+'　'+pushHint(),1.45)
 }else{
  if(direct>.84){p.v=p.vx=p.vz=0;p.stun=.24}
  else p.v*=clamp(.85-.58*direct,.28,.88);
  p.kickYaw+=sign*.78;if(direct>.84)tell('前方受阻　'+pushHint(),1.8);
  if(v>.6)hit('trunk',clamp(.11+vn*.086,.14,.72))
 }
 return true
}
function woodResponse(front,rear,h){
 let v=abs(p.v),bar=front.barrier;
 // 石塊的碰撞取自胎面高度，每次抬上石緣只算一次，跳過時略過。
 if(!p.air&&p.lift<.12&&front.stone>.025){
  if(!p.onStone){
   const impact=clamp(front.stone/.085)*smooth(4.5,11,v);
   p.risk+=impact*(.33+.53*abs(p.lean));p.v*=1-.06*impact;
   p.kick=max(p.kick,.21*impact);p.rootGrip=min(p.rootGrip,1-.32*impact)
  }
  p.onStone=true
 }else if(front.stone<.006)p.onStone=false;
 if(p.over&&(!bar||bar.run!==p.over)&&rear.wood===p.over)p.over=null;
 if(bar&&bar.run!==p.over&&p.v>.14){
  let lifted=p.lift>.186&&v>2.4&&bar.c>.52,airborne=p.air&&p.height>front.y+.18;
  if(lifted||airborne){p.over=bar.run;p.kick=max(p.kick,.09)}
  else if(!p.stun&&!p.logLock){
   p.v=p.vx=p.vz=0;p.stun=.38;p.logLock=.365;
   p.kick=max(p.kick,clamp(v*.093,.31,.88));p.vf+=1.9;p.vr-=.65;
   p.kickYaw=(bar.run.sign>0?-1:1)*(bar.c<.67?2.85:1.57);
   p.slip+=.11*bar.run.sign;hit('wood',min(1.35,.64+v*.08));
   if(v>6.9)tipOver(bar.run.pipe?'前輪撞上水泥管':'前輪撞上倒木',bar.run.sign);
   else tell('前輪受阻　'+pushHint()+'再繞行',2)
  }
 }
 if(!front.barrier&&!rear.barrier&&p.over){
  let q=at(p.over.s);
  if(hypot(p.x-q.x,p.z-q.z)>3.2)p.over=null
 }
 for(let a=0;a<2;a++){
  let w=a?rear:front,run=w.wood,key=a?'lastRear':'lastFront';
  if(!run||w.penetration<.007){p[key]=null;continue}
  if(!a&&p.lift>.19||p.air&&p.height>w.y+.21)continue;
  let root=run.type===0;
  if(root)p.rootGrip=min(p.rootGrip,.52+.31*w.touch);
  if(p[key]===run||v<.25)continue;
  p[key]=run;
  const impact=smooth(5.4,12.5,v)*(root?.41:.78)*(1.26-w.touch*.63+.6*abs(p.lean));
  p.risk+=impact*(a?.43:1);
  let power=clamp(v*.083,.23,1)*(root?.53:run.type===1?.79:1);
  // 輪軸已沿木材的幾何包絡壓縮避震，不再重複注入一次垂直速度。
  p.kick=max(p.kick,power*.23);p.woodName=run.pipe?'水泥管':root?'裸根':run.type===1?'枯木':'倒木';p.woodTime=.38;
  p.v*=1-(root?.042:run.type===1?.094:.17)*power-.058*impact;
  if(root){
   let slip=w.angle*power*(a?.41:.25)/b.grip;
   p.slip=clamp(p.slip-slip,-.51,.51);p.kickYaw+=slip*1.34
  }
  if(p.knock<=0){hit('wood',power*(a?.61:1));p.knock=.078}
 }
}


// 分段合併路面、植被與路側物件，遠處依霧距裁剪。
let chunks=[],sections=[],liquid,trailMat;
const flat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
// All rocks and crowns use this same dodecahedron. Weld once before scaling,
// so weather deformation and GPU uploads touch 20 positions instead of 108.
const rockShape=(()=>{
 const points=[],faces=[],lookup=new Map(),src=blobGeo.attributes.position;
 for(let i=0;i<src.count;i++){
  const p=[src.getX(i),src.getY(i),src.getZ(i)],key=p.join(',');
  if(!lookup.has(key)){lookup.set(key,points.length);points.push(p)}
  faces.push(lookup.get(key))
 }
 return {points,faces}
})();
const batchPalette=new Map(),rings=new Map();
function batchColor(t){
 if(t.isColor)return t;
 if(!batchPalette.has(t))batchPalette.set(t,C(t));
 return batchPalette.get(t)
}
class Batch{
 constructor(){this.p=[];this.c=[];this.u=[];this.faces=[]}
 vertex(x,y,z,t){
  this.p.push(x,y,z);
  this.c.push(round(clamp(t.r)*255),round(clamp(t.g)*255),round(clamp(t.b)*255))
 }
 tri(a,b,c,t,uv){
  const i=this.p.length/3;
  t=batchColor(t);
  this.vertex(a[0],a[1],a[2],t);this.vertex(b[0],b[1],b[2],t);this.vertex(c[0],c[1],c[2],t);
  this.faces.push(i,i+1,i+2);
  if(uv)this.u.push(...uv)
 }
 rock(p,w,h,d,col,rot=0){
  const t=batchColor(col),co=cos(rot),si=sin(rot),base=this.p.length/3;
  for(const a of rockShape.points){
   const x=a[0]*w,z=a[2]*d;
  this.vertex(p[0]+x*co-z*si,p[1]+a[1]*h,p[2]+x*si+z*co,t);
   if(this.groundRock){
    const ao=.52+.48*smooth(-.76,.41,a[1]);
    for(let i=this.c.length-3;i<this.c.length;i++)this.c[i]=round(ao*this.c[i])
   }
  }
  for(const i of rockShape.faces)this.faces.push(base+i)
 }
 log(a,b,r,t,col,n=5){
  let v=V(...b).sub(V(...a)).normalize(),q=V(0,1,0);
  if(abs(v.y)>.96)q=V(1,0,0);
  let j=q.cross(v).normalize(),k=v.clone().cross(j);
  const base=this.p.length/3,color=batchColor(col);
  if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]));
  const ring=rings.get(n);
  for(let i=0;i<n;i++){
   const [c,s]=ring[i],x=j.x*c+k.x*s,y=j.y*c+k.y*s,z=j.z*c+k.z*s;
   this.vertex(a[0]+x*r,a[1]+y*r,a[2]+z*r,color);
   this.vertex(b[0]+x*t,b[1]+y*t,b[2]+z*t,color);
   const l=base+2*i,next=base+2*((i+1)%n);
   this.faces.push(l,next,l+1,next,next+1,l+1)
  }
 }
 finish(material=flat){
  if(!this.p.length)return;
  const g=geoData(this.p,null,this.u.length?this.u:null,true);
  if(this.faces.length!==this.p.length/3)g.setIndex(this.faces);
  if(material.vertexColors)g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
  if(!material.isMeshBasicMaterial){
   g.computeVertexNormals();
   // Static props use normalized direction vectors. Keep positions at full precision.
   const src=g.attributes.normal.array,normal=new Int8Array(src.length);
   for(let i=0;i<src.length;i++)normal[i]=round(src[i]*127);
   g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  }
  g.computeBoundingSphere();let o=mesh(world,g,material);o.receiveShadow=material===flat||material===trailMat;chunks.push(o);return o
 }
}
