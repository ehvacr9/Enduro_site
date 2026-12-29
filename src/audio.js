function voiceFor(s){return voices[s.code]}
function cadence(s){return voiceFor(s).kind==='single'?120:60}
function motorConfig(s){
 const {code,idle,rev,curve,peakNm,kw,cut,drag,spool,response,shiftAt}=s;
 return {code,cc:s.cc,idle,rev,curve,peakNm,kw,cut,drag,spool,response,shiftAt,voice:voiceFor(s)}
}
function soundLinks(s){
 const v=voiceFor(s),labels=v.labels;
 const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+url.replaceAll('&','&amp;')+'">'+title+' ↗</a>';
 const video=(id,label)=>link('https://www.youtube.com/watch?v='+id,label);
 const reference=startReferences[s.code];
 return (reference?video(...reference):'')+video(v.film,labels[0])+(v.second?video(v.second,labels[1]):'')+(v.manual?link(v.manual,s.code==='TE300'?'原廠車型資料':'怠速資料'):'')
}


// 每一個取樣點積分曲軸相位。車庫的輸入序列和道路的即時狀態共用同一顆合成器。
// 此類別也會用 toString 送入 AudioWorklet，除 engineNm 與 mix 外不依賴視窗全域物件。
class PressureMotor{
 // 同一組起動時序供 AudioWorklet、已解碼的馬達聲和儀表使用。
 static spinSeconds(spec,cold){
  return (cold?spec.coldMs:spec.spinMs)*.001
 }
 static crankGain(profile,t,cold){
  const peaks=cold?profile.cold:profile.warm,ms=t*1000;
  let distance=profile.widthMs;
  for(let i=0;i<peaks.length;i++){
   distance=Math.min(distance,Math.abs(ms-peaks[i]));
   if(peaks[i]>=ms)break
  }
  const a=1-distance/profile.widthMs;
  return 1+profile.depth*(1.38*a*a*(3-2*a)-.78)
 }
 static pickupRpm(idle,div,spec,cold,t,rise){
  const first=cold?spec.coldCycleMs:spec.firstCycleMs;
  const firing=div*1000/first;
  if(spec.transition){
   // 第一拍留完整間距，然後加速或下沉至中段，最後再漸進回穩。
   const p=cold?spec.transition.cold:spec.transition.warm,ms=t*1000;
   if(ms<=first)return firing;
   if(t>=rise)return idle;
   const middle=div*1000/p.cycleMs;
   if(ms<p.rampMs)return mix(firing,middle,PressureMotor.ease((ms-first)/(p.rampMs-first)));
   if(ms<=p.holdMs)return middle;
   return mix(middle,idle,PressureMotor.ease((ms-p.holdMs)/(rise*1000-p.holdMs)))
  }
  // 前幾拍跟隨起動間距，再將殘餘抬轉平滑交給正常怠速。
  const base=idle*(1+spec.flare*Math.exp(-t*1000/spec.settleMs)*Math.min(1,Math.max(0,(rise-t)*20)));
  return mix(base,firing,PressureMotor.pickupBlend(t,rise))
 }
 static ease(u){return u*u*(3-2*u)}
 static pickupBlend(t,duration){
  const u=Math.min(1,Math.max(0,(t/duration-.38)/.62));
  return 1-PressureMotor.ease(u)
 }
 constructor(sr){
  this.rate=sr;this.dt=1/sr;this.id=null;this.seed=137903;
  this.pipe=new Float32Array(32768);this.rooms=new Float32Array(32768);
  this.rings=Array.from({length:5},()=>new Float64Array(5));
  this.samples=0;this.fires=0;this.changeCount=0;this.popCount=0;this.lastL=this.lastR=0;
 }
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1}
 init(s){
  this.s=s;this.id=s.code;this.v=s.voice;this.two=this.v.kind==='two';this.dual=this.v.kind==='boxer';
  this.bandCount=this.v.shell?5:4;
  this.stalled=false;this.stopAge=0;this.startAge=-1;this.parked=false;this.garageStart=false;this.layered=false;
  this.startSpec=this.v.ignition;this.stopLevel=1;
  this.kickStart=this.startSpec.meshHz===0;
  this.spinTime=PressureMotor.spinSeconds(this.startSpec,false);this.riseTime=0;
  this.coldStart=false;this.pickupWeight=1;this.pickupHits=this.startSpec.pickup;
  this.parkRate=this.two?.86:this.dual?.67:.72;
  // 停車時引擎尾音放慢。換算成同一個時鐘，讓兩次機械聲相隔設定的毫秒數。
  const spec=this.startSpec;
  this.parkGap=(spec.parkGapMs?spec.parkGapMs*this.parkRate:spec.stopMs*spec.bounce)*.001;
  this.lastFire=-1;this.parkImpact=spec.stopMs*.001;
  this.parkEnd=.192;
  this.div=this.two||this.dual?60:120;this.rpm=this.goal=s.idle;
  this.pipe.fill(0);this.rooms.fill(0);for(let band of this.rings)band.fill(0);
  this.offset=0;this.phase=.925;this.bank=1;this.lag=0;this.samples=0;this.fires=0;this.popCount=0;this.changeCount=0;
  this.load=this.thr=this.targetThr=this.slope=this.street=this.engineBrake=0;
  this.drive=this.flow=this.jitter=this.hush=this.rf=this.wind=this.metal=0;
  this.catch=this.crack=this.bite=this.clack=this.blip=this.quick=this.breath=0;
  this.pending=0;this.delay=0;this.cut=0;this.gap=0;this.armed=0;
  this.jerk=this.press=this.rustle=this.dc=0;
  this.cylinder=this.mist=this.block=this.tickTail=this.rumb=this.rumb2=this.drift=this.thud=0;
  this.carb=['DR-Z','XR','VR','YZ125','DT125','XR650L','SE300'].includes(s.code);
  this.bridgeL=this.lastL;this.bridgeR=this.lastR;this.fade=0;this.prevShift=0;
  const d=this.dt,hz=f=>1-Math.exp(-6.2831853*f*d),fall=t=>Math.exp(-d/t);
  this.k={rpm:1-fall(.011),change:1-fall(.0065),thr:1-fall(.013),load:1-fall(.024),
   transient:fall(.052),reopen:fall(.038),release:fall(.127),fire:fall(this.two?.00122:.00238),puff:fall(.0062),
   tap:fall(.00148),mist:hz(890),rumble:hz(this.v.bass*1.8),block:hz(3260),fast:hz(6800),mid:hz(1940),slow:hz(360),dc:hz(25),
   decr:fall(.0034),tick:fall(.012),thud:fall(.008),spark:fall(.0114),intake:fall(.0049),tail:fall(.024)};
  this.exhaustHP=hz(this.v.shell?.cutoff||25);this.residual=0;
  this.echo=Math.round(s.voice.ms*.001*this.rate);
  this.reflectA=Math.round(this.rate*.0239);this.reflectB=Math.round(this.rate*.0347);
 }
 setup(m){
  this.idleAt=null;
  if(m.reset||!this.id||this.id!==m.s.code){
   this.init(m.s);
   if(m.stalled||m.previewStart){this.stalled=true;this.stopAge=1}
  }
  this.play=m.track||null;this.start=m.offset||0;this.cursor=0;this.prevShift=0;
  if(this.play){this.readDemo();this.rpm=this.goal;this.thr=this.targetThr;return}
  this.update(m)
 }
 update(m){
  if(m.idleAt!=null){this.idleAt=m.idleAt;return}
  this.idleAt=null;
  const starting=this.stalled&&!m.stalled;
  this.ignition(!!m.stalled,!!m.parked);
  if(starting){
   this.garageStart=!!m.garageStart;this.layered=!!m.layered;
   this.coldStart=!!m.coldStart;
   if(this.coldStart&&this.startSpec.transition)this.pickupHits=this.startSpec.transition.coldHits;
   this.prepareLeft=m.prepare||0;
   this.spinTime=PressureMotor.spinSeconds(this.startSpec,this.coldStart);
   this.riseTime=(this.coldStart?this.startSpec.coldRiseMs:this.startSpec.riseMs)*.001
  }
  this.parked=!!m.parked;
  if(this.stalled){this.goal=this.targetThr=this.street=this.slope=0;return}
  this.goal=m.rpm;this.targetThr=m.throttle;this.street=m.load;
  this.slope=m.coast;
  // 靜止拉離合由 N 入一檔只有一次接合聲，不觸發升檔斷火或退檔補油。
  if(m.selectFirst)this.clack=.68;
  if(m.shift)this.gearChange(m.shift.up,m.shift.seconds,m.shift.manualBlip)
 }
 // 用取樣時鐘處理熄火及重新發動，跨畫格維持同一次動作。
 ignition(stalled,parked){
  if(this.stalled===stalled)return;
  if(stalled){
   // 斷火時依剩餘轉速與壓縮行程決定回彈輕重。帶檔已拖近停轉時較輕。
   if(this.startSpec.cutSpark)this.stopLevel=Math.min(1,this.rpm/this.s.idle)*(.58+.28*this.phase);
   // 停車收尾從最後一次點火起算，避免剛好在兩拍之間斷電時多等半拍。
   if(parked&&this.startSpec.parkBeatMs&&this.lastFire>=0){
    const elapsed=(this.samples-this.lastFire)*this.dt;
    this.parkImpact=Math.max(.045,this.startSpec.parkBeatMs*.001-elapsed)*this.parkRate;
   }
   this.parkEnd=Math.max(.192,this.parkImpact+this.parkGap+.052);
   this.stalled=true;this.stopAge=0;this.startAge=-1;
   this.cut=this.clack=this.pending=this.armed=this.blip=0
  }else{
   // 清空上一輪的排氣管回音，第一個點火脈衝在帶轉結束後才出現。
   this.init(this.s);this.startAge=0;this.phase=.999;
   this.rotor=this.mesh=this.starterLow=this.starterHigh=0;this.rpm=0
  }
 }
 // 短促的接觸聲由本體振動、較高的殼體泛音和撞擊噪聲組成。
 // 沿用取樣時鐘，無需在主執行緒設定計時器或等待音檔解碼。
 contact(t,hz,level,decay,noise){
  if(t<0||t>decay*6)return 0;
  const phase=6.2831853*hz*t,u=t/decay;
  const body=.36*Math.sin(phase)+.19*Math.sin(phase*1.63+.42);
  const attack=.17*Math.sin(phase*3.12+.3)+noise*1.1;
  return level*Math.min(1,t*9200)*Math.exp(-u)*(body+attack*Math.exp(-1.4*u))
 }
 startControl(t,noise){
  const spec=this.startSpec,c=spec.control,after=t-this.spinTime;
  if(spec.crank){
   // 拇指按入、觸點吸合，再交給起動馬達。放手聲跟著接火時間，冷車會較晚。
   const lead=spec.crank.leadMs*.001;
   return this.contact(t-.001,c.hz,c.level,.0036,noise)
    +this.contact(t-lead*.77,595,c.level*.72,.0049,noise)
    +this.contact(after-c.upMs*.001,c.hz*1.16,c.level*c.release,.0041,noise)
  }
  // 靴底接觸、咬合、行程底部卸力、回程齒響、彈簧止擋。回程不隨冷車踩踏一起拉長。
  const back=c.returnMs*.001;
  return this.contact(t-.002,188,c.level*.86,.016,noise)
   +this.contact(t-this.spinTime*c.free,c.hz,c.level*.89,.009,noise)
   +this.contact(t-this.spinTime*.89,283,c.level,.013,noise)
   +this.contact(after-back*.23,c.hz*1.45,c.level*.34,.005,noise)
   +this.contact(after-back*.49,c.hz*1.32,c.level*.26,.005,noise)
   +this.contact(after-back,c.hz,c.level*c.stop,.011,noise)
 }
 starter(t){
  const x=t/this.spinTime,kick=this.kickStart,dt=this.dt,spec=this.startSpec;
  const noise=this.noise();
  this.rustle+=this.k.mid*(noise-this.rustle);this.wind+=this.k.slow*(noise-this.wind);
  this.starterHigh+=this.k.block*(noise-this.starterHigh);
  const rasp=this.rustle-this.wind,metal=this.starterHigh-this.rustle;
  const lead=kick?spec.control.free:spec.crank.leadMs*.001/this.spinTime;
  const travel=Math.max(0,x-lead)/(1-lead),stroke=Math.sin(Math.PI*travel);
  const load=.5-.5*Math.cos(this.rotor);
  const turn=(kick?stroke:Math.min(1,travel*9))*(1-spec.drag*load);
  // 腳發只踩一次。冷車電發則可多經過幾次壓縮。
  this.rotor+=6.2831853*turn*dt*spec.pulses/(kick?this.spinTime:spec.spinMs*.001);
  this.mesh+=6.2831853*dt*turn*spec.meshHz;
  const gear=kick?0:(.034*Math.sin(this.mesh)+.018*Math.sin(2*this.mesh+.7)+.024*Math.sin(this.mesh*.27))*(1+.71*rasp);
  this.starterLow+=this.k.rumble*(this.wind-this.starterLow);
  // 壓縮上止點附近馬達變慢，短促低頻撞擊與齒輪高頻交替。
  const compression=load*load*spec.drag;
  const pump=(this.wind-this.starterLow)*(.06+1.12*compression)+.035*this.starterLow
   +.13*compression*Math.sin(6.2831853*t*(this.v.bass+37));
  const release=spec.releaseMs?t-this.spinTime+spec.releaseMs*.001:t-this.spinTime*(kick?.62:.89);
  // 獨立馬達片段與齒輪聲一起卸載，保留壓縮與脫開的短響。
  const meshGain=spec.releaseMs&&release>0?Math.max(0,1-release*1000/spec.releaseMs):1;
  const ratchet=!kick&&release>0?(.15*metal+.14*rasp+.17*Math.sin(6.2831853*(72+this.v.bass*.63)*release))*Math.exp(-release*(kick?51:92)):0;
  // 齒音較亮的小馬達減少低頻，腳發沒有馬達或繼電器層。
  const bright=Math.max(0,Math.min(1,(spec.meshHz-780)/430));
  const motor=turn*(pump*(1-.73*bright)+gear*(1+.55*bright)*meshGain+rasp*(kick?.067:.076)+metal*(kick?.04:.122)*(1-load));
  const gain=kick?1:PressureMotor.crankGain(spec.crank,t,this.coldStart)*meshGain;
  return this.peakLimit((ratchet*spec.releaseGain+motor*gain)*Math.min(1,(1-x)*16))
 }
 gearChange(up,seconds,manualBlip=false){
  this.changeCount++;this.cut=this.gap=seconds;this.up=up;this.blip=up||manualBlip?0:.34;
  this.clack=up?.57:.38;this.pending=0;this.delay=0;this.armed=0
 }
 readDemo(){
  const index=Math.min(this.play.length/6-1,(this.start+Math.floor(this.cursor*120/this.rate)));
  const j=index*6,track=this.play;
  this.goal=track[j];this.targetThr=track[j+1];this.street=track[j+2];this.slope=track[j+3];
  if(track[j+4]>0&&!this.prevShift)this.gearChange(true,this.s.cut*.001);
  this.prevShift=track[j+4]
 }
 tune(){
  const s=this.s,v=this.v,dt=this.dt,boost=this.rpm/s.rev;
  const torque=engineNm(s,this.rpm);
  this.nm=torque/s.peakNm;this.kw=torque*this.rpm/(9550*s.kw);
  // 排氣閥開啟區隨引擎及轉速帶而異。氣缸充填率主要跟扭力，進氣流量則跟功率。
  const band=1/(1+Math.exp(-(boost-v.band)*(this.two?25:13)));
  this.power=band*(.32+.68*this.kw);
  const lo=1-boost,t=this.samples*dt;
  this.waver=.64*Math.sin(t*10.51)+.36*Math.sin(t*24.81+.69);
  this.unsteady=v.unstable*(.05+lo*lo);
  this.pressureK=1-Math.exp(-dt*6.2831853*v.lp*(.67+.36*this.load+.43*this.power));
  this.lag=Math.round(this.echo*(1-.058*boost-.028*this.load));
  this.fireSpeed=(1+this.jitter+this.waver*this.unsteady*.28)*dt/this.div;
  const heat=1+.077*boost+.029*this.load+.004*this.bank;
  for(let i=0;i<this.bandCount;i++){
   const r=this.rings[i],f=(i===0?v.bass:i===1?v.mid:i===2?v.edge*(1+(this.two?.21:.1)*this.power):i===3?v.box:v.shell.hz)*heat;
   const a=6.2831853*f*dt;
   const lowBand=v.shell?1+(1-this.power)*(v.shell.sustain-1):1;
   const dur=i===4?v.shell.decay:i===3?.0041:i===0?v.tail*.001*lowBand:i===1?v.tail*.000417*lowBand:v.tail*(this.two?.00025:.000119);
   const damping=Math.exp(-dt*(1+.96*boost)/dur);
   r[2]=Math.cos(a)*damping;r[3]=Math.sin(a)*damping;r[4]=f
  }
  // 收油須先在負載下蓄積熱量。短補油、切檔和限轉都不會誤觸連續放炮。
  if(this.thr>.53&&this.kw>.43&&this.street>.33&&this.cut<=0)this.armed=1;
  if(this.armed&&this.thr<.25){
   this.armed=0;
   if(this.cut<=0&&this.rpm>s.idle*1.7&&this.slope>.08){
    this.hush=this.kw;
    if(this.noise()<Math.min(.93,3.3*v.pop+.36*this.kw)-.47){
     this.pending=this.noise()>.61&&v.pop>.18?2:1;
     this.delay=.054+.028*this.noise()
    }
   }
  }
  if(this.targetThr>.4)this.pending=0;
 }
 // 只壓縮反射聲與點火疊加的尖峰，讓一般脈衝保留原來的動態。
 peakLimit(x){
  const over=Math.abs(x)-.82;
  return over<=0?x:Math.sign(x)*(.82+over/(1+over/.16))
 }
 render(l,r,blockTime){
  if(!this.id){l.fill(0);r.fill(0);return}
  const s=this.s,v=this.v,k=this.k,dt=this.dt,two=this.two,dual=this.dual,pipe=this.pipe,room=this.rooms;
  // A single silent phase correction in the rendering thread. Use the
  // actual block time so worklet messages and buffered playback can be late.
  if(this.idleAt!=null){
   if(!this.play&&!this.stalled&&this.idleAt>blockTime){
    const cycles=(this.idleAt-blockTime)*s.idle/this.div;
    this.phase=1-(cycles%1);
    this.jitter=0;this.tune()
   }
   this.idleAt=null
  }
  const sampleStep=120/this.rate,port=two?.67:dual?.39:.459,openEnd=two?.205:.148;
  for(let n=0;n<l.length;n++){
   if(this.play){
    if(Math.floor(this.cursor*sampleStep)!==Math.floor((this.cursor-1)*sampleStep))this.readDemo();
    this.cursor++
   }
   let flare=0;
   if(this.stalled){
    if(this.stopAge>=(this.parked?this.parkEnd+.028:.22)){
     l.fill(0,n);r.fill(0,n);this.lastL=this.lastR=this.rpm=0;return
    }
    // 停妥後斷電，沿用該車的尾音，讓機械回彈比帶檔熄火稍晚收尾。
    this.stopAge+=dt*(this.parked?this.parkRate:1)
   }else if(this.startAge>=0){
    if(this.prepareLeft>0){
     // 等待手腳接觸。短淡出前一個引擎，不能提前播放按鈕或齒輪聲。
     this.prepareLeft-=dt;
     const fade=Math.max(0,1-dt*720);
     l[n]=this.lastL=this.bridgeL*=fade;r[n]=this.lastR=this.bridgeR*=fade;
     continue
    }
    const age=this.startAge;this.startAge+=dt;
    if(age<this.spinTime){
     // 獨立機構聲就緒時降低原有帶轉聲，保留各車的壓縮起伏及接火節奏。
     const gain=this.layered?(this.startSpec.crank?1.1:.66):this.garageStart?(this.kickStart?1.35:1.55):1;
     let crank=this.starter(age)*gain;
     if(age<.005)crank=mix((this.bridgeL+this.bridgeR)*.5,crank,age*200);
     // 按鍵和靴底本身已有起音，不能被引擎切換時的淡入吃掉。
     crank+=this.startControl(age,this.starterHigh-this.rustle);
     l[n]=r[n]=this.lastL=this.lastR=crank;continue
    }
    const t=age-this.spinTime;
    if(t<dt){this.rpm=s.idle*.64;this.catch=this.startSpec.catchGain;this.fade=1;this.jerk=.16}
    // 試聽、排氣及實際起動共用回穩曲線。補油、帶檔時交還騎乘轉速。
    if(t<this.riseTime){
     const target=PressureMotor.pickupRpm(s.idle,this.div,this.startSpec,this.coldStart,t,this.riseTime);
     const follow=(1-this.targetThr)*Math.min(1,Math.max(0,2-this.goal/s.idle));
     // 騎士已經補油時讓出控制，收油後也不會重播暖車轉速。
     this.pickupWeight=Math.min(this.pickupWeight,follow);
     flare=(target-s.idle)*this.pickupWeight
    }else this.startAge=-1
   }
   const old=this.thr;
   this.thr+=k.thr*(this.targetThr-old);
   this.jerk=Math.min(1,this.jerk*k.transient+Math.max(0,this.thr-old)*2.35);
   this.load+=k.load*(this.street-this.load);
   this.engineBrake+=k.load*(this.slope-this.engineBrake);
   this.rpm+=(this.goal+flare-this.rpm)*(this.stalled?dt*1080/this.startSpec.stopMs:this.cut>0?k.change:k.rpm);
   if((this.samples++&31)===0)this.tune();
   const boost=this.rpm/s.rev,lo=1-boost;
   const throttle=Math.min(1,this.thr+this.blip),work=throttle*(.49+.51*this.load);
   const fullness=.77*this.nm+.23*this.kw;
   const breath=work*(.31+.69*fullness);
   const coast=this.engineBrake;
   let hit=0,suck=0;
   if(this.cut>0){
    this.cut-=dt;
    if(this.cut<=0){this.catch=this.up?v.snap*this.thr:0;this.clack=.46;this.blip=0}
   }
   // 點火相位持續積分。水平對臥每轉交替，四行程單缸每兩轉一次。
   const prev=this.phase;
   this.phase+=this.rpm*this.fireSpeed;
   if(this.phase>=1&&this.stalled&&this.startSpec.cutSpark){
    // 壓縮上止點停住，不跨回排氣行程，也不再觸發點火、噴氣或計數。
    this.phase=1;this.rpm=0
   }else if(this.phase>=1){
    if(this.stalled)this.rpm=0;
    this.phase-=1;this.fires++;this.lastFire=this.samples;this.bank=dual?-this.bank:1;
    this.jitter=this.unsteady*(1.29*this.noise()+this.drift)+this.noise()*(.002+.002*two);
    // 二行程低負載的弱脈衝隨油門、轉速與負載漸退，避免跨過固定開度時音色跳變。
    const irregular=two?Math.max(0,1-throttle*(3.7+this.load)-boost*.62):0;
    const weak=two&&this.noise()>v.weakGate;
    this.drift=.67*this.drift+.33*this.noise();
    const cycle=(1+(this.dual?.064:0)*this.bank)*(1+this.noise()*(.065+v.unstable*4.45*lo*lo)+.058*lo*this.waver);
    const idle=.43-.19*boost;
    hit=v.pressure*(idle+.76*breath+v.hit*this.jerk+.48*this.catch)*cycle;
    if(this.stalled)hit*=.42;
    // 初次燃燒按實際點火次數過渡，收油時最明顯。避免二行程隨機弱拍再削弱同一拍。
    const pickup=this.startAge>=0?this.pickupHits[this.fires-1]:undefined;
    if(pickup!==undefined)hit+=hit*(pickup-1)*(1-throttle)*this.pickupWeight;
    else if(weak)hit*=1-(1-v.weakGain)*irregular;
    if(coast>0)hit*=1-coast*(two?.39:.51);
    if(two)hit*=.84+.31*this.power;
    if(this.cut>0){
     const end=this.cut/this.gap;
     hit*=this.up?(end>.26?.024:1-end*3.7):.42+.29*(1-end)
    }
    if(boost>.992&&this.fires%3===1&&throttle>.8)hit*=.08;
    this.drive=hit;this.flow=hit*(1+.21*this.noise());this.rf=hit;
    this.thud=hit*(.8+.2*this.noise());this.cylinder=hit*(.86+.22*this.noise());
    this.metal+=.42+.4*boost;
    this.bite=hit*(.46+.61*boost+.38*this.power)
   }
   if(this.pending>0&&(this.delay-=dt)<=0){
    this.popCount++;
    const pop=v.pop*(.71+.48*this.noise())*(1+this.hush);
    this.crack=pop;this.rf+=pop;this.thud+=pop;hit+=pop;
    this.pending--;this.delay=.112+.047*this.noise()
   }
   if(prev<port&&this.phase>=port){
    this.breath=(.09+throttle*(.44+.67*this.kw))*(this.cut>0?.48:1);
    suck=this.breath*(.63+.24*this.load+.44*this.jerk);
    this.metal+=two?.18:.48
   }
   if(!two&&prev<.792&&this.phase>=.792)this.metal+=.32;
   this.thud*=k.thud;this.tickTail+=k.mid*(this.metal-this.tickTail);this.cylinder*=k.tick;this.metal*=k.tap;this.flow*=k.fire;this.bite*=k.decr;this.rf*=k.puff;this.breath*=k.intake;
   this.crack*=k.spark;this.hush*=k.release;this.catch*=k.reopen;this.blip*=k.tail;this.clack*=k.puff;
   const wn=this.noise();
   this.wind+=k.slow*(wn-this.wind);this.rustle+=k.mid*(wn-this.rustle);this.quick+=k.fast*(wn-this.quick);
   this.mist+=k.mist*(wn-this.mist);this.block+=k.block*(wn-this.block);
   const turbulent=this.rustle-this.wind,high=this.quick-this.rustle;
   const mist=this.mist-this.wind,clatter=this.block-this.rustle;
   // 分離缸壓、膨脹室、消音器與吸氣箱。噪聲激發寬頻共振，保留各拍之間的空隙。
   let chamber=0,box=0;
   for(let j=0;j<this.bandCount;j++){
    const band=this.rings[j];
    const input=j===3?suck+turbulent*.19*this.breath:hit*(1+.125*wn)+wn*(this.flow*(j===2?.144:.055)+this.cylinder*(j===0?.029:.013));
    const real=band[0]+input,imag=band[1];
    const q=imag*band[2]+real*band[3];
    band[0]=real*band[2]-imag*band[3];band[1]=q;
    if(j===3)box=q;
    // 附加的排氣管共鳴只在缸壓脈衝到來時受激。大單缸保留較長低尾音，兩台二行程按負載改變泛音。
    else if(j===4)chamber+=q*v.shell.gain*(1+v.shell.rise*this.power);
    else chamber+=q*(j===0?(two?.47-.19*this.power:dual?.95:.77):j===1?(two?.51+.27*this.power:.36+.065*boost):v.rasp*(.42+.51*boost+.55*this.power))
   }
   const a=this.phase,opening=Math.max(0,1-a/openEnd);
   const compression=a<openEnd?1-opening:a<.43?(.43-a)/(.43-openEnd):0;
   const pumping=this.drive*(opening-.343*compression);
   const exhaustNoise=turbulent*(.025*work+.55*this.rf+1.34*this.crack+.094*this.hush)+high*(.125*this.bite+.4*this.crack);
   // 缸頭氣流和機殼傳出的低頻衝擊，與排氣管的音調分離。
   this.rumb+=k.rumble*(this.thud*(.9+1.1*wn)-this.rumb);
   this.rumb2+=k.rumble*(this.rumb-this.rumb2);
   const lowPulse=(this.rumb-this.rumb2)*(dual?1.48:two?.59:1.11);
   const flutter=(this.carb?.105:.062)*this.drift*(1+coast);
   const wave=(.608*chamber+.228*pumping+.138*this.flow+exhaustNoise+lowPulse+
    mist*(this.cylinder*(.88+v.rasp)+.147*this.load+.27*this.hush))*(1+flutter);
   this.press+=(wave-this.press)*this.pressureK;
   const pos=this.offset,lag=this.lag;
   const forward=pipe[(pos-lag)&32767],back=pipe[(pos-Math.round(lag*(two?1.65:1.31)))&32767];
   const tail=this.press+forward*v.echo-back*(two?.153+.122*this.power:dual?-.085:.061);
   pipe[pos]=tail;
   const induction=v.air*(box*(.25+.24*work+.20*this.power)+turbulent*(.82*this.breath+.063*work+.148*this.jerk));
   const gearNoise=(turbulent*.69+high*.62)*this.clack;
   // 所有視角共用車庫試聽的進排氣比例。轉速、負載和收油仍影響機械聲。
   const airRush=mist*(.17+.83*this.kw)*v.air*(.18+work*.97+this.jerk*.52);
   const caseSound=this.tickTail*clatter*(.7+1.71*v.valves)+this.cylinder*high*v.rasp*.27;
   const chamberNoise=(this.wind-this.mist)*(.06+.205*boost+.11*coast);
   const mechanics=v.valves*(high*(.025+.255*this.metal+.072*boost+.11*coast)+turbulent*.23*this.metal);
   // 凸輪與曲軸在減速時仍在轉動，壓縮阻力依車輛本身的引擎煞車係數調整。
   const braking=coast*s.drag*((opening-compression*.47)*.154+this.metal*.052+turbulent*.035);
   const rec=tail*(.98-.22*boost)+induction+mechanics+braking+.19*gearNoise+
    caseSound*.55+airRush*.86+chamberNoise;

   this.dc+=this.exhaustHP*(rec-this.dc);let dry=rec-this.dc;
   // 以排氣出口與小容積消音器的低頻衰減，控制低轉脈衝尾端的能量。
   if(v.shell){
    this.residual+=this.exhaustHP*(dry-this.residual);
    dry-=this.residual*v.shell.rolloff
   }
   const pre=dry*v.trim*(two?1-.108*this.power:1);
   let mono=pre/(1+.16*pre*pre);
   if(this.stalled){
    // 最後一拍被負載拖停，傳動間隙收緊時留下一聲短促的機械頓挫。
    const stop=this.startSpec.stopMs*.001,t=this.stopAge-this.parkImpact;
    mono*=Math.max(0,1-this.stopAge/(stop*1.97));
    // 有獨立回響的車款先收掉第一響的低頻，避免兩次聲音黏在一起。
    const decay=this.parked&&this.startSpec.parkGapMs>100?4.05:2.66;
    if(t>0)mono+=this.stopLevel*Math.exp(-t*decay/stop)*(.205*Math.sin(6.2831853*v.bass*t)+.086*clatter+.105*turbulent);
    const bounce=t-(this.parked?this.parkGap:stop*this.startSpec.bounce);
    if(bounce>0){
     const bright=this.parked?this.startSpec.parkBright:0;
     const ring=.15*Math.sin(6.2831853*v.mid*bounce)+.105*clatter;
     mono+=this.stopLevel*this.startSpec.rebound*Math.exp(-bounce*74)*(ring*(1-bright)+.36*high*bright)
    }
    if(this.parked)mono*=1+.36*Math.min(1,this.stopAge/stop);
    mono*=Math.min(1,Math.max(0,((this.parked?this.parkEnd:.192)-this.stopAge)*90))
   }
   if(this.startAge>=this.spinTime&&this.startAge-this.spinTime<.2)mono+=this.startControl(this.startAge-dt,high);
   room[pos]=mono;
   const pan=dual?this.bank*this.flow*.132:0;
   this.fade=Math.min(1,this.fade+dt*91);
   l[n]=this.lastL=this.bridgeL*(1-this.fade)+this.fade*this.peakLimit(mono+pan+room[(pos-this.reflectA)&32767]*.069);
   r[n]=this.lastR=this.bridgeR*(1-this.fade)+this.fade*this.peakLimit(mono-pan+room[(pos-this.reflectB)&32767]*.065);
   this.offset=(pos+1)&32767
  }
 }
}


