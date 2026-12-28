// 三拍動作圖使用自己的時間軸，示範不注入真車輸入、不發聲，也不寫入練習成果。
function lessonBriefing(i){
 const tilt=touchRide&&tiltSteering.enabled;
 const shift=gear=>['收油，按住 [空白鍵]','按 [左 Shift] 升到'+gear+'檔','放開 [空白鍵]，順勢補 [↑]'];
 const left=tilt?'手機向左傾斜':'輕點 [←]',right=tilt?'手機向右傾斜':'輕點 [→]';
 const lines=[
  ['按 [E] 發動引擎','按住 [空白鍵]，按 [左 Shift] 入一檔',touchRide?'輕推[油門]，上推[離合器]穿過橘色帶':'按住 [↑]，放開 [空白鍵] 起步'],
  shift('二'),
  [left+'，進左門',right+'，換到右門',left+'，過門後回正'],
  shift('三'),
  ['收油，按住 [空白鍵]','按 [左 Ctrl] 降一檔','放開 [空白鍵] 接回動力'],
  ['入檔直行，輕補 [↑]','放開 [↑]，讓引擎減速','不拉離合、不煞車，觀察車速'],
  [touchRide?'點[站立]，雙腳踩穩':'按 [C] 站上腳踏','站穩並直行一秒',touchRide?'點[坐下]，回到坐姿':'再按 [C] 回到坐姿'],
  touchRide?['輕推[油門]，保持低速','從[離合器]頂端下拉到橘色帶','保持小油門，放開[離合器]']:
   ['輕點 [↑]，低速直行','按住 [空白鍵] 片刻卸力','放開 [空白鍵]，輕補 [↑]'],
  [touchRide?'按住[右腿]，左腿也可以':'按 [D] 伸右腿，或按 [A] 伸左腿','雙手放鬆，保持車身穩定','放開按鍵，讓腳回到腳踏'],
  [touchRide?'點[站立]，一檔直行':'按 [C] 站立，一檔直行',
   (tilt&&tiltSteering.hasPitch?'手機上緣後拉':'按住 [S] 後傾')+'，短推 [↑]',
   '收油，'+(tilt&&tiltSteering.hasPitch?'手機上緣前推':'按 [W] 前傾')+'落輪'],
  ['放開 [↑]，車身回正',touchRide?'下滑[煞車]，逐漸加深':'按 [↓] 開始煞車','車速下降後放開 [↓]'],
  ['收油，按住 [空白鍵]',touchRide?'下滑[煞車]到停穩，隨即鬆開':'按 [↓] 煞停，停穩就放開 [↓]','一檔補 [↑]，放開 [空白鍵] 起步']
 ][i];
 if(!i&&tilt)lines.unshift('向左傾斜，再向右、回正'+(tiltSteering.hasPitch?'，試前後傾':''));
 return lines
}
function showPracticeDemo(i,place){
 const panel=$('lessonDiagram'),lines=$('introText').querySelectorAll('li');
 const wheel=x=>`<g transform="translate(${x} 91)"><circle r="18" fill="#102528" stroke="#c1d2cd" stroke-width="2"/>
  <circle class="spin" r="15" stroke="#688987" fill="none" stroke-width="6" stroke-dasharray="2 4"/>
  <circle r="10" fill="none" stroke="#d1e4df"/><circle r="4" fill="#feb278"/></g>`;
 panel.innerHTML=`<svg viewBox="0 0 250 124" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
 <path stroke="#30504f" d="M0 80 52 48 78 69 150 37 200 74 232 52 250 61V115H0Z" fill="#173838"/>
 <path d="M0 110H250" stroke="#74958c"/><path class="road" d="M-30 116H260" stroke="#9fcdc0" stroke-dasharray="11 13"/>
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
 ${[90,60,30].map((y,j)=>[-22,22].map(d=>`<g transform="translate(${(j===1?164:86)+d} ${y})"><circle r="8" fill="#fc873b"/><circle r="4" fill="#ffedcc"/></g>`).join('')).join('')}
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
 const el=q=>panel.querySelector(q),torso=el('.torso'),leg=el('.limb'),boot=el('.boot'),arm=el('.arm');
 const bike=el('.bike'),brake=el('.brake'),road=el('.road'),wheels=panel.querySelectorAll('.spin');
 const bar=el('i'),label=el('span'),gear=el('text'),rider=el('.rider'),phone=el('.phone');
 const inputs=el('.inputs'),pull=el('.pull'),gas=el('.gas'),stop=el('.stop');
 const shift=i===1||i===3||i===4;
 const meters=shift||[0,5,7,9,10,11].includes(i);
 el('.lever').style.display=shift||[0,7,11].includes(i)?'':'none';
 const cones=i===2,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 el('.course').style.display=cones?'':'none';bike.style.display=cones?'none':'';
 const start=performance.now(),duration=2100;
 let frame,lastTime=0,lastBeat=null,travel=0;
 function draw(time){
  if(!$('introGuide').open)return;
  frame=requestAnimationFrame(draw);
  if(lastTime&&time-lastTime<(reduce?140:33))return;
  const progress=((time-start)/duration)%lines.length,beat=floor(progress);
  const t=progress-(lines.length-3),k=floor(t),u=reduce?k+.5:t;
  if(k!==lastBeat){
   lastBeat=k;
   lines.forEach((line,n)=>line.classList.toggle('demoNow',n===beat));
   label.textContent='示範　'+(beat+1)+' / '+lines.length;
   phone.style.display=k<0?'':'none';bike.style.display=k<0||cones?'none':'';
   inputs.style.display=k>=0&&meters?'':'none';
   const first=lessonItems[i][2];
   gear.textContent=cones||k<0?'':!i&&!k?'N':((!i?1:first)+(k>0?i===1||i===3?1:i===4?-1:0:0))+' 檔';
   place()
  }
  bar.style.transform='scaleX('+(reduce?beat+1:progress)/lines.length+')';
  if(k<0){
   phone.setAttribute('transform','rotate('+(-25*sin(u*TAU))+' 125 51)')
  }else if(cones){
   const x=[125,86,164,86][k],end=[86,164,86][k],f=u-k;
   rider.setAttribute('transform','translate('+mix(x,end,smooth(0,.86,f))+' '+(120-u*30)+') rotate('+((end-x)*.36*sin(PI*f))+')')
  }else{
   const up=smooth(0,.68,u),down=smooth(2,2.78,u);
   const stand=(i===6||i===9)?up-down:0,foot=i===8?up-down:0;
   const lift=i===9?smooth(1.08,1.78,u)-down:0,slow=smooth(1,1.76,u);
   if(meters){
    // 左側下拉離合器，右側以上推補油、下拉煞車示意，與手機控制方向一致。
    const lever=i===7?(touchRide?.5:1)*(slow-down):(!i?slow:up)-down;
    pull.setAttribute('transform','translate(0 '+53*lever+')');
    const throttle=i===5?.53*(up-slow):i===7?.32*up:i===9?.95*lift:
     (i===10||i===4?0:.58*down)+(shift||i>=10?.38*(1-up):0);
    const braking=i>=10?.86*max(0,slow-smooth(1.8,2.15,u)):0;
    gas.setAttribute('d',throttle>.01?'M225 60v-'+36*throttle:'');
    stop.setAttribute('d',braking>.01?'M225 60v'+36*braking:'')
   }
   const speed=[down,1+down*.5,0,1+down*.6,1-down*.38,1-slow*.72,1,1-.6*(slow-down),1,1+lift,1-.7*slow,1-slow+down][i];
   if(!reduce)travel+=(time-lastTime)*.055*speed;
   road.setAttribute('stroke-dashoffset',-travel%24);
   for(const w of wheels)w.setAttribute('stroke-dashoffset',-travel%6);
   bike.setAttribute('transform','rotate('+(-lift*16)+' 78 91)');
   const x=104+stand*6-lift*12,y=60-stand*12;
   torso.setAttribute('transform','translate('+x+' '+y+')');
   arm.setAttribute('d','M'+(x+11)+' '+(y-22)+' 129 50 140 49');
   const fx=110+foot*31,fy=86+foot*12;
   leg.setAttribute('d','M'+x+' '+y+' '+(127+foot*8)+' '+(y+11)+' '+fx+' '+fy);
   boot.setAttribute('d','M'+fx+' '+fy+'h10');
   brake.style.opacity=(i===10||i===11)&&k===1?1:.12
  }
  lastTime=time
 }
 draw(start);
 return ()=>{cancelAnimationFrame(frame);panel.replaceChildren()}
}
