// 牧人和牛隻沿用試騎模型的局部座標，前方為 -Z。顏色與動作各自獨立。
function makeStockman(parent){
  const bike=group(parent),face=group(bike,0,1.515,-.012),arm=group(bike,-.19,1.31,-.025);
  const paint=0x167178,rim=0xb3bab4,black=0x212326,shirt=0x3269a1,skin=0xb87850,linen=0xffe1a1;
  const wheels=[];
  // 踏板車、後貨架和綁繩的菜籃。
  for(const z of [-.621,.604]){
    const wheel=group(bike,0,.24,z);
    ring(wheel,black,0,0,0,.182,.061,16);
    axle(wheel,rim,0,0,0,.132,.106,14);
    axle(wheel,0x505353,0,0,0,.105,.112,12);
    axle(wheel,rim,0,0,0,.048,.151,10);
    for(let i=0;i<3;i++)box(wheel,rim,0,0,0,.12,.23,.027,i*PI/3);
    bake(wheel);wheels.push(wheel);
  }
  box(bike,black,0,.286,0,.41,.095,.93);
  blob(bike,paint,0,.503,.38,.275,.255,.5);
  box(bike,black,0,.731,.331,.452,.131,.78,-.023);
  box(bike,rim,0,.761,.775,.5,.05,.27);
  box(bike,0xff4122,0,.585,.827,.256,.103,.06);
  box(bike,0xa23623,0,.903,.692,.52,.25,.375);
  for(let i=0;i<3;i++)box(bike,0xd9592c,0,.834+i*.092,.692,.544,.025,.4);
  for(const s of [-1,1]){
    rod(bike,rim,[s*.09,.23,-.62],[s*.09,.69,-.48],.034,.042);
    box(bike,0x23352a,s*.155,.933,.692,.022,.256,.414);
    rod(bike,black,[s*.14,.98,-.463],[s*.3,1.18,-.439],.013);
    blob(bike,0x2f3233,s*.318,1.188,-.438,.087,.056,.036);
    blob(bike,0xff8a1c,s*.17,.8,-.524,.05,.043,.049);
  }
  box(bike,paint,0,.625,-.43,.356,.66,.165,.19);
  blob(bike,paint,0,.483,-.613,.127,.065,.286);
  axle(bike,black,0,1,-.38,.029,.69);
  blob(bike,paint,0,1,-.451,.204,.113,.146);
  blob(bike,linen,0,1,-.552,.134,.08,.064);
  box(bike,0x37383a,.198,.29,.531,.164,.165,.544,-.14);
  // 長袖工作服、毛巾、雨鞋與有帽簷的半罩帽。
  for(const s of [-1,1]){
    rod(bike,0x263446,[.122*s,.829,.16],[.163*s,.697,-.186],.114,.086);
    rod(bike,0x253749,[.163*s,.708,-.188],[.152*s,.412,-.11],.082,.062);
    rod(bike,0x27302d,[.153*s,.569,-.147],[.152*s,.374,-.106],.079,.065);
    blob(bike,0x302e28,.158*s,.383,-.159,.075,.067,.149);
  }
  rod(bike,shirt,[0,.808,.146],[0,1.314,-.016],.189,.222,10);
  blob(bike,shirt,0,1.297,-.01,.244,.109,.181);
  rod(bike,skin,[0,1.294,0],[0,1.509,-.025],.083);
  blob(bike,0xf4f2e5,0,1.366,0,.178,.064,.152);
  box(bike,0xf4f2e5,-.087,1.269,-.213,.076,.244,.026,-.13);
  blob(face,skin,0,0,-.034,.116,.15,.124);
  blob(face,0x936343,0,-.05,-.156,.026,.03,.018);
  box(face,0x292929,0,.002,-.13,.202,.044,.037);
  blob(face,0xf0ba49,0,.086,0,.161,.14,.163);
  box(face,0x322c2b,0,.061,-.135,.287,.021,.182,-.08);
  rod(bike,shirt,[.183,1.321,-.019],[.274,1.107,-.13],.073,.06);
  rod(bike,shirt,[.274,1.107,-.13],[.279,1.01,-.37],.06,.043);
  blob(bike,skin,.28,1.002,-.381,.054,.05,.062);
  rod(arm,shirt,[0,0,0],[-.086,-.204,-.102],.074,.06);
  const fore=group(arm,-.086,-.204,-.102);
  rod(fore,shirt,[0,0,0],[0,-.09,-.218],.062,.043);
  blob(fore,skin,0,-.104,-.253,.05,.046,.065);
  for(const part of [bike,arm,fore,face])bake(part);
  return (actor,time,travel)=>{
    face.rotation.y=-actor.look*.9;
    arm.rotation.z=-actor.wave*1.3;
    fore.rotation.x=actor.wave*1.95;
    fore.rotation.y=actor.wave*(.42+.48*sin(9*time));
    for(const wheel of wheels)wheel.rotation.x=-travel/.24;
  };
}

