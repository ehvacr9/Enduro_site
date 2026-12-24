// 四個作業面皆以面向車的方向為準，x 為離車身中心的深度。
// 節點依序為時間、橫向位置、高度、深度與斜吹方向。依軸距和座高調整，避開輪軸。
function airRoute(m,side){
 const {l,seat,frontR:f,rearR:r}=m,front=side===3;
 if(side%2){
  const top=front?m.steer.position.y:seat+.04,radius=front?f:r;
  const lamp=front?l:l+.22;
  return [
   [0,-.16,top+.025,lamp,1],[.14,.14,top,lamp,1],
   [.23,.12,top-.10,lamp,-.5],[.36,-.11,top-.12,lamp+.04,-1],
   [.46,-.09,2*radius+.10,l+.18,.2],[.59,.09,2*radius+.06,l+.18,1],
   [.72,.055,1.70*radius,l+.72*radius,-.6],
   [.84,-.035,1.24*radius,l+.97*radius,-.4],[1,.035,.58*radius,l+.91*radius,.4]
  ]
 }
 const sign=side===2?-1:1;
 return [
  [0,-l+.17,seat+.17,.22,1],[.10,-.29,seat+.08,.21,1],
  [.24,.23,seat-.01,.14,1],[.35,l+.13,seat+.02,.12,1],
  [.45,l+.16,r*1.57,.09,-.3],[.53,l-.17,r*1.40,.08,-1],
  [.68,.10,seat*.65,.18,-1],[.77,-.21,seat*.55,.19,-1],
  [.88,-l+.17,f*1.50,.10,-1],[.95,-l-.17,f*1.43,.085,-1],
  [1,-l-.23,f*.84,.075,-.3]
 ].map(([t,z,y,x,d])=>[t,z*sign,y,x,d*sign])
}
function washTarget(path,t,out){
 let i=1;while(i<path.length-1&&path[i][0]<t)i++;
 const a=path[i-1],b=path[i],u=clamp((t-a[0])/(b[0]-a[0]));
 // 在接縫放慢，仍保留一點手腕移動速度。
 const k=mix(u,u*u*(3-2*u),.72);
 out.z=mix(a[1],b[1],k);out.y=mix(a[2],b[2],k);
 out.depth=mix(a[3],b[3],k);out.slant=mix(a[4]||0,b[4]||0,k);
 return out
}
// 用相同的槍口路徑預算低壓潤濕或風槍乾燥的時間。暫離後續洗不會重新抽樣。
function faceSweep(path,side,w,h){
 const sign=side===1||side===2?-1:1;
 const samples=Array.from({length:81},(_,i)=>washTarget(path,i/80,{}));
 const direction=new Uint8Array(w*h);
 const sweep=Float32Array.from({length:w*h},(_,i)=>{
  const z=((i%w+.5)/w-.5)*2.5*sign,y=(floor(i/w)+.5)*1.52/h;
  let best=Infinity,at=0;
  for(let j=0;j<samples.length;j++){
   const p=samples[j],d=(z-p.z)**2+(y-p.y)**2;
   if(d<best){best=d;at=j}
  }
  direction[i]=round(127.5*(1+sign*samples[at].slant));
  return clamp(.025+.85*at/80+.16*sqrt(best),.055,.945)
 });
 return {sweep,direction}
}
function dryFace(m,side,w,h){
 const path=airRoute(m,side),drops=[];
 for(let i=0;i<240;i++){
  const t=.94*(i+.5)/240,p=washTarget(path,t,{});
  const size=(i*.618034)%1,spread=sin(i*13.81);
  // 殘水從接縫飛出，較大的水珠較重，少量細滴飛得遠。
  drops.push({t,x:p.depth+.012,y:p.y+.033*spread,z:p.z+.034*cos(i*2.44),
   vx:.26+.58*(1-size),vy:.49*sin(i*2.25)-.25,
   vz:p.slant*(.56+1.15*(1-size))+.55*spread,r:.006+.011*size,life:.14+.19*size})
 }
 return {path,drops,...faceSweep(path,side,w,h)}
}

// 自助洗車場的短握把、細金屬管、護套、扳機與快接頭。槍口在原點。
function airPistol(parent){
 const gun=group(parent),orange=0xeb9942,dark=0x202931;
 rod(gun,steel,[0,0,0],[0,0,.153],.008,.01,12);
 rod(gun,dark,[0,0,-.005],[0,0,.036],.012,.012,12);
 rod(gun,steel,[0,0,.14],[0,0,.17],.017,.019,12);
 rod(gun,orange,[0,0,.16],[0,0,.296],.024,.031,14);
 box(gun,orange,0,-.013,.247,.051,.05,.104);
 rod(gun,dark,[0,-.012,.267],[0,-.132,.303],.031,.024,12);
 rod(gun,orange,[0,-.044,.281],[0,-.095,.296],.03,.026,12);
 rod(gun,steel,[0,-.027,.208],[0,-.088,.234],.009);
 rod(gun,steel,[0,-.126,.301],[0,-.167,.313],.017,.015,10);
 rod(gun,gold,[0,-.137,.305],[0,-.151,.309],.021,.021,8);
 bake(gun);
 return gun
}

// 氣管接在握把下方，垂向地板。共用一份網格，換方向時不跟著噴嘴向上翹。
function washHose(mount,color=0xd64426){
 const geo=new T.CylinderGeometry(.009,.009,1,8,16,true),hose=mesh(mount,geo,color);
 const pos=geo.attributes.position,base=pos.array.slice(),joint=V();
 pos.setUsage(T.DynamicDrawUsage);hose.frustumCulled=false;
 function follow(wand,clock){
  joint.set(0,-.167,.313).multiply(wand.scale).applyQuaternion(wand.quaternion).add(wand.position);
  for(let i=0;i<pos.count;i++){
   const t=.5-base[3*i+1],sway=.054*sin(clock*4-3*t)*t;
   pos.setXYZ(i,joint.x+.16*t+.39*t*t+base[3*i]*wand.scale.x,mix(joint.y,-.04,t*(1.33-.33*t)),
    joint.z-.27*t*t+sway+base[3*i+2]*wand.scale.x)
  }
  pos.needsUpdate=true
 }
 return {hose,follow}
}
