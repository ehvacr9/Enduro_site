const line=tracks[0].list,marks=tracks[0].pins,total=tracks[0].to;
// 從柏油丁字路口面向停車道。外圍道路的里程方向與起步相反。
const launchS=tracks[31].pins[2];
function launchPoint(){
 const q=at(launchS),mouth=at(tracks[31].from);
 q.heading=atan2(mouth.x-q.x,q.z-mouth.z);
 q.fx=sin(q.heading);q.fz=-cos(q.heading);return q
}
// 獨立教學場不註冊到林道路網，避免影響探索里程、交通與地形取樣。
const academy=(()=>{
 const start=100*STRIDE,r=50,bend=PI*r/2,east=500,south=east+bend,west=south+300+bend;
 const end=west+500,stop=west+405;
 function point(s){
  const m=clamp(s-start,0,end);
  let x,z,h;
  if(m<=east){x=m;z=0;h=PI/2}
  else if(m<south){const a=(m-east)/r;x=east+r*sin(a);z=r*(1-cos(a));h=PI/2+a}
  else if(m<=south+300){x=550;z=50+m-south;h=PI}
  else if(m<west){const a=(m-south-300)/r;x=500+r*cos(a);z=350+r*sin(a);h=PI+a}
  else{x=500-(m-west);z=400;h=-PI/2}
  return {x:3000+x,z,y:0,s:start+m,heading:h,fx:sin(h),fz:-cos(h)}
 }
 function project(x,z){
  const u=x-3000;
  const m=u<=500?(z<200?max(0,u):west+500-max(0,u)):
   z<50?east+r*atan2(u-500,50-z):z>350?west-r*atan2(u-500,z-350):south+z-50;
  const q=point(start+m),dx=x-q.x,dz=z-q.z;
  return {s:q.s,d:dz*q.fx-dx*q.fz,dist:hypot(dx,dz),head:q.heading,y:0}
 }
 const pad={fx:0,fz:1,point:(d,t)=>[3550-d,50+t],along:(x,z)=>z-50,lateral:(x,z)=>3550-x};
 const stations=[[0,'起步區'],[66,'升檔直線'],[215,'繞錐區'],[370,'加速區'],[460,'降檔彎'],[south+90,'八字廣場'],[south+222,'減速丘'],[west,'越障直線'],[stop-55,'定點煞停'],[end-40,'終點']];
 return {start,south,west,end,stop,pad,point,project,stations,bounds:{left:2890,right:3660,top:-110,bottom:510}}
})();
function roadID(s){return clamp(floor(s/STRIDE),0,tracks.length-1)}
function at(s){
 if(s>=70*STRIDE&&(s<100*STRIDE||s>=120*STRIDE))return (s>=80*STRIDE?cityRoad:corridor).point(s);
 if(s>=60*STRIDE&&s<65*STRIDE)return coastMap.point(s);
 if(s>=academy.start)return academy.point(s);
 let tr=tracks[roadID(s)],pts=tr.list; s=clamp(s,tr.from,tr.to);let a=0,b=pts.length-1;
 while(a+1<b){let j=(a+b)>>1;if(pts[j].s<=s)a=j;else b=j}
 let q=pts[a],k=s-q.s;
 return {x:q.x+q.fx*k,y:q.y+q.rise*k,z:q.z+q.fz*k,s,fx:q.fx,fz:q.fz,heading:atan2(q.fx,-q.fz)}
}
function offset(p,d){return [p.x-p.fz*d,p.z+p.fx*d]}
function nearest(x,z,localOnly=false){
 if(x<-10000)return (x<-28000?cityRoad:corridor).ride(x,z);
 if(x<-2000&&typeof coastMap!=="undefined"&&coastMap.route.nodes)return coastMap.project(x,z);
 if(x>2000)return academy.project(x,z);
 let best=Infinity,s=0,d=0,y=0,closest,idx=grid.get(cellKey(x,z));
 function test(list){
  for(let q of list){
   let a=x-q.x,b=z-q.z,t=clamp(a*q.fx+b*q.fz,0,q.size),r=(a-q.fx*t)**2+(b-q.fz*t)**2;
   if(r<best){best=r;s=q.s+t;d=-a*q.fz+b*q.fx;y=q.y+q.rise*t;closest=q}
  }
 }
 if(idx)test(idx);
 if(!localOnly&&best>110)test(allLinks);
 return {s,d,y,head:closest?atan2(closest.fx,-closest.fz):0,dist:sqrt(best)}
}
function span(i,t){return mix(tracks[i].from,tracks[i].to,t)}
function fieldName(s){
 if(s>=70*STRIDE&&(s<100*STRIDE||s>=120*STRIDE))return (s>=80*STRIDE?cityRoad:corridor).point(s).name;
 if(s>=60*STRIDE&&s<65*STRIDE)return coastMap.name(s);
 if(s>=academy.start)return academy.stations.findLast(([m])=>s>=academy.start+m)[1];
 let id=roadID(s);
 if(id===33)return s<tracks[33].pins[13]?'外環・沿牆路段':s<tracks[33].pins[17]?'頂湖路':'頂湖路 76 巷';
 if(id===31&&abs(s-launchS)<3.8)return '柏油路・起點';
 if(id===31&&s<launchS)return '停車場・入口土坪';
 if(id===11&&s>=tracks[11].pins[16]&&s<tracks[11].to-27)return s<tracks[11].pins[23]?'電塔底空地':'龜兔坡底・回竹林';
 if(id===12&&s<tracks[12].pins[2])return '竹林坡休息區';
 if(id===13&&s>=tracks[13].pins[9]||id===14&&s<tracks[14].pins[3])return '阿華坡';
 if(id===3&&s>=tracks[3].pins[7])return '鬼爪 XC';
 if(id===4)return '逃生坡';
 if(id===11&&s>=tracks[11].to-27)return '竹林坡休息區';
 if(id===0&&s>=pin.south&&s<marks[35])return '西稜・山腰彎';
 if(id===1&&s>tracks[1].pins[8]&&s<tracks[1].pins[11])return '竹林坡';
 if(id)return roadNames[id];
 if(s>pin.fork&&s<marks[28])return '右線 XC-1';
 if(s>=marks[28]&&s<pin.south)return '右線 XC-2';
 if(s>=pin.crown&&s<marks[88])return '鬼爪 XC・回大電塔';
 if(s>=pin.turn&&s<marks[114])return '東側迴圈';
 if(s>=marks[114]&&s<marks[118]){
  if(s<marks[115]-3)return '兒童坡・下切';
  if(s<marks[115]+3)return '兒童坡・橫徑';
  if(s<marks[116])return '兒童坡・直上';
  if(s<marks[117]+1)return '兒童坡・坡頂左彎';
  return '兒童坡・林緣單轍'
 }
 if(s>=marks[118])return s<finish-5?'林口・下土坎':'停車場・終點';
 if(s>=marks[88]&&s<marks[90]+4)return '主線大電塔';
 if(s>=marks[63]&&s<=marks[68]+2&&glassLane(s)<.42)return s>=marks[68]-17?'電塔下坡入口':'龜兔坡頂・林徑';
 if(s>marks[68]+2&&s<pin.crown)return '稜線保線路';
 if(s>=marks[58]&&s<marks[60])return '萊爾富上坡';
 if(glassLane(s)>.42)return '溫室旁草徑';
 if(s>=marks[60]&&s<marks[61])return '右岸・直通線';
 if(s>=marks[61]&&s<marks[63])return '龜兔坡';
 if(abs(s-marks[54])<11)return '竹林坡休息區';
 if(s>pin.split&&s<pin.base)return '萊爾富・谷底';
 return names[segment(s)]
}


