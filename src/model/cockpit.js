// 騎乘讀數直接取自固定步長的動力系統，HUD 和車上儀表使用同一筆資料。
function dialSample(){
 const km=round((p.v+p.walk.speed)*3.6);
 return {km,bearing:selected===17?round((p.heading*180/PI%360+360)%360)%360:null,gear:p.neutral?'N':p.gear,rpm:round(p.rpm),distance:trip.metres,seconds:plan.free?null:elapsed,light:beamOn,night:!!wx.night,cut:p.shift>0}
}
function dialFace(d,data){
 const {i,ctx:g,tex}=d,{km,gear,rpm,distance,seconds,light,night,cut}=data;
 const odo=(i===15?(floor(distance*.01)%10000)/10:distance*.001).toFixed(1),clock=seconds===null?'--:--':pad(floor(seconds/60)%100)+':'+pad(floor(seconds)%60);
 const key=[km,gear,rpm,data.bearing,odo,clock,light,night,cut,data.signal,data.stand,i===14?floor(distance/160.9344):0].join('/');
 if(key===d.last)return;
 d.last=key;
 const ratio=clamp(rpm/bikes[i].rev),pink='#ff492d',ice='#f1f8f5',ink='#10181a',charcoal='#202428',
 lcd=night?([2,3,6,15].includes(i)?'#ffaf54':'#b0e1e0'):['#d6dfbf',0,'#c3ccad','#f2cf88','#c1d0c9',0,'#efd39b',0,0,'#ccdbad',0,0,0,0,0,'#cfd8ba','#d6dfc4','#dfebe9','#c5d4c6'][i],
 hi=gear==='N'?'#76ff97':cut?pink:ice;
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 function text(t,x,y,sz,color=ink,align='center',w=680,font='Arial',weight=800){
  g.font=weight+' '+sz+'px '+font;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y,w)
 }
 function line(c,x,y,X,Y,width=4){g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 function circle(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 function poly(c,...p){g.fillStyle=c;g.beginPath();for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.closePath();g.fill()}
 // 單色液晶七段字，保留切角與段間隙。
 function digits(t,right,cy,h,col=ink){
  const patterns=[63,6,91,79,102,109,125,7,127,111],w=h*.56;
  g.save();g.translate(right,cy);g.transform(1,0,-.07,1,0,0);
  for(let n of String(t).split('').reverse()){
   let pattern=patterns[+n];g.translate(-w,0);
   for(let j=0;j<7;j++)if(pattern&(1<<j)){
    let horiz=j===0||j===3||j===6,x=horiz?w/2:j<3?w:0,y=horiz?(j===6?0:j===3?h/2:-h/2):(j===1||j===5?-h/4:h/4);
    g.save();g.translate(x,y);if(!horiz)g.rotate(PI/2);
    let a=(horiz?w/2:h/4)-h*.014,b=h*.057;
    poly(col,-a,0,-a+b,b,a-b,b,a,0,a-b,-b,-a+b,-b);g.restore()
   }
   g.translate(-h*.167,0)
  }
  g.restore()
 }
 function led(x,y,n,on,c){circle(on?c:'#434946',x,y,16);text(n,x,y,23,on?ink:'#79837f','center',28)}
 function indicator(x,y,r=23){
  const side=data.signal||0;
  circle(side?'#0b3727':'#293733',x,y,r);
  if(!side){text('↔',x,y,r*1.32,'#728079');return}
  g.save();g.translate(x,y);g.scale(side*r/20,r/20);
  poly('#62ff9c',-16,-5,0,-5,0,-14,17,0,0,14,0,5,-16,5);g.restore()
 }
 function neutral(x,y){led(x,y,'N',gear==='N','#74fc8b')}
 function segments(x,y,w,h,fg,bg,n=32,level=ratio){
  for(let j=0;j<n;j++)fill(j+.45<n*level?(j/n>.84?pink:fg):bg,x+j*w/n,y,w/n-3,h)
 }
 function aux(x,y,w,h,showKm=false){
  // 補充原錶欠缺的轉速與檔位，獨立暗底配色。
  fill('#3f494c',x,y,w,h);fill('#0a1114',x+4,y+4,w-8,h-8);
  const a=x+w*.79;
  if(showKm){text(km,x+w*.14,y+h*.49,h*.78,ice,'center',w*.24);text('km/h',x+w*.296,y+h*.60,h*.24,'#b9c7c8','center',w*.12)}
  const start=x+w*(showKm?.37:.027),rw=a-start-w*.025;
  segments(start,y+.13*h,rw,h*.14,'#5edfc3','#3c4849',19);
  text(rpm,start+rw*.71,y+h*.615,h*.64,ice,'right',rw*.71,'Consolas');
  text('RPM',start+rw*.86,y+h*.642,h*.26,'#a9bfbe','center',rw*.245);
  fill('#263234',a,y+.1*h,w*.18,h*.8);text(gear,a+w*.09,y+h*.55,h*.746,hi,'center',w*.148)
 }
 function tachSweep(cx,cy,r,start,extent,thickness,fg,bg,labels){
  let p=(a,d)=>[cx+cos(a)*d,cy+sin(a)*d];
  for(let j=0;j<64;j++){
   const t=j/64,a=start+extent*t;
   line(t<rpm/(1000*labels)?t>.83?pink:fg:t>.83?'#9f362c':bg,...p(a,r-thickness),...p(a,r),max(4,r*extent/75))
  }
  for(let j=0;j<=labels;j++){
   const a=start+j*extent/labels;
   text(j,...p(a,r+18),22,fg)
  }
 }
 function dial(x,y,r,limit,value,style,unit,redline=Infinity){
  let vr=style==='vr',xr=style==='xr',start=vr?PI:PI*.76,span=vr?PI:PI*1.48;
  let bg=vr?'#373b40':xr?'#202323':'#272c31',fg=vr?'#1e3547':'#f6faef';
  if(!xr&&!vr){circle('#656d73',x,y,r+7);circle(ink,x,y,r);circle(bg,x,y,r-7)}
  if(vr){
   g.beginPath();g.arc(x,y,r,PI,TAU);g.strokeStyle=night?'#ffdba4':'#f4f4ee';g.lineWidth=71;g.stroke()
  }
  const tick=limit>25?20:2;
  for(let j=0;j<=limit*4/tick;j++){
   let v=j*tick/4,a=start+span*v/limit,pt=d=>[x+cos(a)*d,y+sin(a)*d];
   const k=j%4===0,c=v>=redline?'#e1412a':vr?'#387591':fg;
   line(c,...pt(r+(vr?31:-9)),...pt(r+(vr?k?11:18:k?-33:-19)),k?5:2.4);
   if(k)text(v,...pt(r-(vr?7:48)),vr?23:22,v>=redline?pink:fg,'center',48);
   if(vr&&limit>25&&k&&j&&v<limit)text(round(v*.62137),...pt(r-31),14,'#b14432')
  }
  text(unit,x,y-(vr?42:33),vr?19:18,ice);
  let angle=start+span*clamp(value/limit),c=cos(angle),s=sin(angle);
  line('#131313',x-16*c,y-16*s+3,x+c*(r-13),y+s*(r-13)+3,10);
  line(vr?'#ffb130':xr?'#ff7e44':'#ffc543',x-16*c,y-16*s,x+c*(r-10),y+s*(r-10),7);
  circle('#10181d',x,y,12);circle('#a5a7a3',x,y,6)
 }
 g.save();if(!d.display)g.scale(2/3,2/3);fill(ink,0,0,720,360);
 if(i===0){
  fill(lcd,10,50,700,299);
  indicator(282,25,22);neutral(354,25);led(415,25,'D',light,'#71caff');text('HONDA',100,26,23,'#b7c2bd');
  for(let j=0;j<=11;j++)text(j,36+j*59,72,21);
  segments(28,92,660,29,ink,'#a9b39e',44,clamp(rpm/11000));
  digits(km,412,209,135);text('km/h',480,250,33);
  text(rpm+' RPM',349,317,43,ink,'center',301,'Consolas');text(odo,113,317,22);
  line(ink,538,144,538,327,3);
  text(gear,616,236,132,ink);text('GEAR',616,321,25);
  for(let j=0;j<6;j++)fill(ink,39,173+j*22,37-j*3,16);text('F',57,150,20);text('E',47,321,19)
 }else if(i===1||i===11){
  const accent=i===1?'#78c3ff':'#ffce56';
  fill('#14232f',8,8,704,343);text(i===1?'MX   /   250 F':'MX   /   125',31,43,38,accent,'left',314);
  text('TRIP  '+odo,680,41,32,ice,'right',262);
  segments(32,78,656,39,accent,'#384753');
  digits(km,361,215,139,ice);text('km/h',447,273,40,ice);
  fill('#2a3e50',530,137,160,191);text(gear,610,230,153,hi);
  text(rpm+' RPM',289,323,45,accent,'center',310,'Consolas')
 }else if(i>=13){
  const dt=i===13,xr=i===14;
  const lit=night?'#ffda8c':'#f3f1de',orange=night?'#ff8936':'#ffb236',off='#313738';
  function pointer(x,y,r,a,col){
   const u=cos(a),v=sin(a);
   const tip=(l,k)=>[x+l*u-k*v,y+l*v+k*u];
   poly('#131516',...tip(-18,10),...tip(r,4),...tip(-18,-4));
   poly(col,...tip(-18,6),...tip(r,1.8),...tip(r,-1.8),...tip(-18,-6));
   circle('#101417',x,y,13);circle('#313638',x,y,9);circle('#595956',x-2,y-2,4)
  }
  function counter(cx,cy,number,count,dx,h,tenths=false){
   const t=String(floor(number)%(10**count)).padStart(count,'0');
   fill('#111416',cx-dx*count/2-4,cy-h/2-4,count*dx+8,h+8);
   for(let k=0;k<count;k++){
    const x=cx+dx*(k-count*.5),paper=tenths&&k===count-1;
    fill(paper?lit:'#303236',x+1,cy-h/2,dx-2,h);
    text(t[k],x+dx*.5,cy+1,h*.89,paper?'#181a1e':lit,'center',dx*.88,'Consolas',700)
   }
  }
  function lamp(x,y,w,h,title,on,tone){
   fill('#0c1015',x-2,y-2,w+4,h+4);fill(on?tone:off,x,y,w,h);
   fill(on?'#ffffff6e':'#ffffff1b',x+2,y+2,w-4,3);
   text(title,x+w*.5,y+h*.54,title.length>2?h*.55:h*.73,on?'#111919':'#acb3ad','center',w*.93)
  }
  const arrow=data.signal<0?'←':data.signal>0?'→':'↔';
  if(dt){
   fill('#292c30',0,0,720,360);
   const tach=(x,y,r,lim,val,tachometer)=>{
    const from=PI*.985,span=PI*1.024;
    for(let n=0;n<=lim;n++){
     const a=from+span*n/lim,major=n%(tachometer?2:4)===0;
     const tick=tachometer?n/2:n*5,color=tachometer&&tick>=9?'#f96148':lit;
     const at=l=>[x+cos(a)*l,y+sin(a)*l];
     line(color,...at(r-3),...at(r-(major?18:10)),major?3.6:1.9);
     if(major)text(tick,...at(r+9),tachometer?16:17,color,'center',tachometer?21:30);
     if(tachometer&&n<lim)line(tick>=9?'#da4538':tick>=3&&tick<8?'#6ab873':'#777975',5,...at(r-23),x+cos(a+span/lim)*(r-23),y+sin(a+span/lim)*(r-23));
    }
    pointer(x,y,r-6,from+span*clamp(val/(lim*(tachometer?.5:5))),orange)
   };
   counter(179,123,distance*.01,6,19,22,true);
   counter(178,275,distance*.01,4,30,34,true);
   text('km/h',176,153,16,lit);tach(176,191,116,28,km,false);
   lamp(414,91,57,22,'HIGH',light,'#649ffd');
   lamp(478,91,47,22,'N',gear==='N','#60ee87');
   lamp(410,150,48,34,arrow,data.signal,'#ffb119');
   text('TURN',433,196,10,lit);text('×1000 r/min',576,174,13,lit);
   tach(577,202,86,24,rpm*.001,true);
   fill('#c2c6c43b',56,54,232,3);fill('#c2c6c43b',416,77,245,3)
  }else if(xr){
   fill('#21262c',0,0,345,360);
   const origin=PI*.903,arc=PI*1.192;
   function mark(deg,l){return [175+cos(deg)*l,189+sin(deg)*l*.902]}
   // 美國版外圈英里、內圈公里，兩者共用一支指針。兩排機械數字窗顯示本次里程。
   for(let n=0;n<=46;n++){
    const miles=n*2.5,a=origin+arc*miles/115,big=n%4===2;
    line(lit,...mark(a,115),...mark(a,big?96:106),big?3.5:1.6);
    if(big)text(miles,...mark(a,131),16,lit,'center',27)
   }
   for(let k=20;k<=180;k+=20){
    const a=origin+arc*k/1.609344/115;
    text(k,...mark(a,84),11,'#7cedb0','center',24)
   }
   const miles=distance/1609.344;
   counter(175,144,miles,5,18,20);
   counter(175,244,miles*10,4,20,19,true);
   text('TRIP',175,267,10,lit);
   text('mph',291,240,16,lit);text('km/h',291,261,11,'#71e99a');
   pointer(175,189,105,origin+arc*clamp(km/1.609344/115),night?'#ffbf60':'#f9fcfa');
   const lamps=[[arrow,data.signal,'#ffb23a'],['',light,'#68baff'],['N',gear==='N','#79f35a'],['STAND',data.stand,'#ffab3f']];
   lamps.forEach(([title,on,tone],n)=>lamp(370+n*80,62,76,58,title,on,tone));
   const beam=light?'#112c37':'#aab1b4';
   g.strokeStyle=beam;g.lineWidth=3;g.beginPath();g.arc(490,91,15,-PI/2,PI/2);g.closePath();g.stroke();
   for(let n=-1;n<=1;n++)line(beam,467,91+n*8,485,91+n*8,3);
  }else if(i===17){
   // 拉力儀表以車頭方向讀取與 MAP 相同的方位角。
   fill('#151e2d',0,0,720,360);
   fill(night?'#d87a37':'#eff4ed',86,75,548,192);
   fill('#ff6414',86,75,548,9);
   digits(km,351,163,122);text('km/h',281,242,30);
   line('#626c72',388,103,388,247,4);
   text(data.bearing==null?'---°':String(data.bearing).padStart(3,'0')+'°',512,139,70,ink);
   text('TRIP   '+odo,511,218,37,ink,'center',204,'Consolas');
   indicator(121,116,33);
   for(let n=0;n<3;n++)circle([light,cut,gear==='N'][n]?['#66c1ff','#ff7141','#67ed91'][n]:'#49596b',310+50*n,56,9)
  }else{
   fill('#222426',0,0,720,360);
   fill('#626765',99,55,520,236);fill(lcd,108,64,502,218);
   digits(km,380,164,143);text('km/h',513,112,22,ink);
   text('TR1',458,169,24,ink);
   text(odo,592,223,54,ink,'right',178,'Consolas',600);
   line('#444b41',2,413,137,594,137);
   for(let n=0;n<3;n++)circle([light,cut,gear==='N'][n]?['#66c1ff','#ff7141','#67ed91'][n]:'#494c47',311+100*n,48,8);
   indicator(426,106,24)
  }
  const aux=d.telemetry;
  aux.fillStyle='#0c1317';aux.fillRect(0,0,384,80);
  aux.textAlign='right';aux.textBaseline='middle';
  aux.font='bold 47px Consolas, monospace';aux.fillStyle=ice;
  aux.fillText(String(dt?km:rpm),dt?127:159,43);
  aux.font='bold 24px Arial';aux.fillStyle='#9bb5b6';aux.fillText(dt?'km/h':'RPM',227,47);
  aux.fillStyle='#243638';aux.fillRect(282,5,96,70);
  aux.font='bold 59px Arial';aux.fillStyle=hi;aux.textAlign='center';aux.fillText(gear,329,43);
  aux.fillStyle=cut?pink:'#58cfaf';aux.fillRect(4,4,266*ratio,5);
  d.display.needsUpdate=true
 }else if(i===2){
  fill(lcd,39,12,644,207);digits(km,325,116,144);text('KM/H',394,157,27);
  line(ink,446,35,446,195);text(odo,556,98,67,ink,'center',186,'Consolas');text('TR1   KM',563,169,22);
  indicator(397,63,27);aux(40,224,641,133)
 }else if(i===3){
  neutral(38,70);led(38,123,'D',light,'#67c7fc');indicator(38,176);
  fill(lcd,79,8,630,233);digits(km,427,117,153);
  text('km/h',488,190,27);text(clock,592,68,49,ink,'center',180,'Consolas');
  text(odo,600,146,50,ink);text('TRIP  A',606,201,23);aux(81,247,626,108)
 }else if(i===4){
  poly(lcd,78,15,619,15,686,94,637,238,116,238,52,173);
  indicator(659,197,21);neutral(29,110);led(684,45,'D',light,'#6cbdff');
  digits(km,552,115,128);text('km/h',616,181,25);text(clock,206,75,43);
  for(let j=0;j<5;j++)fill(ink,124+16*j,129+j*16,21,11);
  text(odo+' km',295,201,27);aux(87,244,555,112)
 }else if(i===5){
  fill('#151b20',0,0,720,360);indicator(367,36,29);text('ENDURO',580,35,31,'#d8dada');
  text('TRIP   '+odo+' km',165,35,27,'#dfe6ea');
  // BMW 的轉速帶沿左側彎起，最後向右延伸至紅區。
  function path(t){let r=min(t/.382,1)*PI*.5;return [205-116*cos(r)+max(t-.382,0)*608,237-118*sin(r)]}
  for(let j=0;j<74;j++){
   let a=j/74,[x,y]=path(a),r=min(1,a/.382)*PI*.5;
   line(a<rpm/10000?a>.81?pink:'#f2f7ff':a>.81?'#a12b22':'#4f595f',x,y,x+cos(r)*35,y+sin(r)*35,7)
  }
  for(let j=0;j<=10;j++){let [x,y]=path(j/10);text(j,x-16*(j<4),y-20*(j>=2),23,j>=9?pink:ice)}
  text(km,351,232,151,ice,'center',275);text('km/h',352,307,27,'#c7d2d2');
  text(gear,631,204,140,hi);text('GEAR',628,285,20,'#b8c4c6');text(rpm+' rpm',123,326,37,'#b1d6ec')
 }else if(i===6){
  poly(lcd,25,87,101,19,608,19,687,83,646,214,64,214);digits(km,371,115,128);
  text('km/h',439,175,29);text(odo,557,82,52);
  for(let j=0;j<7;j++)fill(ink,473+j*21,171-j*5,16,21+j*5);
  indicator(490,233,19);neutral(606,237);led(556,237,'D',light,'#72caff');aux(72,252,575,106)
 }else if(i===7){
  fill(charcoal,300,30,415,222);dial(180,178,166,140,km,'round','km/h');
  text(km,179,243,49,ice,'center',125,'Consolas');
  indicator(412,96);neutral(504,96);led(594,96,'D',light,'#67bafa');aux(364,144,351,139)
 }else if(i===8){
  fill('#282828',4,4,370,348);dial(188,179,164,160,km,'xr','km/h');
  fill('#0c1218',97,238,182,41);text(km,184,257,43,ice,'center',120,'Consolas');
  neutral(461,61);led(546,61,'↔',false,'');led(632,61,'D',light,'#79b6f9');
  aux(389,102,326,183);text('HONDA',556,324,23,'#e1ded9')
 }else if(i===9){
  poly(charcoal,0,56,343,0,716,77,705,354,278,354,183,197,0,199);
  indicator(218,132);neutral(153,132);led(85,132,'D',light,'#70cdfb');text('YAMAHA',385,36,22,ice);
  fill(lcd,266,65,414,211);digits(km,527,152,116);text('km/h',570,205,24);text(odo,448,247,36);
  text(clock,605,107,26);aux(231,267,461,91)
 }else if(i===10){
  for(let j=0;j<2;j++){
   const x=j?548:171;
   fill('#34383b',x-169,6,338,346);
   for(let n=0;n<17;n++)for(let k=0;k<12;k++)if((n+k)%2)fill('#414549',x-169+20*n,10+20*k,20,20);
   dial(x,214,124,j?12:160,j?rpm/1000:km,'vr',j?'×1000 r/min':'km/h',j?9:Infinity)
  }
  indicator(530,35);neutral(410,35);led(467,35,'D',light,'#64b5f9');aux(20,252,680,103,true)
 }else{
  const col=night?'#121721':'#e9eef6',fg=night?'#f1f5fa':'#152442';fill(col,0,0,720,360);
  fill(night?'#bb431e':'#ff7825',0,0,720,9);indicator(285,57,28);text('OFFROAD',125,61,31,fg);text('TRIP',121,137,24,fg);text(odo,125,189,41,fg);
  text(clock,122,279,35,fg);tachSweep(469,239,163,PI*.904,PI*.92,36,fg,night?'#47576a':'#a6afba',11);
  text(km,492,226,128,fg,'center',223);text('km/h',538,299,23,fg);text(gear,662,65,96,gear==='N'?'#00b355':fg);
  text(rpm+' rpm',391,333,38,fg)
 }
 g.restore();tex.needsUpdate=true
}



// [半把寬, 手把高, 後掠, 車把色, 鏡型, 鏡高, 護弓, 儀表寬, 表心高度, 前伸, 眼高, 眼距]，尺寸單位 mm。
const barLayout=[
 [408,124,128,0x24262a,'honda',316,0xde2326,187,132,31,628,453],
 [407,106,114,0x27292c,'',0,0,148,137,26,646,428],
 [411,119,124,0x282a2b,'',0,0xff6106,158,147,39,632,446],
 [406,133,143,0xb3b6b4,'square',325,0,182,128,42,623,460],
 [404,120,133,0x292e33,'round',317,0,187,131,35,598,436],
 [453,149,167,0xb6baba,'gs',346,0x22282d,222,188,140,641,499],
 [395,119,123,0x2a2b2c,'slant',307,0,174,123,26,599,435],
 [393,121,148,0xb7bab8,'round',297,0,201,115,23,568,435],
 [410,118,129,0xb3b8ba,'',0,0,188,126,40,635,453],
 [402,137,148,0xb3b6b1,'round',322,0,210,127,36,599,458],
 [406,128,145,0x2d3034,'oval',321,0,233,130,34,616,449],
 [398,102,112,0x353638,'',0,0,144,131,27,636,425],
 [439,139,155,0x34383a,'ktm',359,0x22262b,202,181,145,630,486],
 [397,128,134,0x181a1c,'dtMirror',298,0,232,123,57,628,444],
 [414,136,137,0x1d2025,'xrMirror',307,0xf3f3ee,187,121,61,649,465],
 [408,116,119,0xbcbfc1,'',0,0,122,139,56,649,456],
 [410,115,118,0x323539,'',0,0xf6f6f1,124,140,56,649,458],
 [413,118,124,0x27282a,'',0,0xf9faf9,201,153,58,662,459],
 [410,116,117,0xa8adaf,'',0,0x1d4acc,121,138,57,647,457]
];
function blockProfile(p,pts,z,thick,c,bv=.002){
 const sh=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
 const obj=mesh(p,new T.ExtrudeGeometry(sh,{depth:thick,bevelSize:bv,bevelThickness:bv,bevelEnabled:bv>0,bevelSegments:2,steps:1}),c,0,0,z);
 return obj
}
function chamfer(w,h,r){
 const x=w/2,y=h/2;
 return [[-x+r,y],[x-r,y],[x,y-r],[x,-y+r],[x-r,-y],[-x+r,-y],[-x,-y+r],[-x,y-r]]
}
function panelPatch(p,outline,z,matl,w,h,offsetX=0,offsetY=0){
 const shape=new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))),pos=shape.attributes.position,uv=shape.attributes.uv;
 for(let j=0;j<pos.count;j++)uv.setXY(j,.5+(pos.getX(j)-offsetX)/w,.5+(pos.getY(j)-offsetY)/h);
 return mesh(p,shape,matl,0,0,z)
}
// 三車以錶座中心為原點。每個錶框依自己的形狀裁切同一張動態錶面，保留錶殼間的空隙。
function trailCluster(m,i,d){
 const dt=i===13,xr=i===14,ec=i>=15,rec=barLayout[i],p=i===17?m.optics.shell:m.barSet,w=rec[7]*.001,h=w*.5;
 const deck=d.deck=group(p,0,rec[8]*.001,-rec[9]*.001);
 if(i===17){
  deck.position.set(0,.142,.086);
  box(deck,0x171a1f,0,0,-.024,.21,.127,.04)
 }
 deck.name=bikes[i].code+' / meter carrier';deck.rotation.x=i===17?-.51:dt?-.72:xr?-.747:-.816;
 const front=d.face=group(deck);
 const cn=canvas(720,360),tex=texture(cn);
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 tex.anisotropy=2;d.tex=tex;d.ctx=cn.getContext('2d',{willReadFrequently:true});
 const face=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
 const shape=a=>a.map(([u,v])=>[(u-360)*w/720,(180-v)*h/360]);
 const layer=(pts,x,y,rx,ry)=>shape(pts.map(([u,v])=>[x+(u-x)*rx,y+(v-y)*ry]));
 function pod(pts,x,y,trim,depth=.042){
  blockProfile(deck,layer(pts,x,y,1.093,1.15),-depth,depth-.009,0x14171a,.004);
  blockProfile(deck,layer(pts,x,y,1.046,1.075),-.009,.006,trim,.002);
  blockProfile(deck,layer(pts,x,y,1.01,1.018),-.004,.004,0x0c1013,.0008);
  panelPatch(front,shape(pts),.0012,face,w,h)
 }
 if(dt){
  blockProfile(deck,shape([[-5,101],[8,42],[54,17],[202,-3],[377,-15],[633,11],[710,42],[729,146],[720,255],[626,281],[451,282],[369,245],[279,278],[59,271],[-2,220]]),-.056,.026,0x161a1d,.005);
  pod([[24,209],[49,52],[58,44],[298,44],[311,51],[330,206],[322,215],[34,215]],177,131,0x8f9290);
  pod([[387,218],[400,76],[411,67],[665,67],[676,74],[699,215],[692,225],[395,225]],541,146,0x868b8d,.048);
  blockProfile(deck,shape([[18,212],[333,212],[291,327],[257,347],[71,347]]),-.043,.035,0x22272b,.003);
  panelPatch(front,shape([[96,252],[259,252],[259,300],[96,300]]),.0005,face,w,h);
  axle(deck,0x181a1b,-.118,-.027,-.019,.006,.037);
  for(let n=0;n<6;n++)axle(deck,0x252729,-.137+n*.0026,-.027,-.019,.008,.0018,12);
  for(let a of [-1,1]){
   rod(deck,0x1d2125,[a*.102,.046,-.039],[a*.048,.057,-.043],.007);
   rod(deck,0x191e22,[a*.078,-.015,-.042],[a*.068,-.063,-.056],.014)
  }
 }else if(xr){
  pod([[16,62],[28,49],[309,49],[321,58],[336,265],[324,279],[31,279],[15,266]],174,163,0x393e42,.057);
  pod([[377,53],[685,53],[697,66],[697,119],[686,129],[375,129],[365,118],[365,67]],531,91,0x24292e,.036);
  axle(deck,black,-.097,-.017,-.021,.004,.027);
  for(let j=0;j<6;j++)axle(deck,0x2c3035,-.112+.0023*j,-.017,-.021,.008,.002,10);
  for(let j=0;j<5;j++){
   let x=.023+.011*j;
   bendPipe(deck,[0x4b5651,0x4a2d27,0x1a252c,0x233541,0x202529][j],[[x,.017,-.018],[x,-.012,-.037],[.041,-.049,-.059],[.028,-.054,-.069]],.003,8)
  }
  box(deck,black,.041,.002,-.043,.081,.018,.024);
  // 右燈組下方是凹入的接線板，上方燈列保留獨立輪廓。
  blockProfile(deck,chamfer(.164,.055,.007),-.031,.014,0x191d20,.002).position.y=-.018;
  box(deck,0x282b2c,.046,-.025,-.013,.067,.016,.011);
  for(let j=0;j<4;j++){
   const x=.023+j*.015;box(deck,0x0c1112,x,-.026,-.007,.01,.008,.003);
   bendPipe(deck,[0x1e2828,0x253643,0x2e392c,0x39322a][j],[[x,-.022,-.007],[x-.006,-.037,-.001],[x-.017,-.044,-.017],[.033,-.066,-.034]],.0027,9)
  }
 }else{
  pod([[52,56],[80,39],[643,39],[668,57],[689,134],[674,277],[647,303],[70,303],[48,284],[30,133]],360,170,0x3b4043,.03);
  for(let side of [-1,1]){
   const x=i===17?side*.097:side*.055;
   rod(deck,0x202329,[x,0,-.016],[x,0,.003],.006,.005,12);
   rod(deck,0x464b4d,[x,0,.003],[x,0,.004],.0045,.004,12);
   box(deck,steel,x,0,.0046,.004,.0009,.0005);
   if(side<0)box(deck,steel,x,0,.0046,.0009,.004,.0005)
  }
 }
 // 燈罩的折邊、後壁和儀表架。保留向下看時露出的叉頂。
 if(i!==17){
 const lip=dt?.127:xr?.136:.115,top=rec[8]*.001+(dt?.033:xr?.025:.019),z=-rec[9]*.001-(ec?.067:.061);
 const hood=group(p,0,top,z);
 for(let s of [-1,1]){
  const c=ec?bikes[i].paint[0]:0xe9eae9;
  rod(p,0x282d30,[s*.046,.034,.009],[s*.05,rec[8]*.001-.041,-rec[9]*.001-.026],.008);
  bendPipe(p,0x26282a,[[s*.04,.02,-.033],[s*.058,.051,-.082],[s*(w*.39),rec[8]*.001,-rec[9]*.001-.035]],.008,10);
  rod(hood,c,[s*lip,-.042,.019],[s*(lip-.026),.003,0],.005,.004,10);
  rod(hood,c,[s*(lip-.026),.003,0],[0,.011,-.009],.0045,.005,10);
  rod(hood,c,[s*lip,-.042,.019],[s*(lip-.018),.047-top,.002],.005,.006,10);
  // 錶座後方的內襯沿大燈內壁下折，讓錶座腳與線束接入內側。
  rod(hood,0x303538,[s*(lip-.03),-.028,-.015],[s*.08,.029-top,-.009],.006);
  if(!ec){
   rod(p,0x1f2325,[s*.072,rec[8]*.001-.032,z+.036],[s*.055,.053,z+.069],.014,.011);
   box(hood,0x25282c,s*.067,-.078,.012,.052,.079,.023,-.23);
   rod(p,0x292b2d,[s*.108,.066,z+.03],[s*.089,.093,z+.02],.006)
  }
 }
 if(!ec){
  const plate=group(p,0,.078,-.043);plate.rotation.x=-.325;
  blockProfile(plate,chamfer(dt?.161:.178,.081,.016),-.019,.01,0x171b1d,.0028);
  for(let s of [-1,1]){
   box(plate,0x292d31,s*.069,-.004,-.008,.018,.058,.008);
   rod(plate,steel,[s*.069,-.02,-.008],[s*.069,-.02,-.002],.0045,.0045,6);
   bendPipe(plate,0x121619,[[s*.062,.019,-.009],[s*.039,-.007,.006],[s*.024,-.02,.004],[s*.02,-.038,-.019]],.005,9)
  }
  bake(plate);
  blockProfile(hood,chamfer(lip*1.59,.123,.022),.008,.013,0x1b1d21,.002).position.y=-.069;
  rod(hood,0x15171a,[-.083,-.119,.044],[.083,-.119,.044],.008)
 }
 const positions=[],tri=[];
 for(let j=0;j<=18;j++){
  const t=j/9-1,curve=t*t;
  positions.push(t*(lip-.019),.011-.013*curve,-.011+.018*curve,t*(lip-.013),.052-top,-.027+.023*curve);
  if(j){const a=j*2;tri.push(a-2,a-1,a,a,a-1,a+1)}
 }
 const geo=geoData(positions,null,null,true);geo.setIndex(tri);geo.computeVertexNormals();
 mesh(hood,geo,new T.MeshPhongMaterial({color:ec?bikes[i].paint[0]:0xe8e9e8,side:T.DoubleSide}));
 bake(hood);
 }
 // 補充資訊獨立於原廠錶面，沒有轉速錶的車種也可在遊戲內讀取即時檔位與引擎轉速。
 const overlay=group(p,0,ec?.113:dt?.084:.089,ec?-.019:dt?.121:.129);
 if(i===17)overlay.position.set(0,.055,.101);
 overlay.name='Ride telemetry';overlay.rotation.x=i===17?-.51:ec?-.803:-.99;
 const aw=i===17?.123:dt?.085:xr?.097:.087,ah=aw*.209;
 blockProfile(overlay,chamfer(aw+.006,ah+.005,.003),-.008,.008,0x181d20,.0014);
 const display=canvas(384,80),map=texture(display);
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 d.telemetry=display.getContext('2d',{willReadFrequently:true});d.display=map;
 mesh(overlay,new T.PlaneGeometry(aw,ah),new T.MeshBasicMaterial({map,toneMapped:false,fog:false}),0,0,.0016);
 for(let s of [-1,1])rod(overlay,0x303339,[s*aw*.41,0,-.004],[s*aw*.41,0,-.034],.004);
 bake(overlay);bake(deck);
 dialFace(d,{km:0,gear:'N',rpm:0,seconds:0,distance:0,light:false,night:false,cut:false})
}
function mountGauge(m,i,d){
 if(i>=13)return trailCluster(m,i,d);
 const [, , , , , , ,width,height,offset]=barLayout[i],w=width*.001,h=w*([7,8,10].includes(i)?.501:i===5||i===12?.54:i===2||i===15?.435:.485),fixed=i===5||i===12;
 const mount=fixed?m.frame:m.barSet;
 const deck=group(mount,0,height*.001+(fixed?m.steer.position.y:0),-offset*.001+(fixed?m.steer.position.z:0));
 d.deck=deck;deck.name=bikes[i].code+' / instrument';deck.rotation.x=fixed?-.618:-.79;
 let cn=canvas(480,240),tex=texture(cn);tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 d.tex=tex;d.ctx=cn.getContext('2d',{willReadFrequently:true});
 const face=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
 const art=d.face=group(deck);
 const polygon=pts=>pts.map(([u,v])=>[(u/720-.5)*w,(.5-v/360)*h]);
 function module(points,border=.006,rim=0x34393d){
  let x=0,y=0;for(let a of points){x+=a[0]/points.length;y+=a[1]/points.length}
  const band=ds=>points.map(([a,b])=>[a+(a-x)*ds/(w*.35),b+(b-y)*ds/(h*.5)]);
  blockProfile(deck,band(border),-.033,.026,0x171b1e,.003);
  blockProfile(deck,band(border*.74),-.009,.008,rim,.0015);
  panelPatch(art,points,.0011,face,w,h)
 }
 if(i===7){
  let x=-w*.25;
  module(polygon([[319,26],[695,26],[718,50],[684,292],[315,292]]),.006);
  let disk=[];for(let k=0;k<44;k++)disk.push([x+.5*h*cos(k*TAU/44),h*.5*sin(k*TAU/44)]);
  module(disk,.007,0x666c72)
 }else if(i===10){
  for(let x of [0,378])module(polygon([[x+12,4],[x+308,4],[x+342,239],[x+342,300],[x+4,300],[x+2,227]]),.005);
  const strip=polygon([[16,250],[704,250],[704,357],[16,357]]);
  blockProfile(deck,strip,.002,.006,0x292f33,.002);
  panelPatch(art,strip,.0107,face,w,h)
 }else if(i===9)module(polygon([[2,54],[330,1],[707,57],[717,304],[658,357],[232,357],[161,207],[6,202]]),.01,0x595d5f);
 else if(i===6)module(polygon([[13,74],[91,5],[603,5],[703,80],[703,224],[625,358],[93,358],[9,209]]),.01,0x373941);
 else if(i===4)module(polygon([[1,54],[61,7],[665,7],[717,64],[711,174],[610,357],[109,357],[7,159]]),.008);
 else module(chamfer(w,h,i===3?.003:i===0?.012:i===12?.014:.006),i===1||i===11?.004:.008,i===12?0x585f65:0x313639);
 for(let s of [-1,1]){
  rod(deck,0x2c3033,[s*w*.24,-.005,-.015],[s*.049,-.012,-.062],.009);
  if(fixed){
   rod(deck,dark,[s*.05,-.01,-.049],[s*.075,-.088,-.114],.015);
   rod(deck,steel,[s*.045,.01,-.051],[s*.066,h*.63,-.062],.009);
   box(deck,dark,s*(w*.5+.017),0,-.014,.017,h*.8,.039);
   if(i===12&&s>0)box(deck,dark,0,h*.57,-.021,w+.018,.008,.055,-.22)
  }else{
   rod(m.barSet,0x33393e,[s*.048,.045,-.014],[s*.049,height*.001-.039,-offset*.001-.038],.01);
  }
 }
 if(i===3)for(let j=0;j<5;j++)box(deck,dark,(j-2)*.031,-h*.5-.006,.003,.022,.008,.008);
 if(i===5||i===12){
  rod(deck,0x2a2f34,[-.087,h*.56,-.065],[.087,h*.56,-.065],.007);
  if(i===5)label(deck,'BMW Motorrad','#c1c9cc',0,-h*.5-.005,.002,.057,.006,0)
 }
 if(i===2)for(let s of [-1,1])box(deck,0x464d50,s*w*.475,0,.002,.009,h*.41,.004);
 bake(deck);dialFace(d,{km:0,gear:'N',rpm:0,seconds:0,distance:0,light:false,night:false,cut:false})
}
// 依原廠把手端的鏡座、接頭及鏡面外緣建立兩種鏡組。桿件與玻璃共用轉向座。
function classicGlass(p,d,s,dt,x,y,z,mh){
 const cx=dt?.369:.401,cy=mh*.001,cz=dt?.009:.003;
 const shell=group(p,s*cx,cy,cz);shell.name=dt?'DT chrome stalk':'XR angular mirror';
 shell.rotation.set(dt?-.61:-.516,-s*(dt?.495:.527),s*(dt?.02:.105),'YXZ');
 // 先由鏡殼背面的球頭取世界座標，再沿鏡框下角把桿接回主缸支架。
 const socket=(u,v,w)=>V(s*u,v,w).applyQuaternion(shell.quaternion).add(shell.position).toArray();
 const tube=dt?0xbabec2:0x1d2024,at=[s*x,y+.025,z-.018],stem=[s*(x+.014),y+.096,z-.033],base=socket(dt?-.052:-.071,dt?-.035:-.034,-.024);
 rod(p,0x1b1e22,[s*x,y-.002,z-.016],at,.014,.013,12);
 rod(p,steel,at,[s*x,y+.037,z-.019],.012,.011,6);
 bendPipe(p,tube,[at,[s*(x+.002),y+.054,z-.02],stem,[s*(x+.039),y+.117,z-.041],base],dt?.0052:.0065,17);
 const hinge=socket(dt?-.03:-.049,-.017,-.025);
 rod(p,0x25282d,socket(dt?-.068:-.087,-.047,-.022),base,.008,.013,12);
 rod(p,0x16191e,base,hinge,.012,.014,12);
 let w=dt?.112:.152,h=dt?.112:.09;
 let pts=dt?Array.from({length:48},(_,i)=>[w*.5*cos(i*TAU/48),h*.5*sin(i*TAU/48)]):
 [[-75,-1],[-72,8],[-45,38],[-37,42],[55,44],[68,41],[74,33],[74,25],[62,-19],[52,-32],[42,-36],[-37,-45],[-48,-42],[-71,-10]].map(([x,y])=>[s*.001*x,y*.001]);
 const inner=f=>pts.map(([x,y])=>[x*f,y*f]);
 blockProfile(shell,inner(.76),-.034,.021,0x282b2e,.005);
 blockProfile(shell,pts,-.02,.018,0x17181c,.0036);
 blockProfile(shell,inner(.975),-.002,.003,0x34383b,.0013);
 const matl=new T.MeshBasicMaterial({map:studioGlass(),color:0xe1e8f2,fog:false});
 const glass=panelPatch(shell,inner(dt?.906:.923),.0029,matl,w,h);
 d.mirrors.push({glass,matl,src:new Float32Array(glass.geometry.attributes.uv.array),s,w,h});
 bake(shell)
}
function xrShield(p,s,x,y,z){
 const q=group(p,s*(x+.005),y-.005,z-.114);
 q.rotation.set(-.192,-s*.225,-s*.081,'YXZ');
 const outline=[[-.083,-.053],[-.081,.022],[-.05,.058],[.061,.066],[.071,.056],[.059,-.015],[.061,-.065],[.049,-.068],[-.049,-.057]].map(([x,y])=>[s*x,y]);
 const shell=blockProfile(q,outline,-.004,.006,0xf6f7f4,.003);
 const pos=shell.geometry.attributes.position;
 for(let n=0;n<pos.count;n++){
  const x=pos.getX(n),y=pos.getY(n);
  pos.setZ(n,pos.getZ(n)+.008*(x/.08)**2+.022*(y/.066)**2+.004*sin(y*77))
 }
 shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();
 bendPipe(q,0xe5e9e9,[[-s*.079,.016,.009],[-s*.026,.024,.01],[s*.045,.029,.013],[s*.062,.03,.014]],.003,9);
 rod(p,0x303235,[s*(x-.108),y,z-.021],[s*(x-.092),y-.01,z-.096],.008);
 rod(p,0x303235,[s*(x-.092),y-.01,z-.096],[s*(x-.055),y-.01,z-.112],.0075);
 bake(q)
}
function crownDetail(cap,i,s,r){
 const ec=i===15,xr=i===14;
 for(let [R,t,b,c,k] of [[r+.003,-.003,.004,steel,24],[r+.001,.004,.008,chrome,24],[r-.001,.008,.014,xr?0xbfc3c6:steel,6],[r-.005,.014,.016,0x393d40,18]]){
  rod(cap,c,[0,t,0],[0,b,0],R,R,k)
 }
 if(ec){
  const dye=s<0?0xe0232a:0xeaece7;
  rod(cap,dye,[0,.015,0],[0,.02,0],.013,.012,14);
  for(let k=0;k<6;k++){
   const a=TAU*k/6;
   rod(cap,dye,[0,.019,0],[.013*cos(a),.019,.013*sin(a)],.0032,.004,7)
  }
  rod(cap,steel,[0,.02,0],[0,.022,0],.006,.006,6);
  box(cap,dark,0,.022,0,.006,.001,.0016)
 }else if(xr){
  rod(cap,steel,[0,.016,0],[0,.022,0],.009,.008,6);
  rod(cap,0xb6b6ac,[0,.022,0],[0,.024,0],.006,.006,10);
  box(cap,0x282928,0,.024,0,.009,.001,.0017)
 }else rod(cap,black,[0,.015,0],[0,.019,0],.011,.009,16);
 bake(cap)
}
function trailControls(p,i,X,Y,Z,mid,stem){
 const ec=i===15,dt=i===13,xr=i===14;
 const stemNut=group(p,0,.05,.034);stemNut.rotation.x=.48;
 rod(stemNut,0x414549,[0,-.013,0],[0,.006,0],.023);
 rod(stemNut,chrome,[0,.005,0],[0,.012,0],.019,.018,6);
 rod(stemNut,0x6e7272,[0,.012,0],[0,.0125,0],.012,.012,14);bake(stemNut);
 if(ec){
  // 上方透明軟管連到油箱通氣座，主缸油管及雙油門線避開液晶視窗。
  for(let j=0;j<2;j++){
   const u=j*.011;
   bendPipe(p,0x17191b,[[.254,Y+.026+u,Z-.052],[.211,.181+u,.01],[.15,.184+u,-.047],[.104,.16+u,-.111],[.079,.07,-.14],[.056,-.031,-.079]],.0044,22);
   rod(p,0x25272a,[.26,Y+.028+u,Z-.048],[.224,.17+u,.022],.007)
  }
  bendPipe(p,0x242526,[[.174,Y+.012,.037],[.125,.178,-.045],[.039,.207,-.117],[-.076,.205,-.109],[-.131,.131,-.065],[-.117,-.106,-.086]],.0056,26);
  bendPipe(p,0x2d2f30,[[-.184,Y+.019,.03],[-.143,.151,.023],[-.125,.143,-.027],[-.114,.031,-.049],[-.056,-.064,0]],.0045,18);
  const pad=group(p,0,mid+.027,stem+.022);pad.rotation.x=-.925;pad.name='EC 300 / Neken bar pad';
  blockProfile(pad,chamfer(.154,.078,.017),-.051,.057,0x222327,.005);
  blockProfile(pad,chamfer(.128,.081,.016),-.05,.06,0xd50e22,.004);
  for(let a of [-1,1]){
   box(pad,0x8a1021,a*.062,.001,.014,.001,.051,.001);
   box(pad,0x1a1d20,a*.073,-.005,.006,.009,.034,.004)
  }
  label(pad,'GASGAS','#fffbf4',0,-.011,.015,.1,.024,0,0,'','italic 1000 92px Arial');
  const logo=group(pad,0,.016,.015);
  blockProfile(logo,[[-.014,.009],[.015,.009],[.013,.004],[-.009,.004],[-.011,-.004],[.006,-.004],[.006,-.001],[-.001,-.001],[.001,.002],[.014,.002],[.011,-.009],[-.017,-.009]],0,.0007,white,0);
  bake(logo);bake(pad);
 }else{
  if(xr){
   bendPipe(p,0x1a1c20,[[.171,Y+.016,Z-.068],[.126,.185,-.008],[.066,.215,-.04],[-.051,.218,-.059],[-.119,.2,-.063],[-.126,.136,-.058],[-.122,.009,-.067],[-.094,-.16,-.109]],.0062,34);
   bendPipe(p,0x323739,[[-.126,.111,-.058],[-.127,.167,-.06],[-.12,.201,-.061]],.0079,8);
   rod(p,steel,[.166,.154,.061],[.158,.17,.04],.009,.007);
   for(let s of [-1,1])rod(p,0x25292c,[s*.155,Y-.013,Z-.059],[s*.155,Y+.012,Z-.059],.01)
  }else{
   bendPipe(p,0x15181b,[[.206,.118,.042],[.156,.104,.011],[.14,.067,-.068],[.108,-.034,-.083],[.041,-.063,-.074],[-.084,-.079,-.066]],.0046,18)
  }
  const housing=group(p,xr?.042:0,xr?.102:.109,xr?-.012:-.022);
  housing.rotation.x=xr?-.825:-.767;
  for(let [j,r,c] of [[0,.021,black],[1,.019,steel],[2,.017,0x191919],[3,.009,chrome]])rod(housing,c,[0,0,j*.004-.016],[0,0,j*.004+.001],r,r,18);
  box(housing,0x282c2d,0,0,.013,.012,.002,.003,0,0,.32);
  const key=group(housing);key.rotation.z=.36;
  box(key,steel,0,0,.019,.009,.003,.016);
  blockProfile(key,chamfer(.02,.008,.002),.023,.014,0x1a1d1f,.002);
  const hoop=mesh(key,new T.TorusGeometry(.009,.0012,5,18),steel,.006,-.009,.034);hoop.rotation.y=.27;
  bake(key);bake(housing)
 }
}
function mirrorShell(p,d,s,style,x,y,z,mh){
 if(style==='dtMirror'||style==='xrMirror')return classicGlass(p,d,s,style==='dtMirror',x,y,z,mh);
 const wide=style==='gs'||style==='ktm',roundOne=style==='round'||style==='oval';
 const xx=x+(wide?.164:style==='square'?.137:roundOne?.094:.134);
 const end=[s*xx,mh*.001,z-.098];
 const joint=[end[0]-.026*s,end[1]-.046,end[2]-.012],collar=[end[0]-.056*s,end[1]-.067,end[2]+.006];
 rod(p,steel,[s*x,y+.011,z],[s*x,y+.047,z],.009,.01,6);
 const tube=style==='square'?chrome:0x1b1f23;
 const mid=[s*(x+.017),y+.084,z-.039];
 rod(p,tube,[s*x,y+.029,z],mid,.008);
 rod(p,tube,mid,collar,.0065,.006,12);
 rod(p,0x292d31,collar,joint,.009,.014);
 rod(p,0x1e2328,joint,[end[0]+s*.007,end[1]-.018,end[2]-.018],.014,.016);
 const housing=group(p,...end);housing.rotation.order='YXZ';housing.rotation.y=-s*.365;housing.rotation.x=-.562;housing.rotation.z=wide?.122*s:s*.045;
 const w=style==='ktm'?.166:style==='gs'?.158:style==='round'?.116:style==='square'?.121:.141;
 const h=style==='round'?w:style==='square'?.103:wide?.091:.096;
 let pts=[];
 if(roundOne||style==='gs'){
  for(let n=0;n<32;n++){
   let u=cos(n*TAU/32),v=sin(n*TAU/32);
   pts.push([s*w*.5*u,h*.5*v*(style==='gs'?1+.2*u:1)])
  }
 }else if(style==='square')pts=chamfer(w,h,.011);
 else pts=(style==='ktm'?[[0,.64],[.37,1],[.87,.91],[1,.72],[.94,.21],[.74,.02],[.19,.04],[.01,.34]]:style==='slant'?[[.01,.48],[.23,.92],[.93,.99],[1,.69],[.85,.24],[.28,0],[.04,.12]]:[[0,.56],[.22,.94],[.79,1],[1,.84],[.92,.25],[.74,.016],[.24,.029],[0,.31]]).map(([u,v])=>[(u-.5)*s*w,(v-.5)*h]);
 blockProfile(housing,pts,-.019,.017,0x15191c,.004);
 blockProfile(housing,pts.map(([x,y])=>[x*.79,y*.77]),-.029,.013,0x25282e,.004);
 let matl=new T.MeshBasicMaterial({map:studioGlass(),color:0xd2ddea,fog:false});
 let glass=panelPatch(housing,pts.map(([x,y])=>[.931*x,.905*y]),.003,matl,w,h);
 const uv=glass.geometry.attributes.uv;
 const src=new Float32Array(uv.array);
 d.mirrors.push({glass,matl,src,s,w,h});
 bake(housing)
}
let stillGlass;
function studioGlass(){
 if(stillGlass)return stillGlass;
 let c=canvas(128,128),g=c.getContext('2d');
 for(let y=0;y<128;y++){g.fillStyle='hsl(201,21%,'+(55+y*.32)+'%)';g.fillRect(0,y,128,1)}
 for(let k=0;k<2;k++)for(let j=0;j<128;j++){
  g.fillStyle=k?'#4a6464':'#91a4a4';g.fillRect(j,77+sin(j*.088+2*k)*7+8*k+sin(j*.24)*2,1,72)
 }
 return stillGlass=texture(c)
}
function handGuard(p,s,i,x,y,z,tint){
 if(i===14)return xrShield(p,s,x,y,z);
 const adv=i===5||i===12,d=adv?.075:.054;
 const q=group(p,x*s,y-.007,z-.113);q.rotation.y=-s*.162;q.rotation.x=-.295;
 const wing=i===0?[[-119,-8],[-84,25],[-6,40],[77,25],[103,0],[89,-18],[-51,-31]]:i===2?[[-113,-13],[-59,18],[95,45],[107,21],[79,-20],[-36,-32]]:i===5?[[-124,1],[-102,37],[40,57],[111,33],[121,-24],[72,-44],[-92,-43]]:[[-116,-14],[-108,29],[38,52],[109,25],[115,-27],[66,-42],[-83,-35]];
 let sh=blockProfile(q,wing.map(([u,v])=>[s*u*.001,v*.001]),-.008,.01,tint,.003);
 let a=sh.geometry.attributes.position;
 for(let j=0;j<a.count;j++)a.setZ(j,a.getZ(j)+.028*(a.getX(j)/.115)**2+.013*(a.getY(j)/d)**2);
 sh.geometry.computeVertexNormals();
 rod(q,0x34383c,[s*-.087,-.002,.015],[s*.05,.002,.008],.008);
 for(let k of [-.068,.041])rod(q,steel,[s*k,0,.008],[s*k,0,.018],.005,.005,6);
 if(i===2||i===0){
  rod(q,i===2?0x872c11:0x972226,[s*.014,.014,.006],[s*.069,.021,.014],.0035);
  if(i===2)rod(q,tint,[s*.023,.021,.007],[s*.081,.032,.02],.003)
 }
 bendPipe(p,0x282e32,[[s*(x-.114),y,z-.024],[s*(x-.121),y-.009,z-.078],[s*(x-.043),y-.014,z-.11]],.011,8);
 if(i===17)blockProfile(q,[[-.084,-.018],[.106,-.012],[.073,-.036],[-.074,-.035]].map(([u,v])=>[u*s,v]),-.009,.011,0x1d1f21,.002);
 if(adv||i===17)bendPipe(p,0x26292b,[[s*(x+.093),y,z+.038],[s*(x+.111),y,z+.028],[s*(x+.108),y-.012,z-.055],[s*(x+.052),y-.014,z-.1]],.012,9);
 bake(q)
}
// 撥桿和喇叭各自保留局部座標。將指腹接觸點轉回握把座標，左右轉向時也能對準。
function leftSwitches(d,unit,grip,spec){
 const layout=spec?.layout,kit=layout==='kit',low=kit||layout==='low';
 const inv=grip.quaternion.clone().invert();
 const local=v=>v.applyQuaternion(unit.quaternion).applyQuaternion(inv);
 const normal=local(V(0,0,1)),axis=local(V(1,0,0));
 const touch=(key,depth)=>key.position.clone().applyQuaternion(unit.quaternion).add(unit.position)
  .sub(grip.position).applyQuaternion(inv).addScaledVector(normal,depth);
 const y=low?0:-.019,x=low||layout==='comfort'?-.005:0;
 box(unit,0x101418,x,y,.029,.028,.017,.006);
 const cap=group(unit,x,y,.036);
 const color=kit?0x24529f:layout==='low'?0x9da5a9:!spec||d.i===14?0xeaa128:0x2e3338;
 const mark=color===0x2e3338||kit?0xf2f4ed:0x262421;
 box(cap,color,0,0,0,kit?.018:.025,.014,.009);
 box(cap,mark,-.003,0,.0046,.009,.004,.001);
 for(let t of [-1,1])box(cap,mark,.003,t*.0026,.0046,.008,.0016,.001,0,0,t*.49);
 box(cap,mark,.006,0,.0046,.0015,.009,.001);
 bake(cap);
 d.horn={cap,restZ:cap.position.z,normal,contact:touch(cap,.017)};
 if(!spec)return;
 const sy=spec.y*.001,classic=layout==='classic',gs=layout==='comfort';
 const offset=kit?-.007:0;
 if(kit)box(unit,0x34383d,offset,sy,.015,.039,.021,.032);
 if(layout==='hazard'){
  box(unit,0x973437,.017,.016,.032,.011,.012,.008);
  label(unit,'△','#fff',.017,.016,.0365,.008,.007,0)
 }
 box(unit,0x13171b,offset,sy,.031,kit?.04:.043,.015,.008);
 const slider=group(unit,offset,sy,.039);
 if(classic){
  label(unit,'L','#f6f3df',-.016,sy+.004,.036,.005,.005,0);
  label(unit,'R','#f6f3df',.016,sy+.004,.036,.005,.005,0)
 }else if(!gs){
  for(let side of [-1,1])for(let a of [-1,1])
   box(unit,0xe5ebe6,offset+side*(kit?.016:.017),sy+a*.002,.0355,.006,.0016,.001,0,0,-side*a*.7)
 }
 const shade=classic?0xb8b19f:kit?0x858990:layout==='low'||d.i===4?0x25292f:0x484e53;
 box(slider,shade,0,0,0,gs?.026:classic?.016:.021,.012,.01);
 if(gs){
  for(let side of [-1,1]){
   box(slider,0xf2f4e9,side*.005,.002,.0055,.007,.0013,.001);
   for(let a of [-1,1])box(slider,0xf2f4e9,side*.008,.002+a*.0014,.0055,.0045,.0012,.001,0,0,-side*a*.72)
  }
  label(slider,'OFF','#f2f4e9',0,-.003,.0055,.008,.003,0)
 }else if(kit){
  for(let side of [-1,1])box(slider,0x555b61,side*.008,0,.005,.003,.012,.004)
 }else if(d.i===4){
  box(slider,0x181b20,0,-.001,.005,.013,.012,.004);
  label(slider,'OFF','#fbfbf1',0,.003,.0075,.009,.004,0)
 }else{
  for(let n of [-1,0,1])box(slider,n?0x262d34:classic?0x635e52:0xf3f4df,n*.005,0,.005,.002,.009,.002)
 }
 bake(slider);
 d.turn={spec,slider,restZ:slider.position.z,axis,origin:touch(slider,0),normal,reach:0}
}
function* makeCockpit(m,i,code){
 const p=m.barSet,rec=barLayout[i],[width,height,pull,color,style,mh,tint]=rec;
 const X=width*.001,Y=height*.001,Z=pull*.001,mid=Y-(i===1||i===11?.031:.048),stem=Z-(i===13||i===14?.042:.067);
 const mx=i===1||i===11,ex=i===2||i>=15,gs=i===5,adv=i===12,brace=[0,3,4,6,8,10,13,14].includes(i);
 const d=m.instruments={i,mirrors:[],grips:[],levers:[],last:'',brake:0,clutch:0};
 p.name=bikes[i].code+' / controls';
 mountGauge(m,i,d);yield;
 function pin(x,y,z,r=.005){
  rod(p,chrome,[x,y,z],[x,y+.004,z],r,r,8);
  rod(p,0x454e51,[x,y+.004,z],[x,y+.0045,z],.51*r,.51*r,6)
 }
 for(let s of [-1,1]){
  const x=X-.061,z=Z-.017,j=X-.168,k=X-.21;
  const metal=i===14?0x202326:i===15||i===13?0xb6bbbe:gs?0xadb4b7:mx?0x575a5e:ex?0x272728:0x858b8d;
  // 錐形變徑管、上蓋與四顆固定螺絲
  rod(p,metal,[s*.046,.022,.035],[s*.046,mid,stem],.021,.019,10);
  rod(p,color,[0,mid,stem],[s*.094,mid,stem],.0145);
  bendPipe(p,color,[[s*.087,mid,stem],[s*.128,mid+.008,stem+.004],[s*(k-.034),Y-.008,Z-.06],[s*k,Y,Z-.056],[s*(X-.1),Y,Z-.028],[s*X,Y,Z]],.012,18);
  const footZ=stem+(i===13||i===14?.003:0);
  box(p,metal,s*.048,mid+.011,footZ,.031,.017,.061,-.086);
  if(i===13||i===14){
   // 鋼管下方的固定夾片與上橋座。
   rod(p,metal,[s*.048,.046,.042],[s*.048,mid-.01,footZ],.021,.019);
   rod(p,i===14?0x36393c:0x7f8489,[-.005,.041,.048],[s*.091,.041,.03],.018,.016)
  }
  for(let side of [-1,1])pin(s*.048,mid+.02,stem+.019*side,.0065);
  if(brace){
   const offset=i===14||i===13?.044:.057;
   rod(p,color,[0,Y+.004,Z-offset],[s*(k-.006),Y+.001,Z-.056],.0075)
  }
  let cap=group(p,s*forkTypes[i].span, .066,.066*m.fork.k);cap.rotation.x=Math.atan(m.fork.k);
  if(i>=13&&i<=15){
   if(i!==15){
    cap.position.y+=.012;cap.position.z+=.012*m.fork.k;
    rod(cap,chrome,[0,-.019,0],[0,.002,0],forkTypes[i].tube*.0005)
   }
   crownDetail(cap,i,s,forkTypes[i].tube*.0005)
  }
  else{
  for(let [r,h,c,n] of [[.026,.004,steel,16],[.021,.008,chrome,6],[.013,.011,gs?0x34383c:i===15?0xc22025:ex?0xfb6423:mx?0x2350ac:0x757986,12],[.007,.014,steel,8]])
   rod(cap,c,[0,-.001,0],[0,h,0],r,r,n);
  box(cap,dark,0,.014,0,.01,.001,.002);bake(cap);
  }
  // 握把旋轉軸穿過掌心，跨視角共用同一個握點。
  const grip=group(p,s*x,Y,z);grip.rotation.y=-s*.256;
  const tube=group(grip);d.grips.push({s,tube,anchor:grip});
  axle(tube,0x181a1d,0,0,0,.017,.119);
  for(let n=0;n<15;n++)axle(tube,0x34383a,-.053+n*.0074,0,0,.0178,.0032,12);
  axle(tube,black,-s*.057,0,0,mx||ex?.03:.021,.005);
  axle(tube,black,s*.061,0,0,.02,.006);
  // 右握把外緣的淺色刻線隨油門旋轉，從座艙與車庫都能看見。
  if(s>0)box(tube,0xc1c9c4,.053,.0186,0,.019,.0035,.004);
  axle(tube,gs||adv?steel:0x343638,s*.066,0,0,.016,.007,10);bake(tube);
  let short=mx||ex||i===8,hydraulic=(s>0&&i!==13)||gs||ex;
  // 油壺或離合器線調整螺帽、煞車主缸，右手為前煞車。
  let y=Y,z0=Z-.052;
  const pivot=[s*(k+.013),y+.001,z0-.047];
  rod(p,0x33383b,[s*k,y,z0],pivot,.015,.012,10);
  rod(p,steel,[pivot[0],y-.019,pivot[2]],[pivot[0],y+.006,pivot[2]],.007);
  pin(pivot[0],y+.006,pivot[2]);
  if(hydraulic){
   const r=gs?.035:.028;
   box(p,0x262b30,s*k,y+.017,z0-.012,2*r,.039,.042);
   box(p,0x44494c,s*k,y+.039,z0-.012,2*r+.003,.006,.046);
   for(let a of [-1,1])pin(s*(k+a*(r-.006)),y+.042,z0-.012,.003);
   for(let j=0;j<3;j++)box(p,0x767a79,s*k,y+.0426,z0-.016+j*.004,r*.79,.001,.0015);
   rod(p,chrome,[s*(k-.024),y+.013,z0-.02],[s*(k-.038),y+.013,z0-.02],.009)
  }else{
   axle(p,steel,s*(k-.02),y,z0-.022,.011,.032,10);axle(p,0x303438,s*(k-.026),y,z0-.022,.015,.007,12)
  }
  let lever=group(p,...pivot),L=short?.159:.184,alloy=gs||adv?0x41474a:chrome;
  bendPipe(lever,alloy,[[0,0,0],[s*.022,-.009,-.018],[s*.055,-.015,-.017],[s*L*.79,-.016,-.002],[s*L,-.013,.003]],.0076,13);
  blob(lever,alloy,s*L,-.013,.004,.012,.012,.012);
  rod(lever,alloy,[0,0,0],[s*.032,-.01,-.018],.012,.009,10);
  if(gs||adv||ex)rod(lever,steel,[s*.032,0,-.018],[s*.032,.007,-.018],.009,.009,8);
  bake(lever);d.levers.push({lever,s,L});yield;
  // 開關總成：熄火開關、方向開關、地圖按鍵、GS 多功能滾輪
  const unit=group(p,s*(X-.145),Y,Z-.039);unit.rotation.y=-s*.253;unit.rotation.x=-.59;
  box(unit,0x202328,0,0,0,short?.029:.049,.056,.054);
  if(s>0&&startKeys[bikes[i].code]){
   installStartSwitch(d,unit,grip,bikes[i].code)
  }else if(s<0&&ex){
   axle(unit,0x92989a,0,.019,.031,.009,.022,10);
   box(unit,0x20252a,.015,.012,.026,.015,.029,.013)
  }else if(i>=15){
   box(unit,0xa6101a,0,.013,.031,.023,.023,.009);
   box(unit,0x33865a,0,-.013,.031,.023,.021,.009);
   label(unit,'×','#fff',0,.013,.036,.011,.013,0);
   label(unit,'●','#fff',0,-.013,.036,.008,.009,0)
  }else if(i===14||i===13){
   if(s>0){
    box(unit,0xc92016,0,.017,.03,.027,.015,.01,-.3);
    label(unit,i===13?'RUN':'STOP','#fff',0,.015,.036,.019,.007,0);
    box(unit,0x323438,0,-.009,.033,.023,.02,.01);
    label(unit,i===14?'◯':'OFF','#fff',0,-.008,.039,.014,.008,0)
   }else{
    box(unit,0x33383b,-.004,.012,.03,.017,.021,.012);
    for(let k=-1;k<=1;k++)box(unit,0x505457,-.005,.011+.004*k,.037,.013,.001,.002);
    box(unit,i===14?0x336790:0x292a2b,-.004,.024,.028,.022,.005,.01);
    label(unit,'HI','#eee',.014,.015,.032,.009,.008,0)
   }
  }else if(short){
   box(unit,s>0?i===11||i===8?0x303337:0xe13325:i===1?0x245bdc:0xb5302b,0,.011,.03,.021,.02,.011);
   if(i===1&&s<0)for(let t of [-1,1])box(unit,t>0?0x85ceff:0xcbd4ef,.006*t,-.005,.031,.007,.008,.004)
  }else if(s>0){
   box(unit,0xe3341d,0,.011,.031,.031,.023,.014,-.21);
   box(unit,0xe1dfd6,0,.013,.04,.009,.002,.001);
   box(unit,gs?0x953424:0x53575a,0,-.015,.029,.024,.014,.009);
   if(i===10||i===6)box(unit,0x999b9d,0,-.006,.038,.031,.006,.004)
  }else if(gs||adv){
   if(gs){
    axle(unit,dark,-.032,0,0,.034,.018);
    for(let k=0;k<18;k++)axle(unit,0x5e6267,-.033,.033*cos(k*TAU/18),.033*sin(k*TAU/18),.002,.017,6)
   }
   for(let [u,v] of [[0,.021],[-.012,.01],[.012,.01]]){
    box(unit,0x42494f,u,v,.031,.014,.011,.012);
    if(gs&&u<0)label(unit,'MENU','#f2f4e9',u,v,.0375,.012,.004,0);
    else box(unit,0xc9ceca,u,v,.038,.005,.002,.002)
   }
  }else{
   if(i===4){
    box(unit,0x14181a,-.007,.016,.033,.017,.019,.01);
    for(let n of [-1,0,1])box(unit,0x6a6e72,-.007+n*.004,.011,.039,.002,.002,.002)
   }else box(unit,0x43494e,i===9?-.006:0,.017,.033,.026,.012,.009)
  }
  if(s<0){
   leftSwitches(d,unit,grip,signalSpecs[bikes[i].code]);
   if(i===17){
    const remote=group(p,-X+.164,Y+.009,Z+.023);
    box(remote,0x141a21,0,0,0,.036,.071,.041);
    for(let j=-1;j<=1;j++)rod(remote,0x214672,[0,j*.021,.02],[0,j*.021,.026],.008,.008,12);
    bake(remote)
   }
  }
  bake(unit);
  if(code==="XLR")xrShield(p,s,X-.092,Y,Z-.035);
  else if(tint)handGuard(p,s,i,X-.092,Y,Z-.035,tint);
  if(!short&&i<13){
   const u=group(p,s*(X-.145),Y+.018,Z-.017);u.rotation.order='YXZ';u.rotation.y=-s*.253;u.rotation.x=-.59;
   if(s<0&&!(gs||adv))for(let a of [-1,1])box(u,0xf0edde,.004*a,.014,.013,.007,.002,.001,0,0,-a*.48);
   if(s>0)box(u,white,0,.009,.014,.003,.008,.002);
   bake(u)
  }
  if(code==="XLR")mirrorShell(p,d,s,"round",k+.022,Y,Z-.057,290);
  else if(style)mirrorShell(p,d,s,style,k+.022,Y,Z-.057,mh);
  yield;
  bendPipe(p,0x14171a,[[s*(j-.005),Y,Z-.066],[s*.145,Y-.013,Z-.107],[s*.102,mid-.016,.014],[s*.08,-.037,-.029]],.005,12)
 }
 if(i===13||i===14||i===15){
  trailControls(p,i,X,Y,Z,mid,stem);bake(p);return
 }
 // 前煞車管依車型繞過表頭。MX 與越野跑車保留獨立把墊。
 if(!adv&&!gs&&!mx&&!ex&&i!==7&&i!==9&&i!==10){
  let high=rec[8]/1000+(i===3?.121:.102);
  bendPipe(p,0x191a1d,[[X-.238,Y+.011,Z-.072],[.126,Y+.052,-.052],[.067,high-.012,-.084],[-.038,high,-.084],[-.115,Y+.062,-.073],[-.127,.01,-.062],[-.086,-.18,-.092]],.005,25);
 }else bendPipe(p,black,[[X-.236,Y+.016,Z-.071],[.14,Y+.005,.035],[.123,.042,.044],[.041,.018,.004],[-.045,-.067,-.04]],.005,12);
 if(mx||ex){
  const pad=group(p,0,mid+.022,stem+.023);pad.rotation.x=-1.017;
  const pw=i===17?.112:ex?.169:i===11?.131:.143;
  blockProfile(pad,chamfer(pw,.075,.013),-.035,.047,0x1b1d20,.004);
  blockProfile(pad,chamfer(pw-.012,.061,.009),.013,.004,i===15?0xcd0d25:ex?0x242426:0x243478,.002);
  label(pad,i>=15?bikes[i].make.toUpperCase():ex?'KTM':'YAMAHA',i===16||i===18?'#e5f92a':i===15?'#fff':ex?'#ff6819':'#fff',0,0,.021,pw*.74,ex?.032:.022,0);
  for(let s of [-1,1])box(pad,i>=15?bikes[i].paint[0]:ex?0xe25311:0x7bbcff,s*(pw*.416),0,.021,.002,.044,.002);
  bake(pad)
 }else{
  const pKey=group(p,i===7?0:i===6||i===0?.051:-.026,.07,.018);pKey.rotation.x=-.51;
  for(let j=0;j<3;j++)rod(pKey,[0x242930,steel,dark][j],[0,0,.006*j],[0,0,.006*j+.008],[.021,.016,.013][j]);
  box(pKey,chrome,0,0,.022,.021,.008,.013);
  box(pKey,black,0,0,.031,.026,.012,.013);bake(pKey)
 }
 bake(p)
}



// 沿縱軸放置不等寬的橢圓截面，產生連續的油箱、座墊、尾殼與面罩
function shellBody(p,c,stations,n=10){
 let pos=[],idx=[];
 for(let j=0;j<stations.length;j++){
  let [z,y,w,h,center=0]=stations[j];
  for(let i=0;i<n;i++){
   let a=TAU*i/n;
   pos.push(center+w*cos(a),y+h*sin(a),z);
   if(j){let x=(j-1)*n+i,u=(j-1)*n+(i+1)%n;idx.push(x,u,x+n,u,u+n,x+n)}
  }
 }
 let end=pos.length/3-n;
 for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
 return mesh(p,geo,c)
}
function bendPipe(p,c,nodes,r,steps=16){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(nodes.map(q=>V(...q))),steps,r,8,false),c)}
function lamp(p,x,y,z,r,len,color){
 let o=rod(p,color,[x,y,z],[x,y,z-len],r,r,16);return o
}
