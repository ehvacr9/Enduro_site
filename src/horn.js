// Cache wavetables per context. Each press gets its own click-free envelope.
const hornWaves=new WeakMap();
let liveHornTones=0;
function discHorn(ctx,output,profile,volume=.30){
 let waves=hornWaves.get(ctx);
 if(!waves)hornWaves.set(ctx,waves=new Map());
 if(!waves.has(profile)){
  const partials=Float32Array.of(0,...profile.amps);
  waves.set(profile,ctx.createPeriodicWave(new Float32Array(partials.length),partials))
 }
 const tone=ctx.createOscillator(),level=ctx.createGain();
 tone.setPeriodicWave(waves.get(profile));
 tone.frequency.value=profile.hz;
 const start=ctx.currentTime;
 // Match playback levels across profiles with different harmonic content.
 volume*=profile.trim??1;
 level.gain.setValueAtTime(0,start);
 level.gain.linearRampToValueAtTime(volume*1.2,start+(profile.attack??.012));
 level.gain.linearRampToValueAtTime(volume,start+.045);
 tone.connect(level).connect(output);
 tone.onended=()=>{
  tone.disconnect();level.disconnect();
  if(ctx===audio&&--liveHornTones===0&&shouldSuspendAudio())scheduleAudioIdle()
 };
 tone.start(start);
 if(ctx===audio){liveHornTones++;trackSound(tone)}
 return ()=>{
  // A quick tap should remain audible even within one audio block.
  const end=Math.max(ctx.currentTime,start+.045);
  level.gain.setValueAtTime(volume,end);
  level.gain.exponentialRampToValueAtTime(.0001,end+.055);
  tone.stop(end+.06)
 }
}
let hornDemo=null,hornTimer;
const hornListen=$('hornListen');
function stopHornDemo(){
 if(!hornDemo)return;
 clearTimeout(hornTimer);
 hornDemo();hornDemo=null;
 poseHorn(models[selected].instruments.horn,0);lastChoice=-1;
 playback(hornListen,false);
 $('hornDemo')?.setAttribute('aria-pressed','false');
 soundSet()
}
function playHornDemo(fromBar=false){
 if(mode!=='garage')return;
 if(hornDemo){stopHornDemo();return}
 if(fromBar)muted=false;
 if(muted)return;
 leaveGaragePreview();
 startAudio();
 if(muted||!audio)return;
 // 主畫面與規格頁共用騎乘音色。規格頁維持原本的短鳴，主畫面預留手動停止時間。
 const duration=fromBar?1200:450;
 hornDemo=discHorn(audio,soundOutput.gate,hornProfile(b.code),.095);
 updateAudioMix();
 poseHorn(models[selected].instruments.horn,1);lastChoice=-1;
 hornListen.style.setProperty('--duration',duration+'ms');
 playback(hornListen,true,'停止');
 if($('hornDemo')){
  $('hornDemo').setAttribute('aria-pressed','true');
  $('hornDemo').textContent='停止喇叭'
 }
 hornTimer=setTimeout(stopHornDemo,duration)
}
hornListen.onclick=()=>playHornDemo(true);
function hornControls(code){
 const profile=hornProfile(code),options=hornOptions(code);
 const parts=equipment[code].hornRef;
 const hint='首項為預設，跨車型參照不代表原廠配備。';
 const selector=options?'<label class="hornChoice">遊戲喇叭<select id="hornChoice">'+
  options.map((p,i)=>'<option value="'+i+'"'+(profile===p?' selected':'')+'>'+(i===0?'預設 · ':'')+p.tag+' · '+p.hz+' Hz</option>').join('')+
  '</select></label><small>'+hint+'各車分開記錄，重新整理後恢復預設。</small>':'';
 return '<div class="hornDemo"><button id="hornDemo" aria-pressed="false"'+(muted?' disabled':'')+'>'+
  (muted?'喇叭已靜音':'試聽喇叭')+'</button><span id="hornSummary">'+hornSummary(profile)+
  '</span><a href="horns.html" target="_blank" rel="noopener">比較音色 ↗</a></div>'+
  selector+'<p>'+equipment[code].horn+'<span id="hornEvidence">'+profile.note+'</span></p>'+
  '<div class="testLinks"><a id="hornSource" href="https://www.youtube.com/'+profile.link.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+profile.label+' ↗</a>'+
  (parts?'<a id="hornParts" href="'+parts+'" target="_blank" rel="noopener noreferrer">喇叭零件圖 ↗</a>':'')+'</div>'
}
function hornSummary(profile){
 return profile.hz+' Hz · '+profile.tag+' · 合成音'
}
function wireHornPanel(){
 $('hornDemo').onclick=()=>playHornDemo();
 const choice=$('hornChoice');
 if(!choice)return;
 const options=hornOptions(b.code);
 choice.onchange=()=>{
  stopHornDemo();
  const profile=options[choice.selectedIndex];
  hornChoices.set(b.code,profile);
  $('hornSummary').textContent=hornSummary(profile);
  $('hornEvidence').textContent=profile.note;
  $('hornSource').href='https://www.youtube.com/'+profile.link;
  $('hornSource').textContent=profile.label+' ↗';
  labelHorn()
 }
}
const hornButton=$('horn'),hornInputs=new Set();
let releaseHorn=null,activeHorn=null,hornPhase=0,hornTap=false;
// 短按也完整觸鍵一次，長按則停在按下的位置。動畫不依賴音訊是否啟用。
function animateHorn(horn,h){
 if(!hornPhase&&!hornTap&&!hornInputs.size)return;
 if(hornTap||hornInputs.size){
  hornPhase=min(1,hornPhase+h/.11);
  if(hornPhase===1)hornTap=false
 }else hornPhase=max(0,hornPhase-h/.14);
 poseHorn(horn,hornPhase);
 activeHorn=hornPhase?horn:null
}
function labelHorn(){
 const sound=hornProfile(b.code);
 hornListen.title=hornListen.dataset.hint='聽喇叭 · '+b.name+' · '+hornSummary(sound);
 hornButton.title=b.name+' · '+hornSummary(sound)+'　按住鳴笛 (Q)';
 hornButton.setAttribute('aria-label',b.name+' 按住鳴笛，'+sound.hz+' 赫茲')
}
function pressHorn(input){
 if(mode!=='ride'||!$('modal').hidden||hornInputs.has(input))return;
 hornInputs.add(input);
 if(plan.lesson&&record.practice&&check===2){
  if(touchRide&&!record.practice.horn)tell('鳴笛練習完成',1.1);
  record.practice.horn=true
 }
 hornTap=true;
 if(hornInputs.size===1&&publicRoom.active)publicRoom.honk();
 if(hornInputs.size===1&&trailTraffic.yieldToHorn())tell("前車靠邊停讓",1.25);
 hornButton.setAttribute('aria-pressed','true');
 if(muted)return;
 if(!audio)startAudio();else resumeSound();
 if(!audio||!master||muted)return;
 if(!releaseHorn)releaseHorn=discHorn(audio,master,hornProfile(b.code))
}
function stopHorn(input){
 if(input===undefined){
  hornInputs.clear();hornPhase=0;hornTap=false;
  if(activeHorn)poseHorn(activeHorn,0);
  activeHorn=null
 }else if(!hornInputs.delete(input)||hornInputs.size)return;
 if(releaseHorn){releaseHorn();releaseHorn=null}
 hornButton.setAttribute('aria-pressed','false')
}
hornButton.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();
 hornButton.setPointerCapture(e.pointerId);
 pressHorn(e.pointerId)
};
hornButton.onpointerup=hornButton.onpointercancel=hornButton.onlostpointercapture=e=>stopHorn(e.pointerId);
hornButton.oncontextmenu=e=>e.preventDefault();
// Assistive activation without pointer events.
hornButton.onclick=e=>{
 if(!e.pointerType&&e.detail===0){pressHorn('click');stopHorn('click')}
};
hornButton.onkeydown=e=>{
 if(e.code!=='Enter')return;
 e.preventDefault();e.stopPropagation();
 if(!e.repeat)pressHorn(e.code)
};
hornButton.onblur=()=>stopHorn('Enter');
