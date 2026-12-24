// KLX 參考 Kawasaki 操作影片的燈光，其他車沿用 350 ms 亮、350 ms 滅。
const standardBlink={period:.70,lit:.35};
function blinkTiming(spec){return spec.blink??standardBlink}
function signalCancelTime(spec){
 const {period,lit}=blinkTiming(spec);
 return period*2+lit
}
function resetSignal(m){
 const {turn,horn}=m.instruments;
 if(!turn)return;
 setTurnLamps(m.tail,0);
 turn.dir=turn.from=turn.value=turn.reach=turn.slider.rotation.y=0;
 if(!turn.spec.tilt)turn.slider.position.x=0;
 turn.slider.position.z=turn.restZ;
 poseHorn(horn,0)
}
// 指腹在翹板上隨軸轉動，取消時觸碰翹起的另一端。平移式開關以外緣為接觸點。
function switchContact(turn){
 const {spec,slider,origin,normal,axis}=turn;
 const a=slider.rotation.y,side=turn.dir||-Math.sign(turn.from);
 const x=spec.tilt?side*.0055:slider.position.x-.0145;
 return origin.clone().addScaledVector(axis,x*cos(a)+.016*sin(a))
  .addScaledVector(normal,.016*cos(a)-x*sin(a)+slider.position.z-turn.restZ)
}
function driveSignal(m,dir,time,gesture=time){
 const turn=m.instruments.turn;
 if(!turn)return false;
 const {spec,slider}=turn,pos=slider.position;
 const {period,lit}=blinkTiming(spec);
 const active=dir&&time%period<lit?dir:0;
 const changed=turn.dir!==dir,edge=m.tail.active!==active;
 if(edge)setTurnLamps(m.tail,active);
 if(changed){
  turn.from=turn.value;turn.dir=dir;
  // 從另一邊撥過來時先帶回中央，取消時從原本的實際位置開始。
  if(Number.isFinite(time))signalClick(spec,dir?'select':'cancel')
 }
 if(edge)signalClick(spec,active?'on':'off');
 const press=smooth(.075,.15,gesture),release=smooth(.235,.385,gesture);
 const value=mix(turn.from,dir,press)*(spec.latched?1:1-release);
 const z=turn.restZ-(!dir&&!spec.latched?.004*press*(1-release):0);
 const moved=value!==turn.value||z!==pos.z;
 turn.reach=smooth(0,.085,gesture)*(1-smooth(.25,.43,gesture));
 turn.value=value;pos.z=z;
 if(spec.tilt)slider.rotation.y=value*spec.tilt;
 else pos.x=value*spec.stroke*.001;
 return moved
}
function selectSignal(dir,key){
 p.signal=p.signal===dir?0:dir;p.signalAge=0;
 p.signalKey=p.signal?key:null;p.signalLong=false;p.signalGesture=0;
 p.signalOrigin=trip.metres;p.signalSpeed=p.v;
 // 按鍵事件內就觸發撥鍵與首個亮滅聲，下一幀見到相同狀態不會重播。
 driveSignal(model,p.signal,0)
}
// R 1250 GS 舒適方向燈。中速距離、加速門檻與長按秒數是近似值。
function comfortCancel(speed,distance,gain,age,longPress){
 const range=mix(50,150,clamp((speed-30)/70));
 if(longPress||speed<30)return distance>=range;
 if(speed>100)return age>=4.5*standardBlink.period;
 return distance>=range||gain>=10
}
function rideSignal(m,h){
 if(mode!=='ride'||p.signalAge===Infinity)return;
 const gs=m.instruments.turn?.spec.layout==='comfort';
 if(gs&&p.signal){
  if(p.signalKey&&p.signalAge>=.45)p.signalLong=true;
  if(comfortCancel(p.v*3.6,trip.metres-p.signalOrigin,(p.v-p.signalSpeed)*3.6,p.signalAge,p.signalLong)){
   // 自動熄燈沒有第二次拇指按壓。
   p.signal=0;p.signalKey=null;p.signalAge=Infinity;resetSignal(m);return
  }
 }
 driveSignal(m,p.signal,p.signalAge,p.signalGesture);
 p.signalGesture=gs&&p.signalKey?min(.235,p.signalGesture+h):p.signalGesture+h;
 p.signalAge+=h;
 if(!p.signal&&p.signalAge>.43){
  driveSignal(m,0,Infinity);p.signalAge=Infinity
 }
}