// 試聽台用與騎乘相同的 120 Hz、扭力曲線、檔位、傳動損耗與換檔點。
// 試聽沿用騎乘的變速箱，最後一檔加速完再收油。
const gearDigits='一二三四五六',demoCache=new Map();
function buildDemo(s){
 if(demoCache.has(s))return demoCache.get(s);
 const names=['怠速','補油',...s.gearSet.map((_,i)=>gearDigits[i]+'檔'),'收油'],coast=names.length-1;
 const h=1/120,tape=[],marks=[],rpmOf=v=>v*s.rev/s.road[0];
 let rpm=s.idle,throttle=0,v=0,gear=1;
 function mark(i){marks[i]=tape.length/6}
 function frame(goal,t,load,coast,cut=0,rate=s.spool){
  throttle=approach(throttle,t,t>throttle?s.response:14+.32*s.response,h);
  rpm=approach(rpm,clamp(goal,s.idle,s.rev),rate,h);
  tape.push(rpm,meteredThrottle(s,throttle,rpm),load,coast,cut,gear)
 }
 mark(0);for(let i=0;i<170;i++)frame(s.idle,0,0,0);
 mark(1);
 for(let i=0;i<228;i++){
  const t=i*h,open=t<.216?.56:t>.63&&t<.94?.78:0;
  const ratio=engineNm(s,rpm)/s.peakNm;
  const target=open?mix(s.idle,s.rev,(.62+.32*ratio)*open):s.idle;
  frame(target,open,.09,open?0:.56*smooth(s.idle*1.2,s.rev*.5,rpm),0,open?.52*s.spool:2.25+s.drag*.92+.082*s.spool)
 }
 mark(2);
 // 測功滾輪給予額外慣性，讓高馬力車也聽得完第一檔。引擎扭力決定每一小段的爬升速度。
 const peak=s.peakNm*s.eff*s.ratios[0]/(s.back*s.movingMass);
 const roller=clamp(peak/s.road[0]*2.04,1.14,3.45);
 v=s.road[0]*s.idle/s.rev;
 for(let i=0;i<540&&rpmOf(v)<s.shiftAt;i++){
  // 逐漸放開離合器。保留接合區的轉速上升，避免補滿油後長時間停在同一個音高。
  const slip=1-smooth(s.idle,.92*s.shiftAt,rpmOf(v));
  const target=rpmOf(v)+.55*slip*((s.launchRpm??s.clutch)-s.idle)*throttle;
  frame(target,1,.83,0);
  v+=h*engineNm(s,rpm)/s.peakNm*peak*meteredThrottle(s,throttle,rpm)/roller
 }
 const shifts=[];
 for(let next=1;next<s.count;next++){
  for(let i=0;i<80&&rpm<s.shiftAt-20;i++)frame(s.shiftAt,1,.9,0);
  const before=rpm,after=shiftLanding(s,next);
  mark(next+2);gear=next+1;
  for(let i=0;i<Math.ceil(.001*s.cut/h);i++)frame(after,1,.16,0,1,46);
  shifts.push({before,after,drop:rpm,label:gearDigits[next-1]+'升'+gearDigits[next]});
  const road=s.road[next],limit=next<s.count-1?s.shiftAt:mix(after,s.shiftAt,.92);
  v=after*road/s.rev;
  for(let i=0;i<1200&&v*s.rev/road<limit;i++){
   frame(v*s.rev/road,1,.89,0);
   v+=h*engineNm(s,rpm)*s.eff*s.ratios[next]*meteredThrottle(s,throttle,rpm)/(s.back*s.movingMass*roller)
  }
 }
 mark(coast);
 const exit=rpm,duration=1.31+.61/s.drag**.48;
 for(let i=0;i<round(duration/h);i++){
  const f=i*h/duration,connected=1-smooth(.58,.945,f);
  const rpmNow=mix(s.idle,exit,(1-f)**(1.01+.34*s.drag)*connected);
  frame(rpmNow,0,.03,connected,0,s.spool)
 }
 for(let i=0;i<104;i++)frame(s.idle,0,0,0);
 const d={tape:new Float32Array(tape),marks,shifts,names,coast,end:tape.length/6};
 demoCache.set(s,d);return d
}
// 完整試聽接續車庫怠速，直接從補油開始。規格頁仍可手動選第 0 段。
const blipStage=1;
let auditionStart=0,auditionOffset=0,awaitDemo=false,listenFrom=blipStage;
let startPreview=null;
function startPreviewRpm(t){
 const age=t-startPreview.spin;
 if(age<0)return 0;
 return round(PressureMotor.pickupRpm(b.idle,cadence(b),voiceFor(b).ignition,startPreview.cold,age,startPreview.rise))
}
function playStartPreview(){
 if(awaitDemo){
  if(audio.state!=='running')return;
  awaitDemo=false;auditionStart=audio.currentTime;
  silenceWeather();
  const {cold:coldStart,prepare}=startPreview,layered=garageCues.drive(coldStart,prepare);
  sendEngine({s:motorConfig(b),reset:true,previewStart:true,coldStart,layered,prepare,
   rpm:b.idle,throttle:0,load:0,coast:0});
  lastMotor='';lastRide=null
 }
 testTime=max(0,audio.currentTime-auditionStart);
 const {spin,rise}=startPreview,age=testTime-spin;
 // 在試聽的最後一段穩定怠速淡出，回到安靜的規格頁。
 if(age>=rise+1.27&&!startPreview.fading&&reportOpen()){
  startPreview.fading=true;updateAudioMix()
 }
 if(age>=rise+1.6){
  // 已回到穩定怠速，保留原本的曲軸相位。
  lastMotor=b.code;stopListening();return
 }
 const rpm=startPreviewRpm(testTime);
 const desc=age>=0?(age<rise?'接火':'怠速'):!voiceFor(b).ignition.crank?
  (testTime<startPreview.prepare?'抬腳就位':'踩發'):testTime<startPreview.prepare?'拇指就位':testTime<startPreview.prepare+.065?'按下啟動鈕':'馬達帶轉';
 benchMeter(models[selected],rpm);
 lastChoice=-1;
 if($('soundReading')){
  showRev(rpm);
  hudText('startPhase',desc);
  hudText('soundReading',desc+(rpm?' · '+rpm.toLocaleString('en-US')+' rpm':''))
 }
 if($('listenRPM')){
  hudText('listenStep',desc+' ');hudText('listenSpeed',rpm);
  $('audition').style.setProperty('--progress',testTime/(spin+rise+1.6))
 }
}
function startListening(stage=blipStage){
 if(startPreview)stopListening();
 const preview=stage==='cold'||stage==='warm';
 const spec=voiceFor(b).ignition;
 endWash();
 stopHornDemo();stopTour();
 muted=false;const d=buildDemo(b);testTime=0;listenFrom=stage;
 if(preview){
  const cold=stage==='cold';
  startPreview={...starterCycle(b,cold),rise:(cold?spec.coldRiseMs:spec.riseMs)*.001};
  awaitDemo=true;startAudio();garageCues.prepare(true);auditionFrame();return
 }
 // 保留換檔或收油前幾拍，聽得到斷油落差，也讓高負載收油具備正確的排氣初始狀態。
 // 換車時保留原本指定的檔位，五速車的收油與六速車的六檔共用同一個索引。
 const pos=stage==='coast'?d.coast:min(stage,d.coast-1);
 auditionOffset=d.marks[pos]-(pos===d.coast?36:pos>=3?45:0);
 awaitDemo=true;startAudio();auditionFrame()
}
function stopListening(){
 if(startPreview){
  garageCues.stop();startPreview=null;
  clearStarterDemo(models[selected]);
  if($('startView'))delete $('startView').dataset.ready
 }
 if(mode==='garage'&&models[selected]){
  const m=models[selected];
  benchMeter(m);pedalMotion(m,0,0,0);lastChoice=-1
 }
 awaitDemo=false;testTime=-1;soundSet()
}
function toggleListening(){
 if(testTime>=0)stopListening();else startListening()
}
function auditionFrame(){
 if(testTime<0||!audio||!engineNode||muted||mode!=='garage')return;
 if(idleAttack.active){idleAttack.sync();if(idleAttack.active)return}
 if(startPreview){playStartPreview();return}
 const demo=buildDemo(b);
 if(awaitDemo){
  awaitDemo=false;auditionStart=audio.currentTime;
  // 從同一輛車的怠速接上補油時，保留曲軸相位與排氣共鳴。
  const fromIdle=listenFrom===blipStage&&lastMotor===b.code&&lastRide===null;
  silenceWeather();sendEngine({s:motorConfig(b),track:demo.tape,offset:auditionOffset,reset:!fromIdle});
  lastMotor='';lastRide=null
 }
 // 由聲卡時鐘讀進度，顯示幀率不會改變補油或斷油時長。
 testTime=max(0,audio.currentTime-auditionStart);
 const f=floor(testTime*120)+auditionOffset;
 if(f>=demo.end){stopListening();return}
 const rpm=round(demo.tape[f*6]);
 let stepID=0;
 while(stepID+1<demo.marks.length&&demo.marks[stepID+1]<=f)stepID++;
 const inGear=stepID>=2&&stepID<demo.coast;
 const cut=!!demo.tape[f*6+4],gear=demo.tape[f*6+5];
 const coupled=inGear||(stepID===demo.coast&&rpm>b.idle*1.08);
 const speed=coupled?round(3.6*b.road[gear-1]*(cut?demo.shifts[gear-2].after:rpm)/b.rev):0;
 animateShifter(models[selected],demo,testTime*120+auditionOffset);
 benchMeter(models[selected],rpm,coupled?gear:'N',speed,demo.tape[f*6+1],cut);
 lastChoice=-1;
 const desc=cut?demo.shifts[gear-2].label:demo.names[stepID];
 if($('listenRPM')){
  hudText('listenStep',desc+' ');
  hudText('listenSpeed',rpm);
  $('audition').style.setProperty('--progress',(f-auditionOffset)/(demo.end-auditionOffset))
 }
 if(!$('modal').hidden&&$('soundReading')){
  showRev(rpm);revProgress(f,demo);
  hudText('soundReading',desc+' · '+rpm.toLocaleString('en-US')+' rpm');
  $('soundReading').title=inGear?'第 '+demo.tape[f*6+5]+' 檔':'';
  demo.names.forEach((_,i)=>$('listen'+i)?.classList.toggle('playing',i===stepID));
  const cursor=$('soundCursor');
  if(cursor){cursor.style.display='';cursor.setAttribute('transform','translate('+(44+397*clamp((rpm-b.idle)/(b.rev-b.idle)))+' 0)')}
 }
}
// The side profile and rev counter belong to the same bike as the live curve.
function revCounter(s){
 const top=Math.ceil(s.rev/1000),angle=v=>-99+198*v/top;
 let marks='';
 for(let i=0;i<=top*2;i++){
  const v=i/2,a=angle(v),major=!(i%2),rad=a*PI/180;
  const color=v*1000>=s.shiftAt?'#ff8755':major?'#b9ddd1':'#53736c';
  marks+='<path d="M112 12v'+(major?10:5)+'" stroke="'+color+'" stroke-width="'+(major?2.6:1.6)+'" transform="rotate('+a+' 112 100)"/>';
  if(i%4===0)marks+='<text x="'+(112+68*sin(rad))+'" y="'+(104-68*cos(rad))+'" fill="'+color+'">'+v+'</text>'
 }
 return '<svg id="revCounter" viewBox="0 0 224 124" aria-hidden="true">'+
  '<path d="M18 115A95 95 0 1 1 206 115" fill="none" stroke="#41615c" stroke-width="2"/>'+marks+
  '<path id="revNeedle" fill="#ff7b3d" d="M109 101L111 25L113 25L115 101Z"/>'+
  '<circle cx="112" cy="100" r="6" fill="#ff935b"/><circle cx="112" cy="100" r="2.6" fill="#243533"/>'+
  '<text x="112" y="68" fill="#a1bdb6" font-size="11">×1000</text></svg>'
}
function showRev(rpm){
 const needle=$('revNeedle');
 if(needle)needle.setAttribute('transform','rotate('+(-99+198*rpm/(Math.ceil(b.rev/1000)*1000))+' 112 100)')
}
function voicePanel(s){
 const v=voiceFor(s),d=buildDemo(s);
 const landings=d.shifts.map(({after,label})=>'<span>'+label+' <b>'+round(after).toLocaleString('en-US')+'</b> rpm</span>').join('');
 const starter=v.ignition.crank?'電發':'腳發';
 return '<section id="soundPanel" aria-label="聲音試聽">'+
 '<div class="engineDemo">'+
 '<div class="soundArt"><img alt="'+s.make+' '+s.name+'" src="previews/'+selected+'.webp">'+
 '<div class="soundDial">'+revCounter(s)+'<b id="soundReading"></b></div></div>'+
 '<div class="soundTitle"><button id="fullDemo">'+icon('play')+'聽聲浪</button>'+
 '<div id="revTrack" aria-hidden="true"><i></i></div><time id="revTime"></time></div>'+
 '<div class="listenBar" role="group" aria-label="從指定階段試聽">'+d.names.map((n,i)=>'<button id="listen'+i+'" title="從'+n+'開始試聽">'+n+'</button>').join('')+'</div>'+
 '</div>'+
 '<div class="startCompare"><canvas id="startView" width="672" height="264" aria-label="'+(v.ignition.crank?'拇指按下啟動鈕':'踩發踏桿與回彈')+'特寫"></canvas>'+
 '<span>'+starter+'試聽</span><b id="startPhase"></b>'+
 '<button id="coldStart">'+icon('play')+'冷車</button><button id="warmStart">'+icon('play')+'熱車</button></div>'+
 '<details id="voiceNotes"><summary>升檔轉速與聲浪資料</summary><div class="soundData">'+landings+'<span>斷油 '+s.cut+' ms</span></div>'+
 '<p>'+(['DT125','XR650L','EC300','TE300','RALLY','SE300'].includes(s.code)?'怠速 '+v.labels[2]+' rpm。<br>':'')+v.labels[3]+'</p><div class="testLinks">'+soundLinks(s)+'</div></details>'+
 hornControls(s.code)+'</section>'
}
function revProgress(frame,demo){
 const origin=testTime>=0&&!startPreview?auditionOffset:demo.marks[blipStage];
 const n=max(0,frame-origin),duration=demo.end-origin;
 const stamp=f=>floor(f/7200)+':'+pad(floor(f/120)%60);
 $('revTrack').style.setProperty('--progress',clamp(n/duration));
 hudText('revTime',stamp(n)+' / '+stamp(duration))
}
function wireVoicePanel(){
 refreshDemo();
 $('fullDemo').onclick=()=>startPreview?startListening():toggleListening();
 if($('coldStart')){
  garageCues.prepare(true);
  lastChoice=-1;
  for(const stage of ['cold','warm']){
   $(stage+'Start').onclick=()=>startPreview&&listenFrom===stage?stopListening():startListening(stage)
  }
 }
 wireHornPanel();
 const d=buildDemo(b);
 d.names.forEach((_,i)=>$('listen'+i).onclick=()=>startListening(i===d.coast?'coast':i));
 if(testTime>=0)auditionFrame()
}
function refreshDemo(){
 if(!$('soundPanel'))return;
 const live=testTime>=0&&!startPreview;
 $('fullDemo').setAttribute('aria-pressed',String(live));
 if(!startPreview)hudText('startPhase','');
 $('fullDemo').innerHTML=icon(live?'stop':'play')+(live?'停止試聽':'聽聲浪');
 if($('coldStart')){
  for(const stage of ['cold','warm']){
   const button=$(stage+'Start'),active=!!startPreview&&listenFrom===stage;
   button.setAttribute('aria-pressed',String(active));
   const label=stage==='cold'?'冷車':'熱車';
   button.innerHTML=icon(active?'stop':'play')+(active?'停止':label);
   button.setAttribute('aria-label',(active?'停止':'試聽')+label+'發動')
  }
 }
 if(!live||startPreview){
  $('soundReading').textContent='怠速 · '+b.idle.toLocaleString('en-US')+' rpm';
  showRev(b.idle);revProgress(0,buildDemo(b));
  $('soundCursor').style.display='none';
  document.querySelectorAll('.listenBar .playing').forEach(el=>el.classList.remove('playing'))
 }
}