function addPasture(scene,f,pasture){
  const groupRoot=group(scene),keeperRoot=group(groupRoot);
  const man=pasture.keeper?makeStockman(keeperRoot):null;
  const {animals,keeper}=pasture,N=animals.length;
  const white=0xffffff,leather=0xc4ad96,dark=0x281f1c;
  // 每種活動部位只送出一次繪製，避免每頭牛都獨立繪製十多個零件。
  const batches=[];
  function part(draw,count=N,tinted=true){
    const shape=new T.Group();
    draw(shape);bake(shape);
    const mesh=new T.InstancedMesh(shape.children[0].geometry,solid,count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(tinted)for(let i=0;i<count;i++)mesh.setColorAt(i,C(animals[floor(i*N/count)].coat));
    mesh.frustumCulled=false;
    batches.push(mesh);groupRoot.add(mesh);return mesh;
  }
  const body=part(m=>{
    blob(m,white,0,1.03,.04,.433,.505,.9);
    blob(m,0xf5e8db,0,1.073,.52,.396,.456,.415);
    blob(m,white,0,1.073,-.453,.397,.493,.431);
    blob(m,white,0,1.413,-.415,.272,.191,.312);
    blob(m,leather,0,.839,-.589,.174,.28,.24);
    for(const s of [-1,1]){
      blob(m,0xf9f1e9,.226*s,.83,.542,.177,.348,.252);
      blob(m,0xefe3d8,.213*s,.928,-.496,.159,.31,.199);
    }
  });
  const head=part(m=>{
    rod(m,0xf6eee7,[0,0,0],[0,.092,-.67],.336,.179,9);
    blob(m,leather,0,-.124,-.262,.145,.203,.287);
    blob(m,white,0,.033,-.754,.211,.252,.253);
    rod(m,0xf6e4ce,[0,0,-.791],[0,-.295,-1.005],.192,.135,8);
    for(const s of [-1,1])blob(m,0xe2c2a1,.241*s,.072,-.697,.184,.061,.081).rotation.z=-.24*s;
  });
  const muzzle=part(m=>{
    blob(m,0x46332d,0,-.307,-1.013,.161,.116,.131);
    for(const s of [-1,1]){
      blob(m,0x211811,s*.069,-.286,-1.112,.033,.021,.028);
      blob(m,0x1d1816,s*.16,.039,-.872,.042,.039,.043);
    }
  },N,false);
  let adults=0;
  const hornIndex=animals.map(a=>a.size>.8?adults++:-1);
  const horns=part(m=>{
    for(const s of [-1,1]){
      rod(m,0xe0c5a0,[.127*s,.178,-.731],[.31*s,.257,-.692],.059,.037,6);
      rod(m,0x675241,[.31*s,.257,-.692],[.366*s,.381,-.67],.038,.006,6);
    }
  },adults,false);
  const upper=part(m=>rod(m,0xf4e6d5,[0,0,0],[0,-1,0],.113,.063,6),4*N);
  const lower=part(m=>{
    rod(m,leather,[0,0,0],[0,-1,0],.071,.042,6);
    blob(m,0x51463f,0,-.993,-.022,.071,.138,.096);
  },4*N);
  const tail=part(m=>{
    rod(m,white,[0,0,0],[0,-.753,.11],.045,.022,5);
    blob(m,0x4e3828,0,-.793,.11,.046,.14,.046);
  });
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false,opacity:.69}),N+(keeper?1:0));
  shadows.frustumCulled=false;
  batches.push(shadows);groupRoot.add(shadows);
  const root=new T.Object3D(),local=new T.Object3D(),combined=new T.Matrix4();
  const near=V(),far=V(),down=V(0,-1,0),leg=V();
  function mount(a,index,size){
    const x=a.x,z=a.z,u=sin(a.h),v=-cos(a.h),r=.56*size;
    const front=f.height(x+r*u,z+r*v),back=f.height(x-r*u,z-r*v);
    const slope=atan2(front-back,2*r);
    const across=atan2(f.height(x-v*.42,z+u*.42)-f.height(x+v*.42,z-u*.42),.84);
    root.position.set(x,(front+back)*.5,z);
    root.rotation.set(slope,-a.h,across,'YXZ');
    root.scale.setScalar(size);
    root.updateMatrix();
    local.position.set(0,.042,0);
    local.rotation.set(-PI/2,0,0);
    local.scale.set(a===keeper?1.59:2.04,3.68,1);
    local.updateMatrix();
    shadows.setMatrixAt(index,combined.multiplyMatrices(root.matrix,local.matrix));
  }
  function limb(part,i,from,to){
    local.position.copy(from);leg.subVectors(to,from);
    local.scale.set(1,leg.length(),1);
    local.quaternion.setFromUnitVectors(down,leg.normalize());
    local.updateMatrix();
    part.setMatrixAt(i,combined.multiplyMatrices(root.matrix,local.matrix));
  }
  function pose(a,i,t){
    mount(a,i,a.size);
    const w=a.walk,p=a.step,cycle=t*.83+a.seed;
    const bob=.019*w*sin(p*2)+.009*sin(cycle*2);
    local.scale.setScalar(1);
    local.position.set(0,bob,0);local.rotation.set(0,0,.019*w*cos(p));
    local.updateMatrix();body.setMatrixAt(i,combined.multiplyMatrices(root.matrix,local.matrix));
    // 農路上的牛沒有草可吃。小牛有較寬的額頭，還沒有成牛的長角。
    const grazing=a.lag?0:(1-a.alert)*smooth(-.8,.04,sin(cycle*.59));
    if(hornIndex[i]<0)local.scale.set(1.14,1.055,1.015);
    local.position.set(0,1.157+bob,-.51);
    const calling=a===pasture.speaker?smooth(0,.35,pasture.fade):0;
    local.rotation.set(.085*a.alert+.145*calling+.044*w*sin(2*p)-grazing*(1.02+.043*sin(4*cycle)),
      -.69*a.look+.12*sin(cycle),.038*sin(2*cycle),'YXZ');
    local.updateMatrix();
    head.setMatrixAt(i,combined.multiplyMatrices(root.matrix,local.matrix));
    muzzle.setMatrixAt(i,combined);
    if(hornIndex[i]>=0)horns.setMatrixAt(hornIndex[i],combined);
    local.scale.setScalar(1);
    local.position.set(0,1.31+bob,.822);
    local.rotation.set(-.193-.103*sin(cycle),0,.14*sin(2*cycle)+.52*sin(7*cycle)*max(0,sin(cycle*.7))**6);
    local.updateMatrix();tail.setMatrixAt(i,combined.multiplyMatrices(root.matrix,local.matrix));
    for(let k=0;k<4;k++){
      // 四拍步態。支撐期蹄子相對地面固定，抬蹄時再前擺。四蹄分別取地高。
      const side=k%2?1:-1,hind=k<2;
      const u=(p/TAU+(k%2)*.5+(hind?0:.77))%1;
      const swing=clamp((u-.61)/.39);
      const stride=(u<.61?u-.305:.305-.61*smooth(0,1,swing))*TAU/4.35;
      const x=.218*side,z=hind?.56:-.507,foot=z+w*stride;
      near.set(x,0,foot).applyMatrix4(root.matrix);
      const y=(f.height(near.x,near.z)-near.y)/a.size+.052+.131*w*sin(swing*PI);
      near.set(x,.858+bob,z);
      far.set(x,.438+bob*.4+y*.47,z+.42*(foot-z)+(hind?1:-1)*(.064+.12*w*sin(PI*swing)));
      limb(upper,4*i+k,near,far);
      near.set(x,y,foot);limb(lower,4*i+k,far,near);
    }
  }
  // 直接以西口牧徑和海側草場的範圍判斷。動態實例不沿用第一幀的包圍球。
  const view=new T.Frustum(),west=new T.Sphere(V(-79,11,19),30),coast=new T.Sphere(V(-61,9,-90),19);
  let last=-1;
  return (rider,overview,camera)=>{
    if(overview)groupRoot.visible=true;
    else{
      view.setFromProjectionMatrix(combined.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      groupRoot.visible=view.intersectsSphere(west)||view.intersectsSphere(coast);
      if(!groupRoot.visible)return;
    }
    const time=pasture.time;
    // 全景暫停，遠處降低更新頻率。只在玩家附近逐幀計算接地。
    if(time===last)return;
    const dist=min(hypot(rider.x+80,rider.z-20),hypot(rider.x+59,rider.z+90));
    if(last>=0&&!overview&&dist>64&&time-last<.1)return;
    last=time;
    if(keeper){
      mount(keeper,N,1);
      keeperRoot.position.copy(root.position);
      keeperRoot.rotation.set(root.rotation.x,root.rotation.y,0,'YXZ');
      man(keeper,time,keeper.travel);
    }
    for(let i=0;i<N;i++)pose(animals[i],i,time);
    for(const b of batches)b.instanceMatrix.needsUpdate=true;
  };
}