// tap、ring 是合成器共鳴頻率，tail 是衰減時間（秒），pulse 是閃光提示的混音量。
// 零件號只能辨認總成，無法還原聲壓或頻譜。相同套件共用取樣，GS 僅留操作聲。
const signalVoices={
 honda:{tap:1250,upper:2640,ring:960,tail:.005,pulse:.12,note:'撥鍵參考 CRF300L 影片 0:38 至 0:40 附近的短音，兩車共用估值。'},
 enduro:{tap:1580,ring:1120,tail:.007,pulse:.095,note:'獨立開關的定位聲較清楚，回中時再響一次。'},
 rally:{tap:1490,upper:2750,ring:0,tail:.005,pulse:0,note:'左把開關選邊與回中有短定位聲。沒有可辨識的閃爍錄音，省略額外節拍。'},
 sherco:{tap:1370,upper:2860,ring:947,tail:.006,pulse:.073,note:'左把組合開關的短撥鍵聲，搭配微弱的遊戲閃爍提示。'},
 suzuki:{tap:1430,ring:850,tail:.008,pulse:.14,note:'撥鍵的低頻敲擊較明顯，閃爍聲較輕。'},
 kawasaki:{tap:1720,ring:1030,tail:.006,pulse:.105,note:'燈光節拍參考新版 KLX230 教學，聲音只保留短撥鍵與微弱提示。'},
 bmw:{tap:1480,upper:3160,ring:0,tail:.004,pulse:0,note:'參考 GS 影片 8:24 至 8:26 的瞬態。僅選邊及手動取消有聲。'},
 yamaha:{tap:1670,ring:1050,tail:.007,pulse:.10,note:'滑鍵有短促的回彈聲，與另一款日規 Yamaha 共用提示音。'},
 classic:{tap:1420,ring:880,tail:.009,pulse:.18,note:'較厚的撥鍵聲與較低的交替提示音。'},
 ktm:{tap:1930,ring:1140,tail:.005,pulse:.085,note:'選單組下方的撥鍵回中聲短，閃爍提示較輕。'}
};
const signalSamples=new Map();
function signalSample(ctx,voice,event){
 const pulse=event==='on'||event==='off',low=event==='off'||event==='cancel';
 const pitch=low?(pulse?.81:.87):1;
 const hz=(pulse?voice.ring:voice.tap)*pitch;
 const upper=!pulse&&voice.upper?voice.upper*pitch:hz*2.29;
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,round(rate*.065),rate);
 const data=buffer.getChannelData(0),decay=pulse?.0038:voice.tail;
 // 同一個外殼有一次撞擊及較輕的接點彈跳。不要改變遊戲地形使用的亂數狀態。
 let seed=round(hz*37);
 function impact(t){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const noise=(seed/2147483648-1)*exp(-480*t);
  const metal=(sin(TAU*hz*t)+.46*sin(TAU*upper*t))*exp(-t/decay);
  return (.24*noise+.124*metal+.054*sin(TAU*hz*.42*t)*exp(-154*t))*min(1,t*7200)
 }
 for(let i=0;i<data.length;i++){
  const t=i/rate,echo=t-decay*(low?1.22:1.84);
  data[i]=(impact(t)+(!pulse&&echo>0?(low?.21:.31)*impact(echo):0))*min(1,(.065-t)*500)
 }
 return buffer
}
// 提前建好本車會用到的短音，避免第一下在繪圖迴圈中才合成波形。
function prepareSignalSounds(turn){
 if(!turn||!audio)return;
 const sound=turn.spec.sound,voice=signalVoices[sound];
 for(const event of voice.pulse?['select','cancel','on','off']:['select','cancel']){
  const id=sound+'/'+event;
  if(!signalSamples.has(id))signalSamples.set(id,signalSample(audio,voice,event))
 }
}
// 開關就在左手邊，車外視角與風聲都會降低它的存在感。閃爍節拍只作弱提示。
function signalGain(voice,pulse,rider,outside){
 const windMask=rider?1/(1+abs(rider.v)*.089+.28*rider.throttle):1;
 const proximity=(rider&&outside) ? .55 : 1;
 return proximity*(pulse?voice.pulse*.65*windMask:.87*sqrt(windMask))
}
function signalClick(spec,event){
 if(muted||!audio||document.hidden||!$('modal').hidden)return;
 if(mode!=='ride'&&!(mode==='garage'&&tour?.type==='lights'))return;
 const voice=signalVoices[spec.sound],pulse=event==='on'||event==='off';
 if(pulse&&!voice.pulse)return;
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 const id=spec.sound+'/'+event;
 if(!signalSamples.has(id))signalSamples.set(id,signalSample(audio,voice,event));
 const source=audio.createBufferSource(),gain=audio.createGain();
 source.buffer=signalSamples.get(id);
 gain.gain.value=signalGain(voice,pulse,mode==='ride'?p:null,!firstView);
 source.connect(gain).connect(audio.destination);
 source.onended=()=>{source.disconnect();gain.disconnect()};
 source.start()
}
