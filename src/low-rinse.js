// 自助洗車短槍。握把下緣和風槍共用軟管接頭座標，局部 -Z 為出水方向。
function rinsePistol(parent){
 const gun=group(parent),trim=0x24b9af,grip=0x203137,brass=0xd5a152;
 rod(gun,grip,[0,0,.02],[0,0,.29],.038,.029,14);
 rod(gun,steel,[0,0,0],[0,0,.076],.029,.042,16);
 rod(gun,trim,[0,0,.012],[0,0,.061],.046,.046,16);
 for(let i=0;i<3;i++)rod(gun,grip,[0,0,.022+.013*i],[0,0,.027+.013*i],.047,.047,16);
 rod(gun,brass,[0,0,-.003],[0,0,.006],.017,.018,12);
 rod(gun,0x102126,[0,0,-.004],[0,0,0],.011,.011);
 box(gun,trim,0,.013,.211,.064,.052,.17);
 rod(gun,grip,[0,0,.25],[0,-.135,.30],.04,.032);
 rod(gun,trim,[0,-.011,.19],[0,-.105,.244],.014);
 rod(gun,brass,[0,-.129,.298],[0,-.17,.314],.022,.019);
 bake(gun);
 return gun
}
// 先沖上緣，再掠過下方車殼與外胎。以各車的座高、輪徑與軸距估算落點。
function rinsePath(m,side){
 const {l,seat,frontR:f,rearR:r}=m;
 if(side%2){
  const front=side===3,h=front?m.steer.position.y:seat,radius=front?f:r;
  const end=front?l:l+.22;
  return [[0,-.15,h,end],[.19,.14,h-.035,end],[.33,.09,h-.11,end+.04],
   [.48,-.08,radius*2+.09,l+.19],[.62,.07,radius*1.86,l+radius*.57],
   [.82,-.048,radius*1.12,l+radius],[1,.043,radius*.45,l+radius*.83]]
 }
 const sign=side===2?-1:1;
 return [[0,-l-.09,seat+.05,.105],[.15,-.24,seat+.09,.2],[.32,l+.16,seat,.11],
  [.40,l+.18,r*1.72,.087],[.47,l+.16,r*.47,.076],[.53,l-.16,r*.68,.1],
  [.61,.16,seat*.63,.166],[.69,-.29,seat*.59,.177],
  [.79,-l-.13,f*1.77,.084],[.88,-l-.23,f*.60,.08],[1,-l+.19,f*.41,.08]]
  .map(([t,z,y,x])=>[t,sign*z,y,x])
}
function rinseFace(m,side,w,h){
 const path=rinsePath(m,side);
 // 水流離開落點後沿原位置下淌。預先取樣，避免飛濺跟著槍口橫移。
 const drops=Array.from({length:420},(_,i)=>{
  const t=i/420,p=washTarget(path,t,{}),splash=i%4===0;
  return {t,x:p.depth+.014,y:p.y+.026*sin(i*4.31),z:p.z+.034*sin(i*7.9),
   vx:splash?.23+.44*abs(sin(i*2.8)):.052,vy:splash?.59*cos(i*5.2):-.23,
   vz:(splash?.58:.07)*sin(i*3.2),size:.008+.009*abs(sin(i*32.7)),splash}
 });
 return {path,drops,...faceSweep(path,side,w,h)}
}
// 固定一個可重用的水柱網格。槍口切線沿初速，出水後受重力下墜。
function rinseJet(mount,wand,pointTool,put){
 const length=20,sides=8,geometry=new T.BufferGeometry(),idx=[];
 const pos=new T.BufferAttribute(new Float32Array((length+1)*sides*3),3).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<length*sides;i++){
  const j=i%sides===sides-1?i-sides+1:i+1;
  idx.push(i,j,j+sides,i,j+sides,i+sides)
 }
 geometry.setIndex(idx);geometry.setAttribute('position',pos);
 const stream=mesh(mount,geometry,new T.MeshBasicMaterial({color:0xade7ff,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}));
 stream.name='Rinse stream';stream.frustumCulled=false;stream.visible=false;
 function draw(s,clock){
  const {depth,z,y,force,drops,passTime,passSeconds}=s;
  // 預設從正側面看車，手腕斜向掃過，避免槍口和落點在畫面上重疊。
  const dx=.53+.14*(1-force),dy=.34+.11*(1-force),dz=-.38-.16*z;
  const sag=4.905*(dx/3.8)**2;
  wand.position.set(depth+dx,y+dy,z+dz);
  wand.scale.setScalar(smooth(0,.28,force));
  pointTool(depth+2*dx,y+2*dy-sag,z+2*dz);
  stream.visible=true;stream.material.opacity=.67*force;
  for(let i=0;i<=length;i++){
   const u=i/length,v=1-u,r=(.011+.006*u+.002*sin(41*u-25*clock)*u)*force;
   const h=y+dy*v+sag*u*v;
   for(let j=0;j<sides;j++){
    const a=TAU*j/sides;
    pos.setXYZ(i*sides+j,depth+dx*v,h+r*sin(a),z+dz*v+r*cos(a))
   }
  }
  pos.needsUpdate=true;
  for(let i=0;i<126;i++){
   const u=(clock*6.9+i*.618034)%1,v=1-u,r=.008+.036*u*u*abs(sin(i*5.26));
   put(depth+dx*v,y+dy*v+sag*u*v+r*sin(i*2.3),z+dz*v+r*cos(i*2.3),.007+.006*u,.77*force,1.84)
  }
  for(const d of drops){
   const a=(passTime-d.t)*passSeconds;
   if(a<0)break;
   if(a>.66)continue;
   const h=d.y+d.vy*a-(d.splash?4.905:2.85)*a*a;
   const x=d.x+d.vx*a,zz=d.z+d.vz*a;
   if(h<0){
    if(h>-.23)put(x-h*.22,.012-h*(.23+h),zz,.016,force*.5,1.65);
    continue
   }
   const kind=d.t%.1<s.mud*.025?3:1.63;
   put(x,h,zz,d.size,force*.77,kind);
   if(!d.splash)for(let k=1;k<=3;k++)put(x,h+k*(.006+.012*a),zz,d.size*.8,force*(.65-.13*k),kind)
  }
 }
 return {draw,stream}
}
