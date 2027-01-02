// 地圖驗證用簡易試騎，與正式遊戲車輛物理及存檔隔離。
function createTrailDrive(f,pasture){
  const {sin,cos,abs,atan2,exp,min,max}=Math;
  const clamp=(x,a,b)=>min(b,max(a,x));
  const towards=(v,t,k,dt)=>v+(t-v)*(1-exp(-k*dt));
  const wrap=v=>atan2(sin(v),cos(v));
  const state={point:{heading:0},person:['試騎','男',1,1],bearing:0,wheel:0,
    rough:.24,pedal:0,bump:0,nod:0,stand:0,yaw:0,weight:0,foot:0};
  function place(d,path=0){
    const q=f.sample(d,path);
    Object.assign(state,{x:q.x,z:q.z,speed:0,lean:0,yaw:0,brake:0,stand:0,
      d:q.d,path:q.path,sector:q.sector,away:0,wet:false,blocked:false,yielding:false,foot:0,nod:0,auto:false});
    state.point.heading=q.heading;
  }
  function recover(){const q=f.nearest(state.x,state.z);place(q.d,q.path)}
  function step(dt,input){
    const s=state,h=s.point.heading;
    const tx=sin(h),tz=-cos(h);
    const grade=(f.height(s.x+tx,s.z+tz)-f.height(s.x-tx,s.z-tz))*.5;
    const prev=s.speed;
    s.blocked=false;
    s.yielding=false;
    if(pasture)pasture.update(dt,s);
    s.wet=f.wet(s.x,s.z);
    if(s.auto){
      const turn=wrap(f.sample(s.d+11,s.path).heading-h);
      const target=clamp((s.path===f.ledge?10.5:14)-7*abs(turn)-6*abs(grade),5,14);
      s.speed+=clamp(target-prev,-6*dt,3.6*dt);
      const path=f.paths[s.path];
      if(path.deadEnd&&s.d+s.speed*dt>=path.length){
        const end=f.sample(path.length,s.path);
        Object.assign(s,{x:end.x,z:end.z,d:path.length,speed:0,auto:false});
        return
      }
      const q=f.sample(s.d+s.speed*dt,s.path),ahead=f.sample(s.d+s.speed*dt+4,s.path),behind=f.sample(s.d+s.speed*dt-4,s.path);
      s.x=q.x;s.z=q.z;s.d=q.d;s.path=q.path;s.sector=q.sector;
      s.point.heading=atan2(ahead.x-behind.x,behind.z-ahead.z);
      s.yaw=towards(s.yaw,clamp(turn*1.7,-1,1),6,dt);
    }else{
      const steer=Number(!!input.right)-Number(!!input.left);
      s.yaw=towards(s.yaw,steer,8,dt);
      const traction=s.wet?.57:clamp(1-s.away*.025,.53,s.path===f.ledge?.9:1);
      const force=input.brake?(prev>.05?-9*traction:-2.8):input.gas?5.6*traction:0;
      const drag=(.95+prev*prev*(s.wet?.035:.014))*dt;
      let speed=prev+(force-8.5*grade*clamp(abs(prev),0,1))*dt;
      speed-=clamp(speed,-drag,drag);
      s.speed=clamp(speed,-2.6,18*traction);
      const yawRate=clamp(s.speed*.25,-1.3,1.3)/(1+.08*max(abs(s.speed)-6,0));
      s.point.heading+=s.yaw*yawRate*dt;
      if(pasture){
        const safe=pasture.safeSpeed(s.x,s.z,s.point.heading,s.speed);
        s.yielding=safe!==s.speed;
        s.speed=safe;
      }
      const nx=s.x+sin(s.point.heading)*s.speed*dt,nz=s.z-cos(s.point.heading)*s.speed*dt;
      const steep=abs(f.height(nx,nz)-f.height(s.x,s.z))>abs(s.speed*dt)*.81+.0001;
      const margin=min(nx+405,307-nx,nz+131,585-nz);
      if(steep||f.inWall(nx,nz)||margin<0||f.inPond(nx,nz)||f.inParking(nx,nz)){s.blocked=true;s.speed=0}
      else {s.x=nx;s.z=nz}
    }
    s.wheel+=s.speed*dt/.34;
    s.lean=towards(s.lean,s.yaw*clamp(s.speed/19,-.12,.55),8,dt);
    s.brake=prev-s.speed>dt*2;
    s.nod=towards(s.nod,clamp((prev-s.speed)/dt*.085,-.6,.75),7,dt);
    s.stand=towards(s.stand,clamp(abs(grade)*3,0,.8)*clamp(s.speed*.3,0,1),4,dt);
    s.foot=towards(s.foot,clamp(1-abs(s.speed),0,1),7,dt);
  }
  function locate(){
    if(state.auto)return;
    const near=f.nearest(state.x,state.z);
    state.d=near.d;state.path=near.path;state.away=near.distance;state.sector=near.sector;
  }
  place(0);
  return {state,place,step,locate,recover};
}
if(typeof module!=='undefined')module.exports=createTrailDrive;
