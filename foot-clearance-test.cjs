// node build.mjs && node foot-clearance-test.cjs
// 在本機瀏覽器載入實際車模。所有三角面測試都留在這裡，遊戲逐幀只算關節角度。
function checkClearance(outfits=false,fittingOnly=false){
 // 以渲染網格測試穿透。局部三角面不隨動作改變，更新包圍盒後只細查重疊的區域。
 const ray=new T.Ray(),hit=V();
 function pierces(a,b){
  ray.origin.copy(a.a);
  for(const end of [a.b,a.c,a.a]){
   ray.direction.subVectors(end,ray.origin);
   if(ray.intersectTriangle(b.a,b.b,b.c,false,hit)&&hit.distanceToSquared(ray.origin)<=ray.direction.lengthSq())return true;
   ray.origin.copy(end)
  }
  return false
 }
 function build(faces){
  const box=new T.Box3();
  for(const f of faces)box.union(f.box);
  if(faces.length<=6)return {box,faces};
  const s=box.getSize(V()),axis=s.x>s.y&&s.x>s.z?'x':s.y>s.z?'y':'z',half=faces.length>>1;
  faces.sort((a,b)=>a.box.min[axis]-b.box.min[axis]);
  return {box,left:build(faces.slice(0,half)),right:build(faces.slice(half))}
 }
 function update(node){
  if(node.faces){
   node.box.makeEmpty();
   for(const f of node.faces){
    f.box.setFromPoints([f.a,f.b,f.c]);node.box.union(f.box)
   }
  }else node.box.copy(update(node.left)).union(update(node.right));
  return node.box
 }
 function parts(...roots){
  const meshes=[],faces=[];
  for(const root of roots)root.traverse(o=>{
   if(!o.isMesh)return;
   const {index,attributes:{position:a}}=o.geometry;
   const v=Array.from({length:a.count},(_,i)=>V().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
   meshes.push({o,v,a});
   const at=i=>v[index?index.getX(i):i];
   for(let i=0;i<(index?index.count:v.length);i+=3){
    const f=new T.Triangle(at(i),at(i+1),at(i+2));
    f.box=new T.Box3().setFromPoints([f.a,f.b,f.c]);faces.push(f)
   }
  });
  if(!faces.length)throw Error('Missing test geometry');
  const tree=build(faces);
  tree.pose=()=>{
   for(const {o,v,a} of meshes){
    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid joint transform '+o.id);
    for(let i=0;i<v.length;i++)v[i].fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
   }
   update(tree);
   if(!tree.box.min.toArray().every(Number.isFinite)||!tree.box.max.toArray().every(Number.isFinite)){
    throw Error('Invalid garment bounds')
   }
  };
  return tree
 }
 function overlap(a,b){
  if(!a.box.intersectsBox(b.box))return false;
  if(!a.faces)return overlap(a.left,b)||overlap(a.right,b);
  if(!b.faces)return overlap(a,b.left)||overlap(a,b.right);
  for(const p of a.faces)for(const q of b.faces)if(p.box.intersectsBox(q.box)&&(pierces(p,q)||pierces(q,p)))return true;
  return false
 }
 const snap=p=>p.toArray().map(x=>Math.round(x*1000)).join('/');
 // 將真實著色網格分成外露區及藏入相鄰衣物的接縫。帽體與風鏡共用同一關節，
 // 全部 64 組只需在頭部本地座標檢查一次。四肢則使用實際車身姿勢與把手角度。
 if(outfits){
  const errors={};let poses=0,eyePairs=0,fittings=0;
  const fitting=fittingRoom();
  function expectClear(name,a,b,caseId){
   if(!overlap(a,b))return;
   const item=errors[name]??={count:0,first:caseId,xyz:snap(hit)};
   item.count++
  }
  function surface(o,accept){
   const g=o.geometry,a=g.index,idx=[];
   for(let j=0;j<a.count;j+=3){
    if(accept(a.array[j],j))idx.push(a.array[j],a.array[j+1],a.array[j+2])
   }
   const partial=new T.BufferGeometry();
   partial.setAttribute('position',g.attributes.position);partial.setIndex(idx);
   const part=new T.Mesh(partial);
   part.matrixWorld=o.matrixWorld;
   return parts(part)
  }
  const layer=(o,zone)=>surface(o,i=>o.geometry.userData.dyes.some(([tag,start,end])=>tag.zone===zone&&i>=start&&i<end));
  for(const hat of mxHelmets)for(const lens of kitModels[1]){
   const head=new T.Mesh(helmetShape(hat.id,lens.id));
   const id=hat.id+'/'+lens.id;
   const shell=surface(head,(_,j)=>j<head.geometry.userData.eyeStart);
   expectClear('lens',shell,layer(head,2),id);
   expectClear('strap',shell,layer(head,3),id);
   eyePairs++
  }
  for(const [i,bike] of bikes.entries()){
   if(i&&fittingOnly)break;
   const m=garageBike(i),r=m.rider;
   selected=i;
   // 同一款式的三角形不變。沿用各自的關節矩陣，每一幀仍會更新所有頂點及包圍盒。
   const clothes=[],gear=[],elbows=[];
   // 整件車衣配每一副手套，整件車褲配每一雙靴子。四肢各自測量。
   for(let j=0;j<8;j++)for(let k=0;k<8;k++){
    const items=kitSelection();
    for(let n=i?2:0;n<kitModels.length;n++){
     // 每款護肘跟八款衣袖、手套和護甲分別交叉搭配。
     const style=n===8?(j+k)%8:[1,4,5,6].includes(n)?k:j;
     items[n]=kitModels[n][style].id
    }
    fitGear(m,items,originalKit(i));
    clothes[j]??=r.legs.map((leg,side)=>({
     sleeve:parts(r.arms[side].c),thigh:parts(leg.thigh),knee:layer(leg.knee.children[0],14)
    }));
    gear[k]??=r.legs.map((leg,side)=>({
     knuckle:layer(r.arms[side].cover,11),boot:parts(leg.boot),shin:layer(leg.shaft.children[0],9)
    }));
    const guards=elbows[(j+k)%8]??=r.arms.map(({el,tricep})=>({
     guard:parts(el,tricep),
     cup:surface(el,i=>(el.geometry.attributes.kitStamp.getZ(i)&15)===14&&abs(el.geometry.attributes.position.getX(i))>.085)
    }));
    const links=clothes[j].map((set,side)=>({...set,...gear[k][side],...guards[side]}));
    function checkJoints(id){
     for(const arm of links){
      for(const part of Object.values(arm))part.pose();
      expectClear('guardGlove',arm.guard,arm.knuckle,id);
      expectClear('elbowSleeve',arm.cup,arm.sleeve,id);
      expectClear('wrist',arm.sleeve,arm.knuckle,id);
      expectClear('boot',arm.boot,arm.thigh,id);
      expectClear('knee',arm.shin,arm.knee,id)
     }
    }
    // 試穿時不依賴車身。九個穿戴檢查動作各檢查就位、施力與回復全程的 11 個位置。
    if(i===0){
     fitting.room.add(r.torso,r.limbs);
     if(!j&&!k){
      // 連續抬手時的袖口方向不能在前臂直立處翻面。
      for(let step=0;step<kitModels.length;step++){
       const previous=r.arms.map(a=>a.c.quaternion.clone());
       for(let n=0;n<=120;n++){
        fitting.stand(r,step+n/60,step,n/120);
        for(const [index,arm] of r.arms.entries()){
         if(n&&previous[index].angleTo(arm.c.quaternion)>.32)throw Error('Sleeve flip '+step+'/'+n);
         previous[index].copy(arm.c.quaternion)
        }
        for(const {boot} of r.legs)if(abs(boot.position.y-.083)>.001)throw Error('Floating boot')
       }
      }
     }
     const head=parts(r.helm),chest=parts(r.chest,r.armor);
     const hands=r.arms.map(a=>parts(a.knuckles,a.glove,...a.fingers.flatMap(f=>[f.upper,f.tip])));
     for(let step=0;step<kitModels.length;step++)for(let n=0;n<=10;n++){
      fitting.stand(r,step+n*.08,step,n/10);
      fitting.room.updateMatrixWorld(true);
      const id=['fitting',j,k,step,n].join('/');
      checkJoints(id);
      chest.pose();if(step<2)head.pose();
      for(const [side,hand] of hands.entries()){
       hand.pose();
       if(step<2)expectClear('headHand',head,hand,id);
       expectClear('chestHand/'+step+'/'+n,chest,hand,id);
       expectClear('pantsHand',links[side].thigh,hand,id)
      }
      expectClear('hands',hands[0],hands[1],id);
      fittings++
     }
     m.frame.add(r.torso,r.limbs)
    }
    if(fittingOnly)continue;
    for(const [stand,weight,turn,lever,leg] of [[0,0,0,0,0],[1,0,0,0,0],[.5,1,.45,1,0],[0,-1,-.45,1,0],[0,0,.35,0,1],[0,0,-.35,0,-1]]){
     // 出腳時內外腳判定和落點都會讀取傾角與轉向，缺少數值會讓整條手腳的座標失效。
     const lean=.25*leg,steer=leg?.8*leg:turn;
     pose(m,0,lean,0,0,0,turn,0);
     riderPose(m,weight,lean,0,0,{...startSeated,x:0,z:0,v:4,stand,leg,lean,steer,braking:lever});
     moveControls(m,lever,lever,1-lever,1);placeHands(m,0,true);
     m.root.updateMatrixWorld(true);
     checkJoints([bike.code,j,k,stand,weight,turn,leg].join('/'));
     poses++
    }
   }
  }
  return {errors,eyePairs,poses,fittings}
 }
 const result={};let total=0;
 // 排氣、踏桿與引擎各自對腿部零件檢測，每款車褲及車靴都跑同樣的完整動作。
 for(let style=0;style<8;style++)for(const [i,bike] of bikes.entries()){
  if(!bike.oil&&!kickKits[bike.code])continue;
  const m=garageBike(i),k=m.kicker;
  const items=kitSelection();items[7]=kitModels[7][style].id;items[3]=kitModels[3][style].id;items[4]=kitModels[4][style].id;
  fitGear(m,items,originalKit(i));
  selected=i;
  const code=bike.code,leg=m.rider.legs[1],pedal=m.pedals.arms[1];
  pose(m,0,0,0,0,0,0,0);riderPose(m,0,0,0,0,startSeated);m.root.updateMatrixWorld(true);
  const pipe=parts(m.testPipe),brake=parts(pedal.a),boot=parts(leg.boot),calf=parts(leg.shaft,leg.shin),knee=parts(leg.knee,leg.thigh);
  const peg=parts(m.pedals.assembly.children.find(o=>o.scale.x===1&&o.position.x===m.pedals.pegX));
  const master=parts(m.pedals.master,m.pedals.press),engine=parts(m.frame.getObjectByName(code+' / power unit'));
  const lever=k&&parts(k.pivot);
  const errors=result[code+'/'+items[3]+'/'+items[4]]={};let bank=0;
  function check(label,state,weight=0,start=null){
   total++;
   const roll=state.lean||0;
   pose(m,0,roll,0,0,0,0,0);setStarter(m,start);
   riderPose(m,weight,roll,0,0,{...startSeated,x:0,z:0,...state});m.root.updateMatrixWorld(true);
   if(bank!==roll){pipe.pose();engine.pose();peg.pose();bank=roll}
   {
    // 防止整條腿外移或鞋底懸空也通過間隙測試。將踏點反算到右靴座標。
    const boot=leg.boot;
    if(!state.leg&&!start){
     const local=point=>point.clone().sub(boot.position).applyQuaternion(boot.quaternion.clone().invert());
     const support=local(pedal.axis),pad=local(pedal.point);
     if(abs(support.y+.083)>.0001||support.z>0||support.z<-.126||
       pedal.axis.x>m.pedals.k.x||pedal.axis.x<m.pedals.pegX)throw Error(code+' peg '+label);
     if(state.braking===1&&(state.brakeFoot??1)===1){
      if(abs(pad.x)>.035||abs(pad.z+.181)>.002||abs(pad.y+.095)>.001)throw Error(code+' cover '+label)
     }else if(!state.braking&&pad.z>-.232)throw Error(code+' resting toe '+label);
     if(leg.knee.position.z>=boot.position.z||leg.shin.scale.y>.41)throw Error(code+' posture '+label)
    }
   }
   function test(name,a,b){
    if(overlap(a,b)){
     if(!errors[name])errors[name]=[0,label,0,snap(hit)];
     errors[name][0]++;errors[name][2]=label
    }
   }
   for(const obj of [brake,boot,calf,knee,master])obj.pose();
   test('pipeBrake',pipe,brake);test('pipeKnee',pipe,knee);test('pipeCalf',pipe,calf);test('pipeBoot',pipe,boot);
   test('brakeBoot',brake,boot);
   test('masterBoot',master,boot);test('masterCalf',master,calf);
   test('engineBoot',engine,boot);test('engineCalf',engine,calf);test('engineBrake',engine,brake);
   if(k){
    lever.pose();
    test('pipeLever',pipe,lever);test('brakeLever',brake,lever);test('leverKnee',lever,knee);test('leverCalf',lever,calf);
    test('leverBoot',lever,boot);test('leverPeg',lever,peg);
    if(start?.foot>.3)test('kickPeg',peg,boot)
   }
  }
  for(const stand of [0,.5,1])for(const weight of [-1,0,1])for(const braking of [0,.25,.5,.75,1]){
   check('r'+stand+'/'+weight+'/'+braking,{stand,braking},weight)
  }
  for(const lean of [-.25,-.42])for(const v of [0,4.2]){
   check('opposite/'+lean+'/'+v,{v,leg:-1,lean,steer:-.8,braking:.6})
  }
  for(const v of [0,1.2,2,2.9,4.2])for(const lean of [0,.25,.42])for(let n=1;n<=12;n++){
   check('leg/'+v+'/'+lean+'/'+n,{v,leg:n/12,lean,steer:.8,braking:.6})
  }
  for(const lean of [.12,.25,.34,.42,.5])for(const z of [-.14,-.09,-.04,.05]){
   const pin={x:.35+.14*lean,z,heading:0};
   check('pin/'+lean+'/'+z,{v:2,leg:1,steer:.8,lean,dab:{side:1,reach:1,pin}})
  }
  for(const weight of [-1,0,1])for(const stand of [0,1])for(let n=0;n<=10;n++){
   check('press'+stand+'/'+weight+'/'+n,{stand,braking:1,brakeFoot:n/10},weight)
  }
  if(k)for(const cold of [true,false]){
   const cycle=starterCycle(bike,cold);
   for(let n=0;n<=100;n++)check((cold?'c':'h')+n,{},0,startPose(cycle,n*cycle.end/100))
  }
 }
 return {total,result}
}
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:860,height:610}});page.setDefaultTimeout(95000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // 僅在測試分出排氣管群組，保留車架相對座標。用平地隔離路面起伏與鏡頭。
  const source=fs.readFileSync('dist/game.js','utf8')
   .replace('function footprint(x,z,R){','function footprint(x,z,R){return {y:0};')
   .replace('const vents=exhaustSystem(frame,i,spec);','const testPipe=group(frame),vents=exhaustSystem(testPipe,i,spec);')
   .replace('let model={vents,','let model={testPipe,vents,')
   .replace('thumbnails();choose(0);','window.auditFeet='+checkClearance.toString()+';').replace('startGarageFrames();','');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:source}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  await page.waitForFunction(()=>!!window.auditFeet);
  const fittingOnly=process.argv.includes('--fitting');
  if(fittingOnly||process.argv.includes('--outfits')){
   const report=await page.evaluate(quick=>auditFeet(true,quick),fittingOnly);
   assert.deepEqual(errors,[]);console.log(JSON.stringify(report));
   assert.equal(report.eyePairs,64);assert.equal(report.poses,fittingOnly?0:19*64*6);assert.equal(report.fittings,64*9*11);
   assert.deepEqual(report.errors,{});
   return
  }
  const {total,result}=await page.evaluate(()=>auditFeet());
  assert.deepEqual(errors,[]);
  assert.equal(Object.keys(result).length,56);
  for(const [k,v] of Object.entries(result))if(Object.keys(v).length)console.log(k,JSON.stringify(v));
  assert.ok(Object.values(result).every(v=>!Object.keys(v).length),'Right side mesh intersections');
  console.log('PASS: right foot controls and exhaust, '+total+' poses');
 }finally{await browser.close()}
})().catch(e=>{console.log(e.stack.slice(0,500));process.exitCode=1})
