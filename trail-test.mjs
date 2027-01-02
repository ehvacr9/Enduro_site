// 固定路面測試分離地形與轉向，齒比、輪胎、換檔、推力均使用遊戲的 120 Hz 模型。
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync('src/'+name+'.js','utf8');
const source=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/terrain','datum','routes','field','data/trail'].map(read);
source.push(read('data/voices'),read('audio').split('const gearDigits=')[0],read('model/starting'));
source.push(read('tile-surface'),read('frame-rate'),read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0]);
const nav=read('navigation'),main=read('main');
source.push(nav.slice(nav.indexOf('function guidePoint('),nav.indexOf('const cuePoints=')));
source.push(nav.slice(nav.indexOf('function along('),nav.indexOf('function switchRoute(')),
 nav.slice(nav.indexOf('function navigate('),nav.indexOf('function navHUD(')));
source.push(read('recovery'),read('traffic').replace(/^const publicRoom=.*$/m,''),read('pilot'),read('tutorial'));
source.push(`
 function makeTrailRider(){return {root:{},removeKit(){},pose(r,alpha){this.opacity=alpha}}}
 function clearKeys(){for(const k in keys)delete keys[k]}
 function pad(n){return String(n).padStart(2,'0')}
 const store=new Map(),localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null};
 // 單機物理測試不建立連線與 3D 穿搭資源，保留交通系統的釋放介面。
 const rideLog={fall(){}},publicRoom={active:false,actors:[],version:0},roomGarments={clear(){}},models=[];
 function clearMotorcycles(){}
 const camera=new T.PerspectiveCamera(60,16/9,.01,100);
 const keys={},ridePad={pull:null};let touchRide=false;plan=trails.find(r=>r.free);
 let b,selected,elapsed=0;
 function resetSignal(){}
 function hit(){}
 let lastHint='';
 function tell(message){lastHint=typeof message==='function'?message():message}
 H=new Float32Array(size);
 // 主線須穿過兩片白板的空隙，回程穿越土肩後回到停車坪。
 const spawn=launchPoint();
 assert.equal(sectionAt(launchS),branchSoil.road);
 assert.ok(spawn.z<-16&&spawn.fz>.98);
 const gate=at(marks[2]),apron=at(finish),bank=at(finish-16);
 assert.ok(gate.x>2&&gate.x<3&&abs(gate.z-24)<.5&&width(gate.s)<1);
 assert.ok(width(start)>4&&width(finish)>4&&width(bank.s)<1.2);
 assert.ok(apron.z>11&&apron.z<14&&abs(apron.x)<1&&bank.y-apron.y>1);
 assert.ok(abs(nearest(apron.x,apron.z).s-finish)<.1);
 assert.ok(abs(nearest(at(start).x,at(start).z).s-start)<.1);
 const narrow=span(1,.39);
 function setup(index,s){
  selected=index;b=bikes[index];model={l:b.base/2,frontR:b.front,rearR:b.back};
  resetState(s);p.neutral=false;p.surface=0
 }
 // 傾斜輸入應停在固定把手行程，不應像按住方向鍵一直增加至滿舵。
 for(let i=0;i<bikes.length;i++)for(const speed of [2,4.35,15]){
  setup(i,narrow);
  p.traction=speed===4.35?.6:1;
  function hold(target){
   for(let n=0;n<120;n++)steeringInput(step,target,speed,true);
   assert.ok(abs(p.steerTravel-target)<.0001,b.code+' tilt target');
   return p.steer
  }
  const small=hold(.25),medium=hold(.55),left=hold(-.55);
  assert.ok(small>0&&medium>small&&medium<.8&&abs(medium+left)<.0001,b.code+' proportional tilt');
  assert.ok(hold(1)>.99,b.code+' full tilt');
  for(let n=0;n<24;n++)steeringInput(step,0,speed);
  assert.equal(p.steerTravel,0)
 }
 console.log('Passed proportional tilt, reversal, full lock and centering for '+bikes.length+' bikes');
 // 固定抓地力和車速，量測點按加上鬆鍵回正的總偏航角。長按仍須達到該車滿舵。
 for(const [speed,lo,hi] of [[3,.98,1.35],[4.35,1,1.25],[7,1,1.35],[15,.30,.46]]){
  let degrees=0;
  for(let i=0;i<bikes.length;i++){
   setup(i,narrow);
   const tap=(dir,ticks)=>{
    let angle=0;
    for(let j=0;j<ticks+24;j++){
     steeringInput(step,j<ticks?dir:0,speed);
     angle+=wheelTurn(speed,p.traction)*step
    }
    assert.equal(p.steerTravel,0);
    return angle*180/PI
   };
   const right=tap(1,12);
   assert.ok(right>0&&abs(right+tap(-1,12))<1e-10&&tap(1,6)<right*.4,b.code);
   // 單車也要落在控制範圍內，避免平均值掩蓋極重、極輕車種的差距。
   const [minTap,maxTap]=speed===15?[.24,.45]:[.7,1.45];
   assert.ok(right>=minTap&&right<=maxTap,b.code+' tap '+speed+' m/s '+right);
   if(speed===4.35){
    // 林道速度。多按兩步不應突然偏轉，持續按住仍須能加深轉向。
    const press=tap(1,14),longer=tap(1,18);
    assert.ok(right>.85&&right<1.3&&press>right&&press-right<.5,b.code+' fine steering');
    assert.ok(longer>2*right&&longer<2.45*right,b.code+' sustained steering')
   }
   degrees+=right;
   for(let j=0;j<120;j++){
    const prev=p.steer;steeringInput(step,1,speed);
    assert.ok(p.steer>=prev&&p.steer<=1,b.code+' progressive input');
    if(j===41&&speed===4.35)assert.ok(p.steer>.9,b.code+' large steering input')
   }
   assert.equal(p.steer,1);
   for(let j=0;j<6;j++)steeringInput(step,-1,speed);
   assert.ok(p.steer<0,'countersteer '+b.code);
   if(speed===4.35){
    setup(i,narrow);p.traction=.55;
    const short=tap(1,12),middle=tap(1,14),held=tap(1,18);
    assert.ok(abs(short+tap(-1,12))<1e-10&&short>.7,b.code+' wet tap');
    assert.ok(short<middle&&middle-short<.38&&held>2*short&&held<2.3*short,b.code+' wet cadence');
    for(let j=0;j<60;j++){
     const prev=p.steer;steeringInput(step,1,speed);
     assert.ok(p.steer>=prev&&p.steer<=1,b.code+' wet progression');
     if(j===47)assert.ok(p.steer>.9,b.code+' wet turn')
    }
    assert.equal(p.steer,1);
    p.traction=1;steeringInput(step,0,speed);
    assert.ok(p.steerSoft>0&&p.steerSoft<1,b.code+' leaving wet rut');
    for(let j=0;j<12;j++)steeringInput(step,0,speed);
    assert.equal(p.steer,0)
   }
  }
  degrees/=bikes.length;
  assert.ok(degrees>lo&&degrees<hi,'100 ms tap at '+speed+' m/s: '+degrees);
  console.log('Mean heading change at',speed,'m/s for 100 ms input:',degrees.toFixed(2),'degrees')
 }
 function accelerate(i,s,seconds,limit=Infinity){
  setup(i,s);
  let peak=0,gear=1;
  for(let j=0;j<seconds/step;j++){
   const go=p.v<limit,soil=trailForces(step,p.v);
   p.throttle=approach(p.throttle,go?1:0,b.response,step);
   if(b.semiAuto)clutchStep(step,false);
   driveTrain(step,p.v,soil);
   const tires=resolveTires(step,go,false,p.v,surfaceData[0],soil,false,false);
   balanceStep(step,soil,tires);
   peak=max(peak,p.v*3.6);gear=max(gear,p.gear);
   if(p.fall)break
  }
  return {gear,speed:peak,fell:!!p.fall}
 }
 // 全線依物理位置查表。跨越道路接點的 CP 也須對到同一組條件。
 const course=trails[0];
 assert.equal(course.targets.length,34);
 assert.equal(xcSections.length,course.targets.length+1);
 let begin=0,seconds=0;
 for(const [i,target] of course.targets.entries()){
  const sector=xcSections[i+1];
  const samples=course.nodes.filter(q=>q.metres>begin+.01&&q.metres<target.metres-.01);
  assert.ok(samples.length>0&&samples.every(q=>sectionAt(q.s)===sector||i===0&&roadID(q.s)===31&&[branchSoil.road,branchSoil.entry].includes(sectionAt(q.s))),'CP '+(i+1));
  seconds+=7.2*(target.metres-begin)/(sector.low+sector.high);
  begin=target.metres;
  for(const bike of bikes){
   for(const weather of [wx,climateFor(1,.8),climateFor(2,0)]){
    const label=trailPace(sector,bike,weather);
    assert.match(label,/^[0-9]+–[0-9]+ km[/]h · [1-6](–[2-6])? 檔$/);
   }
  }
 }
 console.log('34 sections,',bikes.length,'bikes, dry/rain/mud. Midpoint pace', (course.len*3.6/seconds).toFixed(2),'km/h');
 assert.ok(course.len*3.6/seconds>12&&course.len*3.6/seconds<15);
 assert.equal(sectionAt(span(1,.5)),branchSoil.bambooFace);
 assert.equal(sectionAt(span(2,.6)),branchSoil.creek);
 assert.equal(sectionAt(span(31,.6)),branchSoil.road);
 assert.equal(sectionAt(span(32,.6)),branchSoil.road);
 assert.ok(abs(tracks[32].list.at(-1).x-27)<.01,'parking access road ends at x=27');
 assert.equal(sectionAt(tracks[32].to),branchSoil.road);
 const cornerAt=at(tracks[31].pins[2]),eastAt=at(span(32,0));
 assert.ok(hypot(cornerAt.x-eastAt.x,cornerAt.z-eastAt.z)<.01&&abs(cornerAt.y-eastAt.y)<.01);
 for(const track of tracks){
  for(const point of track.list)assert.ok(sectionAt(point.s),roadNames[track.id]);
 }
 for(const sector of Object.values(branchSoil)){
  assert.ok(sector.low<sector.high);
  for(const bike of bikes)assert.ok(!trailPace(sector,bike,wx).includes('NaN'))
 }
 assert.equal(sectionAt(span(4,.12)),xcSections[24]);
 assert.ok(!gravel(span(11,.22))&&gravel(span(11,.54)));
 const twin=marks[61]+19;
 assert.ok(gauge(twin)>.3&&gauge(marks[61]+39)<.05);
 function sample(s,v,d=0){
  setup(0,s);p.d=d;
  return trailForces(step,v)
 }
 const center=rutOffset(twin)+gauge(twin);
 assert.ok(sample(twin,4,center+.25).rut.wall>sample(twin,4,center).rut.wall);
 assert.ok(hill(twin,center,0)<hill(twin,rutOffset(twin),0));
 const straight=span(11,.22),rocks=span(11,.54);
 const ledge=sample(rocks,6),flow=sample(straight,6);
 assert.ok(ledge.chatter>flow.chatter&&ledge.traction<flow.traction);
 const leaf=sample(marks[16],4);
 wx=climateFor(1,.8);
 const soaked=sample(marks[16],4);
 assert.ok(soaked.traction<leaf.traction&&soaked.viscous>leaf.viscous);
 assert.ok(soaked.traction<sample(marks[24],4).traction);
 wx=climateFor(0,0);
 // 手排即使超過原本的升檔點也保持當前檔位。
 setup(0,launchS);p.throttle=1;
 for(let n=0;n<120;n++)driveTrain(step,b.road[0]);
 assert.equal(p.gear,1);
 for(let i=0;i<bikes.length;i++){
  const dirt=accelerate(i,straight,8),descent=accelerate(i,rocks,8),bank=accelerate(i,span(10,.62),8);
  assert.ok(descent.speed<dirt.speed&&bank.speed<dirt.speed,bikes[i].code);
 }
 console.log('Passed section mapping, split rut, wet traction, gear load and relative speeds');
 for(const i of bikes.keys()){
  assert.equal(accelerate(i,launchS,12).gear,1);
  assert.ok(p.v<b.road[0]*1.04)
 }
 function corner(v,leg){
  setup(0,narrow);p.v=v;p.steer=.94;p.leg=leg;
  let tire;
  for(let i=0;i<240&&!p.fall;i++){
   p.v=v;
   let soil=trailForces(step,v);
   tire=resolveTires(step,false,false,v,surfaceData[0],soil,false,false);
   cornerStep(step,1,1,soil,tire);balanceStep(step,soil,tire)
  }
  return {slip:p.slip,fall:!!p.fall}
 }
 // 固定抓地、舵角與負載。即使伸對腳，也不會直接消除現有側滑。
 const skid=leg=>{
  setup(0,narrow);
  Object.assign(p,{v:4.35,leg,steer:.5,lean:.31,slip:.23,spinLoss:.48,risk:.52});
  const soil=trailForces(step,p.v),tire={grip:.46,share:.52,side:1.1,yaw:.71};
  cornerStep(step,1,1,soil,tire);balanceStep(step,soil,tire);
  return [p.slip,p.risk]
 };
 assert.deepEqual(skid(1),skid(0));
 const slow=corner(4.4,0),supported=corner(4.4,1);
 assert.ok(slow.fall&&!supported.fall);
 assert.ok(corner(4.4,-1).fall);
 assert.ok(corner(11,1).fall);
 assert.deepEqual(corner(11,1),corner(11,0));
 // Same corner and bike. Only the existing low-speed tipping component
 // should change. A wrong foot must not create a steering or grip impulse.
 for(const i of bikes.keys())for(const sign of [-1,1]){
  const risk=(v,leg,steer=.94)=>{
   setup(i,start);
   Object.assign(p,{v,steer:steer*sign,lean:.35*sign,leg:leg*sign,risk:.35});
   balanceStep(step,{rough:0,traction:1,mud:0,sub:0},{side:.25,share:.65});
   assert.equal(p.v,v);assert.equal(p.slip,0);
   return p.risk
  };
  assert.ok(risk(4,1)<risk(4,0)&&risk(4,0)<risk(4,-1),b.code);
  for(const s of [-1,1]){
   assert.equal(risk(11,s),risk(11,0));
   assert.equal(risk(4,s,0),risk(4,0,0))
  }
  setup(i,start);
  for(const v of [0,4,7,15,24]){
   p.v=v;const key=sign===1?'KeyD':'KeyA';
   keys[key]=true;
   for(let j=0;j<10;j++)extendLeg(step);
   const partial=sign*p.leg;
   assert.ok(partial>0&&partial<1);
   delete keys[key];extendLeg(step);
   assert.ok(sign*p.leg<partial,'short release must reverse motion immediately');
   for(let j=0;j<22;j++)extendLeg(step);
   assert.equal(p.leg,0);
   keys[key]=true;
   for(let j=0;j<120;j++)extendLeg(step);
   assert.equal(p.leg,sign);
   delete keys[key];
   for(let j=0;j<24;j++)extendLeg(step);
   assert.equal(p.leg,0)
  }
  // 靠遊戲的轉把、軸距和傾角模型產生觸發角，不能只測無法達到的傾角。
  p.v=1.32;
  assert.equal(legPromptSide(0),0);
  for(let j=0;j<100;j++){
   const fast=steeringInput(step,sign,p.v);
   leanResponse(step,wheelTurn(p.v,1),0,fast,sign)
  }
  assert.equal(legPromptSide(0),sign,b.code);
  assert.equal(p.leg,0);
  for(const [key,value] of [['v',5/3.6],['v',0],['pilot',{}],['recovery',{}],['air',true],['activeLift',true],['leg',sign],['steer',-sign]]){
   const prev=p[key];p[key]=value;assert.equal(legPromptSide(sign),0,key);p[key]=prev
  }
  p.lean=sign*.032;assert.equal(legPromptSide(sign),sign);assert.equal(legPromptSide(0),0);
  p.lean=sign*.02;assert.equal(legPromptSide(sign),0)
 }
 console.log('Passed immediate release, holds, low-speed prompts and inside/outside balance on '+bikes.length+' bikes');
 // 同一姿勢比較左右彎。重心微幅前移，不提供橫向抓地加成。
 for(let i=0;i<bikes.length;i++)for(const s of [-1,1]){
  setup(i,narrow);
  Object.assign(p,{v:4,steer:.84*s,lean:.29*s,leg:-s});
  assert.equal(insideSupport(),0);
  const rear=rearShare();
  p.leg=s*.5;const partial=insideSupport();
  p.leg=s;assert.ok(partial>0&&partial<insideSupport());
  assert.ok(rearShare()<rear&&rear-rearShare()<.02,b.code);
  p.lean*=-1;assert.equal(insideSupport(),0);
  p.lean*=-1;p.steer=0;assert.equal(insideSupport(),0);
  p.steer=s;p.v=5.8;assert.ok(insideSupport()>0&&insideSupport()<.5);
  p.v=7;assert.equal(insideSupport(),0);
  p.v=4;p.air=true;assert.equal(insideSupport(),0);
  p.air=false;p.lift=.1;assert.equal(insideSupport(),0);
  p.lift=0;p.walk.hold=true;assert.equal(insideSupport(),0)
 }
 setup(0,narrow);
 // 同一台車同一側，沿平地窄迴轉與泥地側滑，接地期間靴子留在原處。
 function footing(i,s,v,wet,lean=.19){
  setup(i,start);
  Object.assign(p,{v,leg:s,steer:.89*s,lean:lean*s,rollRate:.53*s,slip:wet?.14*s:0,spinLoss:wet?.36:0});
  const soil={traction:wet?.57:.95,mud:wet?.77:0,sub:wet?.1:0};
  let peak=0,pin=null;
  for(let j=0;j<55;j++){
   p.x+=sin(p.heading)*step*v;p.z-=cos(p.heading)*step*v;
   const load=dabStep(step,soil);peak=max(peak,load);
   if(load>0){
    pin??={...p.dab.pin};assert.deepEqual(p.dab.pin,pin);
    assert.equal(p.slip,wet?.14*s:0);assert.equal(p.spinLoss,wet?.36:0)
   }
  }
  assert.equal(p.dab,null);return peak
 }
 for(let i=0;i<bikes.length;i++)for(const s of [-1,1]){
  const dry=footing(i,s,2,false),mud=footing(i,s,2,true);
  assert.ok(dry>mud&&mud>0,[b.code,s,dry,mud].join(' '));
  assert.equal(footing(i,s,3.4,false),0);assert.ok(footing(i,s,3.4,true)>0);
  assert.equal(footing(i,s,3.4,true,-.16),0);assert.equal(footing(i,s,6,true),0);
  setup(i,start);p.standing=true;p.v=2;keys.KeyA=true;
  for(let j=0;j<36;j++)extendLeg(step);
  keys.KeyD=true;delete keys.KeyA;
  let pegs=0;
  for(let j=0;j<56;j++){
   extendLeg(step);if(!p.leg)pegs++;assert.ok(p.stand<.02)
  }
  assert.ok(pegs>=4&&p.leg===1);delete keys.KeyD
 }
 console.log('Passed tight turns, wet foot contact, wrong-side exclusion and peg changes on all bikes');
 // 固定步行車速，讓實際轉向、輪胎和傾角模型完成連續左右迴轉。
 for(let i=0;i<bikes.length;i++){
  setup(i,start);
  for(const s of [-1,1]){
   keys.KeyA=s<0;keys.KeyD=s>0;
   let sweep=0,caught=false;
   for(let j=0;j<800&&sweep<PI;j++){
    p.v=2.35;
    extendLeg(step);
    const fast=steeringInput(step,s,p.v),soil=trailForces(step,p.v),before=p.heading;
    const tire=resolveTires(step,false,false,p.v,surfaceData[0],soil,false,false);
    cornerStep(step,s,fast,soil,tire);
    sweep+=s*delta(p.heading-before);
    contactRide(step);balanceStep(step,soil,tire);
    if(p.dab?.side===s&&p.dab.load>.05)caught=true;
    if(p.fall)break
   }
   assert.ok(caught&&!p.fall&&sweep>=PI,[b.code,s,sweep,caught].join(' '))
  }
  clearKeys()
 }
 console.log('Passed consecutive left and right 180 degree turns on all bikes');
 setup(0,narrow);
 const leanAt=(angle,v=4.1)=>{
  p.lean=angle*degree;p.v=v;
  for(let i=0;i<30;i++)extendLeg(step,false,false);
  return p.leg
 };
 assert.equal(leanAt(-16),0);assert.equal(leanAt(16),0);
 keys.KeyA=true;assert.equal(leanAt(-9),-1);
 delete keys.KeyA;assert.equal(leanAt(-16),0);
 keys.KeyD=true;assert.equal(leanAt(0),1);assert.equal(leanAt(15,8),1);assert.equal(insideSupport(),0);
 assert.equal(leanAt(15,0),1);p.air=true;assert.equal(leanAt(-15),1);assert.equal(legBalance(),0);
 p.air=false;delete keys.KeyD;assert.equal(leanAt(0),0);
 p.standing=true;leanAt(0);
 assert.ok(p.stand>.8);keys.KeyA=true;leanAt(-15);assert.ok(p.stand<.1);delete keys.KeyA;
 for(let i=0;i<48;i++)extendLeg(step,true,false);
 assert.equal(p.leg,0);
 assert.ok(sample(span(2,.55),4).chatter>sample(span(31,.5),4).chatter);
 let started=false,mode='ride';
 clearKeys();
 for(let i=0;i<bikes.length;i++){
  setup(i,launchS);resetState(launchS,true);
  const origin=[p.x,p.z,p.heading];
  keys.Space=true;
  for(const direction of [-1,1,0]){
   keys.tilt=direction*.8;keys.balance=-direction*.75;
   for(let n=0;n<64;n++)rideStep(step);
   if(direction){
    assert.ok(direction*p.forkTurn>.2&&direction*p.weight<-.65,b.code+' stationary steering and pitch')
   }else assert.ok(abs(p.forkTurn)<.001&&abs(p.weight)<.02,b.code+' stationary centering');
   assert.ok(!started&&p.ignitionPending&&p.clutch===(b.semiAuto?0:1)&&p.rpm===0&&p.v===0);
   assert.deepEqual([p.x,p.z,p.heading],origin)
  }
 }
 clearKeys();
 console.log('Passed engine-off steering, body weight, clutch and centering on '+bikes.length+' bikes');
 function spray(){}
 function wheelWater(){}
 function clearSpray(){}
 function rand(){return .5}
 // 全部路線仍在空氣牆內，測試最大車身、四個方向、角落及逆向推行。
 const {left,right,top,bottom}=rideBounds;
 for(const track of tracks)for(const a of track.list){
  assert.ok(a.x>left+4&&a.x<right-4&&a.z>top+4&&a.z<bottom-4)
 }
 for(const [i,bike] of bikes.entries()){
  for(const [x,z,vx,vz] of [[left,40,-12,0],[right,40,12,0],[0,top,0,-12],[0,bottom,0,12],[left,bottom,-9,9]]){
   setup(i,start);Object.assign(p,{x,z,vx,vz,v:hypot(vx,vz)});
   confineRide(step);
   const pad=bike.base/2+max(bike.front,bike.back);
   assert.ok(p.x>=left+pad&&p.x<=right-pad&&p.z>=top+pad&&p.z<=bottom-pad);
   assert.ok(!p.fall&&!p.v&&!p.vx&&!p.vz);
   assert.equal(p.walls[0].age===0,!!vx);assert.equal(p.walls[1].age===0,!!vz)
  }
 }
 setup(0,start);Object.assign(p,{x:right,z:0,vx:3,vz:8,v:hypot(3,8),heading:atan2(3,-8)});
 confineRide(step);
 assert.ok(!p.fall&&p.v===8&&p.vz===8&&!p.vx);
 setup(0,start);Object.assign(p,{x:-6,z:top+1.15,v:16,heading:0});
 contactRide(0,true);keys.ArrowUp=true;
 for(let j=0;j<100;j++)simulate(step);
 const wallZ=p.z;
 assert.ok(!p.fall&&p.v===0&&p.walls[1].age>.65&&p.stalled&&p.walls[1].quiet>.3);
 delete keys.ArrowUp;keys.ArrowDown=true;
 for(let j=0;j<120;j++)simulate(step);
 assert.ok(p.z===wallZ&&!p.walk.speed&&p.walk.locked>.9);
 keys.Space=true;
 for(let j=0;j<180;j++)simulate(step);
 assert.ok(p.z>wallZ+.1&&p.walls[1].quiet>1.12);
 p.heading=PI;p.z=wallZ;
 for(let j=0;j<100;j++)simulate(step);
 assert.ok(p.z===wallZ&&p.walk.atEdge&&!p.walk.speed&&!p.fall);
 delete keys.ArrowDown;keys.ArrowUp=true;keys.Space=true;restartMotor();
 for(let j=0;j<140&&p.cranking;j++)simulate(step);
 assert.equal(p.cranking,0);
 delete keys.Space;
 for(let j=0;j<60;j++)simulate(step);
 assert.ok(p.z>wallZ+.05&&!p.walk.atEdge);
 delete keys.ArrowUp;
 console.log('Passed route clearance, four walls, corner, grazing, sustained input, backing and escape');
 if(clutchSweep){
  // 同一柏油起點，改變初速、拉住補油的時間和油門。保留各車的輪胎與重心限制。
  const oldStart=started;
  touchRide=started=true;
  for(const i of bikes.keys()){
   let trials=0,pops=0,lifts=0;
   for(const speed of [0,1.5,2.5,4,6])for(const ticks of [24,36,48,60,80])for(const gas of [.65,.82,1]){
    setup(i,launchS);clearKeys();trials++;
    p.v=speed;p.vx=speed*sin(p.heading);p.vz=-speed*cos(p.heading);
    p.standing=true;keys.KeyS=true;keys.Space=true;ridePad.pull=1;keys.ArrowUp=gas;
    for(let n=0;n<ticks;n++)rideStep(step);
    assert.ok(!p.impulse&&!p.pressure&&!p.lift,b.code+' no lift while disengaged');
    delete keys.Space;ridePad.pull=null;
    let peak=0,impulse=0;
    for(let n=0;n<75;n++){
     rideStep(step);impulse=max(impulse,p.impulse);
     if(p.liftKind==='彈離合器孤輪')peak=max(peak,p.lift)
    }
    assert.ok(p.clutch===0&&Number.isFinite(p.v)&&Number.isFinite(p.rpm),b.code+' lever returned');
    if(impulse>.11)pops++;
    if(peak>9*degree)lifts++
   }
   assert.ok(pops>0&&pops>=lifts,b.code+' clutch impulse');
   console.log('Clutch sweep',b.code,{trials,pops,lifts})
  }
  touchRide=false;ridePad.pull=null;clearKeys();started=oldStart
 }
 function launch(i,kind){
  setup(i,launchS);keys.ArrowUp=true;keys.KeyS=kind>0;p.standing=kind===2;
  if(kind===3){
   keys.Space=true;
   for(let j=0;j<80;j++)rideStep(step);
   delete keys.Space
  }
  if(kind===4)keys.ArrowDown=true;
  if(kind===5){keys.KeyS=false;keys.ShiftLeft=true}
  let peak=0;
  for(let n=0;n<225&&!p.backTime;n++){rideStep(step);peak=max(peak,p.lift)}
  for(const key of Object.keys(keys))delete keys[key];
  return peak>.12?p.liftKind:''
 }
 for(const i of bikes.keys()){
  assert.equal(launch(i,0),launch(i,5));
  assert.equal(launch(i,4),'')
 }
 assert.equal(launch(2,0),'動力孤輪');assert.equal(launch(6,0),'');
 assert.equal(launch(4,1),'');assert.equal(launch(4,2),'站孤');
 assert.equal(launch(4,3),'彈離合器孤輪');
 resetState(launchS);keys.ArrowUp=true;
 for(let i=0;i<100;i++)rideStep(step);
 assert.ok(p.neutral&&p.v===0&&!p.stalled&&p.rpm>b.idle);
 delete keys.ArrowUp;keys.Space=true;manualShift(true);
 for(let i=0;i<100;i++)rideStep(step);
 assert.ok(!p.neutral&&!p.stalled);
 delete keys.Space;
 for(let i=0;i<100;i++)rideStep(step);
 assert.ok(p.stalled&&p.rpm===0);restartMotor();assert.ok(p.stalled);
 keys.Space=true;restartMotor();assert.ok(!p.stalled&&p.rpm===0&&p.cranking>0);
 const wait=p.cranking;
 for(let i=0;i<Math.floor(wait/step)-1;i++)rideStep(step);
 assert.ok(p.cranking&&p.rpm===0);
 for(let i=0;i<3;i++)rideStep(step);
 assert.ok(!p.cranking&&p.rpm>0);
 manualShift(false);delete keys.Space;
 for(let i=0;i<100;i++)rideStep(step);
 assert.ok(p.neutral&&!p.stalled);
 setup(0,start);
 const neutral=rearShare();
 p.weight=-1;assert.ok(rearShare()<neutral);p.weight=1;assert.ok(rearShare()>neutral);
 p.weight=0;p.acc=3;assert.ok(rearShare()>neutral);p.acc=-3;assert.ok(rearShare()<neutral);
 p.acc=0;p.roadPitch=.1;assert.ok(rearShare()>neutral);p.roadPitch=-.1;assert.ok(rearShare()<neutral);
 setup(2,narrow);p.surface=2;p.v=3;p.throttle=1;p.rpm=b.shiftAt*.85;
 for(let j=0;j<32;j++)resolveTires(step,true,false,p.v,surfaceData[2],trailForces(step,p.v),true,false);
 assert.ok(p.rearSliding&&p.spinSpeed>1);
 p.throttle=0;
 for(let j=0;j<120;j++)resolveTires(step,false,false,p.v,surfaceData[2],trailForces(step,p.v),true,false);
 assert.ok(!p.rearSliding&&p.spinLoss<.01);
 for(const [i,bike] of bikes.entries()){
  setup(i,launchS);p.throttle=1;
  const soil=trailForces(step,0);
  if(bike.semiAuto){
   manualShift(true);assert.equal(p.gear,2);assert.equal(p.clutch,0);
   assert.ok(accelerate(i,launchS,5).speed>1);continue
  }
  manualShift(true);assert.equal(p.gear,1);
  keys.Space=true;keys.ArrowUp=true;
  for(let j=0;j<75;j++)rideStep(step);
  assert.ok(p.v===0&&p.rpm>b.idle*1.4&&p.clutch===1&&p.lift===0);
  for(let g=2;g<=b.count;g++){
   manualShift(true);assert.equal(p.gear,g);
   for(let j=0;j<48;j++)driveTrain(step,0,soil)
  }
  manualShift(true);assert.equal(p.gear,b.count);
  p.v=b.road[b.count-2];manualShift(false);assert.equal(p.gear,b.count);
  p.v=0;
  for(let g=b.count-1;g>0;g--){
   manualShift(false);assert.equal(p.gear,g);
   for(let j=0;j<48;j++)driveTrain(step,0,soil)
  }
  delete keys.Space;
  for(let j=0;j<36;j++)rideStep(step);
  assert.ok(p.v>0&&p.clutch===0);delete keys.ArrowUp;
  assert.equal(accelerate(i,launchS,5).gear,1)
 }
 console.log('Passed manual and centrifugal clutch checks on',bikes.length,'bikes');
 console.log('Passed',bikes.filter(b=>!b.semiAuto).length,'manual gearboxes, neutral, restart, three lift methods, rear slip and weight transfer');
 for(const i of bikes.keys()){
  for(let g=0;g<=bikes[i].count;g++){
   clearKeys();setup(i,launchS);
   p.gear=max(1,g);p.neutral=g===0;p.v=3.6;
   p.vx=p.v*sin(p.heading);p.vz=-p.v*cos(p.heading);
   keys.Space=keys.ArrowDown=true;
   for(let n=0;n<300&&p.v>0;n++){rideStep(step);assert.equal(p.walk.speed,0)}
   assert.equal(p.v,0);
   const x=p.x,z=p.z;
   for(let n=0;n<24;n++)rideStep(step);
   assert.ok(!p.walk.active&&!p.walk.speed);
   if(g===b.count)keys.ArrowUp=true;
   for(let n=0;n<112;n++)rideStep(step);
   assert.ok(p.walk.speed>0&&(x-p.x)*sin(p.heading)-(z-p.z)*cos(p.heading)>.2);
   assert.ok(p.clutch===(b.semiAuto?0:1)&&!p.stalled&&p.v===0);
   assert.equal(p.neutral?0:p.gear,g);
   if(g===b.count){
    if(b.semiAuto){manualShift(false);assert.equal(p.gear,g);delete keys.ArrowUp}
    manualShift(false);assert.equal(p.gear,g-1);
    rideStep(step);assert.ok(p.walk.active&&p.shift>0);
    manualShift(false);assert.equal(p.gear,g-1)
   }
   clearKeys();keys.Space=true;rideStep(step);assert.equal(p.walk.speed,0);
   clearKeys();setup(i,launchS);p.gear=max(1,g);p.neutral=!g;
   keys.ArrowDown=true;
   const pos=[p.x,p.z];
   for(let n=0;n<110;n++)rideStep(step);
   if(!g||b.semiAuto){
    assert.ok(p.walk.active&&p.walk.speed>0,b.code+' disengaged drive');
    continue
   }
   assert.ok(p.stalled&&p.walk.locked>.8&&!p.walk.drop&&!p.walk.look);
   assert.deepEqual([p.x,p.z],pos);
   touchRide=true;ridePad.pull=1-(b.friction.bite+b.friction.lock)/2;
   for(let n=0;n<88;n++)rideStep(step);
   assert.ok(p.pressure>0&&p.pressure<1&&!p.walk.hold&&!p.walk.speed);
   assert.deepEqual([p.x,p.z],pos);
   keys.Space=true;ridePad.pull=1-b.friction.bite;
   for(let n=0;n<120;n++)rideStep(step);
   assert.ok(p.walk.active&&p.walk.speed>0&&p.gear===g,b.code+' disengaged '+g);
   delete keys.Space;ridePad.pull=null;
   const stop=[p.x,p.z];
   for(let n=0;n<80;n++)rideStep(step);
   assert.ok(!p.walk.speed&&!p.walk.active&&p.walk.locked>.5);
   assert.deepEqual([p.x,p.z],stop);
   touchRide=false
  }
 }
 clearKeys();
 console.log('Passed clutch braking to rest and foot reverse in every gear on',bikes.length,'bikes');
 function tree(speed){
  setup(0,narrow);p.heading=0;p.v=speed;p.vz=-speed;
  forestGrid.clear();
  trunk([p.x,-.3,p.z-1.08],[p.x,4,p.z-1.08],.22,.22);
  assert.ok(trunkPush());return p.fall>0
 }
 assert.ok(!tree(2)&&tree(9));
 for(const v of [3,10]){
  setup(0,narrow);p.v=v;
  woodResponse({barrier:{run:{sign:1},c:1}},{},step);
  assert.equal(!!p.fall,v===10);
  assert.equal(p.v,0)
 }
 console.log('Passed leg support, turn, trunk and log hazards');
 let check=0,completed=false,rescues=0,runConfig={bike:0};
 if(longTraffic){
  // 用實際路線輪跡和遠車更新頻率跑長時間車流。排除玩家擋道及排定的休息、等待。
  const savedPlan=plan,oldStart=started;
  started=true;
  for(const route of trails){
   plan=route;setup(0,launchS);trailTraffic.startRide(false,43);p.x=10000;
   let longest=0;
   for(let j=0;j<12000;j++){
    trailTraffic.move(.1);
    for(const r of trailTraffic.riders){
     r.frozen=r.rest||r.hold||r.speed>.14?0:(r.frozen||0)+.1;
     longest=max(longest,r.frozen);
     assert.ok(r.frozen<=5,route.short+' blocked rider '+r.i+' at '+round(r.d)+' m, t='+j/10)
    }
   }
   console.log(route.short,'20 min, longest unscheduled stop',longest.toFixed(1),'s');
   trailTraffic.clear()
  }
  plan=savedPlan;started=oldStart
 }
 function chime(){}
 function complete(){completed=true}
 for(const route of trails.filter(t=>!t.free)){
  setup(0,start);plan=route;completed=false;check=0;
  assert.equal(plan.nodes[0].s,launchS);
  for(const q of plan.nodes.filter(q=>q.metres<45)){
   p.x=q.x;p.z=q.z;navigate(step);
   assert.ok(!completed&&p.nav.metres<47,route.title+' outbound')
  }
  check=route.targets.length-1;
  for(let s=marks[118];s<=finish&&!completed;s+=.25){
   const q=at(s);p.x=q.x;p.z=q.z;navigate(step);
   assert.ok(!completed&&Number.isFinite(p.nav.metres),route.title+' no forced finish')
  }
  assert.ok(p.nav.metres>route.len-5,route.title+' return')
 }
 console.log('Passed navigation without a forced finish')
 const botNames=['柯P','果凍','發財種子','宋神掌','辣台妹','仁醫','侯侯做事','野獸先輩','終極殺人王','練武奇才','伊龍罵','特朗普','蜥蜴人','杰哥'];
 const botEvents=['horn','pass','request','rest','cheer'];
 const botLines=new Set();
 const departures=list=>list.filter(r=>r.wait).sort((a,b)=>a.d-b.d);
 const returning=list=>list.find(r=>r.course.len-r.d<26);
 // 五條單人路線各重開一百次。模型池索引不變，出發、回程及休息的人選會變。
 for(const course of trails){
  const layouts=new Set(),near=new Set(),back=new Set(),bays=new Set();
  const signature=crew=>crew.map(r=>r.course.short+':'+r.d.toFixed(2)).join('/');
  plan=course;setup(0,launchS);
  for(let seed=1;seed<=100;seed++){
   const crew=trailTraffic.lineup(plan,seed),first=departures(crew)[0];
   near.add(first.person[0]);back.add(returning(crew).person[0]);
   bays.add(crew.filter(r=>r.rest).map(r=>r.site).join('/'));
   layouts.add(signature(crew));
   if(seed===1)assert.equal(signature(crew),signature(trailTraffic.lineup(plan,seed)));
   const roads=new Set(crew.filter(r=>!r.rest).map(r=>roadID(r.point.s)));
   for(const id of [1,2,5,6,8])assert.ok(roads.has(id));
   for(const [i,a] of crew.entries()){
    assert.equal(a.i,i);assert.ok(hypot(a.x-p.x,a.z-p.z)>6);
    for(let j=0;j<i;j++){
     const b=crew[j];
     assert.ok(hypot(a.x-b.x,a.z-b.z)>(a.rest||b.rest?2.2:8),'spawn overlap '+seed)
    }
   }
  }
  assert.ok(layouts.size===100&&near.size>=12&&back.size>=12&&bays.size>30,course.short)
 }
 console.log('Passed 500 seeded starts, coverage, spacing and repeatability');
 for(const route of trails){
  plan=route;setup(0,launchS);trailTraffic.startRide(false,43);
  const {riders,pool,routePoint}=trailTraffic;
  assert.equal(riders.length,route.free?46:42);
  const moving=riders.filter(r=>!r.rest),circuits=new Set(moving.map(r=>r.course));
  assert.ok(circuits.size>=4);
  const roads=new Set(moving.map(r=>roadID(r.point.s)));
  for(const id of [1,2,5,6,8])assert.ok(roads.has(id),route.short+' branch '+id);
  for(const course of circuits){
   for(const leg of course.stages){
    const id=roadID(leg.a);
    const link=leg.a===pin.low&&leg.b===marks[54];
    assert.equal(leg.dir,id===31||id===4||link?-1:1,course.short+' road '+id);
    if(route===trails[3])assert.notEqual(id,4,'Leave the downhill shortcut clear');
    if(!leg.begin)continue;
    const a=routePoint(course,leg.begin-.01),b=routePoint(course,leg.begin);
    assert.ok(hypot(a.x-b.x,a.z-b.z)<.05,course.short+' junction')
   }
  }
  if(route!==trails[3])assert.ok([...circuits].some(c=>c.stages.some(s=>roadID(s.a)===4)));
  const back=returning(riders),initialCourse=back.course,leaving=departures(riders);
  assert.equal(leaving.length,2);
  assert.ok(pool.length>=riders.length);
  const stopped=riders.filter(r=>r.rest&&r.speed===0);
  assert.deepEqual(stopped.map(r=>r.site).sort(),['入口土坪','電塔底','竹林坡底','入口土坪','電塔底','竹林坡底'].sort());
  assert.deepEqual(stopped.map(r=>r.pose).sort(),['gloves','gloves','recline','recline','visor','visor']);
  // 暱稱可以重複，車手編號、狀態及對話冷卻則是每車獨立。
  assert.equal(new Set(riders.map(r=>r.i)).size,riders.length);
  assert.equal(new Set(riders.map(r=>r.person)).size,riders.length);
  for(const [i,r] of riders.entries()){
   assert.equal(r.person[0],botNames[i%botNames.length]);
   assert.equal(r.personality.name,r.person[0]);
   assert.ok(r.personality.style);
   for(const event of botEvents){
    const lines=r.personality[event];
    assert.equal(lines.length,2);
    for(const line of lines){
     assert.ok(line.trim().length>0&&line.length<=16);
     botLines.add(line)
    }
   }
  }
  assert.equal(botLines.size,botNames.length*botEvents.length*2);
  assert.equal(new Set(riders.map(r=>r.habit.gesture)).size,14);
  assert.ok(riders.every(r=>r.habit===riders[r.i%14].habit&&r.pace===r.habit.pace));
  for(const r of stopped){
   const q=at({'入口土坪':start+17,'電塔底':tracks[11].pins[18],'竹林坡底':tracks[12].from}[r.site]);
   assert.ok(hypot(q.x-r.x,q.z-r.z)<18&&nearest(r.seatU,r.seatV).dist>1.6);
   const tangent=routePoint(r.course,r.d);
   assert.ok(abs(delta(r.point.heading-tangent.heading))>.19&&r.lean<0&&r.yaw<0,'front wheel turned toward the deployed left stand');
   for(const t of [-.71,.71])assert.ok(nearest(r.x+r.point.fx*t,r.z+r.point.fz*t).dist>=1.55);
   assert.ok(r.feet.length===2&&r.feet.every(f=>abs(f.height)<=.13))
  }
  assert.equal(new Set(riders.map(r=>r.person[1])).size,2);
  for(const stage of route.stages.slice(1)){
   const a=routePoint(route,stage.begin-.01),b=routePoint(route,stage.begin);
   assert.ok(hypot(a.x-b.x,a.z-b.z)<.05,route.title+' junction')
  }
  for(let n=0;n<500;n++){trailTraffic.move(.1);trailTraffic.update()}
  assert.ok(riders.every(r=>Number.isFinite(r.x+r.z+r.speed+r.lean+r.stand)&&r.speed>=0));
  assert.ok(leaving.every(r=>r.d>35)&&back.d<500,route.title+' lot turn');
  assert.ok(back.course!==initialCourse&&back.itinerary.lap===1);
  trailTraffic.clear();assert.ok(!riders.length&&pool.every(o=>!o.root.visible&&!o.owner))
 }
 // 從路面接近並鳴笛，回應動作隨車流計時。按第二次不應重播動作開頭。
 setup(0,launchS);trailTraffic.startRide(false,43);
 for(const r of trailTraffic.riders.filter(r=>r.rest)){
  const q=trailTraffic.routePoint(r.course,r.d);
  Object.assign(p,{x:q.x-q.fx*4,z:q.z-q.fz*4,height:q.y,heading:q.heading});
  const x=r.x,z=r.z;
  // 同一休息點的同伴可能已經一起回應上一聲喇叭，先讓招呼動作播放完。
  if(r.restTime-r.greetAt<=3)for(let j=0;j<400;j++)trailTraffic.move(step);
  trailTraffic.yieldToHorn();const age=r.greetAt;
  for(let i=0;i<70;i++)trailTraffic.move(step);
  trailTraffic.yieldToHorn();
  assert.ok(r.greetAt===age&&r.restTime-age>.5&&r.restTime-age<.6);
  assert.ok(abs(r.look)>.01&&abs(r.look)<1&&r.x===x&&r.z===z&&!r.yielding&&!r.speed)
 }
 trailTraffic.clear();
 // 在同一車速下跨越升檔點，確認斷油、轉速落差和減速退檔。
 setup(0,launchS);trailTraffic.startRide(false,43);
 const other=trailTraffic.riders[2],bike=other.bike;
 other.load=.42;other.speed=bike.road[0]*bike.shiftAt*.71/bike.rev;
 other.rpm=other.speed*bike.rev/bike.road[0];const preShift=other.rpm;
 trailTraffic.motor(other,step);
 assert.ok(other.gear===2&&other.pedal>0&&other.cut>0&&other.rpm<preShift);
 for(let i=0;i<72;i++)trailTraffic.motor(other,step);
 assert.ok(other.gear===2&&!other.cut&&other.throttle>.35);
 other.speed=other.load=0;trailTraffic.motor(other,step);
 assert.equal(other.gear,1);assert.ok(other.pedal<0);
 // 朝北追撞車尾、同向低速與橫向擦撞。貼近時仍完整繪製。
 function impactTest(speed,side=0){
  setup(0,launchS);trailTraffic.startRide(false,43);
  const r=trailTraffic.riders[0];
  Object.assign(p,{x:0,z:0,height:0,v:speed,vz:-speed,heading:0});
  Object.assign(r,{x:side,z:-1.93,speed:0,point:{fx:0,fz:-1}});
  trailTraffic.update();assert.equal(r.rig.opacity,1);
  trailTraffic.contact(step);
  return [p.v,p.kick,p.fall]
 }
 const bump=impactTest(3.6);assert.ok(bump[0]<1&&bump[1]>0&&!bump[2]);
 assert.ok(impactTest(9)[2]);assert.equal(impactTest(6,2)[0],6);
 assert.ok(impactTest(5,.32)[0]>impactTest(5)[0]);
 trailTraffic.clear();
 console.log('Passed traffic movement, junctions, parking loop and cleanup on all routes')
 // 從土坪回程開始追蹤同一輛車，完整跑過迴轉、入位、喝水和併回林道。
 {
  plan=trails[0];setup(0,launchS);trailTraffic.startRide(false,43);
  const t=trailTraffic,parked=t.riders.filter(o=>o.rest),r=returning(t.riders),rig=t.pool[r.i];
  // 指定準備休息的回程車和即將空出的入口車位，避免依賴洗牌前的固定人選。
  r.effort=r.budget;
  parked.find(o=>o.site==='入口土坪').stay=12;
  const bays=new Set(parked.map(o=>o.stop));
  let arrived=false,sipped=false,left=false,wrapped=false,walked=false,looked=false,checked=false,settled=false;
  for(let i=0;i<2000;i++){
   const {x,z,point,d,offBike=0,drink=0}=r;
   t.move(.1);t.update();
   if(r.d>r.course.len&&abs(r.gaze)>.55)looked=true;
   if(i<450){
    assert.ok(hypot(x-r.x,z-r.z)<.43,'parking movement');
    assert.ok(abs(delta(r.point.heading-point.heading))<.2,'parking yaw');
    if(r.d<d)wrapped=true
   }
   if(r.rig)assert.equal(r.rig,rig);
   const taken=t.riders.filter(o=>o.stop).map(o=>o.stop);
   assert.equal(new Set(taken).size,taken.length);
   assert.ok(taken.every(s=>bays.has(s)));
   if(r.rest){
    assert.equal(r.speed,0);assert.ok(r.stay>=60&&r.stay<=120);
    if(!arrived&&r.offBike===0)settled=true;
    arrived=true;
    assert.ok(abs(r.offBike-offBike)<.025&&abs(r.drink-drink)<.17);
    if(r.restAge>r.stay&&r.offBike<.1&&abs(r.gaze)>.75)checked=true;
    if(r.offBike>.1&&r.offBike<.9)walked=true;
    if(r.drink>.95&&r.offBike===1)sipped=true
   }
   if(arrived&&r.arc?.leaving)left=true
  }
  assert.ok(looked&&checked&&settled,'look through turn, settle and check before merging');
  assert.ok(wrapped&&arrived&&walked&&sipped&&left&&r.breaks>=1);
  assert.ok(parked.length===6&&parked.every(o=>o.breaks>=1));
  t.clear();
  console.log('Passed continuous parking turns, exclusive rest bays, hydration and rejoining')
 }
 // 兩條近似平行的彎道在岔路合流。重現兩人都靠右反而車頭互頂的姿態。
 {
  plan=trails[3];setup(0,launchS);p.x=10000;
  const t=trailTraffic;
  t.startRide(false,43);
  const a=t.riders[9],c=t.riders[37];
  t.riders.splice(0,t.riders.length,a,c);
  for(const [r,course,d,side] of [[a,plan,1234.8,.78],[c,trails[0],3089.4,.58]]){
   const q=t.routePoint(course,d);
   Object.assign(r,{course,point:q,d,x:q.x-q.fz*side,z:q.z+q.fx*side,side,speed:0,rest:false,hit:.4})
  }
  for(let j=0;j<60;j++)t.move(.1);
  assert.ok(a.d>1237&&c.d>3093&&a.speed>.5&&c.speed>.5);
  t.clear()
 }
 // 同路、同車距比較跟車與超車。窄路、第三車與保守騎法應保留縱向距離。
 {
  plan=trails[0];check=0;setup(0,launchS);p.x=-2000;
  const traffic=trailTraffic;
  traffic.startRide(false,43);
  const all=traffic.riders.slice();
  traffic.riders.length=0;
  function atD(i,d,speed=3){
   const q=traffic.routePoint(plan,d);
   return {...all[i],course:plan,d,point:q,speed,x:q.x,z:q.z,wait:0,side:0,rig:true,effort:0}
  }
  for(const scene of ['wide','narrow','third','cautious']){
   const d=scene==='narrow'?75:1689,fast=atD(scene==='cautious'?6:10,d,4),slow=atD(5,d+6,2.2);
   traffic.riders.splice(0,traffic.riders.length,fast,slow);
   if(scene==='third')traffic.riders.push(atD(8,d+18));
   let passing=false,margin=Infinity;
   for(let k=0;k<610;k++){
    traffic.move(1/60);
    passing||=!!fast.passing;
    if(abs(fast.d-slow.d)<2.4)margin=min(margin,abs(fast.side-slow.side));
    assert.ok(!fast.hit&&!slow.hit,scene)
   }
   assert.equal(passing,scene==='wide');
   assert.ok(!fast.passing&&margin>1.1&&(passing?fast.d>slow.d+4:fast.d<slow.d-3),scene)
  }
  traffic.riders.length=0;
  const times=[],speeds=[],lines=[];
  for(let i=0;i<14;i++){
   const r=atD(i,1689),curve=atD(i,1370);
   speeds.push(traffic.readLine(r).target);
   for(let k=0;k<28;k++)traffic.advance(curve,1/60);
   lines.push(curve.side);
   traffic.riders.push(r);
   Object.assign(p,{heading:r.point.heading,x:r.x-r.point.fx*7,z:r.z-r.point.fz*7,height:r.point.y});
   assert.equal(traffic.yieldToHorn(),1);
   let reaction=0,glance=0;
   for(let k=1;k<=360;k++){
    traffic.move(1/60);
    if(!reaction&&r.bay)reaction=k/60;
    glance=max(glance,abs(r.gaze))
   }
   assert.ok(abs(reaction-r.habit.delay)<.02&&r.stopped>0&&glance>.3,r.person[0]);
   times.push(reaction);
   traffic.riders.length=0;p.x=-2000
  }
  assert.ok(max(...speeds)>min(...speeds)*1.2&&max(...lines)-min(...lines)>.15);
  assert.ok(max(...times)-min(...times)>.4);
  console.log('Passed 14 riding profiles, horn reactions and four overtaking scenarios');
  traffic.clear()
 }
 // 五人縱隊遇到停在中央的玩家。寬路逐台超越，窄路等出口清空再走。
 {
  plan=trails[0];check=0;setup(0,launchS);
  const t=trailTraffic,crew=t.lineup(plan,43),climate=wx;
  for(const weather of [1,2])for(const d of [75,1696]){
   wx=climateFor(weather,.8);
   const q=t.routePoint(plan,d);
   Object.assign(p,{x:q.x,z:q.z,height:q.y,heading:q.heading});
   for(const [k,i] of [8,3,1,5,9].entries()){
    const m=d-6-k*6,a=t.routePoint(plan,m);
    t.riders.push({...crew[i],course:plan,point:a,d:m,side:0,x:a.x,z:a.z,wait:0,speed:3,effort:0})
   }
   t.update();
   for(let n=0;n<43*60;n++){
    if(n===20*60&&d===75){
     assert.ok(t.riders.every(r=>r.d<d-2.5&&r.speed<.3));
     p.x=-2000
    }
    const x=p.x,z=p.z;
    t.move(1/60);t.contact(1/60);
    assert.ok(p.x===x&&p.z===z&&t.riders.every(r=>!r.hit))
   }
   assert.ok(t.riders.every(r=>r.d>d+3));
   t.clear()
  }
  // 玩家從後方以 5 m/s 追近，沒有按喇叭，前車仍應在寬路收油留出通道。
  for(const weather of [1,2])for(const original of crew.slice(0,14)){
   wx=climateFor(weather,.8);
   const d=1697,q=t.routePoint(plan,d);
   const front={...original,course:plan,d,point:q,side:0,x:q.x,z:q.z,wait:0,speed:2,effort:0};
   t.riders.push(front);t.update();
   let passed=false;
   for(let n=0;n<960;n++){
    const m=d-9+5*n*step,now=t.routePoint(plan,m);
    Object.assign(p,{x:now.x,z:now.z,v:5,height:now.y,heading:now.heading});
    t.move(step);t.contact(step);
    assert.ok(p.x===now.x&&p.z===now.z&&hypot(p.x-front.x,p.z-front.z)>1.1);
    if(m>front.d+3.5){passed=true;break}
   }
   assert.ok(passed,front.person[0]);t.clear()
  }
  wx=climate;
  console.log('Passed five-bike queues and 14 rear approaches on wet trails')
 }
 // 雨中沿主線與玩家並排超車，支線恰好斜向匯入。改變進入路口的先後差一公尺。
 {
  plan=trails.find(route=>route.free);setup(0,launchS);
  const t=trailTraffic,climate=wx;wx=climateFor(1,.8);
  const crew=t.lineup(plan,43);
  for(const shift of [-1,0,1]){
   for(const [i,d,speed,side] of [[2,873.15,4.71,-1.3],[44,3437.96+shift,2.18,-.23]]){
    const r=crew[i],q=t.routePoint(trails[0],d);
    t.riders.push({...r,course:trails[0],d,point:q,side,rest:false,x:q.x-q.fz*side,z:q.z+q.fx*side,
     wait:0,speed,stop:null,effort:0,playerSide:i===2?-1:0})
   }
   const [passing,merging]=t.riders;
   for(let n=0;n<1200;n++){
    const q=t.routePoint(trails[0],871+3.8*n*step);
    Object.assign(p,{x:q.x,z:q.z,height:q.y,heading:q.heading,v:3.8});
    t.move(step);
    assert.ok(!passing.hit&&!merging.hit&&hypot(passing.x-merging.x,passing.z-merging.z)>2)
   }
   assert.ok(passing.d>905&&merging.d>3450);
   t.clear()
  }
  wx=climate;
  console.log('Passed angled junction while overtaking the player in rain')
 }
 // 喇叭停讓後，另一環線從萊爾富右線超過。兩車的環線里程相差十多公尺。
 {
  plan=trails[0];setup(0,launchS);p.x=-2000;
  const t=trailTraffic,crew=t.lineup(plan,43);
  const atDrop=(i,x,side,speed)=>{
   const r=crew[i],course=i===0?trails[0]:crew.find(a=>a.course.short==='竹林東溪').course;
   const leg=course.stages.find(s=>s.a===tracks[9].from);
   const d=leg.begin+x,q=t.routePoint(course,d);
   return {...r,course,d,point:q,side,x:q.x-q.fz*side,z:q.z+q.fx*side,wait:0,speed,effort:0}
  };
  const bay=atDrop(0,17,-1.05,0),next=atDrop(3,15.5,.25,1.7);
  assert.ok(abs(bay.d-next.d)>10);
  Object.assign(bay,{yielding:9,stopped:8,requestHeading:0});
  t.riders.push(bay,next);
  for(let n=0;n<480;n++){
   t.move(1/60);
   if(n<45)assert.ok(bay.stopped&&bay.speed===0);
   assert.ok(!next.hit&&!bay.hit)
  }
  assert.ok(!bay.yielding&&bay.speed>.5&&next.point.s>bay.point.s+2);
  t.clear()
 }
 // 萊爾富迴頭彎前等玩家重新起步，避免從瞬間空出的內側超越。
 {
  const t=trailTraffic,climate=wx;
  plan=trails[0];setup(0,launchS);t.clear();wx=climateFor(1,.8);
  const leg=plan.stages.find(s=>s.a<=pin.base&&s.b>=pin.base&&roadID(s.a)===0);
  const bend=leg.begin+pin.base-leg.a,d=bend-13,q=t.routePoint(plan,d);
  const r={...t.lineup(plan,43)[8],course:plan,d,point:q,x:q.x,z:q.z,speed:3.3,side:0,wait:0,effort:0};
  t.riders.push(r);
  for(let n=0;n<930;n++){
   const a=t.routePoint(plan,bend-7+max(0,n-240)*1.45/60);
   Object.assign(p,{x:a.x,z:a.z,s:a.s,height:a.y,heading:a.heading,v:n>240?1.45:0});
   t.move(1/60);
   assert.ok(!r.hit&&hypot(r.x-p.x,r.z-p.z)>1.75);
   if(r.d<bend+3)assert.ok(!r.playerSide)
  }
  assert.ok(r.d>bend+3);
  // 已並排才發現剩餘直線不足，不能在玩家身旁直接回到車轍。
  const slow=t.routePoint(plan,bend-14);
  Object.assign(r,{point:slow,d:bend-14,x:slow.x+1.5*slow.fz,z:slow.z-1.5*slow.fx,
   speed:2.5,side:-1.5,playerSide:-1,lateralSpeed:0});
  for(let n=0;n<360;n++){
   const a=t.routePoint(plan,bend-13.5+n*2/60);
   Object.assign(p,{x:a.x,z:a.z,s:a.s,height:a.y,heading:a.heading,v:2});
   t.move(1/60);
   assert.ok(hypot(r.x-p.x,r.z-p.z)>1.25)
  }
  assert.ok(!r.playerSide&&r.d<bend-4);
  t.clear();wx=climate
 }
 // 重播同一批選線機會，只推進停車場出口決策，和下方的連續物理測試分開計數。
 {
  const t=trailTraffic,climate=wx;
  plan=trails[4];setup(0,launchS);p.x=10000;t.clear();
  const samples=[];
  for(const weather of [0,1,2,3]){
   wx=climateFor(weather,weather===1?.8:0);
   const group=t.lineup(plan,43),options=group[0].itinerary.options;
   const rows=group.slice(0,14).map(r=>({name:r.person[0],seen:new Set(),changes:0,choices:{},next:new Map()}));
   const counts=options.map(()=>0);
   for(let lap=0;lap<80;lap++)for(let i=0;i<14;i++){
    const r=group[i],row=rows[i],prev=r.course,last=r.itinerary.previous;
    r.d=prev.len+100;r.point=t.routePoint(prev,r.d);
    t.advance(r,0);
    assert.notEqual(r.course,prev);
    assert.equal(r.itinerary.lap,lap+1);
    assert.equal(r.itinerary.previous,prev);
    const k=options.findIndex(o=>o.course===r.course);
    row.seen.add(k);counts[k]++;row.choices[k]=(row.choices[k]||0)+1;
    if(r.course!==last)row.changes++;
    if(!row.next.has(prev))row.next.set(prev,new Set());
    row.next.get(prev).add(k)
   }
   for(const row of rows){
    assert.ok(row.seen.size>=4&&row.changes>50,row.name+' variety');
    assert.ok([...row.next.values()].some(set=>set.size>=3),row.name+' fixed cycle')
   }
   for(const o of options)assert.equal(o.load,group.filter(r=>r.course===o.course).length);
   samples.push(counts);
   console.log('Route choices',wx.name,counts.join('/'),rows.map(r=>r.seen.size).join(''));
   if(!weather){
    // 晴天同場重播，偏好爬坡的車手與保守車手在技術線的分布應不同。
    assert.ok(rows[8].choices[0]>rows[5].choices[0]);
    assert.ok(rows[9].choices[3]>rows[3].choices[3]);
    assert.ok(rows[2].choices[1]>rows[1].choices[1])
   }
  }
  for(const row of samples.slice(1)){
   assert.ok(row[2]>samples[0][2]&&row[3]<samples[0][3],'weather preference')
  }
  wx=climate
 }
 // 竹林坡底至谷底的雙向測試。用不同環線的里程在寬線兩端放車，確認雙方會車後各自通過。
 {
  const t=trailTraffic,climate=wx;
  plan=trails[4];setup(0,launchS);p.x=10000;
  for(const weather of [0,1,2,3]){
   wx=climateFor(weather,.8);t.clear();
   const crew=t.lineup(plan,43),mid=(marks[54]+pin.low)/2;
   for(const [name,dir] of [['電塔東溪',1],['竹林回西稜',-1]]){
    const r=crew.find(o=>!o.rest&&o.course.short===name);
    const leg=r.course.stages.find(l=>l.dir===dir&&min(l.a,l.b)<mid&&max(l.a,l.b)>mid);
    const d=leg.begin+abs(mid-leg.a)-14,q=t.routePoint(r.course,d);
    t.riders.push({...r,d,point:q,x:q.x,z:q.z,side:0,effort:0,speed:3.4,wait:0})
   }
   const [a,b]=t.riders;let nearestGap=Infinity;
   for(let i=0;i<1000;i++){
    t.move(1/60);
    nearestGap=min(nearestGap,hypot(a.x-b.x,a.z-b.z));
    assert.ok(!a.hit&&!b.hit)
   }
   assert.ok(a.point.s>mid&&b.point.s<mid&&nearestGap>1.05);
   console.log('Meeting',wx.name,nearestGap.toFixed(2));
  }
  t.clear();wx=climate
 }
 // 固定遠車更新間隔，重現停車場出入口交叉，以及竹林坡與支線對向會車。
 {
  plan=trails.find(route=>route.free);check=0;setup(0,launchS);p.x=-2000;
  const traffic=trailTraffic,active=new Set(),overtaking=new Map();
  traffic.startRide(false,43);
  const waiting=new Uint16Array(traffic.riders.length),leaders=new Set();
  let passes=0,longestWait=0;
  for(let i=0;i<12000;i++){
   traffic.move(1/12);
   for(const r of traffic.riders){
    assert.ok(Number.isFinite(r.speed+r.side+r.d+r.gaze+r.stand));
    if(r.hit)throw Error('Traffic contact at '+i+'/12 s, rider '+r.i+', distance '+r.d);
    waiting[r.i]=r.speed<.3&&!r.rest&&!r.arc&&!r.hold?waiting[r.i]+1:0;
    longestWait=max(longestWait,waiting[r.i]/12);
    if(r.speed>1.5)active.add(r.i);
    if(r.passing)overtaking.set(r,r.passing);
    else if(overtaking.has(r)){
     if(r.d>overtaking.get(r).d+r.passOffset+3.5){passes++;leaders.add(r.person[0])}
     overtaking.delete(r)
    }
   }
  }
  assert.equal(active.size,46);assert.ok(passes>=10&&leaders.size>=4);
  assert.ok(longestWait<15,'Queue stalled for '+longestWait+' seconds');
  console.log('Free ride, 1000 simulated seconds:',active.size,'active riders,',passes,'clean passes, max wait',longestWait);
  traffic.clear()
 }
 // 鳴笛後前車停讓，遠車保持行進。超過並留出距離後起步。
 plan=trails[0];check=0;setup(0,launchS);trailTraffic.startRide(false,43);
 const t=trailTraffic,lead=departures(t.riders)[0];
 {
  const [rear,front]=t.lineup(plan,43);
  for(const [r,d,speed] of [[rear,75,7],[front,76.95,1]]){
   const point=t.routePoint(plan,d);
   Object.assign(r,{d,side:0,x:point.x,z:point.z,point,speed})
  }
  const gap=hypot(front.x-rear.x,front.z-rear.z);
  t.separate(rear,front);
  assert.ok(rear.speed<7&&front.speed>1&&rear.hit&&front.hit&&rear.brake&&front.brake);
  assert.ok(hypot(front.x-rear.x,front.z-rear.z)>gap);
  const parked=t.riders.find(r=>r.rest);
  const {x,z}=parked;
  Object.assign(rear,{x:x+.4,z,point:parked.point,d:parked.d,side:parked.side});
  t.separate(parked,rear);assert.ok(parked.x===x&&parked.z===z&&parked.speed===0);
  console.log('Passed rider pair separation, momentum transfer and stationary parking')
 }
 for(let n=0;n<50;n++)t.move(.05);
 assert.ok(lead.speed>.2&&t.yieldToHorn()>0&&lead.yielding&&!t.riders[6].yielding);
 const bubble={offsetWidth:180,offsetHeight:32,classList:{toggle(k,v){bubble.dock=v}},style:{setProperty(){}}};
 const innerWidth=1280,innerHeight=720;
 const speaker=t.speech.r.rig;
 speaker.head=new T.Group();speaker.head.position.z=-4;
 function $(id){assert.equal(id,'riderTalk');return bubble}
 function hudText(){}
 for(let n=0;n<90;n++){
  t.move(.05);t.talkHUD();
  if(n===1||n===46)assert.ok(!bubble.hidden&&bubble.style.opacity>0&&bubble.style.opacity<1);
  if(n===16){
   assert.equal(bubble.style.opacity,1);
   const first=bubble.style.transform;
   speaker.head.position.x=1;t.talkHUD();assert.notEqual(bubble.style.transform,first);
   speaker.head.position.z=4;t.talkHUD();assert.ok(bubble.hidden);
   speaker.head.position.z=-4
  }
  if(n===53)assert.ok(bubble.hidden)
 }
 assert.ok(t.speech?.horn&&t.speech.r.personality.horn.includes(t.speech.text));
 assert.ok(t.speech.until-t.speech.start>=1.5&&t.speech.until-t.speech.start<=3);
 assert.ok(lead.brake&&lead.speed<.08&&abs(lead.side)>.7&&lead.foot<-.8&&abs(lead.rpm-lead.bike.idle)<15);
 p.x=lead.x+lead.point.fx*8;p.z=lead.z+lead.point.fz*8;
 for(let n=0;n<44;n++)t.move(.05);
 assert.ok(!lead.yielding&&lead.speed>.5);
 t.clear();
 setup(0,launchS);t.startRide(false,43);
 const greeting=departures(t.riders)[0];p.heading=greeting.point.heading;p.v=4;
 for(const d of [-2,1]){
  p.x=greeting.x+greeting.point.fx*d;p.z=greeting.z+greeting.point.fz*d;
  t.move(.025)
 }
 assert.ok(t.speech?.r===greeting&&greeting.personality.pass.includes(t.speech.text));
 const pass=t.speech;
 p.height=greeting.point.y;p.x=greeting.x-2*greeting.point.fx;p.z=greeting.z-2*greeting.point.fz;
 assert.ok(t.yieldToHorn()>0&&greeting.yielding&&t.speech===pass,'horn yields without replacing a greeting');
 t.clear();
 setup(0,launchS);t.startRide(false,43);
 const parked=t.riders.find(r=>r.rest);
 t.riders.splice(0,t.riders.length,parked);
 p.x=parked.x-3;p.z=parked.z;p.heading=PI/2;p.height=parked.point.y;
 t.yieldToHorn();
 assert.ok(t.speech?.r===parked&&parked.personality.rest.includes(t.speech.text));
 t.clear();
 setup(0,launchS);t.startRide(false,43);
 const helperBot=t.riders[0];t.riders.splice(1);
 function justBehind(r){
  p.x=r.x-4*r.point.fx;p.z=r.z-4*r.point.fz;p.heading=r.point.heading;p.height=r.point.y
 }
 justBehind(helperBot);p.fall=1;t.move(.05);assert.ok(!t.speech);
 p.fall=0;p.recovery={};t.move(.05);t.yieldToHorn();assert.ok(!t.speech);
 p.recovery=null;t.move(.05);
 assert.ok(t.speech?.r===helperBot&&helperBot.personality.cheer.includes(t.speech.text));
 t.clear();
 setup(0,launchS);t.startRide(false,43);
 const target=t.riders[0],sameName=t.riders[botNames.length];t.riders.splice(1);
 assert.equal(target.person[0],sameName.person[0]);
 justBehind(target);t.yieldToHorn();
 const reply=t.speech;
 assert.ok(reply?.horn&&reply.r===target&&target.personality.horn.includes(reply.text));
 for(let j=1;j<240;j++){
  t.move(.05);justBehind(target);t.yieldToHorn();
  assert.equal(t.speech,reply,'no repeated speech within 12 seconds')
 }
 assert.equal(sameName.chatAt,undefined);
 t.move(.1);justBehind(target);t.yieldToHorn();
 assert.ok(t.speech?.horn&&t.speech.r===target&&t.speech.text!==reply.text);
 t.clear();t.startRide(true);assert.ok(!t.riders.length&&!t.speech);
 assert.equal(t.lineup({lesson:true}).length,0);
 console.log('Passed',botNames.length,'bot profiles,',botLines.size,'lines, rest, recovery, horn spam and human-only mode');
 t.clear();
 // 等候起步或在路肩不催促。後車確實被擋住後才開口，玩家讓開就撤掉提示。
 setup(0,launchS);t.startRide(false,43);
 const rider=t.riders[0],q=t.routePoint(plan,75);t.riders.splice(1);
 Object.assign(rider,{point:q,x:q.x,z:q.z,d:75,speed:0,wait:0,side:0});
 p.heading=q.heading;
 const queue=(n,offset=0)=>{
  for(let j=0;j<n;j++){
   p.x=rider.x+3*q.fx-offset*q.fz;p.z=rider.z+3*q.fz+offset*q.fx;
   t.move(.05)
  }
 };
 started=false;queue(66);assert.ok(!t.speech);
 started=true;queue(44);assert.ok(!t.speech);
 queue(20);assert.ok(t.speech?.request&&rider.personality.request.includes(t.speech.text));
 t.update();rider.rig.head=new T.Group();rider.rig.head.position.z=4;
 t.talkHUD();assert.ok(bubble.dock&&!bubble.hidden&&bubble.style.opacity>0);
 queue(1,2);assert.ok(!t.speech);
 queue(80);assert.ok(!t.speech,'queue cooldown');
 publicRoom.active=true;queue(60);assert.equal(rider.blockedTime,0);publicRoom.active=false;
 console.log('Passed delayed road requests, off-screen speech, cooldown and online exclusion');
 t.clear();
 // 逐一觸發兩個版本。上一句設為另一句，驗證防重複和實際事件分派，不限制角色用字。
 {
  const cast=t.lineup(plan,43).slice(0,botNames.length),heard=new Set();
  for(const bot of cast)for(const event of botEvents)for(const variant of [0,1]){
   setup(0,q.s);
   const lines=bot.personality[event];
   const actor={...bot,course:plan,point:q,x:q.x,z:q.z,d:75,speed:0,wait:0,side:0,lastLine:lines[1-variant]};
   t.riders.push(actor);
   justBehind(actor);
   if(event==='horn'||event==='rest'){
    actor.rest=event==='rest';
    t.yieldToHorn()
   }else if(event==='pass'){
    p.v=4;actor.ahead=5;t.move(.025)
   }else if(event==='request'){
    p.x=q.x+3*q.fx;p.z=q.z+3*q.fz;
    for(let i=0;i<65;i++)t.move(.05)
   }else{
    p.recovery={};t.move(.05);p.recovery=null;t.move(.05)
   }
   assert.equal(t.speech?.text,lines[variant],bot.person[0]+' '+event+' '+variant);
   assert.equal(t.speech.r,actor);
   heard.add(t.speech.text);t.clear()
  }
  assert.deepEqual(heard,botLines);
  console.log('Triggered all',heard.size,'distinct bot lines in their intended encounters')
 }
 // 路肩停讓要有過渡，並且在窄徑與彎道都能讓自駕通過，無須等 7.5 秒逾時。
 for(const distance of [0,85,147,410,600,1340,2320,4250]){
  check=plan.targets.filter(q=>q.metres<distance).length;
  const node=plan.nodes.find(q=>q.metres>=distance);
  setup(0,node.s);p.heading=node.heading;t.startRide(false,43);togglePilot();
  const other=t.riders[0],q=t.routePoint(plan,distance+6);
  t.riders.splice(1);t.update();
  Object.assign(other,{d:distance+6,side:0,x:q.x,z:q.z,point:q,speed:2,wait:0});
  p.height=q.y; // 本測試的地形接觸為平面，請求時對齊實際路線高程。
  assert.equal(t.yieldToHorn(),1);
  let stopped=false,passed=false,closest=100,maxStep=0;
  for(let i=0;i<1000;i++){
   const x=other.x,z=other.z;
   simulate(step);if(!(i%4))t.update();
   assert.ok(p.pilot&&!p.fall&&record.assisted);
   if(i<29)assert.equal(other.side,0);
   maxStep=max(maxStep,hypot(other.x-x,other.z-z));
   closest=min(closest,hypot(p.x-other.x,p.z-other.z));
   if(other.stopped)stopped=true;
   if(p.pilot.d>other.d+2){passed=!!other.yielding;break}
  }
  assert.ok(stopped&&passed&&maxStep<.075&&closest>1.03,[distance,closest,maxStep,passed,stopped].join());
  t.clear()
 }
 // 兩車已經停住，讓路車來自另一條共用路線。兩側都必須能起步繞過。
 for(const side of [-.8,.8]){
  check=0;setup(0,launchS);p.heading=launchPoint().heading;t.startRide(false,43);togglePilot();
  t.riders.splice(1);t.update();
  const other=t.riders[0],course=trails[1],d=p.pilot.d+2.55,q=t.routePoint(course,d);
  Object.assign(other,{course,d,point:q,x:q.x-q.fz*side,z:q.z+q.fx*side,side,speed:0,wait:0});
  p.height=q.y;
  assert.equal(t.yieldToHorn(),1);
  other.stopped=.1;other.bay=side;
  for(let n=0;n*step<6&&p.pilot.d<d+2;n++){
   const x=p.x,z=p.z;
   simulate(step);
   assert.ok(p.pilot&&!p.fall&&hypot(p.x-x,p.z-z)<.06);
   assert.ok(hypot(other.x-p.x,other.z-p.z)>1.03)
  }
  assert.ok(p.pilot.d>=d+2&&other.yielding,'pass stopped vehicle on shared road at '+side);
  t.clear()
 }
 check=0;
 // 飛行時不改變路線里程，模型要跟著鏡頭出現在遠方信標的位置。
 setup(0,launchS);t.startRide(false,43);
 const saved=t.riders.map(r=>r.d);
 for(const rider of t.riders){
  t.update({x:rider.x,y:rider.point.y+3,z:rider.z},t.riders);
  assert.ok(rider.rig?.root.visible&&rider.rig.opacity===1)
 }
 t.update();assert.deepEqual(t.riders.map(r=>r.d),saved);
 assert.ok(departures(t.riders)[0].rig?.root.visible&&t.riders.some(r=>r.range>100**2&&!r.rig));
 t.clear();
 console.log('Passed horn yield, autopilot pass, flight beacon allocation and return');
 // 出發車道穿越迴轉弧兩次，再與回程車匯流。包含已經貼輪才啟用自駕的情形。
 {
  const climate=wx,phone=touchRide;
  for(const weather of [0,1,2])for(const [d,k,boxed] of [[14,16],[16,16],[22,24],[26,28],[28,-2],[28,0],[30,0],[16,16,'one'],[16,16,'queue'],[16,16,'fixed'],[22,25,'fixed'],[23,26,'fixed'],[16,16,'trapped']]){
   check=0;setup(0,launchS);wx=climateFor(weather,.8);touchRide=weather===1;
   const q=t.routePoint(plan,d),crew=t.lineup(plan,43);
   Object.assign(p,{x:q.x,z:q.z,heading:q.heading,v:2.1,vx:q.fx*2.1,vz:q.fz*2.1});
   p.nav=closestRoute(p.x,p.z);
   function place(i,metres,speed,wait){
    const a=t.routePoint(plan,metres);
    t.riders.push(Object.assign(crew[i],{course:plan,d:metres,x:a.x,z:a.z,point:a,side:0,speed,wait,places:[],itinerary:null}))
   }
   place(3,plan.len+k,2.1,0);
   if(boxed){
    place(1,d-2.4,0,100);
    if(boxed==='queue'){place(2,d-4.8,0,100);place(4,d-7.2,0,100)}
    if(boxed==='fixed'||boxed==='trapped')t.riders[1].hold=100;
    if(boxed==='trapped')t.riders[0].hold=100
   }
   togglePilot();
   const start=p.pilot.d;
   let hits=0,longest=0,idle=0,frontBack=false,moved=0,side=0;
   for(let n=0;n<1800&&p.pilot;n++){
    const delay=p.contactDelay;
    simulate(step);
    if(p.contactDelay>delay)hits++;
    assert.ok(!p.fall&&Number.isFinite(p.x+p.z+p.v));
    if(boxed){
     const [front,rear]=t.riders;
     moved=max(moved,d-2.4-rear.d);frontBack||=front.reverse>0;side=max(side,abs(front.side));
     if(boxed==='fixed'||boxed==='trapped')assert.equal(p.walk.speed,0,'rear occupied');
     if(boxed==='queue')assert.ok(!p.pilot||p.pilot.d>rear.d+1.9,'rear must stay behind after yielding');
     for(let j=2;j<t.riders.length;j++)assert.ok(t.riders[j-1].d-t.riders[j].d>2,'queue collision')
    }
    idle=p.v<.1&&!p.walk.speed?idle+step:0;longest=max(longest,idle)
   }
   const which=[weather,d,k,boxed].join('/');
   assert.ok(hits<=3,'repeated impact '+which);
   if(boxed==='one'||boxed==='queue')assert.ok(moved>.5,'queue should make space');
   if(boxed==='fixed')assert.ok(k===16?frontBack:side>.05,'crossing rider must yield '+which);
   if(boxed==='trapped'){
    assert.ok(!p.pilot&&record.assisted&&longest>=3,which);
    assert.match(lastHint,/已交還操控.*後退.*救援/)
   }else{
    assert.ok(p.pilot&&p.pilot.d>start+8&&longest<(boxed?7.5:3)&&t.riders[0].speed>.1,'parking clearance '+which)
   }
   t.clear()
  }
  for(const side of [-.72,.72]){
   check=0;setup(0,launchS);
   const d=26,q=t.routePoint(plan,d),other=t.lineup(plan,43)[3];
   Object.assign(p,{x:q.x-q.fz*side,z:q.z+q.fx*side,heading:q.heading});
   p.pilot=t.driverAt(plan,d);
   t.riders.push(Object.assign(other,{course:plan,d,point:q,x:q.x+q.fz*side,z:q.z-q.fx*side,side:-side,speed:0,wait:0,places:[],itinerary:null}));
   t.advance(other,step);
   assert.ok(other.backing,'same distance yields to pilot');
   for(let n=0;n<1440;n++)simulate(step);
   assert.ok(p.pilot&&p.pilot.d>other.d&&other.d>d+8);
   t.clear()
  }
  touchRide=phone;wx=climate;check=0;
  console.log('Passed parking crossings, backing queues, fixed rear, merge clearance and trapped handoff')
 }
 // 用與第一人稱相同的 60 Hz 視線跟隨，檢查跨小線段時車身相對視線的角度突變。
 for(const distance of [0,75,410,1360,2280,4250]){
  const q=t.routePoint(plan,distance);
  setup(0,q.s);p.heading=q.heading;p.pilot=t.driverAt(plan,distance);
  let sight=p.heading,prior=0,velocity=0,peak=0;
  for(let i=0;i<2400;i++){
   pilotStep(step);
   if(i%2)continue;
   sight+=delta(p.heading-sight)*(1-exp(-27/60));
   const relative=delta(p.heading-sight),v=relative-prior;
   if(i>60)peak=max(peak,abs(v-velocity));
   prior=relative;velocity=v
  }
  assert.ok(peak<.003&&p.pilot.d>distance+35,'cockpit stability at '+distance+' m, peak '+peak)
 }
 console.log('Passed six cockpit turn and steering stability sections');
 // 預讀正負坡、短木、石緣與出彎。傳動事件由腳踏板與聲浪共用。
 function clearRoad(){return true}
 buildTimber();
 const actor=t.lineup(plan,43)[0];actor.speed=3;actor.wait=0;
 let climb=0,down=0,turning=0,over=0;
 for(let i=0;i<plan.len;i+=.6){
  actor.d=i;actor.point=t.routePoint(plan,i);
  const line=t.readLine(actor);
  if(!climb&&line.slope>.2||!down&&line.slope<-.2||!turning&&abs(line.turn)>.58||!over&&line.obstacle>.55){
   actor.speed=2.45;actor.foot=actor.weight=actor.pedal=0;
   t.advance(actor,.1);
   if(line.slope>.2&&actor.weight>.1)climb++;
   if(line.slope<-.2&&actor.weight<-.1)down++;
   if(abs(line.turn)>.58&&abs(actor.foot)>.09)turning++;
   if(line.obstacle>.55&&actor.stand>.1)over++
  }
  if(climb&&down&&turning&&over)break
 }
 assert.ok(climb&&down&&turning&&over,[climb,down,turning,over].join());
 // 比較同一路線、同一視距與路況，只切換是否套用自駕配速。
 let baseTime=0,rideTime=0,raised=0;
 const probe={...actor,rig:true,pace:1,speed:3,side:0};
 for(let d=0;d<plan.len;d+=2){
  probe.d=d;probe.point=t.routePoint(plan,d);probe.pilot=false;
  const normal=t.readLine(probe);
  probe.pilot=true;
  const assisted=t.readLine(probe).target;
  assert.ok(assisted>=normal.target&&assisted<=normal.target*1.161);
  if(normal.apron||normal.obstacle===1||puddle(probe.point.s,0))assert.equal(assisted,normal.target);
  if(assisted>normal.target){
   raised++;
   const slow=t.readLine({...probe,pilot:false,pace:.78}).target;
   assert.ok(slow>normal.target*.78&&slow<normal.target*.87);
   assert.equal(t.readLine({...probe,pilot:false,pace:1.05}).open,0)
  }
  baseTime+=2/normal.target;rideTime+=2/assisted
 }
 assert.ok(raised>0&&rideTime<baseTime);
 console.log('Autopilot target pace gain',((baseTime/rideTime-1)*100).toFixed(1)+'%');
 // 用實際路線高程找一段持續陡坡。低速重起步、雨泥限油、帶速與讓車分開驗證。
 {
  const original=wx;
  wx=climateFor(0,0);
  const hill=plan.nodes.find(({metres:d})=>{
   if(d<70||d>plan.len-30)return false;
   const q=t.routePoint(plan,d),a=t.routePoint(plan,d+2),c=t.routePoint(plan,d+5);
   return a.y-q.y>.48&&c.y-a.y>.63&&abs(delta(c.heading-q.heading))<.23&&!puddle(q.s,0)
  });
  assert.ok(hill,'need a sustained climb');
  const entry=t.routePoint(plan,hill.metres);
  let dry=1,wet=0;
  for(const i of bikes.keys()){
   for(const sky of [0,1,2]){
    wx=climateFor(sky,.85);
    setup(i,entry.s);p.gear=2;p.heading=entry.heading;p.v=.65;
    const r=p.pilot=t.driverAt(plan,hill.metres);
    for(let j=0;j<70;j++)pilotStep(step);
    assert.ok(r.climbing&&r.gear===1&&p.gear===1&&p.bal<-.1&&p.v>.8,b.code+' uphill');
    if(sky)wet=max(wet,r.throttle);else dry=min(dry,r.throttle);
    r.hold=1;
    for(let j=0;j<34;j++)t.advance(r,step);
    assert.ok(r.throttle<.04&&r.brake,'uphill yield')
   }
   wx=climateFor(0,0);
   setup(i,entry.s);p.gear=2;p.v=b.road[0]*.93;
   const fast=t.driverAt(plan,hill.metres);t.advance(fast,step);
   assert.ok(fast.gear>=2,b.code+' downshift guard')
  }
  wx=original;
  console.log('Climb at',hill.metres,'m, minimum dry throttle',dry,'maximum rain/mud',wet);
  assert.ok(dry>.7&&wet<dry-.05)
 }
 // 自駕先等待電發或腳發接火，再離開起點。途中入檔熄火則拉離合器熱車重啟。
 for(let i=0;i<bikes.length;i++){
  for(const cold of [true,false]){
   setup(i,launchS);resetState(launchS,cold);
   if(!cold){p.neutral=false;p.stalled=true;p.rpm=0}
   const x=p.x,z=p.z;
   togglePilot();
   assert.ok(p.pilot&&p.cranking>0&&p.clutch===1&&record.assisted,b.code);
   assert.equal(p.startEvent,cold?'cold':'warm');
   const ticks=Math.floor(p.cranking/step)-1;
   for(let j=0;j<ticks;j++)simulate(step);
   assert.ok(p.cranking>0&&p.v===0&&p.x===x&&p.z===z&&p.neutral===cold,b.code);
   for(let j=0;j<120;j++)simulate(step);
   assert.ok(p.pilot&&!p.stalled&&!p.cranking&&!p.neutral&&p.v>0&&p.rpm>0,b.code);
   togglePilot()
  }
 }
 console.log('Autopilot cold and warm ignition passed on',bikes.length,'bikes');
 // 接手或救援後仍保留本趟的自駕標記。
 setup(1,launchS);t.startRide(false,43);togglePilot();
 for(let i=0;i<480;i++)simulate(step);
 assert.ok(p.pilot&&p.v>1&&p.pilot.d>5&&record.assisted);
 function rescuePilot(kind){
  const previous=p.pilot,gate=check,total=rescues,progress=previous.d;
  if(kind){
   tipOver('倒車',1,kind,.52);
   for(let i=0;i<480&&p.fall;i++)simulate(step);
   assert.equal(previous.d,progress);
   assert.ok(p.recovery&&p.recovery.from.crash.kind===kind)
  }else{rescue();rescue()}
  assert.ok(p.recovery&&p.pilot&&p.pilot!==previous&&record.assisted);
  assert.ok(p.pilot.course===previous.course&&p.pilot.d<=previous.d&&p.pilot.speed===0);
  const landing=p.pilot.d;
  for(let i=0;i<839;i++)simulate(step);
  assert.ok(p.recovery&&p.pilot.d===landing&&p.neutral&&rescues===total+1);
  simulate(step);
  assert.ok(!p.recovery&&!p.neutral&&p.gear===1&&p.v===0&&check===gate);
  for(let i=0;i<240;i++)simulate(step);
  assert.ok(p.pilot.d>landing+1&&p.v>1&&record.assisted)
 }
 rescuePilot();rescuePilot('impact');rescuePilot('rear');
 togglePilot();assert.ok(!p.pilot);resetState(launchS);
 assert.deepEqual(trails.filter(t=>!t.free).map(t=>t.targets.length),[34,19,17,13]);
 check=0;forestGrid.clear();trailTraffic.clear();
 function slide(kind,v,grip){
  setup(0,launchS);started=true;
  Object.assign(p,{v,vx:v*sin(p.heading),vz:-v*cos(p.heading),lean:.35});
  const x=p.x,z=p.z,heading=p.heading;
  tipOver('test',1,kind,grip);
  let peak=0,n=0;
  for(;n<480&&p.fall;n++){rideStep(step);peak=max(peak,p.lean)}
  assert.ok(peak>1.27&&n>90&&p.recovery);
  return {distance:hypot(p.x-x,p.z-z),yaw:delta(p.heading-heading)}
 }
 // 同一個傾角、車速與地面下，應有不同的前輪收折、後輪反打與伸腳支撐。
 function phase(kind,side){
  setup(0,launchS);
  p.lean=side*.32;p.v=4;p.vz=4;
  tipOver('test',side,kind,.56);
  for(let j=0;j<27;j++)crashStep(step);
  return {pose:fallPose(p,p.lean),roll:p.lean,turn:p.forkTurn}
 }
 for(const side of [-1,1]){
  const a=phase('front',side),b=phase('rear',side),c=phase('tip',side);
  assert.ok(side*a.turn>.4&&side*b.turn<-.2&&side*a.roll>side*b.roll&&side*b.roll>side*c.roll);
  assert.ok(a.pose.dive>b.pose.dive&&side*b.pose.twist>.22&&c.pose.plant>.9);
  assert.ok(c.pose.dip>b.pose.dip&&side*b.pose.yaw<0)
 }
 const slowDrop=slide('tip',1,.84),frontDrop=slide('front',9,.82),rearDrop=slide('rear',9,.28);
 console.log('Fall travel and yaw',slowDrop,frontDrop,rearDrop);
 assert.ok(slowDrop.distance<.5&&frontDrop.distance>4&&rearDrop.distance>frontDrop.distance);
 assert.ok(frontDrop.yaw<0&&rearDrop.yaw>0);
 const count=rescues;
 rescue();assert.equal(rescues,count);
 for(let i=0;i<839;i++){
  keys.ArrowUp=true;rideStep(step);
  assert.ok(p.recovery&&!p.v&&check===0);
  if(i===430)assert.ok(p.height>p.support+.8&&p.air)
 }
 rideStep(step);assert.ok(!p.recovery&&!p.air&&!p.neutral&&p.gear===1&&p.stalled&&p.height===p.support&&!keys.ArrowUp);
 setup(0,launchS);started=false;record.assisted=true;rescue();
 assert.ok(started&&record.assisted&&p.recovery&&rescues===count+1);
 for(let i=0;i<840;i++)simulate(step);
 assert.ok(!p.neutral&&p.gear===1&&p.stalled&&!p.recovery&&!p.pilot&&record.assisted);
 // 逐車測試所有檔位。吊運中不偷換檔，落地直接拉離合熱車發動。
 let cases=0;
 for(let i=0;i<bikes.length;i++){
  for(let gear=0;gear<=bikes[i].count;gear++){
   setup(i,launchS);clearKeys();
   p.gear=max(1,gear);p.neutral=gear===0;
   tipOver('倒車',1,'tip');
   for(let j=0;j<480&&p.fall;j++)rideStep(step);
   assert.ok(p.recovery&&p.stalled&&!p.ignitionPending&&p.rpm===0);
   assert.equal(p.neutral?0:p.gear,gear);
   for(let j=0;j<840;j++)rideStep(step);
   assert.ok(!p.recovery&&p.stalled&&!p.cranking&&p.v===0);
   assert.equal(p.neutral?0:p.gear,gear);
   if(gear&&b.semiAuto){
    assert.match(lastHint,/回 N/);
    restartMotor();assert.ok(p.stalled);
    for(let g=gear;g>0;g--){
     manualShift(false);p.pedalKey=null;for(let j=0;j<45;j++)rideStep(step)
    }
    assert.ok(p.neutral)
   }else if(gear){
    assert.match(lastHint,/空白鍵.*E.*發動/);assert.doesNotMatch(lastHint,/降檔|左 Ctrl/);
    restartMotor();assert.ok(p.stalled);
    keys.Space=true
   }
   restartMotor();assert.ok(p.cranking>0&&p.startEvent==='warm');
   for(let j=0;j<240;j++)rideStep(step);
   assert.ok(!p.stalled&&!p.cranking&&p.rpm>0&&p.gear===(b.semiAuto?1:max(1,gear))&&p.neutral===(gear===0||!!b.semiAuto));
   cases++
  }
 }
 setup(0,launchS);clearKeys();p.gear=3;rescue();
 for(let j=0;j<840;j++)rideStep(step);
 assert.ok(!p.neutral&&p.gear===3&&p.stalled);
 keys.Space=true;restartMotor();assert.ok(p.cranking&&p.gear===3);
  setup(0,launchS);clearKeys();p.gear=3;p.stalled=true;p.rpm=0;keys.Space=true;
  for(const g of [2,1]){
   manualShift(false);for(let j=0;j<14;j++)rideStep(step);
   assert.ok(p.stalled&&!p.neutral&&p.gear===g&&!p.rpm)
  }
  function testLaunchGear(gear,throttle){
   setup(0,launchS);clearKeys();started=true;p.gear=gear;keys.Space=true;
   for(let j=0;j<25;j++)rideStep(step);
   keys.ArrowUp=throttle;keys.Space=false;
   for(let j=0;j<120;j++)rideStep(step);
   return {speed:p.v,stalled:p.stalled,rpm:p.rpm}
  }
  const low=testLaunchGear(1,.18),tall=testLaunchGear(3,.18),strong=testLaunchGear(3,.82);
  console.log('CRF300L launch in first / third, then third with more throttle',low,tall,strong);
  assert.ok(!low.stalled&&low.speed>tall.speed&&tall.stalled&&tall.rpm===0);
  assert.ok(!strong.stalled&&strong.speed>tall.speed);
  touchRide=true;
  for(let i=0;i<bikes.length;i++){
   if(bikes[i].semiAuto)continue; // Centrifugal clutch covered in qa/ct125.cjs
   setup(i,launchS);clearKeys();started=true;
   const f=b.friction,mid=(f.bite+f.lock)/2;
   assert.ok(f.bite>0&&f.lock>f.bite&&f.lock<1);
   for(const grade of [0,.13,.25]){
    let previous=0;
    for(let n=0;n<=100;n++){
     const pressure=clutchPressure(b,n/100);
     const transfer=clutchCoupling(b,pressure,1,b.idle*2,.4,.2,grade);
     assert.ok(transfer>=previous&&transfer<=1,b.code);
     if(n/100<=f.bite)assert.equal(transfer,0);
     if(n/100>=f.lock)assert.equal(transfer,1);
     previous=transfer
    }
   }
   const pressure=clutchPressure(b,mid);
   const load=(grade,gas)=>clutchCoupling(b,pressure,1,b.idle*2,gas,.2,grade);
   assert.ok(load(0,.3)>load(.2,.3)&&load(0,.3)>load(0,.8));
   ridePad.pull=1-f.bite/2;keys.ArrowUp=.45;
   for(let j=0;j<35;j++)rideStep(step);
   assert.equal(p.coupling,0);
   ridePad.pull=1-mid;
   for(let j=0;j<60;j++)rideStep(step);
   assert.ok(p.coupling>0&&p.coupling<1&&p.v>.05,b.code+' partial launch');
   ridePad.pull=null;
   for(let j=0;j<30;j++)rideStep(step);
   assert.ok(p.clutch===0&&p.coupling===1&&!p.impulse&&!p.stalled,b.code+' return')
  }
  touchRide=false;clearKeys();
  console.log('Passed all',bikes.filter(b=>!b.semiAuto).length,'manual clutch curves, load changes, partial launches and release');
 // 放手回彈與手推至接合點都應記錄。停在完全接合前 1% 仍不能提前記錄。
 {
  const savedPlan=plan,oldStart=started,oldCheck=check,previous=record.practice;
  plan=lessonRoute;touchRide=true;started=true;
  for(let i=0;i<bikes.length;i++)for(const up of [true,false])for(const quick of [true,false]){
   if(bikes[i].semiAuto)continue; // Centrifugal clutch covered in qa/ct125.cjs
   clearKeys();check=up?secondLesson:downLesson;
   setup(i,launchS);p.v=4;p.gear=up?1:2;record.practice={};
   keys.Space=true;ridePad.pull=1;
   clutchStep(step,false);manualShift(up);
   const skill=up?'upshift':'downshift';
   assert.equal(p.lessonShift,skill);
   keys.Space=false;ridePad.pull=quick?null:1-(b.friction.lock-.01);
   function tickShift(){
    clutchStep(step,false);driveTrain(step,p.v);lessonPractice(step)
   }
   tickShift();
   assert.ok(!record.practice[skill]);
   for(let j=0;j<30;j++)tickShift();
   if(!quick){
    assert.ok(p.pressure<1&&!record.practice[skill]&&p.lessonShift);
    ridePad.pull=1-b.friction.lock;tickShift()
   }
   assert.ok(record.practice[skill]&&!p.lessonShift,b.code+' '+skill+' '+quick)
  }
  console.log('Passed manual tutorial shifts with spring return and manual engagement');
  clearKeys();ridePad.pull=null;touchRide=false;record.practice=previous;
  plan=savedPlan;check=oldCheck;started=oldStart
 }
 // 回放延遲送達、同一影格內的多指事件。時間單位為毫秒，使用遊戲的固定步輸入佇列。
 {
  const savedPlan=plan,oldStart=started,oldCheck=check,previous=record.practice;
  const last=1000,performance={now:()=>last},tiltSteering={value:()=>0,balance:()=>0};
  ridePad.sample=(axis,value)=>{ridePad[axis]=value};
  ${main.slice(main.indexOf('const steeringKeys='),main.indexOf('function clearKeys('))}
  plan=lessonRoute;touchRide=true;started=true;check=1;
  const press=(code,at,down=true)=>recordSteering({code,timeStamp:last+at,fromPad:true},down);
  const tap=(up,at)=>{const code=up?'ShiftLeft':'ControlLeft';press(code,at);press(code,at+8,false)};
  const lever=(at,down)=>{recordPadAxis('pull',down?1:null,last+at);press('Space',at,down)};
  function beginShift(i,g){
   check=g>=3?downLesson:secondLesson;
   setup(i,launchS);clearKeys();steeringEvents.length=0;heldAt.clear();record.practice={};
   ridePad.gas=0;ridePad.pull=null;p.gear=g;p.v=4;p.rpm=max(b.idle,p.v*b.rev/b.road[g-1])
  }
  function replay(until=500,hook=()=>{}){
   for(let j=0;j<until/(step*1000);j++){
    readSteering(last+1000*(j+.5)*step);hook(j);
    clutchStep(step,false);throttleStep(step,!!keys.ArrowUp,false);driveTrain(step,p.v);lessonPractice(step);
    assert.equal(p.impulse,0,b.code+' unexpected pop')
   }
   assert.ok(!steeringEvents.length&&!heldAt.size&&!p.padShift&&!keys.Space&&!keys.ArrowUp,b.code+' stuck shift')
  }
  function rpmGap(i,blip){
   beginShift(i,3);p.v=b.road[1]*.55;p.rpm=p.v*b.rev/b.road[2];
   lever(0,true);tap(false,0);lever(100,false);
   if(blip){recordPadAxis('gas',.44,last+8);recordPadAxis('gas',0,last+100)}
   let error=0;
   replay(400,()=>{
    if(p.pressure>0&&p.pressure<1)error+=p.coupling*abs(p.rpm-.55*b.rev)
   });
   assert.ok(record.practice.downshift&&!record.practice.upshift);
   return error
  }
  const reductions=[];
  for(let i=0;i<bikes.length;i++){
   if(bikes[i].semiAuto)continue; // Centrifugal clutch covered in qa/ct125.cjs
   const coast=rpmGap(i,false),matched=rpmGap(i,true);
   assert.ok(matched<coast,b.code+' downshift speed match');
   reductions.push(round(100*(1-matched/coast)));
   for(const delay of [-25,0,25]){
    beginShift(i,2);tap(true,30);lever(30+delay,true);lever(65,false);replay();
    assert.ok(p.gear===3&&record.practice.third&&!record.practice.upshift&&!record.practice.downshift,b.code+' stagger '+delay)
   }
   beginShift(i,1);tap(true,0);lever(0,true);tap(true,45);lever(55,false);
   assert.equal(steeringEvents[0].code,'Space');
   replay();
   assert.ok(p.gear===3&&record.practice.third&&!record.practice.upshift,b.code+' rapid upshifts');
   for(const gap of [8,25,50,65,90,150]){
    beginShift(i,4);lever(0,true);tap(false,0);tap(false,gap);lever(gap+5,false);
    replay(500,()=>{if(p.gear===3)assert.ok(!record.practice.downshift)});
    assert.ok(p.gear===2&&record.practice.downshift&&!record.practice.upshift&&!record.practice.third,b.code+' gap '+gap)
   }
   beginShift(i,2);lever(0,true);tap(true,0);tap(false,50);lever(65,false);replay();
   assert.ok(p.gear===2&&!record.practice.upshift&&!record.practice.third&&!record.practice.downshift&&!p.lessonShift);
   beginShift(i,3);lever(0,true);tap(false,0);tap(false,40);lever(50,false);
   replay(500,j=>{if(j===6)p.v=b.road[0]});
   assert.ok(p.gear===2&&record.practice.downshift,b.code+' reject second downshift at redline');
   beginShift(i,2);tap(false,0);lever(65,true);lever(90,false);replay();
   assert.ok(p.gear===2&&!record.practice.downshift);
   beginShift(i,2);p.v=b.road[0];lever(0,true);tap(false,0);lever(75,false);replay();
   assert.ok(p.gear===2&&!record.practice.downshift&&!p.lessonShift);
   beginShift(i,2);p.v=0;lever(0,true);tap(true,0);lever(100,false);
   replay(500,j=>{if(j===6)p.v=4});
   assert.ok(p.gear===3&&!record.practice.third&&!record.practice.upshift);
   beginShift(i,2);check=downLesson;lever(0,true);tap(false,0);tap(false,25);lever(50,false);replay();
   assert.ok(!p.neutral&&p.gear===1&&record.practice.downshift);
   beginShift(i,3);lever(0,true);tap(false,0);lever(130,false);
   recordPadAxis('gas',.8,last+30);recordPadAxis('gas',0,last+140);
   let pulses=0;
   replay(500,()=>{if(keys.ArrowUp)pulses++});
   assert.ok(pulses>=12&&pulses<=14&&record.practice.downshift&&p.gearEvent.manualBlip);
   beginShift(i,3);recordPadAxis('gas',.6,last-20);recordPadAxis('gas',0,last-10);
   let seen=0;replay(100,()=>{if(keys.ArrowUp)seen++});
   assert.equal(seen,1,b.code+' delayed short blip');
   // 一次送達整串蓄力與系統中斷，確保取消事件在放手當步生效，沒有殘留衝量。
   beginShift(i,1);p.v=1.5;
   lever(0,true);recordPadAxis('gas',1,last+10);
   recordPadAxis('pull',null,last+560,true);press('Space',560,false);
   recordPadAxis('gas',0,last+735);
   replay(850,j=>{if(j===64)assert.ok(p.heldClutch>.45&&p.throttle>.9&&p.rpm>b.idle,b.code+' rev before cancel')});
   assert.ok(!p.clutch&&!p.heldClutch&&p.pressure===1,b.code+' cancelled clutch returned')
  }
  console.log('Blip reduced weighted rpm mismatch by',min(...reductions),'-',max(...reductions),'%');
  console.log('Passed manual timed touch replay including staggered fingers, downshift gaps, reversals, overrev and gas pulses');
  clearKeys();ridePad.pull=null;delete ridePad.sample;delete ridePad.gas;touchRide=false;
  plan=savedPlan;started=oldStart;check=oldCheck;record.practice=previous
 }
 {
  const saved=plan,prior=record.practice,oldCheck=check,oldStart=started;
  plan=lessonRoute;touchRide=started=true;
  for(let i=0;i<bikes.length;i++){
   function enterDrill(n,gear,v){
    clearKeys();ridePad.pull=null;record.practice={};check=n;
    const q=plan.targets[n-1];
    setup(i,q.s);
    p.heading=q.heading;p.v=v;p.gear=gear;p.vx=v*sin(q.heading);p.vz=-v*cos(q.heading);
    p.rpm=max(b.idle,v*b.rev/b.road[gear-1])
   }
   function rideTicks(n){for(let j=0;j<n;j++)rideStep(step)}
   assert.equal(lessonItems.length,9);
   assert.ok(!practiceList().some(([key])=>key==='transfer'||key==='balance'));
   for(const stand of [0,1]){
    enterDrill(standLesson,1,4.5);p.stand=stand;
    const a=plan.targets[standLesson-1],station=record.station;
    record.station={bands:[{a,half:2.18}]};
    let knee=0,front=0,rear=0;
    for(let j=-62;j<=62;j++){
     p.x=a.x+a.fx*j*step*p.v;p.z=a.z+a.fz*j*step*p.v;
     contactRide(step,j===-62);
     if(p.onBand){if(j<0)front++;else rear++}
     knee=max(knee,p.kneeFlex)
    }
    assert.ok(front&&rear&&knee<=.058&&(stand?knee>.001:knee===0),b.code+' both wheels and knees');
    record.station=station
   }
   // On the first straight, prompts can advance without jumping to the next physical checkpoint.
   enterDrill(secondLesson,1,bikes[i].semiAuto?10:6);
   if(b.semiAuto)for(let j=0;j<30;j++)clutchStep(step,false);
   check=0;p.nav.metres=12;lessonPractice(step);
   assert.ok(record.practice.launch&&lessonFocus()===secondLesson);
   assert.equal(guideIndex(),secondLesson);
   function upshift(target){
    if(b.semiAuto)p.v=b.road[target===fourthLesson?3:target===thirdLesson?2:1]*.6;
    else{keys.Space=true;ridePad.pull=1}
    clutchStep(step,false);manualShift(true);
    const skill=lessonItems[target][1];
    for(let j=0;j<20;j++){clutchStep(step,false);driveTrain(step,p.v);lessonPractice(step)}
    assert.ok(!record.practice[skill]);
    keys.Space=false;ridePad.pull=null;p.pedalKey=null;
    for(let j=0;j<40;j++){clutchStep(step,false);driveTrain(step,p.v);lessonPractice(step)}
    assert.ok(record.practice[skill],b.code+' '+skill)
   }
   upshift(secondLesson);assert.equal(lessonFocus(),thirdLesson);assert.equal(guideIndex(),thirdLesson);
   upshift(thirdLesson);assert.equal(p.gear,3);assert.equal(check,0);
   check=gateLesson;const oldStation=record.station;
   record.station={passed:2};assert.equal(lessonFocus(),gateLesson);
   record.station.passed=3;assert.equal(lessonFocus(),fourthLesson);assert.equal(guideIndex(),fourthLesson);
   p.v=10;upshift(fourthLesson);assert.equal(p.gear,4);record.station=oldStation;
   for(const sign of [-1,1]){
    const foot=sign>0?'KeyD':'KeyA';
    for(const when of ['straight','outside','before','during']){
     enterDrill(legLesson,1,lessonItems[legLesson][3]);
     if(when!=='during')keys[foot]=true;
     if(when==='during')keys.tilt=sign*.68;
     rideTicks(29);
     keys[foot]=true;
     if(when!=='straight')keys.tilt=sign*(when==='outside'?-.68:.68);
     rideTicks(43);
     const expected=when==='before'||when==='during';
     if(expected)assert.ok(sign*p.lookTurn>0&&sign*p.counterBody>0,b.code+' turn anticipation');
     assert.equal(p.practiceLeg,expected?sign:0,b.code+' '+when+' side '+sign);
     assert.ok(!record.practice.leg,'no credit until peg return');
     clearKeys();rideTicks(27);
     assert.equal(!!record.practice.leg,expected,b.code+' '+when+' return '+sign)
    }
   }
   enterDrill(liftLesson,3,8);
   const savedArea=record.station,from=plan.targets[liftLesson-1].metres;
   record.station={logs:logOffsets.map(d=>({m:from+d}))};
   p.nav.metres=from+logOffsets.at(-1)+5;
   assert.match(controlHint(),b.semiAuto?/收油.*煞車.*框內/:/橘色煞停區.*降至一檔/);
   p.nav.s=academy.start+academy.stop-30;assert.match(controlHint(),b.semiAuto?/收油.*煞車.*框內/:/收油減速/);
   p.nav.s=academy.start+academy.stop;assert.match(controlHint(),/停在/);
   record.practice.stop=true;assert.match(controlHint(),/通過終點/);
   record.station=savedArea;
  }
  touchRide=false;ridePad.pull=null;clearKeys();plan=saved;record.practice=prior;check=oldCheck;started=oldStart;
  console.log('Passed launch to third, fourth after cones, turn support and academy stopping prompts on all bikes')
 }
 setup(0,launchS);clearKeys();p.neutral=true;rescue();
 for(let j=0;j<840;j++)rideStep(step);
 assert.ok(p.neutral&&!p.stalled&&p.rpm===b.idle);
 console.log('Passed',cases,'fall, recovery and warm restart combinations plus manual R and high-gear restart');
 plan=trails.at(-1);check=0;assert.ok(plan.free);
 // 自由探索從竹林支線出發，救援後沿同一環線繼續。
 setup(1,span(1,.45));togglePilot();assert.equal(p.pilot.course,trails[2]);
 rescuePilot();rescuePilot('tip');rescuePilot('front');
 console.log('Passed timed and free ride autopilot rescue, manual recovery and ranking exclusion');
 console.log('Passed yielding, grade, turn, obstacle, autopilot, assisted rides, slip and timed recovery checks')

`);
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert,
 longTraffic:process.argv.includes('--traffic'),clutchSweep:process.argv.includes('--clutch')});