const pin=Object.fromEntries(Object.entries(pinsByName).map(([k,v])=>[k,marks[v]]));
const gates=[marks[1],pin.fork,pin.join,pin.south,pin.base,pin.crown,pin.turn,marks.at(-2)],start=gates[0],finish=gates.at(-1),length=finish-start,
 names=['停車場・林道入口','右線 XC-1','右線 XC-2','萊爾富下坡','萊爾富上坡','電塔林徑・泥濘低窪','終點區'],
 hints=['沿樹蔭進入林道','靠右入林，留意碎石','稜線窄彎，提早收油','重心後移，留意沖溝','沿保線路上坡，保持油門','留意積水與車轍','通過停車場計時線'];
function segment(s){let i=0;while(i<6&&s>=gates[i+1])i++;return i}
// 塔下空地對照現地照片，塔心依圖資。
const landings=[4,8,9,10,15,21,22].map(i=>towerXY[i]);
function towerPad(x,z){
 let d=300;
 for(let j=0;j<landings.length;j++){
  let dx=x-landings[j][0],dz=z-landings[j][1];
  d=min(d,.94*dx*dx+1.07*dz*dz+.19*dx*dz)
 }
 return 1-smooth(54,144,d)
}
// 稜線轉平後的草徑。保留原有定位點和路線里程，改變橫截面及路肩。
function glassLane(s){return s<marks[65]-11||s>marks[67]+11?0:patchZone(s,marks[65]-3,marks[67]+3,8)}
function fan(s){return s<marks[60]||s>marks[63]?0:max(patchZone(s,marks[61]-9,marks[61]+3,4),patchZone(s,marks[62]-4,marks[62]+7,3))}
function gorge(s){return s<marks[4]||s>marks[72]?0:max(patchZone(s,marks[7]+4,marks[9],8),patchZone(s,marks[24],marks[27]-12,8),patchZone(s,marks[67]+10,marks[69],8))}
function kidsFace(s){return patchZone(s,marks[115]+3,marks[116]-2.5,2.5)}
// 滾過橫徑後，兩條磨出的淺轍分開，坡肩兩樹之間再合成一條。
// 數值是各轍距中線的偏距，地表、胎印與濕地抓地共用。
function kidsGauge(s){
 const m=s-marks[115];
 return (.425+.045*sin(m*.67))*patchZone(s,marks[115]+4.7,marks[116]-5.1,2.5)
}
function single(s){
 if(!roadID(s)&&s>=marks[118])return .95*(1-smooth(finish-6,finish-3,s));
 if(s>=marks[114]&&s<=marks[118]+3)return .92-.32*patchZone(s,marks[116]+3,marks[117],3);
 let id=roadID(s);
 if(id>=9)return filmingRoads[id-9][1];
 return id?([0,.8,.81,.66,1,.82,.18,.94,.96][id]):max(glassLane(s),gorge(s),
  smooth(start+26,start+57,s)*(1-smooth(pin.south-28,pin.south+22,s)),
  smooth(marks[59]-6,marks[59]+2,s)*(1-smooth(marks[63],marks[63]+13,s)),
  .98*smooth(pin.south-28,pin.south+22,s)*(1-smooth(pin.split-30,pin.split+12,s)),
  smooth(pin.east-20,pin.east+25,s)*(1-smooth(finish-64,finish-36,s)))
}
// 教學線沿桃 11 南向外側車道。幹道另用雙黃線為橫向原點，t 往南，d 往右。
// 兩個路口間的方向取自 33 號路的轉角。渲染、地形工作執行緒與地圖共用這組座標。
const dinghu=(()=>{
 const length=hypot(89,184),fx=89/length,fz=184/length,lane=4.65;
 const x=389+fz*lane,z=-389-fx*lane;
 function point(d,t){return [x+fx*t-fz*d,z+fz*t+fx*d]}
 function along(x0,z0){return (x0-x)*fx+(z0-z)*fz}
 function lateral(x0,z0){return (z0-z)*fx-(x0-x)*fz}
 // 路側停車格、六街東側的小巷與西側的聯外道路。
 function edge(d,t){
  return min(max(abs(d)-8.5,-t-31,t-269),max(abs(t)-(d>0?5.6:3.05),d-21,-d-57))
 }
 return {length,fx,fz,point,along,lateral,edge}
})();
// 北側裝卸區和 76 巷側門的鋪面只向廠房一側展開，不放寬練習邊界。
function loadingApron(s,u){
 return max(patchZone(s,u[6]+3,u[8]+53,9),patchZone(s,u[19]-3,u[19]+10,3))
}
function loopWidth(s,u){
 if(s<u[5])return 2.78-1.1*patchZone(s,u[0]+60,u[4]-14,23);
 if(s<u[13])return 2.78+2.82*smooth(u[8]-17,u[9],s);
 if(s<u[17])return 5.6-1.6*smooth(u[13],u[13]+14,s);
 return 4-1.96*smooth(u[17],u[17]+16,s)+.74*smooth(u[21],u[24],s)
}
function width(s){
 if(s>=70*STRIDE&&(s<100*STRIDE||s>=120*STRIDE))return 4;
 if(s>=60*STRIDE&&s<65*STRIDE)return coastMap.point(s).width;
 if(s>=academy.start)return 5+6*smooth(95,125,s-academy.start-academy.south)*(1-smooth(200,222,s-academy.start-academy.south));
 let r=roadID(s);
 if(r>=9){
  const tr=tracks[r],u=tr.pins;
  let w=filmingRoads[r-9][0]+.092*sin(s*.17);
  if(r===33)return loopWidth(s,u);
  if(r>=31)return 2.78+(r===31?.85*(1-smooth(u[2],u[4],s)):.75*(1-smooth(0,5,s-tr.from)))
  if(r===9)w+=1.03*(1-smooth(tr.from,tr.from+20,s));
  if(r===10)w+=1.02*patchZone(s,u[12],u[14],7)+.38*patchZone(s,u[7],u[9],4);
  if(r===11)w+=2.1*smooth(tr.to-14,tr.to,s)+3.55*patchZone(s,u[17],u[19],10)-.58*smooth(u[20],u[21],s)+.56*patchZone(s,u[1],u[4],9);
  if(r===15)w+=2.13*patchZone(s,u[2],u[4],10)+.63*smooth(u[8],u[10],s);
  if(r===12)w+=2.21*(1-smooth(u[0],u[1]+1,s));
  if(r===14)w+=.53*patchZone(s,u[1],u[4],5);
  if(r===13)w+=2.6*(1-smooth(0,12,s-tr.from))+.63*patchZone(s,u[9],u[14],6);
  return w
 }
 if(!r&&s<marks[3]){
  // 入口從停車土坪收窄到白板間的單線，過板後才在竹林岔口展開。
  return 5.08-4.23*smooth(start+10,marks[2]-1,s)+1.23*smooth(marks[2]+2,marks[3],s)
 }
 if(!r&&s>=marks[114]){
  const base=1.19+.075*sin(.63*s);
  return base+.27*kidsFace(s)+.81*(1-smooth(marks[114]+1,marks[114]+7,s))+
   .75*patchZone(s,marks[115]-3,marks[115]+3,2.9)+1.07*patchZone(s,marks[116]+1,marks[117],3.8)-
   .42*patchZone(s,marks[117]+4,marks[118]-2,2.8)-.46*smooth(marks[118]-2,marks[118]+2,s)+3.56*smooth(finish-6,finish-1.5,s)
 }
 if(roadID(s)===4&&s<tracks[4].from+76)return 1.04+2.94*(1-smooth(6,24,s-tracks[4].from))+.65*(1-smooth(47,76,s-tracks[4].from));
 if(roadID(s))return [0,1.12,1.12,1.29,1.03,1.14,1.65,.91,.91][roadID(s)]+.092*sin(s*.17);
 return 1.73+.15*sin(s*.083)+.079*sin(s*.155)+3.3*(1-smooth(start+7,start+30,s))
  -.79*single(s)+.61*patchZone(s,pin.fork-3,pin.fork+3,5)+2.83*patchZone(s,pin.ridge-5,pin.ridge+5,11)+1.69*patchZone(s,pin.east-3,pin.east+8,9)+.92*smooth(marks[114]-7,marks[114],s)+.63*patchZone(s,marks[28],marks[30],6)+.46*patchZone(s,pin.drop-6,pin.drop+4,5)-.15*gorge(s)-.21*glassLane(s)+.77*fan(s)+.54*smooth(pin.split,pin.split+22,s)*(1-smooth(pin.base-17,pin.base+12,s))
  +2.42*smooth(finish-13,finish-4,s)+1.86*patchZone(s,marks[54]-5,marks[54]+5,5)+.66*patchZone(s,marks[58]-3,marks[59]+4,6)
}
const after=(a,t)=>mix(gates[a],gates[a+1],t),
 stones=[[tracks[9].pins[8],tracks[9].pins[10]],[tracks[14].pins[1],tracks[14].pins[1]+6],[after(1,.36),after(1,.39)],[after(1,.49),after(1,.52)],[after(3,.35),after(3,.65)],[marks[61]-9,marks[61]+5],[marks[62]-8,marks[62]+10],[after(4,.23),marks[64]+16],[after(6,.25),after(6,.48)]],
 pools=[[after(1,.76),.48,5.2,1.28],[after(3,.96),0,4,1.8],[after(5,.18),-.35,5.2,1.82],[after(5,.31),.63,6.1,1.57],[after(5,.54),-.18,7.2,2.32],[after(5,.73),.19,5.9,2.13]],
 roots=[[tracks[14].pins[2]+4,.39],[tracks[10].pins[12],-.32],[after(1,.26),.35],[after(2,.13),-.32],[after(2,.4),.37],[after(2,.43),-.29],[after(2,.81),.23],[after(3,.23),.42],[after(4,.13),-.49],[after(4,.55),.31],[after(4,.65),-.28]],
 bumps=[[after(1,.19),.65],[after(1,.65),1.04],[after(2,.61),.54],[after(3,.29),.41],[after(4,.73),.83],[after(5,.84),.7],[after(6,.18),.72]];