let rainGain,rainFilter,scrubGain,scrubFilter;let audio,master,noiseBuffer,wind,air,engineNode,processor,idleTimer,testTime=-1;
let garageReady=false,autoplayPending=true,waitingForSound=false;
function reportOpen(){return !$('modal').hidden&&!!$('bikeReport')}
// 車庫與騎乘共用一顆引擎。怠速不用播放循環音檔，也不用逐幀傳送轉速。
function syncGarageIdle(cue){
 idleAttack.sync();
 idleAttack.verify();
 if(!garageReady||!engineNode||mode!=='garage'||testTime>=0||muted||document.hidden||soundOutput.blocked||reportOpen()||wardrobe.active)return;
 // 以實際停車及準備駛離為準。靜音或切換分頁後只同步穩定狀態，避免補播過場。
 if(washBay.active)garageCues.prepare();
 const off=washBay.parked,source=off?washBay:null;
 // 在瀏覽器真正開放輸出後才登記首次怠速，避免暫停的節點被當成已經在播放。
 if(!off&&!washBay.active&&b.code==='CRF'&&audio.state!=='running')return;
 if(lastMotor===b.code&&lastRide===source)return;
 silenceWeather();
 const idle={s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0};
 const same=lastMotor===b.code;
 if(off){
  if(cue==='park'&&same&&lastRide===null)sendEngine({stalled:true,rpm:0,parked:true});
  else sendEngine({...idle,reset:true,stalled:true,rpm:0})
 }else{
  const garageStart=cue==='leave'&&same&&lastRide===washBay;
  const prepare=garageStart?voiceFor(b).ignition.control.prepareMs*.001:0;
  const layered=garageStart&&garageCues.drive(false,prepare);
  sendEngine({...idle,reset:!garageStart,garageStart,layered,prepare})
 }
 lastMotor=b.code;lastRide=source
}
function retryGarageIdle(buffered){
 // 只有在實測兩次都收不到波形時才換合成節點。原有音量、濾波器與輸出維持不變。
 if(buffered&&!processor&&audio.createScriptProcessor){
  const next=soundOutput.buffered();
  engineNode.disconnect();
  ({engineNode,processor}=next)
 }
 lastMotor='';
 syncGarageIdle()
}
let soundOutput;
const shortSounds=new Set();
function trackSound(node){
 shortSounds.add(node);
 node.addEventListener('ended',()=>shortSounds.delete(node),{once:true})
}
function clearRideSounds(){
 if(!audio)return;
 steeringNoise.silence(true);
 garageCues.stop();
 for(const node of shortSounds){node.disconnect();node.stop()}
 shortSounds.clear();
 for(const gain of [wind,scrubGain,rainGain]){
  gain.gain.cancelScheduledValues(audio.currentTime);
  gain.gain.value=0
 }
 releaseTrafficAudio();
 lastRide=null;lastMotor=''
}
function shouldSuspendAudio(){
 if(graphicsPaused||muted||document.hidden||soundOutput?.blocked)return true;
 if(mode==='garage')return false;
 // 起跑準備與倒數仍需要音訊時鐘，但要關閉引擎音量。
 return !roomListening()&&mode!=='ride'&&mode!=='countdown'&&!(mode==='loading'&&runConfig!==null)
}
// 瀏覽器負載高時，音訊時鐘可能落後於計時器。等最後一聲的 onended 再休眠。
function scheduleAudioIdle(delay){
 if(delay===undefined){
  const brief=!muted&&!document.hidden&&!soundOutput.blocked&&['pause','atlas','plan'].includes(mode);
  delay=brief?(mode==='pause'&&plan.lesson?30000:8000):190
 }
 clearTimeout(idleTimer);
 if(liveHornTones)return;
 idleTimer=setTimeout(()=>{
  if(!liveHornTones&&shouldSuspendAudio())audio.suspend().catch(()=>{})
 },delay)
}
function soundSet(){
 if(muted&&audio){washAudio.stop();garageCues.stop()}
 else if(audio&&mode!=='ride'&&lastRide===p)garageCues.stop()
 hornButton.classList.toggle('silent',muted);
 if($('hornDemo')){
  $('hornDemo').disabled=muted;
  $('hornDemo').textContent=muted?'喇叭已靜音':'試聽喇叭'
 }
 if(muted||mode!=='ride')stopHorn();
 let preview=testTime>=0;refreshDemo();
 playback($('audition'),preview,'<span id="listenRPM"><span id="listenStep"></span><span id="listenSpeed">'+b.idle+'</span><span id="listenUnit"> rpm</span></span>');
 updateAudioMix()
}
function updateAudioMix(returning=false){
 idleAttack.sync();
 // 預建車庫時換車、切回 App 或提早取得權限都不可開啟主音量。
 if(!garageReady){showSoundState();return}
 // 首次可見即播放。已就緒的引擎直接出聲，慢啟動才用短音檔銜接。
 const autoplay=autoplayPending&&mode==='garage'&&!shouldSuspendAudio();
 if(autoplay){
  autoplayPending=false;
  if(!engineNode||audio.state!=='running')idleAttack.begin()
 }
 if(!audio){showSoundState();return}
 clearTimeout(idleTimer);
 if(mode!=='ride'||muted)mixTraffic();
 const sleeping=shouldSuspendAudio();
 soundOutput.traffic.gain.setTargetAtTime(!sleeping&&(mode==='ride'||roomListening())?.53:0,audio.currentTime,.02);
 if(mode!=='ride'||sleeping)silenceWeather();
 // 教學、暫停和短暫看圖都先淡出，避免每次返回都得重新啟動輸出。
 if(sleeping)scheduleAudioIdle();
 else{resumeSound();if(!engineNode)soundOutput.demand()}
 if(autoplay&&audioPending())waitingForSound=true;
 showSoundState();
 syncGarageIdle();
 // 試聽喇叭與方向燈時壓低怠速，保留開關的短促聲音。
 const background=hornDemo||tour?.type==='lights'&&models[selected].instruments.turn;
 let volume=0;
 if(mode==='ride'||mode==='garage'||testTime>=0)volume=.53;
 if(mode==='garage'&&background)volume=.08;
 // 喇叭另有獨立輸出。規格頁只在試聽時打開引擎和起動機聲道。
 const quiet=wardrobe.active||reportOpen()&&(testTime<0||startPreview?.fading);
 master.gain.cancelScheduledValues(audio.currentTime);
 master.gain.setTargetAtTime(sleeping||quiet?0:volume,audio.currentTime,
  sleeping ? .025 : quiet ? (startPreview?.fading ? .057 : .03) : returning===true ? .032 : .006)
}
function startAudio(){
 waitingForSound=false;
 const Context=window.AudioContext||window.webkitAudioContext;
 // Some embedded WebKit builds omit Web Audio. Avoid throwing on every tap.
 if(!audio&&!Context){
  if(testTime>=0)stopListening();
  showSoundState();return
 }
 try{
  if(!audio){
   const output=takePreparedAudio()??createMotorOutput(new Context({latencyHint:'interactive'}));
   soundOutput=output;
   ({audio,master}=output);
   output.onhide=()=>{
    clearTimeout(idleTimer);
    idleAttack.stop();loseFocus();clearRideSounds()
   };
   output.onshow=()=>{
    updateAudioMix();
    if(mode==='ride'&&!muted)soundTick(rideMotorFrame())
   };
   audio.addEventListener('statechange',()=>{
    if(garageReady&&!shouldSuspendAudio()){
     if(audio.state==='running'){
      waitingForSound=false;
      if(!engineNode)output.demand();
      else syncGarageIdle()
     }
     if(audio.state==='interrupted')resumeSound()
    }
    showSoundState()
   });
   noiseBuffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
   let array=noiseBuffer.getChannelData(0);for(let i=0;i<array.length;i++)array[i]=Math.random()*2-1;
   wind=audio.createGain();wind.gain.value=0;air=audio.createBiquadFilter();air.type='bandpass';air.frequency.value=725;
   let source=audio.createBufferSource();source.buffer=noiseBuffer;source.loop=true;source.connect(air).connect(wind).connect(master);
   scrubGain=audio.createGain();scrubGain.gain.value=0;scrubFilter=audio.createBiquadFilter();scrubFilter.type='bandpass';scrubFilter.Q.value=1.1;
   source.connect(scrubFilter).connect(scrubGain).connect(master);
   rainFilter=audio.createBiquadFilter();rainFilter.type='lowpass';rainFilter.frequency.value=3810;
   rainGain=audio.createGain();rainGain.gain.value=0;source.connect(rainFilter).connect(rainGain).connect(master);source.start();
   output.ready.then(nodes=>{
    ({engineNode,processor}=nodes);
    syncGarageIdle()
   }).catch(err=>console.warn('無法建立引擎音效',err))
  }
  if(mode==='loading'||mode==='ride'||tour?.type==='lights')prepareSignalSounds(models[selected]?.instruments.turn);
  if(mode==='ride'||mode==='loading'){
   if(mode==='loading')steeringNoise.prepare();
   garageCues.prepare(true);
   lastRide=null;lastMotor=''
  }
  soundSet()
 }catch(e){
  // Permission failures are transient. Only the player's switch should mute later gestures.
  if(testTime>=0)stopListening();else soundSet();
  if(garageReady)console.warn('音訊尚未就緒',e)
 }
}
let lastMotor='',lastRide=null;
function silenceWeather(){
 if(!audio)return;
 steeringNoise.silence();
 for(const gain of [wind,scrubGain,rainGain]){
  gain.gain.cancelScheduledValues(audio.currentTime);
  gain.gain.setTargetAtTime(0,audio.currentTime,.012)
 }
}
function sendEngine(state){
 if(processor){if(state.s)processor.setup(state);else processor.update(state)}
 else engineNode.port.postMessage(state)
}
// 排氣和聲浪共用當下的負載，靜音時也能依油門、坡度和檔位驅動排氣。
function rideMotorFrame(){
 const slope=sin(p.roadPitch),wheel=clamp(p.contactLoad||0);
 const coupling=p.stalled||p.neutral||p.air||p.walk.hold?0:p.coupling;
 const resistance=.37+.34*wheel+.65*slope+.34*p.depth+.14*wx.mire+.07*(p.gear-1);
 const throttle=meteredThrottle(b,p.throttle,p.rpm);
 const load=mix(.09*smooth(0,.12,throttle),clamp(resistance*(1-.67*p.spinLoss)*smooth(.01,.65,throttle),.035,1),coupling);
 const coast=coupling*(1-throttle)*smooth(b.idle*1.1,b.rev*.51,p.rpm)*smooth(.4,2.7,p.v);
 const rpm=p.walk.hold?b.idle:mix(p.rpm,b.idle*.48,smooth(.14,.42,p.stallTime));
 return {rpm:p.stalled?0:rpm,stalled:p.stalled,throttle,load,coast,shift:p.gearEvent||null}
}
// 前輪原地扭胎。把不規則的接觸聲烘進短緩衝，播放時不為每一顆石子建立節點。
const steeringNoise=(()=>{
 // 摩擦共振、細砂頻帶、摩擦量、細砂量、每秒聲群、相對音量
 const surfaces=[
  [450,1530,.44,.68,97,.86], // 紅土
  [520,2150,.32,.37,24,1],   // 碎石
  [175,550,.47,.14,17,.87],   // 泥水
  [510,1790,.58,.75,38,.67], // 雜草邊坡
  [416,1440,.71,.48,31,.56], // 草地
  [695,2820,.38,.77,20,.83], // 林下落葉
  [312,948,.65,.34,21,.94]   // 柏油
 ];
 const samples=[],hz=16000;
 function texture(id){
  if(samples[id])return samples[id];
  const [low,high,body,grit,density]=surfaces[id];
  const buffer=audio.createBuffer(1,hz*1.5,hz),out=buffer.getChannelData(0);
  // 固定各材質的顆粒分布，播放起點另選，避免改變遊戲的隨機序列。
  let seed=0x9715+id*137;
  function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/4294967296
  }
  function band(freq,r){
   const a=2*r*cos(TAU*freq/hz),scale=(1-r)*freq/370;
   let last=0,older=0;
   return noise=>{
    const value=a*last-r*r*older+scale*noise;
    older=last;last=value;
    return value
   }
  }
  const bass=band(low,id===6?.971:.94),sand=band(high,.81);
  let pressure=.5,level=.5;
  for(let i=0;i<out.length;i++){
   if(i%238===0)pressure=.23+.77*random();
   level+=(pressure-level)*.023;
   out[i]=level*(body*bass(2*random()-1)+grit*sand(2*random()-1)*.34)
  }
  // 先快速建立接觸，再衰減。中心頻率隨局部黏滑改變，避免固定音高。
  function grain(at,freq,tail,gain,sweep,tone){
   const len=tail*hz,attack=max(3,len*.065),decay=exp(-4/len);
   let phase=0,envelope=gain,noise=0;
   const filter=clamp(TAU*freq/hz,.12,.96);
   for(let k=0;k<len&&at+k<out.length;k++){
    phase+=TAU*freq/hz*(1+sweep*k/len);
    noise+=(2*random()-1-noise)*filter;
    out[at+k]+=min(1,k/attack)*envelope*(noise+tone*sin(phase));
    envelope*=decay
   }
  }
  for(let i=0;i<out.length;i+=floor((.31+1.38*random())*hz/density)){
   const size=.45+.79*random();
   if(id===6){
    // 胎塊在硬地抓住、放開，幾個不等距的低頻短顫伴隨較輕的高頻磨擦。
    const f=224+random()*171;
    for(let n=0;n<4;n++){
     grain(i+floor(n*hz*(.004+.003*random())),f,.019,.63*size,-.16,.7);
    }
    grain(i,2.12*f,.036,size*.43,.25,.39)
   }else if(id===1){
    // 鬆石被推開後，伴隨一至兩次更輕的碰響。
    const f=940+random()*2200;
    grain(i,f,.013,1.55*size,-.16,.38);
    grain(i+floor(hz*(.003+.012*random())),f*.72,.017,.72*size,.07,.3);
    if(random()<.6)grain(i+310,f*1.3,.009,.47*size,0,.21)
   }else if(id===2){
    // 黏泥擠壓及拔離的悶響，少量短促氣泡，不加入行進中的濺水聲。
    grain(i,134+random()*84,.078,1.12*size,-.41,.21);
    const pull=i+floor(hz*(.008+.017*random()));
    grain(pull,244+random()*266,.038,size*.93,2.7,.69);
    for(let j=0;j<5;j++){
     grain(pull+floor(hz*.027*random()),585+random()*953,.007,size*.48,1.6,.66)
    }
   }else{
    const dry=id===0,leaf=id===5;
    grain(i,high*(.61+.62*random()),dry?.014:leaf?.021:.043,size*(leaf?1.27:.63),-.18,0)
   }
  }
  let peak=0,energy=0;
  for(let i=0;i<out.length;i++){
   out[i]*=min(1,i/55,(out.length-1-i)/55);
   peak=max(peak,abs(out[i]));energy+=out[i]**2
  }
  const scale=min(.89/peak,.138/sqrt(energy/out.length));
  for(let i=0;i<out.length;i++)out[i]*=scale;
  return samples[id]=buffer
 }
 // 在起點載入時分批準備常用路面。不啟動播放，也不阻塞車庫初始化。
 const priority=[6,-1,0,1,2];
 let waiting=false;
 function prepare(){
  if(waiting||!audio||mode!=='loading')return;
  const id=priority.find(i=>i<0?!tread:!samples[i]);
  if(id===undefined)return;
  waiting=true;
  setTimeout(()=>{
   waiting=false;
   if(mode!=='loading'||!audio)return;
   if(id<0)rollingBed();else texture(id);
   prepare()
  },16)
 }
 const voices=[];
 let material=-1,owner,x=Infinity,z=Infinity,quietAt=0,groundWet=-1,mire=0;
 // 行進聲共用轉把的接地材質。以兩組略不等距的胎塊衝擊產生滾動底音，
 // 獨立於表面刮擦與水膜沙聲，避免輪胎停轉滑移時仍聽到高速的節拍。
 let tread;
 function rollingBed(){
  if(tread)return tread;
  tread=audio.createBuffer(1,2*hz,hz);
  const data=tread.getChannelData(0);
  let seed=2391,energy=0,peak=0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const freq of [101,113]){
   let a=0,b=0,impulse=0,next=0,force=0;
   const pole=.965,coef=2*pole*cos(TAU*(freq*2.28)/hz);
   for(let i=0;i<data.length;i++){
    if(i>=next){
     next+=hz/freq*(.86+.28*rand());
     impulse=.45+rand();force=.25+.5*rand()
    }
    const y=coef*a-pole*pole*b+impulse*(rand()-.5+force)+.17*(rand()-.5);
    b=a;a=y;force*=.77;impulse*=.935;
    data[i]+=y
   }
  }
  for(let i=0;i<data.length;i++){
   data[i]*=min(1,i/60,(data.length-1-i)/60);
   peak=max(peak,abs(data[i]));energy+=data[i]**2
  }
  const scale=min(.86/peak,.132/sqrt(energy/data.length));
  for(let i=0;i<data.length;i++)data[i]*=scale;
  return tread
 }
 // 胎塊基音、顆粒量、側滑增量、沙聲頻帶、沙聲音量。順序同 surfaces。
 const roads=[
  [.110,.089,.137,1090,.022], // 紅土
  [.116,.144,.176,1820,.028], // 碎石
  [.083,.134,.153,589,.017],  // 濕泥
  [.09,.07,.09,2040,.040],
  [.082,.056,.085,1470,.033],
  [.085,.106,.105,2220,.053],
  [.125,.033,.189,743,.013]   // 柏油
 ];
 let rollOwner,hum,dry,damp,quietRoll=0;
 function layer(id,now,turn=false){
  const source=audio.createBufferSource(),gain=audio.createGain();
  source.buffer=id<0?rollingBed():texture(id);
  source.loop=true;gain.gain.value=0;
  source.connect(gain).connect(master);
  const offset=turn?now*1.37+id*.43:now*.83+(id+1)*.37;
  source.start(now,offset%source.buffer.duration);
  return {source,gain:gain.gain,id}
 }
 function stopRoll(hard=false,now=audio?.currentTime){
  if(!hum)return;
  close(hum,hard,now);close(dry,hard,now);close(damp,hard,now);
  hum=dry=damp=rollOwner=null
 }
 function envelope(param,value,now,attack){
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value,now,attack);
  param.setTargetAtTime(0,now+.095,.043)
 }
 function playLayer(voice,now,level,rate){
  voice.source.playbackRate.setTargetAtTime(rate,now,.028);
  envelope(voice.gain,level,now,.023)
 }
 function roll(now){
  if(rollOwner&&rollOwner!==p)stopRoll(true,now);
  const v=abs(p.v)+p.walk.speed;
  const front=p.fHub.gap<.006&&p.lift<.015?clamp(p.fHub.load,0,1.4):0;
  const rear=p.rHub.gap<.006?clamp(p.rHub.load,0,1.4):0;
  const spin=rear?p.spinSpeed:0;
  if(p.air||p.fall||p.recovery||p.backTime||!(front+rear)||v+spin<.025){
   if(!hum)return;
   if(quietRoll){
    if(now>quietRoll)stopRoll(false,now);
    return
   }
   quietRoll=now+.28;
   for(const voice of [hum,dry,damp])if(voice)envelope(voice.gain,0,now,.018);
   envelope(scrubGain.gain,0,now,.018);
   return
  }
  quietRoll=0;
  const type=p.surface,id=type===0&&sectionAt(p.s)===branchSoil.road?6:type;
  const mud=type===2?1:id<2?soilMire(p.s,id,false):0;
  if(!hum){hum=layer(-1,now);rollOwner=p}
  if(dry&&(dry.id!==id||mud===1)){close(dry,false,now);dry=null}
  if(!dry&&mud<1)dry=layer(id,now);
  if(!damp&&mud>0)damp=layer(2,now);
  if(damp&&!mud){close(damp,false,now);damp=null}
  const load=sqrt(.47*front+.53*rear);
  const brake=clamp(p.brakeSlip/.38)*smooth(.12,2.4,v),wheel=v*(1-p.brakeSlip*1.18)+spin*.52;
  const pace=sqrt(wheel/(wheel+8)),moving=smooth(.015,.7,v+spin);
  // 側向負荷只增厚摩擦，真正的滑移才會帶出較尖的拖磨聲。
  const corner=smooth(.04,.6,abs(p.lean))*smooth(.7,5,v);
  const side=smooth(.03,.27,abs(p.slip))*smooth(.3,3,v);
  const drive=smooth(.1,3.4,spin)*sqrt(p.spinLoss);
  const slip=clamp(max(side,brake,drive)+.42*p.scrub*smooth(.25,3,v));
  const wet=wx.film,profile=roads[id],clay=roads[2];
  const rollSpeed=.48+min(1.84,wheel*.064*.34/model.rearR);
  const bed=load*moving*(.19+.98*pace)*mix(profile[0],clay[0],mud);
  playLayer(hum,now,bed*(1-.42*brake)*(1-.29*drive),rollSpeed);
  const rub=load*moving*(.30+.89*pace+.32*corner+.15*p.braking);
  const gritRate=.64+min(1.15,.045*wheel+.30*brake+.24*side);
  // 用不同起點、速率的同一胎面音色交疊起步與回正，避免起步重新觸發轉把聲。
  if(dry){
   const amount=profile[1]+profile[2]*slip;
   const rate=id===6?.72+.72*pace+.55*slip:gritRate;
   playLayer(dry,now,rub*sqrt(1-mud)*amount*(1-.25*wet),rate)
  }
  if(damp)playLayer(damp,now,rub*sqrt(mud)*(clay[1]+clay[2]*slip+.31*p.depth),.37+.62*gritRate);
  const hiss=mix(profile[4],clay[4],mud)+.027*wet+.086*p.depth+.11*p.brush;
  scrubFilter.frequency.setTargetAtTime(mix(profile[3],clay[3],mud)*(.63+.58*pace)+
   (id===6?1150:540)*wet+slip*(id===6?645:265),now,.036);
  envelope(scrubGain.gain,load*moving*(.2+pace)*hiss,now,.031)
 }
 function close(voice,hard,now){
  if(!voice)return;
  const {source,gain}=voice;
  gain.cancelScheduledValues(now);
  if(hard)gain.setValueAtTime(0,now);
  else gain.setTargetAtTime(0,now,.016);
  source.stop(now+(hard?0:.094))
 }
 function stopTurn(hard,now){
  for(const voice of voices)close(voice,hard,now);
  voices.length=0;owner=null;material=-1
 }
 function silence(hard=false){
  stopTurn(hard,audio.currentTime);
  stopRoll(hard,audio.currentTime)
 }
 function tick(now){
  if(owner&&owner!==p)stopTurn(true,now);
  if(!p.turnRub){
   if(voices.length&&now>quietAt)stopTurn(false,now);
   return
  }
  const fx=p.x+model.l*sin(p.heading),fz=p.z-model.l*cos(p.heading);
  if(material<0||groundWet!==wx.mire||(fx-x)**2+(fz-z)**2>.22**2){
   x=fx;z=fz;groundWet=wx.mire;
   const q=nearest(x,z),type=surfaceAt(q.s,q.d,q.dist,x,z);
   const id=type===0&&sectionAt(q.s)===branchSoil.road?6:type;
   const mud=id<2?soilMire(q.s,id,false):0;
   if(id!==material||mud!==mire){
    stopTurn(false,now);
    material=id;owner=p;mire=mud;
    if(mire<1)voices.push(layer(id,now,true));
    if(mire>0)voices.push(layer(2,now,true))
   }
  }
  const motion=sqrt(p.turnRub),wet=wx.film;
  const pressure=sqrt(clamp(p.fHub.load,0,1.35));
  const travel=abs(p.turnStroke),release=exp(-travel*8);
  for(const {id,source,gain} of voices){
   // 紅土滲水後細砂減少，濕碎石仍保留石粒。鋪面水膜只壓低橡膠聲。
   const layer=material===2?1:sqrt(id===2?mire:1-mire);
   const bite=id===6?1+.29*release:id===2?1-.26*release:1;
   const volume=.24*surfaces[id][5]*motion*pressure*layer*bite*(1-wet*(id===6?.44:id===2?.07:.21));
   const rate=(id===2?.8+.31*motion:.59+.59*motion)*(1-.12*wet)*(1+.07*release);
   source.playbackRate.setTargetAtTime(rate,now,.021);
   gain.cancelScheduledValues(now);
   gain.setTargetAtTime(volume,now,.007);
   // 即使主執行緒停頓，音訊執行緒仍會自行收尾。
   gain.setTargetAtTime(0,now+.046,id===2?.033:.018)
  }
  quietAt=now+.42
 }
 return {tick,roll,silence,prepare}
})();
function soundTick(data){
 if(!soundOutput?.blocked)mixTraffic();
 const start=p.startEvent;
 p.startEvent=false;p.gearEvent=null;
 if(!audio||muted||soundOutput.blocked||mode!=='ride')return;
 const now=audio.currentTime,road=p.surface,velocity=p.v;
 steeringNoise.tick(now);
 steeringNoise.roll(now);
 if(!engineNode)return;
 if(lastMotor!==b.code||p!==lastRide){data.s=motorConfig(b);data.reset=true;lastRide=p;lastMotor=b.code}
 // 僅處理通過離合器及倒車判定的發動事件。同幀剛啟用聲音時也從靜止開始。
 if(start&&p.startMotion&&!data.stalled){
  if(data.reset)data.previewStart=true;
  data.coldStart=start==='cold';
  // 接受 E 的物理步可能在這一幀的開頭。扣除已繪出的準備動作，避免慢幀時拇指退回再按一次。
  const elapsed=min(p.startMotion.age,p.startMotion.prepare);
  p.startMotion.clock=now-elapsed;
  data.prepare=p.startMotion.prepare-elapsed;
  data.layered=garageCues.drive(data.coldStart,data.prepare)
 }
 sendEngine(data);
 rainGain.gain.setTargetAtTime(wx.rain*(firstView?.12:.092),now,.14);
 rainFilter.frequency.setTargetAtTime(firstView?2340:3900,now,.18);
 wind.gain.setTargetAtTime(abs(velocity)*.00345*(road===1?1.44:1),now,.068);
 air.frequency.setTargetAtTime(355+abs(velocity)*32,now,.08)
}
$('audition').onclick=toggleListening;
function toggleSound(){
 muted=!muted;
 if(!muted&&(!audio||audioPending()))idleAttack.begin();
 if(muted&&hornDemo){stopHornDemo();return}
 if(muted&&testTime>=0){stopListening();return}
 if(!muted&&(mode==='ride'||mode==='garage')){
  startAudio();resumeSound(true)
 }else soundSet()
}
document.querySelectorAll('.sound').forEach(button=>button.onclick=toggleSound);
soundSet();

