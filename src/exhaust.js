// 熱車後可見的尾氣示意。流量只作相對縮放，不是排放量或空燃比量測。
function exhaustDescription(s){
 const oil={premix:'預混潤滑',separate:'分離潤滑',pump:'機油泵供油'};
 const type=s.oil?'二行程單缸 · '+oil[s.oil]:voiceFor(s).kind==='boxer'?'四行程水平對臥雙缸':'四行程單缸';
 return s.cc+' cc · '+type+'。'+(s.oil?'尾氣帶淡藍灰，補油時短暫加深。':'暖機後尾氣接近透明，補油時可見短暫氣流。')
}

// 單缸四行程每兩轉排氣一次。雙缸的 cc 已含兩缸，脈衝加倍但排量不再乘二。
function exhaustPulse(out,s,ports,rpm,gas,load,coast,cut,flare){
 const two=voiceFor(s).kind==='two';
 const charge=(.12+gas*(.61+.27*load))*(1-.74*coast)*(cut?.22:1);
 const flux=s.cc*rpm*charge/((two?60000:120000)*ports);
 const flow=Math.log1p(flux*2)/4.7;
 const power=gas*(.56+.44*load);
 // 二行程機油霧的可見度按供油方式分組。正常四行程只留接近透明的擾流。
 const haze=two?(s.oil==='premix'?.82:s.oil==='separate'?.65:.38+.20*power):0;
 const oil=haze*(.93+.16*flare-.14*power);
 out.jet=.52+2.98*flow+.68*flare;
 out.spread=.21+.31*flow+.09*flare;
 out.alpha=(.044+.072*flow+.058*flare+oil*(.158+.14*flow))*
   (1-.75*coast)*(cut?.14:1)/sqrt(ports);
 out.blue=oil;
 return out
}

// 固定大小的尾氣歷史。每一團離開出口後保留當時的位置、方向、流速與色澤。
function exhaustTrail(put){
 const rate=80,count=58,life=count/rate;
 const pool=Array.from({length:count},()=>({axis:V(),origin:V()}));
 const origin=V(),axis=V(),prev=V(),lastAxis=V();
 let cursor=0,wasGas=0,phase=0,flare=0,previousTime=-1;
 return function emit(m,vent,t,reset,drive){
  origin.copy(vent.point).applyMatrix4(m.frame.matrixWorld);
  axis.copy(vent.axis).transformDirection(m.frame.matrixWorld);
  const now=floor(t*rate);
  if(reset||previousTime<0||t-previousTime>=life){
   prev.copy(origin);lastAxis.copy(axis);previousTime=t;
   cursor=now-count;phase=flare=wasGas=0
  }
  const demo=!drive&&testTime>=0&&!awaitDemo?buildDemo(b):null;
  for(;cursor<now;cursor++){
   const puff=pool[(cursor+1+count)%count],birth=(cursor+1)/rate,age=t-birth;
   const mixAt=previousTime===t?1:clamp(1-age/(t-previousTime));
   puff.origin.lerpVectors(prev,origin,mixAt);puff.axis.lerpVectors(lastAxis,axis,mixAt);
   let rpm=b.idle,gas=0,load=0,coast=0,cut=false;
   if(drive){
    rpm=drive.rpm;gas=drive.throttle;load=drive.load;coast=drive.coast;
    // 升檔短暫斷油，退檔時則沿用聲浪合成器的補油幅度。依打檔時間分出前後的氣團。
    if((p.shift>0||drive.shift)&&age<=p.toeAge){
     if(p.toeDir>0)cut=p.toeAge-age<b.cut*.001;
     else if(p.toeAge-age<.065){
      gas=clamp(gas+.34*exp(-24*(p.toeAge-age)));load*=.45;coast*=.3
     }
    }
   }else if(demo&&testTime>=age){
    // 回查這團氣體排出時的 120 Hz 聲浪樣本。低幀率也不會漏掉短暫的升檔斷油。
    const i=6*min(demo.end-1,auditionOffset+floor((testTime-age)*120)),a=demo.tape;
    rpm=a[i];gas=a[i+1];load=a[i+2];coast=a[i+3];cut=!!a[i+4]
   }
   flare=cut?0:clamp(flare*exp(-10/rate)+max(0,gas-wasGas)*1.6);
   wasGas=gas;
   exhaustPulse(puff,b,m.vents.length,rpm,gas,load,coast,cut,flare);
   // 高於取樣頻寬的點火只保留平均值，避免高速時看似倒轉或閃爍。
   const hz=rpm/cadence(b);
   phase=(phase+hz/rate)%1;
   puff.alpha*=.84+.16*cos(TAU*phase)*(1-smooth(15,rate*.5,hz));
   puff.birth=birth;puff.motion=drive?clamp(p.v/14):0
  }
  prev.copy(origin);lastAxis.copy(axis);previousTime=t;
  for(let j=0;j<count;j++){
   const puff=pool[j],a=puff.origin,d=puff.axis;
   const age=t-puff.birth,u=age/life,swirl=j*2.4+age*2.3;
   const reach=age*puff.jet*(1+.07*sin(j))/(1+1.53*age);
   const drift=age*(.023+.074*age+.13*puff.motion);
   const opacity=puff.alpha*smooth(0,.033,age)*(1-smooth(.1,1-.68*puff.motion,u));
   put(a.x+d.x*reach+drift*cos(swirl),a.y+d.y*reach+.24*age*age+drift*sin(swirl),
    a.z+d.z*reach,vent.radius*2.5+age*(puff.spread+.24*puff.motion),opacity,-puff.blue)
  }
 }
}
