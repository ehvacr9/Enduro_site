const assert=require('node:assert/strict');
const makePasture=require('./herd'),makeDrive=require('./drive');
const field=require('./terrain')(),drive=makeDrive(field,makePasture());
const s=drive.state;
assert(field.H.every(Number.isFinite));
let worstGrade=0,worstDeviation=0;
assert.equal(field.sectors.length,12);
assert.equal(field.paths.length,17);
for(const [id,path] of field.paths.entries())for(let d=0;d<path.length;d+=.5){
  const p=field.sample(d,id),q=field.sample(d+1,id);
  assert(field.nearest(p.x,p.z).distance<.001);
  assert(!field.inPond(p.x,p.z));
  const height=field.height(p.x,p.z);
  worstGrade=Math.max(worstGrade,Math.abs(field.height(q.x,q.z)-height)/Math.hypot(q.x-p.x,q.z-p.z));
  worstDeviation=Math.max(worstDeviation,Math.abs(height-p.y));
}
assert(worstDeviation<.2, String(worstDeviation));
assert(worstGrade<.42,String(worstGrade));
for(const p of field.sectors){
  drive.place(p.d,p.path);
  drive.locate();
  assert.equal(field.sectors[s.sector].name,p.name);
  for(let j=0;j<180;j++)drive.step(1/90,{gas:true});
  drive.locate();
  assert(s.speed>6&&s.away<6,p.name);
  for(let j=0;j<180;j++)drive.step(1/90,{brake:true,left:true});
  assert(s.speed<0&&s.yaw<-.9);
  drive.recover();
  assert(field.nearest(s.x,s.z).distance<.01&&s.speed===0);
}
// 從各支線中段回正，巡航至重新併入主線，不能跳到隔壁車轍。
for(const [id,path] of field.paths.entries()){
  if(!id||path.deadEnd)continue;
  drive.place(path.length/2,id);
  s.x+=.2;
  drive.recover();
  assert.equal(s.path,id);
  s.auto=true;
  for(let j=0;j<90*300&&s.path===id;j++){
    const {x,z}=s;
    drive.step(1/90,{});
    assert(Math.hypot(s.x-x,s.z-z)<.16);
  }
  assert.equal(s.path,path.toPath);
  assert(Math.abs(s.d-path.to)<.16);
}
// 洞前可直行渡溪，巡航到終點自動停妥。手動仍可進入暗段、倒退出洞。
const cave=field.sectors.at(-1);
drive.place(cave.d,field.grotto);s.auto=true;
for(let j=0;j<900&&s.auto;j++)drive.step(1/90,{});
assert(!s.auto&&!s.speed&&s.d===field.paths[field.grotto].length);
drive.place(cave.d,field.grotto);
let waded=false;
for(let j=0;j<700&&!s.blocked;j++){
  drive.step(1/90,{gas:true});waded||=s.wet;
  assert(!field.inWall(s.x,s.z));
}
assert(waded&&s.blocked&&!s.speed&&Math.hypot(s.x-field.cave.x,s.z-field.cave.z)>7.5);
for(let j=0;j<420;j++)drive.step(1/90,{brake:true});
assert(s.speed<0&&!s.blocked&&Math.hypot(s.x-field.cave.x,s.z-field.cave.z)<3);
assert(field.inPond(field.pond.x,field.pond.z));
for(const p of field.puddles)assert(field.wet(p.x,p.z));
// 泥水可以涉過，池塘與支援車則需煞停並能自行退出。
for(const [x,z] of [[field.pond.x,field.pond.z],...field.parked]){
  drive.place(0);
  Object.assign(s,{x,z:z+(z<0?28:5)});
  s.point.heading=0;
  for(let j=0;j<450&&!s.blocked;j++)drive.step(1/90,{gas:true});
  assert(s.blocked&&s.speed===0);
  assert(!field.inPond(s.x,s.z)&&!field.inParking(s.x,s.z));
  drive.step(1/90,{brake:true});
  assert(s.speed<0&&!s.blocked);
}
drive.place(0);
Object.assign(s,{x:-24,z:9,speed:8});
s.point.heading=Math.PI/2;
let crossed=false;
for(let j=0;j<450;j++){
  drive.step(1/90,{gas:true});
  crossed||=s.wet;
  assert(!s.blocked);
}
assert(crossed&&!s.wet&&s.x>18);
for(const p of [field.pond,field.mudFlat]){
  const scale=p===field.pond?1.55:1;
  for(let i=-1;i<=1;i+=.02)for(const side of [-1,1]){
    assert(field.height(p.x+p.w*scale*side,p.z+p.d*scale*i)>p.y);
    assert(field.height(p.x+p.w*scale*i,p.z+p.d*scale*side)>p.y);
  }
}
// 用同一組油門、方向鍵與煞車輸入，每 1/30 秒一次決定操作。全程由地形與車速積分位置。
for(const [id,path] of field.paths.entries()){
  drive.place(0,id);
  let idx=0,maxError=0,blocked=0;
  const way=path.line;
  for(let j=0;j<30*420&&idx<way.length-2;j++){
    const dist=a=>Math.hypot(a.x-s.x,a.z-s.z);
    while(idx<way.length-1&&dist(way[idx+1])<dist(way[idx]))idx++;
    const aim=field.sample(way[idx].d+4,id);
    const angle=Math.atan2(aim.x-s.x,s.z-aim.z)-s.point.heading;
    const error=Math.atan2(Math.sin(angle),Math.cos(angle))-.12*s.yaw;
    const input={left:error<-.028,right:error>.028,gas:s.speed<7.4,brake:s.speed>9.5};
    for(let n=0;n<3;n++){
      drive.step(1/90,input);
      if(s.blocked||s.yielding)blocked++;
    }
    drive.locate();
    maxError=Math.max(maxError,dist(way[idx]));
  }
  assert(idx>=way.length-2,'unreachable track '+id);
  assert.equal(blocked,0);
  assert(maxError<1.3,id+' error '+maxError);
  console.log({track:id,meters:path.length,manualMaxError:maxError,blocked});
}
drive.place(0);
s.auto=true;
let t=0,last=0,count=0;
const seen=new Set();
while(t<300&&count<2){
  drive.step(1/90,{});
  t+=1/90;
  if(s.d<last)count++;
  last=s.d;seen.add(s.sector);
  assert(Number.isFinite(s.x+s.z+s.speed+s.point.heading));
  assert(!s.blocked);
}
assert.equal(count,2);assert.equal(seen.size,field.sectors.filter(p=>!p.path).length);
console.log({length:field.length,worstGrade,worstDeviation,laps:count,seconds:t,sections:seen.size});

