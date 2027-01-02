// 合併靜態地標，風機與高架車流獨立更新。
function addLandmarks(world,f,shade,pasture){
  const {height,highway,hash,nx,nz,x0,z0,step,offset,H}=f;
  const fixed=group(world),rotors=[],ivory=0xf5ecd9;
  // 靜態遮蔽預烘入地表，避免草叢、車底和圍欄看起來漂浮。
  function shadowAt(x,z,w,d,alpha){
    const cx=(x-x0)/step,cz=(z-z0)/step,rx=w/step,rz=d/step;
    for(let j=max(0,floor(cz-rz));j<=min(nz-1,cz+rz);j++)
      for(let i=max(0,floor(cx-rx));i<=min(nx-1,cx+rx);i++){
        const v=1-((i-cx)/rx)**2-((j-cz)/rz)**2;
        if(v>0)shade[j*nx+i]=max(shade[j*nx+i],alpha*v);
      }
  }
  for(const [x,z] of [[-271,-203],[-60,-264],[246,-270]]){
    const base=height(x,z),y=base+67;
    rod(fixed,ivory,[x,base-1,z],[x,y,z],1.72,.85,12);
    box(fixed,ivory,x,y,z,2.5,2.7,6);
    const rotor=group(world,x,y,z+3.6);
    rotor.scale.setScalar(1.27);
    blob(rotor,ivory,0,0,0,1.65,1.65,1.97);
    for(let k=0;k<3;k++){
      const a=k*TAU/3,pt=(r,s)=>[sin(a)*r+cos(a)*s,cos(a)*r-sin(a)*s,0];
      rod(rotor,ivory,pt(1,0),pt(5,.17),.48,1,6);
      rod(rotor,ivory,pt(5,.17),pt(21,-.5),1,.39,6);
      rod(rotor,0xcc553a,pt(21,-.5),pt(24,-.76),.39,.24,6);
      rod(rotor,ivory,pt(24,-.76),pt(26,-1),.24,.09,6);
    }
    bake(rotor);rotor.rotation.z=x;rotors.push(rotor);
  }
  // 山側往海依序為池塘、台 15 平面道路、台 61 高架、另一側平面道路、北堤沙灘。
  // 分段跟隨海岸緩彎。地面標線和橋墩使用同一條中心線。
  function span(x,x2,y,dz,w,h,c){
    const a=highway(x),b=highway(x2);
    box(fixed,c,(x+x2)*.5,y,(a+b)*.5+dz,hypot(x2-x,b-a)+.04,h,w,0,-atan2(b-a,x2-x));
  }
  for(let x=-976;x<976;x+=16){
    if(abs(x)>304){
      span(x,x+16,3.9,0,45,1,0x999382);
      span(x,x+16,4.44,15,7,.1,0x545357);
      span(x,x+16,4.44,-15,7,.1,0x545357);
    }
    span(x,x+16,10.6,0,21,1.7,0x85817a);
    span(x,x+16,11.5,0,20,.16,0x484a49);
    span(x,x+16,12,0,.6,1,0xc8c4b7);
    for(const side of [-1,1]){
      span(x,x+16,11.9,10.1*side,.52,.95,0xc8c4b7);
      span(x,x+16,11.6,9*side,.14,.05,ivory);
      span(x,x+6,11.6,4.8*side,.15,.05,ivory);
    }
    if(x%32===0){
      box(fixed,0x948e82,x,7,highway(x),2,6.5,4.5);
      box(fixed,0xada696,x,9.2,highway(x),2.7,1.6,16);
    }
  }
  // 西面北堤、煤倉群及輸送廊道，遠景水平距離壓縮。由南面草徑朝西望可見淡藍倉頂。
  box(fixed,0x737570,-343,.88,-256,445,7,174);
  box(fixed,0x8e8576,-123,2,-280,7,7,131);
  for(let j=0;j<4;j++){
    const x=-143-42*j;
    box(fixed,0x97988f,x,4.65,-254,36,.62,148);
    box(fixed,0x70766d,x,4.96,-298,35,.1,1);
    box(fixed,0x70766d,x,4.96,-202,35,.1,1);
    for(let k=0;k<7;k++){
      const z=-219-k*10;
      blob(fixed,k%3?0xa4a69f:0xbdbdb6,x,4.7,z,9,2+hash(k,j)*4,7);
    }
  }
  // 北堤風機後方的沿海防風林與安檢所之間留出沙地。
  for(let j=0;j<68;j++){
    const x=106+hash(j,70)*127,z=-205-hash(j,78)*52;
    const r=3.2+hash(j,93)*4;
    blob(fixed,j%2?0x385439:0x4c663e,x,5.7,z,r,r*1.1,r);
    shadowAt(x+2,z+2,r*1.4,r*1.4,82);
  }
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const x=-346-41*i,z=-237-43*j;
    rod(fixed,0xa0b8af,[x,3,z],[x,16,z],20,20,18);
    rod(fixed,0x77918a,[x,16,z],[x,24,z],20,20,18);
    rod(fixed,0xc3c6c5,[x,24,z],[x,53,z],20,20,18);
    rod(fixed,0x91b2cd,[x,53,z],[x,61,z],20.6,11.8,18);
    box(fixed,0x8496a6,x,62,z,4,3,5);
  }
  box(fixed,0x778692,-429,64,-257,196,3,6);
  box(fixed,0x9fa6ab,-329,32,-257,10,63,12);
  // 海側安檢所、林帶旁紅頂小屋、場地西側牧棚和草場。
  for(const [x,z,w,d,h,roof] of [[55,-205,16,35,7,0xbc9d7b],[39,-218,21,12,5,0xcec6b4],
      [256,-208,14,18,5,0xc34e41],[-189,42,34,12,5,0x983e32],[-166,52,19,9,4,0x8b9995]]){
    const y=height(x,z);
    shadowAt(x+1,z+1,w*.77,d*.76,110);
    box(fixed,0xbbbaa4,x,y+h*.45,z,w,h*1.1,d);
    box(fixed,roof,x,y+h,z,w+1,.54,d+1);
    for(let i=-1;i<2;i++)box(fixed,0x4c5650,x+i*w*.26,y+h*.4,z-d*.5,w*.19,h*.8,.12);
  }
  for(let i=0;i<13;i++){
    const x=-162-38*hash(i,43),z=-32+56*hash(i,17),y=height(x,z);
    shadowAt(x,z,1.55,1.1,99);
    const c=[0x995432,0xae6538,0x753d25,0x6d4933][i%4],dir=i%3?-1:1;
    blob(fixed,c,x,y+1,z,.93,.58,.39);
    const head=x+dir*1.02,yh=y+(i%4?.45:1.12);
    rod(fixed,c,[x+dir*.5,y+1,z],[head,yh,z],.31,.22,6);
    blob(fixed,c,head,yh,z,.33,.32,.21);
    for(const side of [-1,1]){
      for(const leg of [-1,1])box(fixed,c,x+.57*leg,y+.38,z+.22*side,.135,.86,.14);
      rod(fixed,ivory,[head,yh+.16,z+side*.12],[head,yh+.3,z+side*.31],.056,.01,4);
    }
  }
  for(let z=-125;z<85;z+=24){
    const x=f.access(z)-6,y=height(x,z);
    rod(fixed,0x77736b,[x,y-.2,z],[x,y+7.6,z],.18,.11,6);
    box(fixed,0x48433b,x,y+7,z,1.86,.12,.14);
    if(z+24<85){
      const bx=f.access(z+24)-6,by=height(bx,z+24);
      pipe(fixed,0x423f37,[[x,y+7,z],[(x+bx)*.5,(y+by)*.5+6.35,z+12],[bx,by+7,z+24]],.037,4);
    }
  }
  for(const z of [14,17,20,23,46,49,52]){
    const x=f.access(z)+5.1;
    box(fixed,0x9c9686,x,height(x,z)+.38,z,.65,1,2.65,0,.18);
  }
  // 支援車停在入口緩台的側邊，保留車道。
  for(const [x,z,c] of f.parked){
    const y=height(x,z);
    shadowAt(x+.35,z+.44,2.25,3.65,150);
    box(fixed,c,x,y+.84,z,1.96,.85,4.8);
    box(fixed,0x354149,x,y+1.46,z+.64,1.72,.73,2.4);
    box(fixed,c,x,y+1.86,z+.64,1.85,.105,2.5);
    box(fixed,0x252b2c,x,y+1.23,z-1.32,1.7,.13,1.9);
    for(const s of [-1,1]){
      box(fixed,c,x+s*.88,y+1.46,z+.61,.1,.72,.17);
      box(fixed,0xff4916,x+s*.73,y+.92,z-2.42,.26,.24,.05);
      for(const a of [-1,1])axle(fixed,0x29292b,x+s*.97,y+.41,z+1.51*a,.42,.31,10);
    }
  }
  // 海側草坡的半埋圓堡。保留狹長射口和覆草屋頂。
  {
    const x=-87,z=-86,y=height(x,z),wall=0x625f4e;
    rod(fixed,wall,[x,y-1.3,z],[x,y+.82,z],2.64,2.53,18);
    rod(fixed,0x25271f,[x,y+.81,z],[x,y+1.12,z],2.39,2.39,18);
    rod(fixed,wall,[x,y+1.11,z],[x,y+1.52,z],2.58,2.53,18);
    for(let k=0;k<8;k++){
      const a=k*TAU/8,dx=sin(a),dz=cos(a);
      box(fixed,wall,x+2.41*dx,y+.97,z+2.41*dz,.78,.33,.26,0,a);
      blob(fixed,0x777c41,x+dx,y+1.46,z+dz,1.5,.24,1.48)
    }
    shadowAt(x,z,3.5,3.4,120)
  }
  addRavine(world,f,shadowAt);
  bake(fixed);

  // 只在緩坡和車轍外佈置植被。相同幾何使用 GPU instancing。
  const grass=new T.BufferGeometry(),blades=[];
  for(let i=0;i<7;i++){
    const x=hash(i,50)-.5,z=hash(i,18)-.5;
    blades.push(x-.085,0,z-.03,x+.085,0,z+.03,x*1.3+.21,.36+hash(i,20)*.52,z*1.45);
  }
  grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  const rock=C(0xd3bfa2),grassTip=C(0xcbd574),crown=C(0x779033);
  const scale=new T.Object3D(),tone=C(0xffffff);
  function scatter(count,geo,material,kind){
    const batch=new T.InstancedMesh(geo,material,count);
    let used=0;
    for(let i=0;i<count;i++){
      // 一部分小物件集中在環線兩側，從車上也看得出地表尺度。
      let x=(hash(i,kind+70)-.5)*566,z=hash(i,kind+80)*327-134;
      if(i%4===1){
        const path=f.paths[f.south+(i>>2)%4];
        const a=path.line[floor(hash(i,kind+914)*path.line.length)];
        const k=(hash(i,kind+98)-.5)*20;
        x=a.x-k*a.dz;z=a.z+k*a.dx;
      }else if(i%4===0){
        const line=f.paths[(i>>2)%3?0:f.ledge].line;
        const a=line[floor(hash(i,kind+951)*line.length)];
        const k=(hash(i,kind+98)-.5)*14;
        x=a.x-k*a.dz;z=a.z+k*a.dx;
      }
      // 遠景網格會在渲染時延伸。只在未延伸的範圍放置依地面取高的實體。
      if(abs(x)>f.nearX-step||z>f.nearZ-step)continue;
      const n=round((x-x0)/step)+nx*round((z-z0)/step),d=abs(offset[n]);
      if(z<highway(x)+21||d<f.width[n]+(kind===0?.34:kind===1?-.45:1.6)||
        kind!==0&&pasture.reserve(x,z)||
        x<-143&&x>-217&&z>-43&&z<62||hypot(x+87,z-43)<15||f.inPond(x,z)||f.wet(x,z)||
        hypot(x-f.cave.x,z-f.cave.z)<(kind===2?23:10)||kind===2&&hypot(x+138,z-309)<26)continue;
      const slope=hypot(H[n+1]-H[n-1],H[n+nx]-H[n-nx])/(2*step);
      const rand=hash(i,kind+210),size=hash(i,kind+323);
      scale.position.set(x,height(x,z)-.05,z);
      scale.rotation.set(0,rand*TAU,0);
      if(kind===1){
        const r=(.07+size**4*.46)*smooth(.6,4,d)*(1-.61*f.clearing[n]/255);
        scale.scale.set(r,r*(.4+rand*.42),r*.81);
        tone.setHex(0x776455).lerp(rock,rand);
      }else{
        const density=f.noise(x,z,14)*.36+f.noise(x,z,6)*.28+.78;
        const grove=f.woods[n]/255;
        if(slope>1.12+grove*.7||rand>density*(1-f.clearing[n]/255)+grove*.25)continue;
        if(kind===0){
          // 濕地長草、海風矮草、草徑兩側成片芒草。
          const reeds=z<-89&&hypot((x-20)*.73,z+116)<26;
          const patch=smooth(-.22,.45,f.noise(x,z,9)+.36*f.noise(x,z,3));
          const s=(.24+size*.71)*(reeds?1.85:z>38?.85+patch*.85:.56+patch*.48);
          scale.scale.set(s,s*(.6+rand*.6),s*.92);
          tone.setHex(reeds?0x48652b:0x52602e).lerp(grassTip,patch*.49+size*.27);
        }else{
          if(x>-6&&x<57&&z<-86&&z>-136)continue;
          if(z<30&&grove<.15&&rand>.24)continue;
          const s=min(d-f.width[n]-.65,.37+size*1.14+grove*(1.9+size*3));
          shadowAt(x+.31*s,z+.42*s,1.52*s+.5,1.5*s+.5,102);
          scale.position.y+=s*.18;
          scale.scale.set(s,s*(.63+rand*.49),s*.91);
          tone.setHex(0x203820).lerp(crown,rand*.78);
        }
      }
      scale.updateMatrix();
      batch.setMatrixAt(used,scale.matrix);
      batch.setColorAt(used++,tone);
    }
    batch.count=used;world.add(batch);
  }
  scatter(43000,grass,new T.MeshBasicMaterial({side:T.DoubleSide}),0);
  scatter(5700,new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),1);
  scatter(6800,new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),2);
  // 海側高架車流只在遠景出現。車體、車窗與底盤共用一次繪製。
  const traffic=new T.InstancedMesh(boxGeo,new T.MeshLambertMaterial(),48);
  traffic.frustumCulled=false;
  world.add(traffic);
  let elapsed=0;
  const paint=[0xd6d6d2,0x80909d,0xbb5934,0xd8c6a5];
  for(let i=0;i<traffic.count;i++)traffic.setColorAt(i,tone.setHex(i%3===0?0x232b2c:i%3===1?paint[floor(i/3)%4]:0x405660));
  return seconds=>{
    elapsed+=seconds;
    for(const rotor of rotors)rotor.rotation.z+=.51*seconds;
    for(let i=0;i<16;i++){
      const dir=i%2?1:-1,lane=i%4<2?6.8:2.8,truck=i%5===0;
      const x=dir*((i*81+hash(i,61)*41+elapsed*(lane>5?20:26))%1296-648);
      const z=highway(x)+dir*lane;
      scale.rotation.y=-atan2(highway(x+1)-highway(x-1),2);
      for(let j=0;j<3;j++){
        const y=j===0?.29:j===1?(truck?1.52:.82):(truck?1.62:1.43);
        scale.position.set(x+(j===2?dir*(truck?3.6:.32):0),11.6+y,z);
        scale.scale.set(j===2?(truck?1.15:2.7):truck?9:4.5,j===1&&truck?2.12:.58,truck?2.4:1.86);
        scale.updateMatrix();traffic.setMatrixAt(i*3+j,scale.matrix);
      }
    }
    traffic.instanceMatrix.needsUpdate=true;
  };
}