function water(s,d){for(let [c,x,l,r] of pools)if(abs(s-c)<l&&((s-c)/l)**2+((d-x)/r)**2<1)return true;return false}
function gravel(s){
 for(let i=0;i<stones.length;i++)if(s>stones[i][0]&&s<stones[i][1])return true;
 return false
}
function rootDist(s,d){let r=10;for(let [c,k] of roots)if(abs(s-c)<3)r=min(r,abs(s-c-k*d-.11*sin(d*3)));return r}
// 讓胎痕、泥濘阻力和地面的凹槽遵循同一條線。
function rutOffset(s){
 const drift=.14*sin(s*.19)+.068*sin(.49*s+.7)+.045*sin(.081*s);
 if(s>marks[115]&&s<marks[116])return mix(drift,.06*sin((s-marks[115])*.48),kidsFace(s));
 return drift
}
function gauge(s){
 if(s>marks[115]&&s<marks[116])return kidsGauge(s);
 if(roadID(s)>=31)return 0;
 if(roadID(s)===1)return .31*patchZone(s,span(1,.48),span(1,.63),5)+.04;
 return splitGroove(s)+.64*max(0,1-single(s)*1.17)}
function grooveDistance(s,d){return abs(abs(d-rutOffset(s))-gauge(s))}
function patchZone(s,a,b,fade){return smooth(a-fade,a+fade,s)*(1-smooth(b-fade,b+fade,s))}
function trailCover(s){
 if(s>=marks[114]&&s<=marks[118]+4)return .53+.22*kidsFace(s)+.46*patchZone(s,marks[117]+1,marks[118],3);
 let id=roadID(s);
 if(id>=9)return filmingRoads[id-9][2];
 if(id)return [0,.81,.34,.59,.91,.48,.06,.46,.51][id];
 return max(patchZone(s,marks[4],marks[20],14)*.92,patchZone(s,marks[22],marks[37],12),
  patchZone(s,marks[44],marks[47],8)*.62,patchZone(s,marks[60],marks[61],6),
  patchZone(s,marks[64],marks[70],7)*.77,patchZone(s,marks[80],marks[87],8)*.81,
  patchZone(s,marks[92],marks[109],6)*.73)
}
function leafSlope(s){
 if(s>=marks[114]&&s<=marks[118]+3)return .77-.39*kidsFace(s)-.41*patchZone(s,marks[117]+2,marks[118]+2,2);
 if(roadID(s)>=9)return filmingRoads[roadID(s)-9][3];
 if(roadID(s))return roadID(s)===6||roadID(s)===8?.88:roadID(s)===7?.69:.09;
 return max(patchZone(s,marks[37],marks[44],9),patchZone(s,marks[56],marks[60],6),
  patchZone(s,marks[61],marks[64],5)*.89,patchZone(s,marks[70],pin.crown,10)*.71)
}
function cutStrength(s){
 if(s>=marks[114]&&s<=marks[118]+2)return .16+.61*kidsFace(s)+.25*patchZone(s,marks[117],marks[118],3);
 if(roadID(s)>=9)return filmingRoads[roadID(s)-9][4];
 if(roadID(s)===8)return .94;
 if(roadID(s)===4)return .7;
 return max(patchZone(s,marks[6],marks[11],9)*.78,patchZone(s,marks[26],marks[30],10)*.88,
  patchZone(s,marks[38],marks[45],10),patchZone(s,marks[59],marks[64],5)*.88)
}
function hill(s,d,y){
 if(roadID(s)===33)return y-.009*min(width(s),abs(d));
 if(roadID(s)>=31)return y-.012*min(4,abs(d))+.11*smooth(3,5,abs(d));
 let edge=abs(d)-width(s),t=roadID(s)?1:smooth(start+10,start+38,s)*(1-smooth(finish-40,finish-2,s));
 let rut=grooveDistance(s,d),cut=cutStrength(s);
 let h=.066*sin(s*.48)+.046*sin(.97*s+.35*d)+.027*sin(1.86*s+1.5*d)-(.035+.116*cut)*exp(-rut*rut*7.6);
 h+=trailRelief(s,d,rut);
 if(gravel(s))h+=.046*sin(4*s+d)*cos(3.2*d);
 if(s>marks[61]&&s<marks[62]){
  const g=patchZone(s,marks[61]+7,marks[62]-5,4);
  const r=d-.27*sin(s*.31)-.23;
  h+=g*(.088*smooth(.3,.93,abs(r))-.084*exp(-10*r*r)*(1-splitGroove(s)/.37))
 }
 if(glassLane(s)>0)h*=1-.64*glassLane(s);
 // 木質障礙物以獨立截面覆蓋地形，由輪胎接觸函式取樣。
 for(let i=0;i<bumps.length;i++){
  const bump=bumps[i],delta=s-bump[0];
  if(abs(delta)<4.6)h+=bump[1]*(.5+.5*cos(delta*PI/4.6))
 }
 for(let i=0;i<pools.length;i++){
  const pool=pools[i],delta=s-pool[0];
  if(abs(delta)>=pool[2]+.8)continue;
  const a=(delta/pool[2])**2+((d-pool[1])/pool[3])**2;
  h-=.145*(1-smooth(.15,1.15,a))
 }
 h+=d*.032*sin(s*.127);
 const wash=mix(sin(s*.044)*.31+.14*sin(.28*s),rutOffset(s),cut);
 h-=(.052+.07*smooth(.2,.8,sin(s*.095)))*smooth(.10,.29,abs(grade(s)))*exp(-((d-wash)**2)*8);
 // 局部取代通用沖溝，避免在雙轍中間再挖第三條。保留薄土脊、根肩與磨平的坡唇。
 if(s>marks[115]&&s<marks[116]){
  const m=s-marks[115],split=kidsGauge(s),ridge=1-smooth(.04,.37,abs(d-rutOffset(s)));
  const worn=(.115+.014*sin(m*1.64)+.014*d)*exp(-rut*rut*9.6);
  const shoulder=.094*smooth(.74,1.53,abs(d))+.054*exp(-((m-15.7+.22*d)**2)/1.15);
  h=mix(h,shoulder+.11*split*ridge-worn+.024*sin(m*1.48+.59*d)+.018*d,kidsFace(s))
 }else if(roadID(s)===26){
  const tr=tracks[26],m=s-tr.from;
  const berm=.12*smooth(.32,1.14,-d)*patchZone(s,tr.pins[2],tr.pins[4],2);
  h=mix(h,berm+.033*sin(.91*m+.24*d)-.079*exp(-rut*rut*8),patchZone(s,tr.from+2,tr.to-2,2))
 }
 let bank=max(edge,0),side=Math.sign(d),slant=.22+.26*sin(s*.027+side*1.4)+.18*sin(s*.072+side);
 // 斜切山腰，坡上側收進土壁，外側留較低路肩。
 let profile=sin(s*.042+1.64)+.36*cos(s*.17);
 if(s>marks[25]&&s<marks[28])profile=mix(profile,1,patchZone(s,marks[26]-4,marks[27]+10,6));
 if(roadID(s)===9)profile=mix(-.8,1,smooth(span(9,.24),span(9,.34),s));
 if(roadID(s)===10)profile=.86;
 let uphill=smooth(-.43,.43,profile*side);
 if(s>marks[25]&&s<marks[28]&&side>0)h+=.72*patchZone(s,marks[26]-4,marks[27]+10,5)*smooth(.02,1.46,edge);
 h+=cut*((.74*uphill-.21)*smooth(-.19,1.7,edge)+.095*smooth(-.62,.21,edge))*(.91+.09*cos(s*1.72));
 h+=min(4.9,bank)*slant+min(bank,1.6)*(.095*sin(s*1.17+d)+.13*cos(s*.46));
 if(!roadID(s)&&s>marks[118]-3)h+=.26*smooth(.39,1.18,abs(d))*patchZone(s,marks[118],finish-6,2);
 return y+t*h
}
// 林徑碎岩集中在坡腳，裸根在陡面與繞樹線交會。
roots.push([marks[27]+6.3,.23],[marks[27]+10.9,-.37],[marks[40]+7.7,.41],
 [marks[59]+11.5,-.33],[marks[61]+14,.49],[marks[61]+18.3,-.25],[marks[61]+34.1,.34],
 [span(8,.35),.36],[span(8,.52),-.23],[span(8,.72),.31],[span(7,.39),.36]);
