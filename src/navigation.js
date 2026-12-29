// 兩條坡線的里程各自取樣，導引箭頭會跟隨騎士選的車轍，兩端仍共用同一組檢查點。
function kidsJoin(id,last){
 const p=last?tracks[id].list.at(-1):tracks[id].list[0];
 return tracks[0].list.find(q=>q.s>=marks[114]&&hypot(q.x-p.x,q.z-p.z)<.001).s
}
for(const id of [26,27,30]){
 const a=kidsJoin(id,false),b=kidsJoin(id,true);
 twinSpurs.push({id,a,b,mid:at((a+b)/2),half:(b-a)/2})
}
const splits=[...[...Object.values(pin),marks[54],marks[60],marks[68],marks[90],marks[114],marks[118]].map(at),at(span(5,.5)),...twinSpurs.flatMap(q=>[at(q.a),at(q.b)])];
// 只影響畫面，計時、檢查點以及騎士輸入仍由原本的邏輯處理。
function spurDetail(rider){
 let focus=0;
 for(let line of twinSpurs)focus=max(focus,1-smooth(11,64,hypot(rider.x-line.mid.x,rider.z-line.mid.z)-line.half));
 return focus
}
function chosenSpur(rider){
 let line=twinSpurs.find(q=>q.id===roadID(rider.s));
 if(!line||rider.distance>width(rider.s)+1.1)return null;
 let stage=plan.stages.find(t=>t.a<=line.a&&t.b>=line.b);
 if(!stage)return null;
 return {...line,m0:stage.begin+line.a-stage.a,m1:stage.begin+line.b-stage.a}
}
function guidePoint(m,line){
 if(plan.lesson&&record.station?.gates)return coneLine(m);
 // 入口兩段道路交會成直角。讓最後幾個箭頭沿圓滑的左彎入場。
 if(plan.lesson){
  const join=plan.stages[2].end;
  if(abs(m-join)<5){
   const a=along(join-5),q=along(join),b=along(join+5),t=(m-join+5)/10;
   const arc=k=>mix(mix(a[k],q[k],t),mix(q[k],b[k],t),t);
   return {...along(m),x:arc('x'),z:arc('z')}
  }
 }
 if(line&&m>=line.m0&&m<=line.m1)return at(span(line.id,(m-line.m0)/(line.m1-line.m0)));
 return along(m)
}
// 共用實體路段。計時路線自行定義順序及騎乘方向。
const whole=(id,reverse=false)=>[span(id,Number(reverse)),span(id,Number(!reverse))];
const raceLegs=[[start,pin.drop],whole(9),[pin.low,marks[60]],whole(10),[marks[61],marks[68]],whole(11),whole(12),whole(4,true),whole(13),whole(14),[tracks[3].pins[7],span(3,1)],[pin.crown,marks[90]],whole(15),[marks[114],finish]];
const trails=[
 {title:'新手主線 XC-1 / XC-2',short:'新手主線',brief:'走兩段 XC，經龜兔坡回程',note:'兩段 XC 後，萊爾富下坡取右線。繞右岸上龜兔坡，下電塔回竹林，再爬逃生坡，經奶瓶、阿華與鬼爪 XC 回停車場。',parts:raceLegs,
 cp:[pin.fork,marks[12],pin.join,marks[28],pin.south,pin.drop,span(9,.33),span(9,.79),pin.low,pin.base,marks[60],tracks[10].pins[5],marks[61],marks[62],marks[65],marks[68],span(11,.32),tracks[11].pins[18],span(12,0),span(12,.45),span(4,1),span(4,.62),span(4,.23),span(4,0),tracks[13].pins[9],tracks[14].pins[4],span(14,.68),pin.crown,marks[83],pin.east,tracks[15].pins[3],marks[114],marks[118],finish]},
 {title:'萊爾富陡坡挑戰',short:'萊爾富陡坡',brief:'下坡到谷底，迴轉再爬坡',note:'萊爾富下坡取右線，到谷底收油迴轉。上坡走左側繞樹線，龜兔坡走右溝，沿保線路接東側迴圈。',parts:[[start,pin.drop],whole(9),[pin.low,marks[59]],whole(6),[marks[60],marks[61]],whole(8),[marks[62],finish]],
 cp:[pin.fork,pin.join,pin.ridge,pin.south,pin.drop,span(9,.46),pin.low,pin.base,span(6,.52),marks[60],marks[61],span(8,.69),marks[63],marks[68],pin.crown,pin.east,pin.turn,pin.exit,finish]},
 {title:'竹林與電塔溪床',short:'竹林溪床',brief:'穿越竹林，沿東側溪床回程',note:'入口直走，繞竹林坡接西稜。萊爾富下坡走左側林徑，經竹林休息區到谷底，循東側溪床回程。',parts:[[start,pin.fork],whole(1),[pin.join,pin.base],whole(2),[pin.turn,finish]],cp:[pin.fork,span(1,.25),span(1,.71),pin.join,pin.ridge,pin.south,pin.drop,pin.split,marks[54],pin.low,pin.base,span(2,.23),span(2,.46),span(2,.74),pin.turn,pin.exit,finish]},
 {title:'逃生坡捷徑',short:'逃生坡捷徑',brief:'下逃生坡，爬鬼爪陡坡',note:'從西稜反向下逃生坡，沿谷地爬鬼爪陡坡，接回主線大電塔與東側迴圈。',parts:[[start,pin.ridge],whole(4),[pin.spur,pin.split],whole(3),[pin.crown,finish]],cp:[pin.fork,pin.join,pin.ridge,span(4,.25),span(4,.72),pin.spur,pin.split,span(3,.52),pin.crown,pin.east,pin.turn,pin.exit,finish]},
 {title:'自由探索',short:'自由探索',brief:'自由選線，不計時',note:'沿西稜、溪床或竹林自由選線。無檢查點，不計時。',parts:[],cp:[],free:true}
];
function directedAt(s,dir){
 if(s===launchS&&dir<0)return {...launchPoint(),reversePath:true};
 const q=at(s);
 if(dir<0){q.fx*=-1;q.fz*=-1;q.heading=delta(q.heading+PI);q.reversePath=true}
 return q
}
let selectedTrail=0,plan=trails[0],mileage=0,guideGroup,activeFlag,arrows,previousFlag=-1;
// 沿南牆向西行駛，路口左轉進入土坪，終點留在停車場內。
const parkingFinish=marks[0]+10;
const lessonRoute={
 lesson:true,short:'新手教學',title:'新手教學・柏油環線',brief:'沿柏油環線練習起步與換檔',note:'跟著綠色箭頭騎一圈，沿途有 9 項練習，最後左轉進停車場。碰到安全錐或漏做動作都可以繼續騎。沒有車流，不計時、排名或收藏。',cues:[],
 parts:[[tracks[31].pins[5],tracks[31].to],whole(33),whole(32,true),[launchS,tracks[31].from],[marks[0],parkingFinish]],
 // 第一個彎前練到三檔，三顆安全錐後直線升四檔，進頂湖路前收油降檔。
 cp:[tracks[33].from+13,tracks[33].pins[1]+36,tracks[33].pins[3]+26,tracks[33].pins[7]+74,
  tracks[33].pins[11]+8,tracks[33].pins[15],tracks[33].pins[18],tracks[33].pins[22],parkingFinish]
};
// 地名跟著實際道路，選路與騎乘時共用，增減練習段不搬動標籤。
const lessonLandmarks=[
 [tracks[33].pins[5],'沿牆右彎',-1],[tracks[33].pins[15],'頂湖路',1],
 [tracks[33].pins[19],'76 巷',-1],[span(32,.25),'南牆',1]
];
// 路線鎖定包含教學，排行榜和收藏仍只讀原來的路線編號。
const garageRoutes=[...trails,lessonRoute];
function garageRouteIndex(){return plan.lesson?trails.length:selectedTrail}
for(let path of garageRoutes){
 // 共用外圍路網，不重疊鋪設第二條柏油路。
 if(!path.free&&!path.lesson)path.parts.unshift([launchS,tracks[31].from],[marks[0],start]);
 let len=0;path.nodes=[];path.stages=[];
 for(let [a,b] of path.parts){
  const dist=abs(b-a),dir=Math.sign(b-a),n=Math.ceil(dist/1.32);
  for(let i=0;i<=n;i++){
   const t=i/n;
   path.nodes.push({...directedAt(mix(a,b,t),dir),metres:len+t*dist})
  }
  path.stages.push({a,b,dir,begin:len,end:len+dist});len+=dist
 }
 path.len=len;
 let passed=-1;
 path.targets=path.cp.map(s=>{
  let stage=path.stages.find(t=>s>=min(t.a,t.b)-1e-6&&s<=max(t.a,t.b)+1e-6&&t.begin+abs(s-t.a)>passed+1);
  if(!stage)throw Error('檢查點順序 '+s);
  passed=stage.begin+abs(s-stage.a);
  return {...directedAt(s,stage.dir),metres:passed}
 })
}
// 頂湖路柏油寬約 17 m。沿公切線換邊，行車線避開兩側停車格，出入場同向。
// 實體路網的 s 維持不變，只有教學路線增加里程。地圖、單段重練與救援共用取樣點。
function addFigureEight(path){
 // 以頂湖路的實體地標定位，關卡增減不搬動錐筒與交叉點。
 const road=path.stages.find(t=>t.a===tracks[33].from),s0=tracks[33].pins[16]+5;
 const begin=road.begin+s0-road.a,oldEnd=begin+40;
 const entry=at(s0),exit=at(s0+40),t0=dinghu.along(entry.x,entry.z);
 const radius=5.25,near=165,far=181,angle=Math.asin(2*radius/(far-near));
 const points=[];
 let metres=begin;
 function add(d,t){
  const [x,z]=dinghu.point(d,t);
  const s=s0+t-t0,prev=points.at(-1);
  if(prev)metres+=hypot(x-prev.x,z-prev.z);
  points.push({...at(s),x,z,metres,eight:true})
 }
 function line(a,b,x,y){
  const count=Math.ceil(hypot(x-a,y-b)/.42);
  for(let i=1;i<count;i++)add(mix(a,x,i/count),mix(b,y,i/count))
 }
 function arc(t,a,b){
  const count=Math.ceil(abs(a-b)*radius/.42);
  for(let i=0;i<=count;i++){
   const u=mix(a,b,i/count);
   add(radius*cos(u),t+radius*sin(u))
  }
 }
 const e=dinghu.lateral(entry.x,entry.z),f=dinghu.lateral(exit.x,exit.z);
 for(let i=0;i<30;i++)add(mix(e,radius,smooth(0,1,i/30)),mix(t0,near,i/30));
 arc(near,0,angle);
 const x=radius*cos(angle),y=radius*sin(angle);
 line(x,near+y,-x,far-y);
 arc(far,PI+angle,-angle);
 const right=points.at(-1).metres,first=right-(PI+2*angle)*radius;
 line(x,far-y,-x,near+y);
 arc(near,PI-angle,TAU);
 const left=metres,second=left-(PI+angle)*radius;
 for(let i=1;i<=72;i++){
  const u=i/72;
  add(mix(radius,f,smooth(.64,1,u))+.65*sin(PI*u)**2,mix(near,dinghu.along(exit.x,exit.z),u))
 }
 for(let i=0;i<points.length;i++){
  const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)],q=points[i];
  q.heading=atan2(b.x-a.x,a.z-b.z);q.fx=sin(q.heading);q.fz=-cos(q.heading)
 }
 const extra=metres-oldEnd;
 path.eight={points,begin,end:metres,extra,first,right,second,left,near,far,radius};
 const tail=path.nodes.filter(q=>q.metres>oldEnd);
 for(const q of tail)q.metres+=extra;
 path.nodes=[...path.nodes.filter(q=>q.metres<begin),...points,...tail];
 // targets 是獨立的檢查點副本，後段只移動里程，不移動地標。
 for(const q of path.targets)if(q.metres>oldEnd)q.metres+=extra;
 for(const stage of path.stages){
  if(stage.begin>oldEnd)stage.begin+=extra;
  if(stage.end>oldEnd)stage.end+=extra
 }
 path.len+=extra
}
addFigureEight(lessonRoute);
function eightPoint(nodes,m){
 let a=0,b=nodes.length-1;
 while(a+1<b){const mid=(a+b)>>1;if(nodes[mid].metres<=m)a=mid;else b=mid}
 const q=nodes[a],r=nodes[b],u=(m-q.metres)/(r.metres-q.metres);
 const heading=q.heading+delta(r.heading-q.heading)*u;
 return {...q,x:mix(q.x,r.x,u),z:mix(q.z,r.z,u),s:mix(q.s,r.s,u),heading,fx:sin(heading),fz:-cos(heading),metres:m}
}
// 路牌顯示岔口可到達的地點，轉向提示只按本趟里程出現，不改變車頭方向。
const cuePoints=[
 [[pin.fork,'↱','右線 XC'],[marks[6],'↖','XC 內線'],[marks[30],'↑','西稜內線'],[pin.ridge,'↑','沿西稜'],[pin.south,'↖','山腰彎'],[marks[35],'↖','沿山腰'],[pin.drop,'↱','下坡右線'],[pin.base,'↰','萊爾富上坡'],[marks[60],'↗','右岸'],[marks[61],'↱','龜兔坡'],[marks[68],'↖','下電塔'],[span(12,0),'↱','竹林 XC'],[span(4,1),'↗','上逃生坡'],[span(4,0),'↱','奶瓶下坡'],[pin.east,'↱','大電塔'],[marks[90],'↖','ADV 電塔'],[tracks[15].pins[3],'↰','入林'],[marks[114],'↰','兒童坡'],[marks[115],'↑','過橫徑直上'],[marks[116],'↖','坡頂左彎'],[marks[117],'↱','中線回停車場']],
 [[pin.fork,'↱','右線 XC'],[marks[6],'↖','XC 內線'],[marks[30],'↑','西稜內線'],[pin.ridge,'↑','沿西稜'],[pin.south,'↖','山腰彎'],[marks[35],'↖','沿山腰'],[pin.drop,'↱','下坡右線'],[pin.base,'↰','萊爾富上坡'],[marks[59],'↖','左側繞樹'],[marks[60],'↖','直通線'],[marks[61],'↗','龜兔右溝'],[marks[68],'↑','保線路'],[pin.east,'↱','大電塔'],[marks[90],'↗','東側迴圈']],
 [[pin.fork,'↑','竹林迴圈'],[marks[30],'↑','西稜內線'],[pin.south,'↖','山腰彎'],[marks[35],'↖','沿山腰'],[pin.drop,'↰','谷地左線'],[pin.split,'↱','往谷底'],[pin.base,'↖','東側溪谷']],
 [[pin.fork,'↱','右線 XC'],[marks[6],'↖','XC 內線'],[pin.ridge,'↰','下逃生坡'],[pin.split,'↑','鬼爪陡坡'],[pin.east,'↱','大電塔'],[marks[90],'↗','東側迴圈']]
];
for(let [i,list] of cuePoints.entries()){
 let route=trails[i];
 if(i>0)list.push([marks[114],'↑','兒童坡'],[marks[115],'↑','過橫徑直上'],[marks[116],'↖','坡頂左彎'],[marks[117],'↱','中線回停車場']);
 route.cues=list.map(([s,character,caption])=>{
  const leg=route.stages.find(t=>s>=min(t.a,t.b)-1e-6&&s<=max(t.a,t.b)+1e-6);
  return {character,caption,metres:leg.begin+abs(s-leg.a)}
 }).sort((a,b)=>a.metres-b.metres)
}
function nextTurn(nav){
 if(!nav||plan.free||nav.dist>7)return '';
 let u=plan.cues.find(t=>t.metres>nav.metres-2.5);
 if(!u||u.metres-nav.metres>clamp(p.v*3.5,23,48))return '';
 return '　'+u.character+' '+u.caption
}
const networkLength=tracks.reduce((n,t)=>n+t.to-t.from,0);
function kmText(r){return ((r.free?networkLength:r.len)/1000).toFixed(2)+' km'}
function along(m,route=plan){
 m=clamp(m,0,route.len);
 const loop=route.eight;
 if(loop&&m>=loop.begin&&m<=loop.end)return eightPoint(loop.points,m);
 for(const t of route.stages)if(m<t.end){
  const extra=loop&&m>loop.end&&t.begin<loop.begin?loop.extra:0;
  return directedAt(t.a+(m-t.begin-extra)*t.dir,t.dir)
 }
 return route.lesson?route.nodes.at(-1):at(finish)
}
function closestRoute(x,z,bounded=true){
 let dist=Infinity,node=plan.nodes[0],until=bounded?(plan.targets[check]?.metres??plan.len)+(plan.lesson?16:4):Infinity;
 // 中央交叉和出口會兩次經過同一位置，僅在上一個導航點附近尋找。
 // 騎過兩個圓以後可直接重接直路，漏做動作也不會把玩家困在練習區。
 const loop=bounded&&plan.lesson&&record.station?.eight;
 const last=loop&&p.nav?.metres;
 // 遠端迴轉走寬一點仍要指向回程，真正往 76 巷騎離時才切回直路。
 const follow=loop&&last>=loop.begin-5&&last<loop.end&&dinghu.along(x,z)<loop.far+13;
 for(let n of plan.nodes){
  if(n.metres>until)break;
  if(follow&&(n.metres>last+7||n.metres<last-6))continue;
  if(bounded&&check>0&&n.metres<plan.targets[check-1].metres-24)continue;
  let d=(x-n.x)**2+(z-n.z)**2;
  if(d<dist){dist=d;node=n}
 }
 if(loop&&node.eight){
  // 投影到當前弧線，避免慢速繞錐時指針隨取樣點逐格跳動。
  const advance=clamp((x-node.x)*node.fx+(z-node.z)*node.fz,-.21,.21);
  const q=eightPoint(loop.points,clamp(node.metres+advance,loop.begin,loop.end));
  return {metres:q.metres,dist:hypot(x-q.x,z-q.z),s:q.s,heading:q.heading}
 }
 return {metres:node.metres,dist:sqrt(dist),s:node.s,heading:node.heading}
}
// 繞錯時保留原來這一支的里程。三種指引共用一條接回線，不把反向車道當捷徑。
function rejoinPath(loop,m,back){
 const goal=along(m+2.6);
 let a={x:p.x,z:p.z},distance=0;
 const path=[a];
 function line(b){
  const dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
  if(len<.01)return;
  const heading=atan2(dx,-dz);
  while(distance+1.8<=len){
   distance+=1.8;
   path.push({x:a.x+dx*distance/len,z:a.z+dz*distance/len,heading})
  }
  distance-=len;a=b
 }
 // 直連會撞主錐時，沿同一側繞開。接近錐筒時不因幾公分的偏移而換邊。
 for(const t of back.cones){
  const [x,z]=dinghu.point(0,t),dx=goal.x-a.x,dz=goal.z-a.z,len=hypot(dx,dz);
  if(len<1)break;
  const u=((x-a.x)*dx+(z-a.z)*dz)/len;
  const side=((a.x-x)*dz-(a.z-z)*dx)/len;
  if(u<=0||u>=len||abs(side)>1.9)continue;
  if(!back[t]){
   const k=(side<0?-2.7:2.7)/len;
   back[t]={x:x+k*dz,z:z-k*dx}
  }
  line(back[t])
 }
 line(goal);
 // 在接入點保留道路的實際切線方向，即使車頭背對路線也看得到下一段走向。
 for(let d=distance+1.8;path.length<7;d+=1.8)path.push(along(m+2.6+d));
 return path
}
function trackEight(loop,prev,next){
 const m=prev?.metres;
 if(!(m>=loop.begin&&m<loop.end))return next;
 // 明確離開練習區就恢復環線，漏做動作仍可繼續教學。
 const t=dinghu.along(p.x,p.z);
 if(next.metres>=loop.end&&t>loop.far+13)return next;
 let back=prev.rejoin;
 if(!back){
  const angle=abs(delta(p.heading-next.heading));
  if(angle<1.18&&next.dist<2.85&&abs(next.metres-m)<3)return next;
  const half=(loop.second-loop.right)/2;
  const cross=abs(m-(loop.first-half))<6||abs(m-(loop.right+half))<6;
  const reason=cross?'交叉點走錯了':angle>=1.18?'方向相反':'偏離 8 字';
  const target=m<loop.right?'遠錐右彎':m<loop.left?'近錐左彎':'出口直線';
  back={reason,target,cones:t<(loop.near+loop.far)/2?[loop.near,loop.far]:[loop.far,loop.near]};
  p.practiceLeg=p.balanceTime=0
 }else{
  // 退出門檻比觸發門檻窄。允許從原彎稍前或稍後切回，交叉處需同時對準車頭。
  if(abs(next.metres-m)<7&&next.dist<1.55&&abs(delta(p.heading-next.heading))<.75)return next;
  let matched=null;
  for(const q of loop.points){
   if(q.metres<m-7)continue;
   if(q.metres>m+13)break;
   const dist=hypot(p.x-q.x,p.z-q.z);
   if(dist<(matched?.dist??1.55)&&abs(delta(p.heading-q.heading))<.75)
    matched={metres:q.metres,s:q.s,heading:q.heading,dist}
  }
  if(matched)return matched
 }
 if(!back.path||hypot(p.x-back.path[0].x,p.z-back.path[0].z)>.22)back.path=rejoinPath(loop,m,back);
 const aim=back.path[2],turn=cos(atan2(aim.x-p.x,p.z-aim.z)-p.heading);
 if(turn<-.48)back.around=true;else if(turn>0)back.around=false;
 const a=along(m);
 return {metres:m,s:a.s,heading:a.heading,dist:hypot(a.x-p.x,a.z-p.z),rejoin:back}
}
function switchRoute(id){
 if(mode!=='garage'||!garageRoutes[id])return;
 plan=garageRoutes[id];if(!plan.lesson)selectedTrail=id;
 drawTrackLayout(plan);
 $('routeLabel').textContent=plan.short;$('routeDist').textContent=kmText(plan);
}
function routePanel(){openPlanner()}
function junctions(){
 for(let [index,[d,name,side]] of [[pin.fork,'竹林直行',-1],[marks[6],'XC 西側線',1],[marks[30],'西稜外線',1],[marks[35],'山腰聯絡道',1],[marks[41],'南溝折返',1],[tracks[3].pins[6],'鬼爪東支',1],[pin.ridge,'逃生坡捷徑',-1],[pin.south,'西稜延伸',1],[pin.drop,'萊爾富下坡',1],[pin.split,'鬼爪直行',-1],[pin.split,'谷底',1],[pin.base,'萊爾富上坡',-1],[pin.east,'主線大電塔',1],[marks[59],'繞樹線',-1],[tracks[1].pins[9],'竹林坡',1],[marks[60],'右岸',1],[tracks[10].to,'龜兔坡',1],[marks[68],'下電塔',-1],[tracks[11].to,'竹林休息區',1],[tracks[12].to,'逃生坡',1],[marks[90],'ADV 電塔',1],[marks[115],'兒童坡',1],[marks[117],'回停車場',-1],[tracks[4].from,'奶瓶下坡',1],[tracks[13].pins[9],'阿華坡',-1],[tracks[14].pins[3],'鬼爪 XC',1]].entries()){
  let dir=d===tracks[4].from?-1:1,q=directedAt(d-dir*(d===pin.fork?3.8:8.2),dir),sign=group(world,...xyz(q.s,dir*(width(q.s)+.78)*side));sections.push(sign);sign.rotation.y=-q.heading-side*.22;
  box(sign,0x533b23,0,1,0,.126,2.37,.123);box(sign,0x563723,0,1.67,0,2.32,.53,.12);
  label(sign,d===marks[90]?'ADV 電塔 ↑':d===pin.split&&side<0?'鬼爪陡坡 ↑':d===tracks[13].pins[9]||d===tracks[14].pins[3]?name+' ↑':d===pin.fork?'竹林迴圈 ↑':d===marks[115]?'兒童坡 ↑':d===marks[117]?'回停車場 ↗':d===tracks[12].to?'逃生坡 ↗':side<0?'← '+name:name+' →','#ffedc1',0,1.67,.068,2.04,.4,0,0,'','bold 80px "Microsoft JhengHei"');
  box(sign,0x77f9d2,0,1.998,0,2.25,.058,.124);
  for(let a of [-.78,.78]){
   let x=a;
   for(let j=0;j<5;j++){
    let yaw=sin(j*1.34+index)*.62;
    box(sign,j%2?0xfb6735:0xffb25d,x,1.346-j*.138,.018,.09,.164,.025,.02,0,yaw);x+=.114*sin(yaw)
   }
  }
  bake(sign)
 }
}
function createGuide(){
 guideGroup=group(world);
 let c=canvas(128,128),g=c.getContext('2d');g.lineCap=g.lineJoin='round';
 for(let [size,shade] of [[44,'#23ffd749'],[29,'#075f5dc1'],[23,'#04ffc6eb'],[12,'#f1fffc']]){
  g.strokeStyle=shade;g.lineWidth=size;g.shadowColor='#0de6bf';g.shadowBlur=11;
  g.beginPath();g.moveTo(22,89);g.lineTo(64,42);g.lineTo(106,89);g.stroke()
 }
 // 共用指引箭頭的貼圖與材質，只有落點改變時才上傳矩陣。
 const plane=new T.PlaneGeometry(1.32,1.69),count=19;
 const mat=new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const phase=new T.InstancedBufferAttribute(new Float32Array(count),1);
 plane.setAttribute('guidePhase',phase);
 const eye=new T.Vector2(),clock={value:0};
 mat.onBeforeCompile=s=>{
  s.uniforms.guideClock=clock;s.uniforms.guideEye={value:eye};
  s.vertexShader='uniform vec2 guideEye; uniform float guideClock; attribute float guidePhase; varying float pulse;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float d=distance(guideEye,instanceMatrix[3].xz);
    pulse=(.71+.155*cos(guideClock*3.9-guidePhase*.31))*(1.-smoothstep(36.,65.,d))*step(1.45,d);`);
  s.fragmentShader='varying float pulse;\n'+s.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=pulse;')
 };
 arrows=new T.InstancedMesh(plane,mat,count);
 arrows.userData={eye,clock,phase,marker:new T.Object3D()};
 arrows.frustumCulled=false;arrows.renderOrder=3;guideGroup.add(arrows);
 let tag=canvas(256,192),mt=new T.SpriteMaterial({map:texture(tag),transparent:true,depthTest:true,depthWrite:false});
 activeFlag=put(guideGroup,new T.Sprite(mt));activeFlag.scale.set(2.6,1.95,1)
}
// 地面箭頭、小地圖和方向針都只看目前這一支。交叉處不提前畫出回程或出口。
function weavingAt(loop,m){
 return loop&&m>=loop.begin-16&&m<loop.end
}
function updateGuide(time){
 if(!worldReady)return;
 guideGroup.visible=!plan.free&&check<plan.targets.length;
 if(!guideGroup.visible)return;
 let branch=chosenSpur(p),cp=plan.lesson&&record.station?record.station.end:plan.targets[check],q=p.nav||closestRoute(p.x,p.z);
 const loop=plan.lesson&&record.station?.eight;
 const weaving=weavingAt(loop,q.metres);
 const parking=plan.lesson&&check===plan.targets.length-1;
 const spacing=weaving?1.8:parking?2.45:4.9;
 const from=max(0,floor(q.metres/spacing)+(weaving?1:-1));
 const cache=arrows.userData,path=q.rejoin?.path;
 cache.eye.set(p.x,p.z);cache.clock.value=time;
 if(cache.path!==path||cache.plan!==plan||cache.spacing!==spacing||cache.from!==from||cache.spur!==branch?.id||cache.cp!==cp||cache.groove!==wx.groove||cache.level!==wx.level){
  const {marker,phase}=cache;
  arrows.count=0;
  for(let i=0;i<phase.count;i++){
   if(weaving&&i>=6)break;
   const m=(from+i)*spacing;
   if(m>=plan.len||(!plan.lesson||record.drill)&&m>cp.metres+9)break;
   // 從前一關接近時先只顯示入口，不讓回程箭頭堆在同一塊柏油上。
   if(plan.eight&&!weaving&&q.metres<plan.eight.begin&&m>plan.eight.begin+12)break;
   const a=path?path[i+1]:arrowPoint(guidePoint(m,branch));
   let y=footprint(a.x,a.z,.025).y;
   const depth=path?0:puddle(a.s,a.d||0);if(depth>.001)y=max(y,getHeight(a.x,a.z)+depth+.039);
   const l=path?path[i]:guidePoint(m-.55,branch),r=path?a:guidePoint(m+.55,branch);
   const theta=Math.atan((getHeight(r.x,r.z)-getHeight(l.x,l.z))/(path?1.8:1.1));
   const heading=path?a.heading:parking||weaving||record.station?.gates?atan2(r.x-l.x,l.z-r.z):a.heading;
   marker.position.set(a.x,y+.083,a.z);marker.rotation.set(-PI/2+theta,-heading,0,'YXZ');
   marker.updateMatrix();arrows.setMatrixAt(i,marker.matrix);phase.setX(i,m);arrows.count++
  }
  phase.needsUpdate=arrows.instanceMatrix.needsUpdate=true;
  Object.assign(cache,{plan,path,from,spacing,spur:branch?.id,cp,groove:wx.groove,level:wx.level})
 }
 activeFlag.visible=!plan.lesson;
 if(plan.lesson)return;
 if(previousFlag!==check){
  let c=activeFlag.material.map.image,g=c.getContext('2d');g.clearRect(0,0,256,192);
  g.fillStyle='#0b2928ea';g.strokeStyle='#65ffe1';g.lineWidth=7;g.beginPath();g.roundRect(13,18,230,103,23);g.fill();g.stroke();
  g.textAlign='center';g.fillStyle='#eaffe6';g.font='bold 58px Arial';g.fillText('CP '+pad(check+1),128,91);
  g.fillStyle='#65ffe1';g.beginPath();g.moveTo(86,140);g.lineTo(170,140);g.lineTo(128,181);g.fill();
  activeFlag.material.map.needsUpdate=true;previousFlag=check
 }
 let dist=hypot(cp.x-p.x,cp.z-p.z),k=clamp(.62+dist*.026,.71,2.44);
 activeFlag.position.set(cp.x,getHeight(cp.x,cp.z)+1.4+k+.15*sin(time*2.9),cp.z);activeFlag.scale.set(2.5*k,1.875*k,1);
 activeFlag.material.opacity=1-smooth(60,103,dist)
}
function navigate(h){
 mileage+=(p.v+p.walk.speed)*h;
 if(plan.free)return;
 const loop=plan.lesson&&record.station?.eight,next=closestRoute(p.x,p.z);
 p.nav=loop?trackEight(loop,p.nav,next):next;
 if(!p.nav.rejoin&&p.nav.dist<max(1.6,width(p.nav.s))&&!p.air)p.lastOnLine=p.nav;
 let cp=plan.targets[check];
 if(!cp)return;
 let dx=p.x-cp.x,dz=p.z-cp.z;
 if(plan.lesson){lessonPractice(h);return lessonStep(h)}
 // 最後一關要穿過停車場計時線，其他路口保留轉彎餘裕。
 const finalGate=check===plan.targets.length-1;
 const narrow=roadID(cp.s)===6||roadID(cp.s)===8?2.22:max(4.1,width(cp.s)+1);
 const passed=finalGate?abs(dx*cp.fx+dz*cp.fz)<.49&&abs(dx*cp.fz-dz*cp.fx)<width(cp.s)+.26:hypot(dx,dz)<narrow;
 if(passed){
  record.splits?.push(floor(elapsed*100+1e-6));
  if(!finalGate)record.trace?.sample(p,elapsed,0,true);
  check++;p.nav=closestRoute(p.x,p.z);
  if(check===plan.targets.length){chime(true);complete();return}
  chime();tell('通過 '+pad(check)+'　'+fieldName(plan.targets[check].s),1.48)
 }
}
// 提早接合或繞完最後一錐就能換提示。實際過線、救援與碰撞仍只讀 check。
function guideIndex(){
 return plan.lesson&&check<plan.targets.length?lessonFocus():check
}
function lessonRemaining(cp){
 return round(max(0,cp.metres-p.nav.metres))
}
function lessonAim(cp){
 if(p.nav.rejoin)return p.nav.rejoin.path[2];
 const m=p.nav.metres,loop=record.station?.eight;
 // 彎中看眼前的綠色箭頭，不直接指向遠在另一條路的段末。
 const lead=weavingAt(loop,m)?3.4:clamp(7+abs(p.v)*.5,8,15);
 return guidePoint(min(m+lead,cp.metres))
}
function navHUD(){
 const index=guideIndex(),cp=plan.targets[index];
 hudHidden('bearing',!cp);
 hudText('meters',plan.free?'探索 '+round(mileage)+' m':plan.short+'　'+kmText(plan));
 $('progress').style.width=plan.free?'0%':clamp(index/plan.targets.length)*100+'%';
 if(plan.lesson)lessonHUD();
 hudText('checks',(plan.lesson?(cp?'新手教學':'完成 '+check+' / '+plan.targets.length):plan.free?'自由探索':'檢查點 '+check+' / '+plan.targets.length)+'　救援 '+rescues);
 if(cp){
  const aim=plan.lesson?lessonAim(cp):cp;
  $('needle').style.transform='rotate('+delta(atan2(aim.x-p.x,p.z-aim.z)-(helmetActive()?sightYaw:p.heading))+'rad)';
  hudText('targetDist',plan.lesson?lessonRemaining(cp)+' m':'CP '+pad(check+1)+'　'+round(hypot(p.x-cp.x,p.z-cp.z))+' m'+nextTurn(p.nav))
 }
}