// 行動瀏覽器可能限制自動播放，接聽電話或切回 App 後也可能中斷。
function audioPending(){
 return audio&&(audio.state==='suspended'||audio.state==='interrupted')
}
function resumeSound(gesture=false){
 if(muted||!audioPending()||waitingForSound&&!gesture)return;
 const pending=soundOutput.wake(gesture);
 // WebKit can resolve resume() before delivering statechange. Both paths
 // are idempotent and use the same engine, even for a tap during loading.
 pending?.then(()=>{
  if(garageReady&&audio.state==='running'&&!shouldSuspendAudio()){
   waitingForSound=false;
   showSoundState();
   if(!engineNode)soundOutput.demand();
   else if(!lastMotor)syncGarageIdle()
  }
 });
 return pending
}
function showSoundState(){
 const waiting=!muted&&!idleAttack.active&&(!audio||audioPending())&&!shouldSuspendAudio();
 const supported=!!(audio||window.AudioContext||window.webkitAudioContext);
 for(const button of document.querySelectorAll('.sound')){
  // 按鈕代表玩家的設定，播放權限由瀏覽器管理。
  const label=!supported?'此瀏覽器不支援遊戲音效':muted?'開啟聲音':'關閉聲音';
  const enabled=supported&&!muted;
  if(!supported)button.disabled=true;
  if(button.getAttribute('aria-pressed')!==String(enabled)){
   button.innerHTML=icon(enabled?'sound':'mute');
   button.setAttribute('aria-pressed',enabled)
  }
  button.setAttribute('aria-label',label);
  button.title=(supported&&waiting?'聲音已開啟，互動後播放 · ':'')+label+(!supported||button.closest('dialog')?'':' (B)')
 }
}
function wakeGarage(){
 if(mode!=='garage'||document.hidden||muted)return;
 if(!audio)startAudio();
 else resumeSound()
}
function unlockSound(e){
 if(muted||document.hidden||e.target.closest?.('.sound')||e.code==='KeyB')return;
 // 自動播放被擋時，在瀏覽器認可的那次操作內同步喚醒。載入中仍由主音量閘保持安靜。
 if(garageReady&&mode==='garage'&&(!audio||audioPending())&&!shouldSuspendAudio()){
  waitingForSound=false;
  idleAttack.begin()
 }
 if(!audio&&navigator.userActivation?.isActive!==false&&(mode==='garage'||mode==='ride'||mode==='loading'))startAudio();
 if(audioPending()&&!shouldSuspendAudio())resumeSound(true)
}
for(const event of ['touchstart','pointerdown','pointerup','keydown','touchend','click']){
 window.addEventListener(event,unlockSound,{capture:true,passive:true})
}
function hit(type,power=1){
 if(!audio||muted||soundOutput.blocked)return;
 const t=audio.currentTime,g=audio.createGain(),f=audio.createBiquadFilter(),s=audio.createBufferSource();
 let [freq,dur,vol]=({cone:[630,.126,1.15],coneRoll:[184,.105,.94],sole:[385,.145,.62],trunk:[115,.36,3.7],wood:[232,.19,2.1],grass:[2360,.22,.48],water:[1450,.58,.83],land:[128,.24,1.4],shift:[284,.08,.48],fall:[244,.57,1.1]})[type];
 s.buffer=noiseBuffer;f.type='bandpass';f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(freq*.29,t+dur);
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(max(.01,power*vol),t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 trackSound(s);s.connect(f).connect(g).connect(master);s.start(t,Math.random());s.stop(t+dur+.02);
 if(type==='trunk')hit('wood',power*.84)
}
// Keep the engine bus silent until GO. Each cue starts on its visual beat.
function startCue(go){
 if(!audio||muted||soundOutput.blocked)return;
 const t=audio.currentTime,duration=go?.42:.17;
 const tone=audio.createOscillator(),gain=audio.createGain();
 tone.setPeriodicWave(audio.createPeriodicWave(new Float32Array(4),Float32Array.of(0,1,.18,.07)));
 tone.frequency.value=go?1040:620;
 gain.gain.setValueAtTime(0,t);
 gain.gain.linearRampToValueAtTime(.095,t+.006);
 gain.gain.linearRampToValueAtTime(.073,t+(go?.21:.063));
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 trackSound(tone);tone.connect(gain).connect(soundOutput.gate);
 tone.onended=()=>{tone.disconnect();gain.disconnect()};
 tone.start(t);tone.stop(t+duration+.01)
}
// 擊玻璃的單次衝擊，疊加不同衰減速度的非整數泛音，避免重新開啟引擎聲道。
function crystalStrike(){
 if(!audio||muted||soundOutput.blocked||audio.state!=='running')return;
 const t=audio.currentTime;
 for(const [hz,peak,tail] of [[1052,.062,1.25],[1060,.027,.87],[2681,.023,.66],[4695,.008,.24]]){
  const tone=audio.createOscillator(),gain=audio.createGain();
  tone.frequency.value=hz;gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(peak,t+.003);
  gain.gain.exponentialRampToValueAtTime(.00001,t+tail);
  trackSound(tone);tone.connect(gain).connect(soundOutput.gate);
  tone.onended=()=>{tone.disconnect();gain.disconnect()};
  tone.start(t);tone.stop(t+tail+.01)
 }
}
function chime(finish=false){
 if(!audio||muted||soundOutput.blocked)return;
 (finish?[440,554,659,880]:[660,880]).forEach((hz,i)=>{
  let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.108;
  o.frequency.value=hz;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.31);trackSound(o);o.connect(g).connect(master);o.start(t);o.stop(t+.33)
 })
}