stones.push([marks[28]-9,marks[28]+13],[span(5,.56),span(5,.85)],[span(2,.42),span(2,.89)],[span(3,.3),span(3,.48)],[span(4,.29),span(4,.44)]);
pools.push([span(1,.4),.1,4.1,1.31],[span(2,.665),0,4.5,1.42],[span(4,.32),.31,4.1,1.39]);
roots.push([span(5,.36),-.38],[span(5,.66),.38],[span(1,.455),.38],[span(1,.62),-.4],[span(3,.29),.28],[span(3,.37),-.33],[span(3,.52),.3]);
bumps.push([span(1,.3),.63],[span(2,.29),.39],[span(3,.63),.47],[span(4,.71),.81]);
stones.push([span(17,.35),span(17,.5)],[span(19,.74),span(19,.8)],[span(23,.66),span(23,.81)]);
roots.push([span(17,.42),-.26],[span(18,.19),.38],[span(19,.12),-.34],[span(20,.66),.22],[span(21,.39),.44],[span(22,.18),-.28],[span(24,.45),-.39]);
pools.push([span(19,.43),.43,3.2,.8],[span(21,.22),-.32,3.6,.98],[span(23,.88),.09,4.3,.84]);
stones.push([span(11,.32),span(11,.39)],[span(11,.50),span(11,.61)],[span(11,.65),span(11,.68)],[span(9,.86),span(9,.93)],[span(13,.68),span(13,.75)]);
roots.push([span(9,.19),-.42],[span(9,.88),.36],[span(10,.73),.47],[span(11,.47),.28],[span(12,.3),-.29],[span(12,.56),.43],[span(13,.81),-.31],[span(14,.54),.35],[marks[118]-4,.36],[marks[116]-2,-.27]);
pools.push([span(10,.43),-.22,3.1,.84],[span(11,.745),.65,3.8,.89],[span(12,.21),.16,4.3,.85]);
// 參照右岸、龜兔、逃生與鬼爪實騎安排短根群。電塔坡前段留土線，後段分區落石。
roots.push([marks[10]+8,-.33],[marks[18]+7,.28],[marks[30]+18,.31],[marks[37]+8,-.37],
 [span(9,.42),.34],[span(10,.22),-.29],[span(10,.58),.39],[marks[61]+31,-.16],
 [marks[63]+8,.27],[span(12,.73),.33],[span(4,.14),-.29],[span(4,.43),.37],
 [span(13,.38),-.31],[span(14,.13),-.21],[span(14,.79),.27],[span(15,.67),-.38]);
