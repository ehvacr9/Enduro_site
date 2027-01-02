// 嘉寶溪谷。洞軸局部 +Z 朝外，和溪床、水位與擋牆碰撞共用基準。
function addRavine(world,f,shadowAt){
  const {cave,cavePoint,height,hash}=f;
  const mouth=group(world,cave.x,cave.y,cave.z);
  mouth.rotation.y=cave.angle;
  const r=2.7,spring=2.05,ash=0x777365;
  const face=new T.Shape();
  face.moveTo(-4.25,-.6);face.lineTo(-r,-.6);face.lineTo(-r,spring);
  face.absarc(0,spring,r,PI,0,true);
  face.lineTo(r,-.6);face.lineTo(4.25,-.6);face.lineTo(4.25,6);face.lineTo(-4.25,6);face.closePath();
  mesh(mouth,new T.ExtrudeGeometry(face,{depth:.68,curveSegments:14,bevelEnabled:false}),ash,0,0,-.64);
  // 暗部逐節收光，讓洞內也看得見模板縫和拱頂的曲率。
  const lining=[0x554f43,0x35342d,0x222420,0x121512,0x070a08];
  for(let j=0;j<5;j++){
    const z=-1.6-j*2;
    for(const side of [-1,1])box(mouth,lining[j],side*2.9,.8,z,.41,2.6,2.01);
    for(let k=0;k<18;k++){
      const a=(k+.5)*PI/18;
      box(mouth,lining[j],2.87*cos(a),spring+2.87*sin(a),z,.39,.56,2.01,0,0,a)
    }
    const [x,w]=cavePoint(0,z);
    shadowAt(x,w,5,6,185+j*17)
  }
  box(mouth,new T.MeshBasicMaterial({color:0x060706,fog:false}),0,2.3,-9.4,7,6,.6);
  for(const side of [-1,1]){
    // 八字翼牆往外漸低，壓頂局部長苔。
    const wing=group(mouth,side*3.02,0,0);
    wing.rotation.y=side*Math.atan(.27);
    const sidewall=new T.Shape();
    sidewall.moveTo(0,-.5);sidewall.lineTo(5.1,-.5);sidewall.lineTo(5.1,.73);
    sidewall.lineTo(0,5.42);sidewall.closePath();
    const wall=mesh(wing,new T.ExtrudeGeometry(sidewall,{depth:.54,bevelEnabled:false}),0x686353,.27,0,0);
    wall.rotation.y=-PI/2;
    box(wing,0x78813c,0,3.11,2.55,.61,.17,6.96,.744);
    bake(wing);
    for(let i=0;i<23;i++){
      const x=side*(2.77+i*.062),h=.3+hash(i,24)*3.2;
      box(mouth,[0x5b594a,0x686353,0x83816e][i%3],x,5.86-h*.5,.05,.05+hash(i,16)*.13,h,.03)
    }
    for(let j=0;j<5;j++)for(let i=0;i<2;i++)
      box(mouth,0x39372e,side*(3.36+i*.62),.6+j*1.01,.06,.056,.061,.02)
  }
  // 以帶土的植生邊坡包覆涵洞上方，洞口保留淨空。
  for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
    const x=i*2.35,z=-2-j*3,h=6.3+j*.9+hash(i,j)*.8;
    blob(mouth,0x504733,x,h-1.05,z,3,1.38,2.35);
    blob(mouth,[0x384f22,0x526828,0x445e24][(i+3+j)%3],x,h,z,2.2,1.04,2.5)
  }
  for(const side of [-1,1])for(let i=0;i<20;i++){
    const x=side*(5.69+hash(i,3*side)*2.82),z=hash(i,6*side)*6.5-2;
    blob(mouth,0x514a35,x,1.76,z,2.12,3.76,2.43);
    blob(mouth,i%2?0x355725:0x4f722c,x,4.44+hash(i,13),z,2.31,1.8,2.58)
  }
  for(let i=0;i<37;i++){
    const x=hash(i,109)*11-5.5,h=(.24+hash(i,38))*(abs(x)>3?3.5:.89);
    rod(mouth,0x474627,[x,6.52,.55],[x+.18,6.4-h,.54],.027,.015,4);
    for(let j=0;j<5;j++)blob(mouth,[0x546e26,0x395b23,0x758b38][(j+i)%3],
      x+.14*sin(j*4),6.48-h*j/5,.53,.14+hash(i,j)*.14,.21,.23)
  }
  // 藤蔓沿擋牆攀下，溪岸兩側以不同高度的灌叢和蕨葉收邊。
  const greens=[0x385825,0x58812d,0x789b39,0x406829,0x6e8c33];
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const v=hash(i,21*side)*5,x=side*(3.4+v*.28),h=5.25-v*.92;
      const length=h*(.17+hash(i,30*side)*.8);
      rod(mouth,0x474627,[x,h,v],[x-side*.38,h-length,v],.024,.012,4);
      for(let j=0;j<9;j++){
        const k=j/9;
        blob(mouth,greens[(i+j)%5],x-side*(k*.38+.18*sin(j*3.5)),h-length*k,v+.27,.25,.21,.27)
      }
    }
    for(let i=0;i<92;i++){
      const v=4+hash(i,401*side)*21,t=side*(3.1+hash(i,405*side)*5);
      const [x,z]=cavePoint(t,v),y=height(x,z);
      if(f.wet(x,z)||f.clearing[round((z-f.z0)/f.step)*f.nx+round((x-f.x0)/f.step)]>235&&abs(t)<4)continue;
      const size=(.23+hash(i,409*side)**2*1.24)*smooth(2.4,5.5,abs(t));
      shadowAt(x,z,size*1.6,size*1.6,105);
      for(let j=0;j<3;j++){
        const w=size*(1-j*.14);
        blob(mouth,greens[(j+i)%5],t+w*.61*sin(i+j*2),y-cave.y+size*(.11+j*.22),v+w*.74*cos(i+j*2),w,w*.67,w)
      }
    }
  }
  // 低矮的圓礫，中央留出前輪能通過的淺水線。
  for(let i=0;i<440;i++){
    const t=hash(i,4)*24-12,v=f.creekCenter(t)+(hash(i,12)-.5)*8;
    const [x,z]=cavePoint(t,v),s=.055+hash(i,44)**3*(abs(t)<1.8?.085:.42);
    blob(mouth,[0x9b876c,0x675d50,0x797769,0xb3a58c][i%4],t,height(x,z)-cave.y,v,s,s*.56,s*.87)
  }
  // 溪灘中央鋪小礫石，較大的石塊僅分布於車轍外。
  for(let i=0;i<320;i++){
    const v=hash(i,541)*17+1,t=(hash(i,547)-.5)*8,[x,z]=cavePoint(t,v);
    const s=.035+hash(i,551)**2*(abs(t)<1.2?.045:.18);
    blob(mouth,[0x736a5e,0x877662,0x685843,0xb3a385][i%4],t,height(x,z)-cave.y,v,s,.49*s,.8*s)
  }
  bake(mouth);
  // 西側上坡的金屬護欄與路旁紅瓦小廟。
  const approach=group(world);
  for(const sign of [-1,1]){
    let prev;
    for(let d=87;d<=108;d+=2){
      const a=f.sample(d,f.south),x=a.x+sign*2.7*cos(a.heading),z=a.z+sign*2.7*sin(a.heading);
      rod(approach,0x99958c,[x,height(x,z)-.65,z],[x,a.y+1,z],.065);
      if(prev)for(const h of [.52,.95])rod(approach,0xb7b9b4,[prev.x,prev.y+h,prev.z],[x,a.y+h,z],.05);
      prev={x,y:a.y,z}
    }
  }
  const temple=group(approach,-156,height(-156,109),109);temple.rotation.y=.77;
  box(temple,0x837561,0,-1.55,0,8.7,3.6,7);
  box(temple,0x983d29,0,1.85,-.65,6.9,3.4,4.1);
  box(temple,0x381d16,0,1.62,1.43,1.92,2.9,.16);
  for(const s of [-1,1]){
    box(temple,0xad4527,0,4.21,s*1.94,8.6,.38,4.34,s*.34);
    for(const x of [1.41,3.15])rod(temple,0xae3122,[s*x,0,2.42],[s*x,3.78,2.42],.18);
    blob(temple,0xf45027,2.21*s,2.9,2.5,.34,.46,.34);
    rod(temple,0xcf8434,[0,5,0],[4.43*s,5.32,0],.15)
  }
  bake(temple);bake(approach);
  // 林間保留草嶺開口與車轍視線。分區實例化，視錐外不繪製。
  const trunk=new T.CylinderGeometry(.47,1,1,5),leaf=new T.IcosahedronGeometry(1,0);
  const mat=new T.MeshLambertMaterial({flatShading:true}),pose=new T.Object3D(),tone=C(0xffffff);
  const sun=C(0x91a63d);
  for(let iz=0;iz<3;iz++)for(let ix=0;ix<4;ix++){
    const trees=[];
    for(let j=0;j<1050;j++){
      const i=(iz*4+ix)*1050+j;
      const x=-402+(ix+hash(i,251))*180,z=104+(iz+hash(i,252))*166;
      const n=round((z-f.z0)/f.step)*f.nx+round((x-f.x0)/f.step);
      const meadow=1-.86*smooth(58,15,hypot(x+138,z-309));
      const grove=f.woods[n]/255*meadow,dist=abs(f.offset[n])-f.width[n];
      if(dist<2.18||hash(i,254)>grove**2*.94||f.clearing[n]>58||hypot(x+156,z-109)<8)continue;
      const s=(.56+hash(i,255)*.7)*(.7+grove*.5);
      trees.push({i,x,z,y:height(x,z),s});
      if(dist<12)shadowAt(x+s,z+s,4.6*s,4*s,126)
    }
    const trunks=new T.InstancedMesh(trunk,mat,trees.length),crowns=new T.InstancedMesh(leaf,mat,trees.length*2);
    trees.forEach(({i,x,y,z,s},k)=>{
      pose.rotation.set(0,hash(i,7)*TAU,0);
      pose.scale.set(.24*s,6.4*s,.24*s);pose.position.set(x,y+2.33*s,z);pose.updateMatrix();
      trunks.setMatrixAt(k,pose.matrix);trunks.setColorAt(k,tone.setHex(0x55422d));
      for(let layer=0;layer<2;layer++){
        const w=(2.3+hash(i,18+layer))*s;
        pose.position.set(x+layer*sin(i)*s,y+(4.75+layer*1.67)*s,z+layer*cos(i)*s);
        pose.scale.set(w,2.52*s,w*.94);pose.updateMatrix();
        crowns.setMatrixAt(k*2+layer,pose.matrix);
        crowns.setColorAt(k*2+layer,tone.setHex(0x193819).lerp(sun,.05+layer*.14+hash(i,259)*.26))
      }
    });
    world.add(trunks,crowns)
  }
}
