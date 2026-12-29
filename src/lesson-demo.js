// 示範使用自己的時間軸，不注入真車輸入、不發聲，也不寫入練習成果。
function lessonBriefing(i){
 const tilt=touchRide&&tiltSteering.enabled;
 const shift=gear=>['收油，按住 [空白鍵]','按 [左 Shift] 升到'+gear+'檔','放開 [空白鍵]，順勢補 [↑]'];
 const left=tilt?'手機向左傾斜':'輕點 [←]',right=tilt?'手機向右傾斜':'輕點 [→]';
 const body=back=>tilt&&tiltSteering.hasPitch?bodyCue(back):back?'按住 [S] 後傾':'按住 [W] 前傾';
 if(i===9){
  const method=liftChoice();
  const clear=touchRide?'越過橫木就鬆開[油門]':'越過橫木就放開 [↑]';
  const land=body(false)+'，讓前輪落地';
  const gas=touchRide?'上推[油門]':'按 [↑] 補油';
  if(method===0)return [
   '坐姿一檔慢行，對準橫木',body(true)+'，保持坐姿',
   '看到補油提示，'+gas+'抬輪',clear,land
  ];
  if(method===1)return [
   touchRide?'一檔直行，點[站立]':'一檔直行，按 [C] 站立',
   body(true)+'，臀部移向車尾',gas+'，讓前輪抬起',clear,land
  ];
  return [
   '一檔慢騎，在橫木前留一點距離',
   touchRide?'按住[離合器]底部，下拉[煞車]停穩':'按住 [空白鍵]，按 [↓] 停穩',
   touchRide?'鬆開煞車，點[站立]，離合器按住':'放開煞車，按 [C] 站立，離合器拉住',
   body(true)+'，重心移向後輪',gas+'，等轉速升高',
   touchRide?'放開[離合器]，油門保持不動':'放開 [空白鍵]，保持油門',clear,land
  ]
 }
 const lines=[
  ['按 [E] 發動引擎','按住 [空白鍵]，按 [左 Shift] 入一檔',touchRide?'輕推[油門]，上推[離合器]穿過橘色帶':'按住 [↑]，放開 [空白鍵] 起步'],
  shift('二'),
  [left+'，從安全錐左側繞過',right+'，繞過第二個錐筒',left+'，繞過後回正'],
  shift('三'),
  ['收油，按住 [空白鍵]','按 [左 Ctrl] 降一檔','放開 [空白鍵] 接回動力'],
  [body(false)+'，增加前輪負重',body(true)+'，重心移向後輪',centerCue()+'，保持直行'],
  [touchRide?'右彎長按[右腿]，左彎長按[左腿]':'右彎長按 [D]，左彎長按 [A]',
   '沿錐道到遠端右迴轉，穿過中央再左迴轉',
   '出彎就放開，收腿後再換邊'],
  touchRide?['輕推[油門]，保持低速','從[離合器]頂端下拉到橘色帶','保持小油門，放開[離合器]']:
   ['輕點 [↑]，低速直行','按住 [空白鍵] 片刻卸力','放開 [空白鍵]，輕補 [↑]'],
  [touchRide?'點[站立]，雙膝微彎':'按 [C] 站立，雙膝微彎','屈膝通過五座黑黃減速丘，穩住上身',touchRide?'通過後點[坐下]':'通過後再按 [C] 坐下'],
  null, // 第十項依所選方式分開示範
  ['放開 [↑]，車身回正',touchRide?'下滑[煞車]，逐漸加深':'按 [↓] 開始煞車','車速下降後放開 [↓]'],
  ['收油，按住 [空白鍵]',touchRide?'下滑[煞車]到停穩，隨即鬆開':'按 [↓] 煞停，停穩就放開 [↓]','一檔補 [↑]，放開 [空白鍵] 後左轉進停車場']
 ][i];
 if(!i)lines.unshift(tilt?'手機向左傾斜、向右傾斜，再回正':'按 [←] 左轉、[→] 右轉，再回正',
  tilt&&tiltSteering.hasPitch?'像校正時一樣前傾、後傾，再回正':'按 [W] 前傾、[S] 後傾，再回正');
 return lines
}
function showPracticeDemo(i,place,format){
 const panel=$('lessonDiagram'),lines=$('introText').querySelectorAll('li');
 // 從騎士後方示範。腳踏跟著車身傾斜，外腳留在腳踏，內腳伸出後短暫撐地。
 if(i===legLesson){
  panel.innerHTML=`<svg viewBox="0 0 250 124" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
   <path fill="#173838" d="M18 124Q52 4 215 0H250V29Q194 47 217 124Z"/>
   <path stroke="#739e93" stroke-width="2" d="M18 124Q52 4 215 0M250 29Q194 47 217 124"/>
   <path d="M160 39Q184 21 215 21l-13-10m13 10-13 12" stroke="#93e9cf" stroke-width="5"/>
   <g class="eightDiagram" stroke-width="3.2">
    <path class="farTurn" d="M26 45L14 32A16 16 0 1 1 38 32L26 45 M28 2l5 5-7 3" stroke="#93e9cf"/>
    <path class="nearTurn" d="M26 45L14 58A16 16 0 1 0 38 58L26 45 M28 88l5-5-7-3" stroke="#93e9cf"/>
    <path fill="#ff914c" d="M20 26l6-12 6 12ZM20 74l6-12 6 12Z"/>
    <path stroke="#fff1de" stroke-width="2" d="M24 21h4M24 69h4"/>
   </g>
   <ellipse cx="108" cy="112" rx="51" ry="6" fill="#091719"/>
   <g class="bank"><path d="M108 75v27" stroke="#071616" stroke-width="23"/>
    <path d="M108 77v28" stroke="#426160" stroke-width="12" stroke-dasharray="2 5"/>
    <path d="M77 90h62M75 48h66" stroke="#bfceca" stroke-width="6"/>
    <path d="M89 57h38l-5 19H94Z" fill="#ff843d"/><path d="M99 70h18" stroke="#fee3c3" stroke-width="5"/>
    <path d="M97 59 86 70 85 86h-7" stroke="#c8dfd7" stroke-width="10"/>
   </g>
   <g class="back"><path d="M80 48 92 32H124L136 48" stroke="#dfebe1" stroke-width="9"/>
    <path d="M90 29h36l-6 31H96Z" fill="#71d6bf"/><path d="M97 37h22l-3 10h-16Z" fill="#316862"/>
    <circle cx="108" cy="18" r="13" fill="#fbefe1"/><path d="M98 20h20" stroke="#ff914c" stroke-width="5"/>
   </g>
   <ellipse class="ground" cx="176" cy="111" rx="22" ry="5" fill="#8affcd"/>
   <path class="knee" stroke="#f3ebde" stroke-width="11"/>
   <path class="toe" stroke="#ff9b43" stroke-width="11"/>
  </svg><div class="demoFoot"><span></span><i></i></div>`
 }else{
 const wheel=x=>`<g transform="translate(${x} 91)"><circle r="18" fill="#102528" stroke="#c1d2cd" stroke-width="2"/>
  <circle class="spin" r="15" stroke="#688987" fill="none" stroke-width="6" stroke-dasharray="2 4"/>
  <circle r="10" fill="none" stroke="#d1e4df"/><circle r="4" fill="#feb278"/></g>`;
 panel.innerHTML=`<svg viewBox="0 0 250 124" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
 <path stroke="#30504f" d="M0 80 52 48 78 69 150 37 200 74 232 52 250 61V115H0Z" fill="#173838"/>
 <path d="M0 110H250" stroke="#74958c"/><path class="road" d="M-30 116H260" stroke="#9fcdc0" stroke-dasharray="11 13"/>
 ${i===9?'<g class="beam"><rect x="-9" y="98" width="18" height="12" rx="5" fill="#93512a" stroke="#d39556"/><circle cy="104" r="5" fill="#ecbb83" stroke="#723808"/></g>':i===standLesson?'<g class="bumps"><path fill="#f8bf19" stroke="#171e1c" stroke-width="3" d="M-21 109Q0 94 21 109Z"/><path stroke="#171e1c" stroke-width="7" d="M-9 106h3m12 0h3"/></g>':''}
 <g class="bike">
 ${wheel(78)}${wheel(174)}
 <path d="M78 91 123 86 145 57 102 61 123 86M148 49l26 42" stroke="#bed4d0" stroke-width="5"/>
 <path d="M60 61 105 64 137 55 151 59 132 73 91 69Z" fill="#fc843d" stroke="#ffc197" stroke-width="2"/>
 <path d="m83 60 29 2 18-6M147 49h-10m24 23q10-7 27-2" stroke="#e5eee7" stroke-width="4"/>
 <path class="limb" stroke="#c9dfdb" stroke-width="8"/>
 <path class="boot" stroke="#f98e46" stroke-width="6"/>
 <g class="torso"><path d="m0 0 6-24 12-4" stroke="#8df1d4" stroke-width="14"/>
 <path fill="#fbefe1" d="M9-29Q5-47 22-44L34-40 25-38 30-30 20-26Z"/>
 <path stroke="#ff9548" stroke-width="4" d="m17-39 10 1"/></g>
 <path class="arm" stroke="#f1e6ce" stroke-width="6"/><circle cx="140" cy="49" r="4" fill="#ec793c"/>
 <path class="brake" stroke="#fe684c" stroke-width="5" d="M60 61h9"/>
 </g>
 <g class="course"><path d="M125 117Q32 108 86 90T164 62 85 30T125 6" stroke="#83f9cd" stroke-width="3" stroke-dasharray="4 6"/>
 ${[90,60,30].map(y=>`<g transform="translate(125 ${y})"><rect x="-10" y="5" width="20" height="4" rx="2" fill="#0c2428"/><path d="M-8 5 -2-12H2L8 5Z" fill="#ff7628"/><path d="M-4-5H4L6 0H-6Z" fill="#fff4d6"/></g>`).join('')}
 <g class="rider"><path d="M0-12V11" stroke="#ff9e56" stroke-width="6"/><path d="M-9-7H9" stroke="#e5ffea" stroke-width="3"/><circle r="5" fill="#b5ffdc"/></g></g>
 <g class="phone"><rect x="99" y="36" width="52" height="31" rx="6" stroke="#a9f8d9" stroke-width="3" fill="#13342f"/><path d="M113 51h24m-19-5-6 5 6 5m14-10 6 5-6 5" stroke="#ffac65" stroke-width="2"/></g>
 <text x="9" y="19" font-size="13" font-weight="800" fill="#fff4df"></text>
 <g class="inputs" stroke-width="10">
 <g class="lever"><path d="M24 43v53" stroke="#456265"/><path d="M24 65v9" stroke="#ee994e"/>
 <path class="pull" d="M15 43h18" stroke="#84f3d3" stroke-width="7"/></g>
 <path d="M225 24v72" stroke="#456265"/><path d="M217 60h16" stroke="#dce7de" stroke-width="2"/>
 <path class="gas" d="M225 60v-18" stroke="#90efce"/><path class="stop" d="M225 60v18" stroke="#ff895a"/>
 </g>
 </svg><div class="demoFoot"><span></span><i></i></div>`;
 }
 const el=q=>panel.querySelector(q),torso=el('.torso'),leg=el('.limb'),boot=el('.boot'),arm=el('.arm');
 const bike=el('.bike'),brake=el('.brake'),road=el('.road'),wheels=panel.querySelectorAll('.spin');
 const bar=el('i'),label=el('span'),gear=el('text'),rider=el('.rider'),phone=el('.phone');
 const inputs=el('.inputs'),pull=el('.pull'),gas=el('.gas'),stop=el('.stop');
 const shift=i===1||i===3||i===4;
 const method=i===9?liftChoice():1,pop=i===9&&method===2;
 const meters=shift||[0,7,9,10,11].includes(i);
 const cones=i===2,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(i!==legLesson){
  el('.lever').style.display=shift||pop||[0,7,11].includes(i)?'':'none';
  el('.course').style.display=cones?'':'none'
 }
 const bank=el('.bank'),back=el('.back'),ground=el('.ground'),knee=el('.knee'),toe=el('.toe');
 const phases=i!==9?null:pop?[0,.22,.43,.68,1,1.55,1.94,2.29,3]:[0,.49,1,1.94,2.29,3];
 const beam=el('.beam'),bumps=el('.bumps');
 let start=performance.now();
 const duration=phases?1550:bumps?2800:2100;
 let frame,lastTime=0,lastBeat=null,travel=0;
 function draw(time){
  if(!$('introGuide').open)return;
  frame=requestAnimationFrame(draw);
  if(phoneLaunch.blocked){start+=time-(lastTime||start);lastTime=time;return}
  if(lastTime&&time-lastTime<(reduce?140:33))return;
  const progress=((time-start)/duration)%lines.length,beat=floor(progress);
  const t=progress-(lines.length-3),k=phases?beat:floor(t);
  const u=phases?mix(phases[beat],phases[beat+1],reduce?.72:progress-beat):reduce?k+.5:t;
  if(beat!==lastBeat){
   lastBeat=beat;
   lines.forEach((line,n)=>line.classList.toggle('demoNow',n===beat));
   label.textContent='示範　'+(beat+1)+' / '+lines.length;
   if(i===legLesson){
    const left=floor((time-start)/(duration*lines.length))%2;
    el('svg').style.transform=left?'scaleX(-1)':'';
    // 圖上方固定為遠端彎道，切換左右腿時保持路線方向不變。
    el('.eightDiagram').setAttribute('transform',left?'translate(52 0) scale(-1 1)':'');
    el('.farTurn').style.opacity=left?.35:1;
    el('.nearTurn').style.opacity=left?1:.35;
    const side=left?'左':'右';
    const key=touchRide?side+'腿':left?'A':'D';
    if(beat===0){
     lines[0].innerHTML=format(side+'彎長按 ['+key+']，伸出'+side+'腿');
     lines[2].innerHTML=format('車身回正就放開 ['+key+']，收回腳踏')
    }
    label.textContent=side+'彎 · '+(beat===0?'長按'+side+'腿':beat===1?'內腳穩住':'放開收腳')
   }else{
    const rolling=k===-2&&touchRide&&tiltSteering.enabled;
    phone.style.display=rolling?'':'none';bike.style.display=rolling||cones?'none':'';
    inputs.style.display=k>=0&&meters?'':'none';
    const first=lessonItems[i][2];
    gear.textContent=cones||k<0?'':!i&&!k?'N':((!i?1:first)+(k>0?i===1||i===3?1:i===4?-1:0:0))+' 檔'
   }
   place()
  }
  bar.style.transform='scaleX('+(reduce?beat+1:progress)/lines.length+')';
  if(i===legLesson){
   const lean=smooth(.95,1.45,u)-smooth(1.9,2.3,u);
   const reach=smooth(.23,.77,u)-smooth(2.23,2.8,u);
   const load=smooth(1.28,1.5,u)-smooth(1.7,1.95,u);
   bank.setAttribute('transform','rotate('+lean*15+' 108 111)');
   back.setAttribute('transform','translate('+lean*10+' 0)');
   const x=131+reach*40,y=85+reach*8+load*12;
   knee.setAttribute('d','M'+(118+lean*10)+' 59 Q'+(134+reach*25)+' 56 '+x+' '+y);
   toe.setAttribute('d','M'+x+' '+y+'h9');
   ground.style.opacity=load
  }else if(k===-2){
   const turn=reduce?0:-sin(u*TAU);
   phone.setAttribute('transform','rotate('+25*turn+' 125 51)');
   bike.setAttribute('transform','rotate('+turn*7+' 125 98)');
   torso.setAttribute('transform','translate(104 60)');
   arm.setAttribute('d','M115 38 129 50 140 49');
   leg.setAttribute('d','M104 60 127 71 110 86');
   boot.setAttribute('d','M110 86h10')
  }else if(cones){
   const x=[125,86,164,86][k],end=[86,164,86][k],f=u-k;
   rider.setAttribute('transform','translate('+mix(x,end,smooth(0,.86,f))+' '+(120-u*30)+') rotate('+((end-x)*.36*sin(PI*f))+')')
  }else{
   const up=smooth(0,.68,u),down=smooth(2,2.78,u);
   const stand=i===standLesson?up-down:i===9&&method!==0?smooth(pop?.43:0,pop?.68:.45,u):0;
   const lift=i===9?smooth(pop?1.66:1.1,1.96,u)-down:0,slow=smooth(1,1.76,u);
   if(beam){
    // 前輪在 x=174，三種示範都先抬輪，再於收油提示前跨過木頭。
    const beamX=pop?252-40*smooth(0,.38,u)-185*smooth(1.6,2.66,u):269-51*u-92*smooth(1.88,2.94,u);
    beam.setAttribute('transform','translate('+beamX+' 0)')
   }
   let frontRise=0,rearRise=0;
   if(bumps){
    // 一次通過一座，依前後輪在圖中的位置依序抬起車身。
    const x=275-300*((clamp(u-1)*humpOffsets.length)%1);
    bumps.style.display=k===1?'':'none';
    bumps.setAttribute('transform','translate('+x+' 0)');
    frontRise=6*(1-smooth(0,36,abs(x-174)));
    rearRise=6*(1-smooth(0,36,abs(x-78)))
   }
   const shiftHip=k===-1?sin(u*TAU):i===5?up-2*slow+down:i===9?-smooth(pop?.68:.49,1,u)+down:0;
   if(meters){
    // 左側下拉離合器，右側以上推補油、下拉煞車示意，與手機控制方向一致。
    const lever=pop?smooth(.22,.34,u)-smooth(1.55,1.66,u):i===7?(touchRide?.5:1)*(slow-down):(!i?slow:up)-down;
    pull.setAttribute('transform','translate(0 '+53*lever+')');
    const throttle=i===7?.32*up:i===9?.97*(smooth(pop?1.2:1.04,1.44,u)-smooth(1.93,2.13,u)):
     (i===10||i===4?0:.58*down)+(shift||i>=10?.38*(1-up):0);
    const braking=pop?.85*(smooth(.26,.38,u)-smooth(.43,.52,u)):i>=10?.86*max(0,slow-smooth(1.8,2.15,u)):0;
    gas.setAttribute('d',throttle>.01?'M225 60v-'+36*throttle:'');
    stop.setAttribute('d',braking>.01?'M225 60v'+36*braking:'')
   }
   const speed=[down,1+down*.5,0,1+down*.6,1-down*.38,1,1,1-.6*(slow-down),1,pop?1-smooth(0,.38,u)+smooth(1.55,1.9,u):1+lift,1-.7*slow,1-slow+down][i];
   if(!reduce)travel+=(time-lastTime)*.055*speed;
   road.setAttribute('stroke-dashoffset',-travel%24);
   for(const w of wheels)w.setAttribute('stroke-dashoffset',-travel%6);
   const pitch=atan2(rearRise-frontRise,96)*180/PI-lift*16;
   bike.setAttribute('transform','translate(0 '+(-rearRise)+') rotate('+pitch+' 78 91)');
   const x=104+stand*4+shiftHip*12,y=60-stand*11+.56*rearRise+.26*frontRise;
   torso.setAttribute('transform','translate('+x+' '+y+') rotate('+(shiftHip*12+lift*11)+')');
   arm.setAttribute('d','M'+(x+11)+' '+(y-22)+' 129 50 140 49');
   leg.setAttribute('d','M'+x+' '+y+' 127 '+(y+11)+' 110 86');
   boot.setAttribute('d','M110 86h10');
   brake.style.opacity=((i===10||i===11)&&k===1||pop&&u>.26&&u<.52)?1:.12
  }
  lastTime=time
 }
 draw(start);
 return ()=>{cancelAnimationFrame(frame);panel.replaceChildren()}
}