// 竹林側線有露根，溪底兩側的石頭間留出可選的通行線。
roots.push([span(1,.52),.3],[span(1,.58),-.34],[span(7,.66),-.27],[span(8,.24),-.35],
 [span(2,.47),.23],[span(2,.8),-.34],[span(5,.52),.26],[span(19,.22),-.32],
 [span(3,.13),-.29],[span(20,.51),.26],[span(25,.4),-.26],[span(30,.57),.2]);
stones.push([span(8,.09),span(8,.29)],[span(22,.24),span(22,.37)],[span(21,.31),span(21,.38)]);
// 共用半公尺三角網格，渲染、胎面、樹根及相機使用同一片三角形。
const side=32,cols=39,rows=59,X0=-672,Z0=-448,landWidth=cols*side,landDepth=rows*side,N=cols*side*2+1,M=rows*side*2+1,size=N*M;
// 留下九公尺地形供鏡頭後退及地面取樣，與林道、外圍道路範圍分開。
const rideBounds={left:X0+9,right:X0+cols*side-9,top:Z0+9,bottom:Z0+rows*side-9};
let H,S,D,worldBuilt=false;
function getHeight(x,z){
 if(x<-10000)return (x<-28000?cityRoad:corridor).height(x,z);
 if(x<-2000&&typeof coastMap!=="undefined"&&coastMap.route.nodes)return coastMap.height(x,z);
 if(x>2000)return 0;
 let u=clamp((x-X0)*2,0,N-1.001),v=clamp((z-Z0)*2,0,M-1.001),i=floor(u),j=floor(v),k=i+j*N;
 u-=i;v-=j;
 return u+v<1?H[k]*(1-u-v)+H[k+1]*u+H[k+N]*v:H[k+1+N]*(u+v-1)+H[k+N]*(1-u)+H[k+1]*(1-v)
}
function xyz(s,d,h=0){let q=at(s),[x,z]=offset(q,d);return [x,getHeight(x,z)+h,z]}
// 地形每個路基取樣點要算兩次高度。使用與 at 相同的區間與內插，不建立朝向物件。
function grade(s){
 if(s>=70*STRIDE&&(s<100*STRIDE||s>=120*STRIDE))return (s>=80*STRIDE?cityRoad:corridor).point(s).rise;
 if(s>=60*STRIDE&&s<65*STRIDE)return (at(s+2).y-at(max(s-s%STRIDE,s-2)).y)/(2+min(2,s%STRIDE));
 if(s>=academy.start)return 0;
 const r=tracks[roadID(s)],pts=r.list;
 let lo=0,hi=pts.length-1;
 const from=max(r.from,s-2),to=min(r.to,s+2);
 while(lo+1<hi){const j=(lo+hi)>>1;if(pts[j].s<=from)lo=j;else hi=j}
 const a=pts[lo];
 hi=pts.length-1;
 while(lo+1<hi){const j=(lo+hi)>>1;if(pts[j].s<=to)lo=j;else hi=j}
 const b=pts[lo];
 return (b.y+b.rise*(to-b.s)-(a.y+a.rise*(from-a.s)))*.25
}
// 路口間以公尺計，稜線和溪谷由同一份高程資料驅動。
function buildField(report=()=>{}){
 if(worldBuilt)return;
 H=new Float32Array(size);S=new Float32Array(size);D=new Float32Array(size);
 D.fill(1000);
 for(let j=0;j<M;j+=8)for(let i=0;i<N;i+=8){
  let x=X0+i*.5,z=Z0+j*.5;
  H[i+j*N]=terrainDatum(x,z)+.22*sin(x*.18+z*.055)+.18*cos(z*.29)+.12*sin((x-z)*.4)
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  let k=i+j*N,lo=(i&~7)+(j&~7)*N,t=(i%8)/8,u=(j%8)/8;
  if(t||u){
   let a=lo+(t?8:0),b=lo+(u?8*N:0);
   H[k]=mix(mix(H[lo],H[a],t),mix(H[b],H[b+a-lo],t),u)
  }
 }
 // 只沿實際道路走廊計算細部車轍與路基，路口以平滑加權接合。
 let sd=new Float32Array(size),ls=new Float32Array(size),blend=new Float32Array(size),acc=new Float32Array(size);
 sd.fill(200);
 for(let tr of tracks){
  report(10+round(30*tr.id/tracks.length));
  let touched=[];
  for(let q of tr.list){
   if(!q.size)continue;
   let ix=round((q.x-X0)*2),iz=round((q.z-Z0)*2);
   for(let j=iz-23;j<=iz+23;j++){
    let dz=Z0+j*.5-q.z;
    for(let i=ix-23;i<=ix+23;i++){
     let k=j*N+i,dx=X0+i*.5-q.x;
     if(dx*dx+dz*dz>sd[k]+5)continue;
     let r=clamp(dx*q.fx+dz*q.fz,0,q.size);
     let d=(dx-q.fx*r)**2+(dz-q.fz*r)**2;
     if(d<110&&d<sd[k]){if(sd[k]===200)touched.push(k);sd[k]=d;ls[k]=q.s+r}
    }
   }
  }
  for(let k of touched){
   let s=ls[k],q=at(s),dist=sqrt(sd[k]),x=X0+(k%N)*.5,z=Z0+floor(k/N)*.5,d=(x-q.x)*-q.fz+(z-q.z)*q.fx;
   let w=(1-smooth(6,10.48,dist))/(.48+sd[k])**1.37;
   acc[k]+=hill(s,d,q.y)*w;blend[k]+=w;
   if(dist<D[k]){D[k]=dist;S[k]=s}
   sd[k]=200
  }
 }
 // Reuse the scratch array to cache smoothing eligibility for all passes.
 report(42);
 for(let i=0;i<size;i++)if(D[i]<11){
  const w=width(S[i]);
  const shoulder=roadID(S[i])===33?loadingApron(S[i],tracks[33].pins):0;
  if(blend[i]>0)H[i]=mix(acc[i]/blend[i],H[i],smooth(.14+3.5*shoulder,7.2,D[i]-w));
  ls[i]=D[i]>w-.02?1:0
 }else ls[i]=0;
 for(let n=0;n<3;n++){
  sd.set(H);
  for(let k=N+1;k<size-N-1;k++)if(ls[k])
   H[k]=.42*sd[k]+.145*(sd[k-1]+sd[k+1]+sd[k-N]+sd[k+N])
 }
 // 頂湖路左右都有車道、停車格和人行道，超出原本以行車線為中心的地形取樣帶。
 // 先消除格網邊緣陡坡，再讓兩側工業用地逐漸接回地表。
 const u=tracks[33].pins,entry=at(u[13]).y,exit=at(u[17]).y;
 for(let z=Z0;z<-124;z+=.5)for(let x=335;x<X0+landWidth;x+=.5){
  const d=dinghu.lateral(x,z),t=dinghu.along(x,z);
  const f=1-smooth(14,34,abs(d));
  if(!f)continue;
  const k=round((z-Z0)*2)*N+round((x-X0)*2);
  const level=mix(entry,exit,t/dinghu.length)-.006*min(abs(d),8);
  H[k]=mix(H[k],level,f)
 }
 // 門前的舊鋪面略向林道傾斜。只整平局部網格，邊緣與周圍土坡漸接。
 for(let z=12;z<=27;z+=.5)for(let x=-15;x<=1;x+=.5){
  const i=round((z-Z0)*2)*N+round((x-X0)*2);
  const f=(1-smooth(4.8,7.4,abs(z-19.9)))*(1-smooth(4.3,7,abs(x+6)));
  H[i]=mix(H[i],1.01+.031*(z-20)-.009*(x+5),f)
 }
 worldBuilt=true
}
