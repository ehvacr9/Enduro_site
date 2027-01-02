// 西口的牧徑和海側的草場都是場景設計，不沿用玩家的路線或巡航進度。
function createPasture(){
  const {hypot,sin,cos,min,max,atan2,sqrt,abs,exp}=Math;
  const circuit=[[-82.07,30.34],[-86.75,33.96],[-93.1,33.8],[-96,23],[-86,9],
    [-68,3],[-61,7],[-64,14],[-69,18],[-77.5,18.8],[-80.6,23]];
  // 依公尺取樣。領頭牛、牛犢依序跟上牧人，過彎時不走捷徑。
  const points=[];
  let length=0;
  for(let i=0;i<circuit.length;i++){
    const at=k=>circuit[(i+k+circuit.length)%circuit.length];
    const curve=(k,t)=>{
      const a=at(-1)[k],b=at(0)[k],c=at(1)[k],d=at(2)[k];
      return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
    };
    for(let j=0;j<24;j++){
      const x=curve(0,j/24),z=curve(1,j/24),last=points.at(-1);
      if(last)length+=hypot(x-last.x,z-last.z);
      points.push({x,z,d:length});
    }
  }
  for(let i=0;i<points.length;i++){
    const u=points.at(i-1),v=points[(i+1)%points.length];
    points[i].h=atan2(v.x-u.x,u.z-v.z);
  }
  length+=hypot(points.at(-1).x-points[0].x,points.at(-1).z-points[0].z);
  points.push({...points[0],d:length});
  for(let i=0;i<points.length-1;i++){
    const turn=points[i+1].h-points[i].h;
    points[i].turn=atan2(sin(turn),cos(turn));
  }
  function follow(a,dist){
    const d=(dist%length+length)%length;
    let lo=0,hi=points.length-1;
    while(hi>lo+1){const mid=(lo+hi)>>1;if(points[mid].d<=d)lo=mid;else hi=mid}
    const p=points[lo],q=points[lo+1],t=(d-p.d)/(q.d-p.d);
    a.h=p.h+t*p.turn;
    const side=a===keeper?0:.38*sin(a.seed+.19*dist);
    a.x=p.x+(q.x-p.x)*t+cos(a.h)*side;
    a.z=p.z+(q.z-p.z)*t+sin(a.h)*side;
  }
  const animals=[],keeper={wave:0,look:0};
  function cow(coat,size,x,z,h,lag){
    const seed=animals.length*2.31;
    animals.push({coat,size,x,z,h,lag,seed,alert:0,look:0,walk:lag?1:0,step:seed});
  }
  const russet=0xb35e2c,brown=0x7f4126,cream=0xeed3a0,black=0x372b28,ochre=0xd99042;
  const train=[[ochre,1.03,4.3],[cream,.68,7.7],[black,.96,11.4],[russet,1,15.7],
    [brown,.65,18.8],[cream,1.04,22.6],[brown,.97,26.7]];
  for(const [coat,size,lag] of train)cow(coat,size,0,0,0,lag);
  // 海風草徑兩邊有慢慢啃草的母牛和小牛。
  cow(russet,1,-64,-90,1.02);
  cow(ochre,.64,-65,-93,.72);
  cow(black,.95,-68,-86,-2.2);
  cow(cream,1.05,-75,-83,1.8);
  cow(brown,.97,-49,-96,-1.9);
  cow(ochre,1,-48,-90,2.8);
  const mobile=[keeper,...animals.slice(0,train.length)],all=[keeper,...animals];
  const calf=animals.find(a=>!a.lag&&a.size<.8);
  // 牧徑利用原來的草地。只移開會蓋住牛的樹叢、大石，不清除地面短草。
  function reserve(x,z){
    if(x>-102&&x<-52&&z>-1&&z<40){
      for(let i=0;i<points.length;i+=3)if((x-points[i].x)**2+(z-points[i].z)**2<2.9**2)return true;
    }
    if(x>-80&&x<-44&&z>-104&&z<-77){
      for(let i=train.length;i<animals.length;i++){
        const a=animals[i];
        if((x-a.x)**2+(z-a.z)**2<3.1**2)return true;
      }
    }
    return false;
  }
  // 在接近動物的方向才減速。倒退、轉開和沿原車轍行駛都能直接離開。
  function safeSpeed(x,z,h,speed){
    if(!speed||x<-112||x>-38||z<-109||z>46||z<-8&&z>-71)return speed;
    const sign=speed<0?-1:1,dx=sign*sin(h),dz=-sign*cos(h);
    let limit=abs(speed);
    for(const a of all){
      const u=a.x-x,v=a.z-z,along=u*dx+v*dz,side=u*dz-v*dx;
      if(along<=0||abs(side)>=2.45)continue;
      const room=along-sqrt(2.45**2-side*side);
      limit=min(limit,sqrt(15*max(0,room)));
    }
    return limit<abs(speed)&&limit<.05?0:sign*limit;
  }
  let distance=0,speed=1.08,time=0,cooldown=0,talk=0,line='',greeting=0;
  let speaker=keeper,duration=0,waiting=0,mooCooldown=0;
  const hello=['這隊攏一牛力啦！','免催，牠們沒二檔！','那隻小的會偷吃步喔！'];
  function update(dt,rider){
    time+=dt;
    const far=!rider||rider.x>0||rider.x<-130;
    let pace=1.08+.12*cos(.64*time);
    // 牛群在草場內側放慢。有人切入牧徑時整隊提早停，留出退路。
    const pass=distance%length;
    if(pass>24&&pass<38)pace*=.42;
    if(!far)for(const a of mobile){
      const u=rider.x-a.x,v=rider.z-a.z;
      if(u*sin(a.h)-v*cos(a.h)>0)pace=min(pace,max(0,hypot(u,v)-3.1));
    }
    speed+=(pace-speed)*(1-exp(-dt*(pace<speed?6:2)));
    const travel=speed*dt;
    distance+=travel;
    keeper.travel=distance;
    follow(keeper,distance);
    talk=max(0,talk-dt);cooldown=max(0,cooldown-dt);
    const kx=far?999:rider.x-keeper.x,kz=far?999:rider.z-keeper.z;
    const range=hypot(kx,kz);
    if(far||hypot(speaker.x-rider.x,speaker.z-rider.z)>19)talk=0;
    if(range<16.5&&cooldown<=0&&rider.speed>=0&&kz*cos(rider.point.heading)-kx*sin(rider.point.heading)>0){
      line=rider.speed>7?'慢咧，後面還有小隻的！':hello[greeting++%hello.length];
      speaker=keeper;talk=duration=2.8;cooldown=23;
    }
    keeper.wave+=(Number(speaker===keeper&&talk>.45)-keeper.wave)*(1-exp(-dt*7));
    keeper.look+=((range<15?max(-1,min(1,(kx*cos(keeper.h)+kz*sin(keeper.h))*.33)):0)-keeper.look)*(1-exp(-5*dt));
    // 草徑旁的小彩蛋。停下來看牛才回應，正常通過不會有文字打擾。
    mooCooldown=max(0,mooCooldown-dt);
    const watching=!far&&abs(rider.speed)<.55&&hypot(rider.x-calf.x,rider.z-calf.z)<13&&
      (rider.z-calf.z)*cos(rider.point.heading)-(rider.x-calf.x)*sin(rider.point.heading)>0;
    const before=waiting;
    waiting=watching?waiting+dt:0;
    if(!watching&&speaker===calf)talk=0;
    if(waiting>1.35&&before<=1.35&&mooCooldown<=0){
      speaker=calf;line='哞～';talk=duration=1.65;mooCooldown=30;
    }
    for(const a of animals){
      if(a.lag){
        follow(a,distance-a.lag);
        a.step+=travel*4.35/a.size;
        a.walk+=(min(1,speed*1.5)-a.walk)*(1-exp(-dt*6));
      }
      const dx=far?999:rider.x-a.x,dz=far?999:rider.z-a.z;
      const close=dx*dx+dz*dz<(8+1.4*sin(a.seed))**2||a===calf&&waiting>.83;
      const target=close?max(-1,min(1,(dx*cos(a.h)+dz*sin(a.h))*.32)):0;
      a.alert+=(Number(close)-a.alert)*(1-exp(-dt*(close?5:1.4)));
      a.look+=(target-a.look)*(1-exp(-dt*3));
    }
  }
  update(0,null);
  return {keeper,animals,all,reserve,safeSpeed,update,length,get time(){return time},
    get message(){return talk>0?line:''},get speaker(){return speaker},
    get fade(){return min(talk,duration-talk)}};
}
if(typeof module!=='undefined')module.exports=createPasture;