// 跑過牧徑接縫數圈，確保動物不瞬移、互相穿模、進入車轍或撞上支援車。
const herd=makePasture(),lastPos=herd.all.map(a=>[a.x,a.z]);
assert.equal(herd.animals.length,13);
let gap=Infinity,clearance=Infinity;
for(let i=0;i<90*365;i++){
  herd.update(1/90,null);
  for(let j=0;j<herd.all.length;j++){
    const a=herd.all[j],xy=lastPos[j];
    assert(Math.hypot(xy[0]-a.x,xy[1]-a.z)<.025);
    xy[0]=a.x;xy[1]=a.z;
    if(i%18===0){
      clearance=Math.min(clearance,field.nearest(a.x,a.z).distance);
      assert(!field.inParking(a.x,a.z)&&!field.inPond(a.x,a.z));
      for(let k=0;k<j;k++){
        const b=herd.all[k];
        gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z));
      }
    }
  }
}
assert(herd.keeper.travel>3*herd.length);
assert(clearance>4.4&&gap>2.6);
assert(herd.animals.some(a=>a.step>500));

// 分別朝牧人、行走中及草場上的牛騎去，停妥後仍可後退、回正。
let closest=Infinity;
for(const idx of [0,1,2,4,6,8,9,11,12,13]){
  const p=makePasture(),ride=makeDrive(field,p),r=ride.state,a=p.all[idx];
  const q=field.nearest(a.x,a.z);
  ride.place(q.d,q.path);
  r.point.heading=Math.atan2(a.x-r.x,r.z-a.z);
  for(let j=0;j<7*90;j++){
    ride.step(1/90,{gas:true});if(j%3===0)ride.locate();
    for(const b of p.all)closest=Math.min(closest,Math.hypot(r.x-b.x,r.z-b.z));
  }
  assert(r.yielding&&r.speed===0&&!r.blocked,'did not yield at '+idx);
  const before=p.keeper.travel;
  for(let j=0;j<150;j++)ride.step(1/90,{brake:true});
  assert(r.speed<-.5&&!r.yielding);
  ride.recover();
  assert(!r.yielding&&!r.speed&&r.away===0);
  for(let j=0;j<180;j++)ride.step(1/90,{});
  assert(p.keeper.travel>before+1);
}
assert(closest>2.35);
console.log({herdLaps:herd.keeper.travel/herd.length,gap,clearance,closest});

// 西口招呼、切換地點、海風草徑停車觀察與單次回應。連續騎過不觸發小牛。
const p=makePasture(),ride=makeDrive(field,p);
const wait=seconds=>{for(let i=0;i<seconds*90;i++)ride.step(1/90,{})};
wait(.6);
assert.match(p.message,/牛力/);
assert(p.keeper.wave>.85);
ride.place(field.sectors[5].d);
wait(.25);assert.equal(p.message,'');
wait(1.4);assert.match(p.message,/哞/);
assert(p.speaker.alert>.93&&p.speaker.size<.8);
wait(2);assert.equal(p.message,'');
wait(34);assert.equal(p.message,'');
ride.state.auto=true;
for(let n=0;n<9*90;n++){ride.step(1/90,{});assert.equal(p.message,'')}
