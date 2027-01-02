// 試穿使用固定中性光。等高線只在進入與改變尺寸時繪一次，保留人偶周圍的明亮留白。
function fittingBackdrop(g,w,h){
 const tone=g.createLinearGradient(0,0,0,h);
 tone.addColorStop(0,'#b1c9c7');tone.addColorStop(.49,'#dbe2d9');
 tone.addColorStop(.74,'#c2d0ca');tone.addColorStop(1,'#849b97');
 g.fillStyle=tone;g.fillRect(0,0,innerWidth,innerHeight);
 g.save();
 g.scale(w,h);
 const light=g.createRadialGradient(.5,.43,.08,.5,.43,.6);
 light.addColorStop(0,'#fffdf0ba');light.addColorStop(.64,'#f9ffef26');light.addColorStop(1,'#294d4d19');
 g.fillStyle=light;g.fillRect(0,0,1,1);
 g.restore();
 // 兩側沿用地圖的地形語彙，不在騎士和裝備的輪廓上畫線。
 g.save();
 g.lineWidth=.9;
 for(const side of [0,1]){
  g.save();
  if(side){g.translate(w,0);g.scale(-1,1)}
  for(let n=0;n<19;n++){
   const x=(n-6)*w*.019,y=side?h*.12:h*.39;
   g.beginPath();g.moveTo(x+w*.045,-h*.2);
   g.bezierCurveTo(x+w*.22,y-h*.21,x-w*.066,y-h*.14,x+w*.061,y);
   g.bezierCurveTo(x+w*.13,y+h*.085,x-w*.108,y+h*.102,x-w*.046,y+h*.212);
   g.bezierCurveTo(x+w*.012,y+h*.305,x-w*.23,y+h*.304,x-w*.28,y+h*.38);
   g.strokeStyle=n%5===0?'#204e4a1a':'#204e4a0e';g.stroke()
  }
  g.restore()
 }
 g.restore()
}
// Frame the workshop around the same wheel contact area as the 3D preview.
function workshopBackdrop(g,w){
 const unit=min(w/1000,bikePreviewHeight/410),cx=previewX,cy=previewY;
 const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
 const fade=(y,h,...colors)=>{
  const f=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f
 };
 const line=(x,y,u,v,c,t=2)=>{
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=t;g.stroke()
 };
 box(0,0,innerWidth,innerHeight,'#233133');
 if(!(unit>0))return;
 g.save();g.translate(cx,cy);g.scale(unit,unit);
 const left=-cx/unit,right=(innerWidth-cx)/unit,span=right-left;
 box(left,-cy/unit,span,cy/unit+30,fade(-240,260,'#a1b5ac','#607673','#384e50'));
 for(let x=-2100;x<right;x+=105){
  box(x,-360,3,390,'#182d3044');box(x+3,-360,2,390,'#c9ded22b')
 }
 box(left,-24,span,50,'#203739');box(left,-30,span,6,'#df6739');
 box(left,26,span,innerHeight/unit,fade(26,310,'#526363','#8a9289','#3d4a4a','#172a2c'));
 for(let i=-12;i<=12;i++)line(i*100,26,i*890,820,'#2536384d');
 for(const y of [44,78,147,280,540])line(left,y,right,y,'#26363466');
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);
  line(174,42,690,540,'#ffb957a6',5);
  line(180,42,696,540,'#fff3c533',2);
  box(232,-310,16,340,'#233639');box(233,-310,3,340,'#78908a');
  box(260,-151,198,109,'#172a2e');
  for(let x=265;x<456;x+=9)for(let y=-145;y<-42;y+=9)box(x,y,2,2,'#66817b');
  for(let j=0;j<7;j++){
   const x=274+j*17,y=-131,h=26+j*4;
   line(x,y,x,y+h,'#b2c0b8',5);
   line(x-4,y-5,x,y+1,'#d7dbcb',4);line(x+4,y-5,x,y+1,'#d7dbcb',4);
   box(x-4,y+h,8,6,'#879995')
  }
  box(250,-43,215,8,'#b79463');box(254,-35,207,67,'#112527');
  for(let j=0;j<4;j++){
   box(260,-33+j*15,107,13,'#ae4331');box(272,-32+j*15,82,2,'#e5ad86')
  }
  for(let j=0;j<3;j++){
   box(403+j*16,-66,12,23,['#e17938','#739d9f','#d4ccac'][j]);
   box(405+j*16,-71,8,5,'#293434')
  }
  for(let j=0;j<3;j++){
   const y=17-j*25;
   box(389,y,88,23,'#122023');
   for(let k=390;k<473;k+=9)line(k,y,k+5,y+10,'#354443',4);
   box(390,y,84,2,'#52615c')
  }
  g.restore()
 }
 box(-201,-194,402,78,'#243c3e');
 for(let i=0;i<8;i++)box(-196+i*49.5,-189,45,68,fade(-189,68,'#b9cec7','#f7eac7'));
 box(-201,-157,402,4,'#415553');
 box(-218,-214,436,11,'#1a3033');box(-208,-204,416,5,'#fffde0');
 const pool=g.createRadialGradient(0,36,15,0,36,440);
 pool.addColorStop(0,'#fff1c758');pool.addColorStop(1,'#fff1c700');
 box(-440,-205,880,550,pool);
 g.restore()
}
function backdrop(w,h){
 let can=$('back'),r=min(devicePixelRatio,2);can.width=innerWidth*r;can.height=innerHeight*r;
 let g=can.getContext('2d');g.scale(r,r);
 can.classList.toggle('fitting',wardrobe.active);
 if(wardrobe.active){fittingBackdrop(g,w,h);return}
 if(!$('journeyTitle').open&&!washBay.active){workshopBackdrop(g,w);return}
 let old=seed;seed=9224;
 let W=innerWidth,H=h,Y=H*.695;
 function poly(c,...a){g.fillStyle=c;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()}
 function line(c,k,...a){g.strokeStyle=c;g.lineWidth=k;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
 function grad(y,b,...colors){let t=g.createLinearGradient(0,y,0,b);colors.forEach((s,i)=>t.addColorStop(i/(colors.length-1),s));return t}
 // Keep the horizon and wheel contact level stable when switching venues.
 if($('journeyTitle').open&&(plan.venue||plan.lesson)){
  const coast=plan.coastal,sky=coast?['#356789','#ffb387','#ffda95']:['#63a7c5','#b4dce1','#fff5c9'];
  const horizon=H*.433,sx=W*(W>H?.846:.79),sy=H*.365;
  g.fillStyle=grad(0,horizon,...sky);g.fillRect(0,0,W,innerHeight);
  for(let i=0;i<34;i++){
   const x=rand()*W,y=range(.1,.38)*H,k=range(.03,.18)*W;
   poly('#fff6dc52',x-k,y,x,y-H*.013,x+k,y-3,x+k*.6,y+2)
  }
  if(coast){
   const halo=g.createRadialGradient(sx,sy,0,sx,sy,H*.22);
   halo.addColorStop(0,'#fff7ad');halo.addColorStop(1,'#ff984300');
   g.fillStyle=halo;g.fillRect(0,0,W,horizon);
   g.fillStyle='#fffbd7';g.beginPath();g.arc(sx,sy,H*.054,0,TAU);g.fill();
   g.fillStyle=grad(horizon,Y,'#659196','#206477','#173d50');g.fillRect(0,horizon,W,Y-horizon);
   for(let i=0;i<440;i++){
    const t=rand(),x=rand()*W,y=horizon+t*(Y-horizon),k=range(2,15)*(1+t);
    line(abs(x-sx)<H*(.03+.18*t)*rand()?'#ffda95db':'#fffce738',1+t,x,y,x+k,y)
   }
   for(let i=0;i<5;i++){
    const x=W*range(.56,.71),y=H*range(.24,.36),k=H*range(.008,.02);
    line('#534b50',1.4,x-k,y,x,y+k*.32,x+k,y-k*.15)
   }
   // Layered ochre bluffs and the surf below the riding area.
   for(const [u,v,c] of [[.59,.39,'#82635d'],[.47,.42,'#a15e3e'],[.34,.45,'#673f32']]){
    const x=W*u,y=H*v;
    poly(c,0,y-40,x*.58,y-12,x*.89,y+4,x,y+H*.11,0,y+H*.18);
    poly('#e59958',x*.58,y-12,x*.89,y+4,x*.82,y+H*.12);
    poly('#645f3e',0,y-40,x*.58,y-18,x*.9,y+4,x*.66,y,0,y-8);
    line('#ffeacc',2,0,y+H*.18,x,y+H*.11,x+W*.03,y+H*.115)
   }
  }else if(plan.venue){
   ridge(.365*H,.066*H,'#819d9a','#789592',9,6,2.3);
   ridge(.43*H,.062*H,'#456a59','#395646',10,14,3);
   ridge(.49*H,.043*H,'#304b38','#253e30',8,15,1);
   // Rows of tea, pylons and the paired obstacle lanes.
   const x=W*.81,y=H*.495,k=H*.235;
   for(const side of [-1,1]){
    line('#515d58',2,x+side*k*.176,y,x+side*k*.036,y-k);
    for(let i=0;i<5;i++)line('#58615b',1.3,x+side*k*(.176-.028*i),y-k*i/5,x-side*k*(.148-.028*i),y-k*(i+1)/5);
   }
   for(let i=0;i<3;i++){
    const a=y-k*(.65+.16*i);
    line('#4c5654',3,x-k*.24,a,x+k*.24,a);
    line('#485550',1,x+k*.24,a,x+W*.12,a+H*.04,W,a+H*.05)
   }
   g.fillStyle='#9f6138';g.fillRect(0,H*.54,W,.17*H);
   for(let j=0;j<9;j++){
    const v=H*(.48+.012*j);
    for(let i=0;i<70;i++){
     const a=W*i/69,b=v+H*.035*sin(4*a/W+j*.13);
     poly('#324829',a-W*.021,b+H*.01,a-W*.011,b-H*.009,a+W*.014,b-H*.01,a+W*.021,b+H*.009);
     poly(pick(['#728130','#7e963e','#98a94a']),a-W*.02,b,a-W*.008,b-H*.012,a+W*.011,b-H*.01,a+W*.02,b)
    }
   }
   for(const u of [.10,.75,.88]){
    const x=W*u,y=H*.615;
    line('#634631',3,x,y,x,y-H*.072);
    poly('#faad3d',x-16,y-H*.068,x+9,y-H*.068,x+18,y-H*.056,x+9,y-H*.044,x-16,y-H*.044)
   }
  }else{
   ridge(.42*H,.062*H,'#79988a','#638579',10,5,2);
   ridge(.51*H,.06*H,'#426759','#38574b',12,7,4);
   g.fillStyle='#ab7953';g.fillRect(0,H*.555,W,H*.16);
   for(let i=0;i<22;i++){
    const x=i*W/21,y=H*.55;
    line('#464d49',2,x,y,x,y-H*.094);
    if(i)line('#e5e4cc',2,x-W/21,y-H*.07,x,y-H*.07)
   }
   for(const x of [W*.13,W*.86]){
    const y=H*.58,k=H*.27;
    line('#2a4145',3,x,y,x,y-k);
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
     const a=x+i*k*.044,b=y-k+j*k*.044;
     g.fillStyle=(i+j)%2?'#f6f1db':'#26363b';g.fillRect(a,b,k*.045,k*.045)
    }
   }
   for(let i=0;i<12;i++){
    const x=W*i/11,y=H*.624,k=H*.026;
    poly('#f0782e',x-k,y,x,y-2.7*k,x+k,y);
    line('#fff6d5',k*.5,x-k*.57,y-k,x+k*.57,y-k)
   }
  }
  g.fillStyle=grad(Y-H*.07,H,coast?'#edaf69':'#c08d67',coast?'#884126':'#624530');
  g.fillRect(0,Y-H*.07,W,innerHeight);
  for(let i=0;i<720;i++){
   const x=rand()*W,y=range(.63,1)*H,k=range(2,55);
   poly(pick(['#68302440','#ffe4ac42','#78463431']),x,y,x+k,y-3,x-k*.7,y+range(2,8))
  }
  if(coast){
   const tall=innerHeight>W,herd=coastMap.cattle();
   // Reserve the gap between the title actions and the rear wheel.
   const edge=tall?0:gameRect($('journeyGo')).right;
   const adult=tall?W*.104:max(W*.461,edge+.047*W);
   const hill=x=>H*(.57-.089*cos(x/W*TAU)+.015*sin(x/W*TAU*3)
    -(tall?.046:.207)*exp(-(((x-adult)/(W*(tall?.16:.112)))**2)));
   for(let x=0;x<W;){
    const u=x+range(9,28),y=hill(x),v=hill(u);
    poly('#838342',x-1,y,u+1,v,u+1,H*.69,x-1,H*.69);
    poly(pick(['#9f9b51','#a89f50','#7e8542']),x,y,u,v,x+6,H*.679);
    x=u
   }
   for(let i=0;i<680;i++){
    const x=rand()*W,y=range(hill(x),H*.686),k=range(.004,.026)*H;
    poly(pick(['#c2ae59','#566332','#86913e']),x-1,y,x+k*.58,y-k,x+2,y)
   }
   function grazing(i,x,size){
    const w=min(W*size,H*size*1.82),y=hill(W*x)+w*.31+(i===1?H*(tall?.047:.124):0);
    g.drawImage(herd,i*320,0,320,192,W*x-w*.5,y-w*.51,w,w*.6)
   }
   grazing(1,tall?.194:adult/W-.012,tall?.184:.135);
   grazing(0,adult/W,tall?.278:.157);
   grazing(2,tall?.909:.919,tall?.238:.19);
   for(let i=0;i<240;i++){
    const x=rand()*W,y=H*(.677+.023*sin(11*x/W)),k=range(2,9);
    poly(pick(['#737738','#aca44f','#cf9b55']),x-k,H*.675,x+k,y,x+2*k,H*.686)
   }
  }
  for(let i=0;i<210;i++){
   const x=pick([range(0,.18),range(.91,1)])*W,y=range(coast?.76:.635,.93)*H;
   poly(pick(['#796339','#a68a3c','#534a2d']),x-3,y,x+H*.043,y-H*range(.02,.12),x+3,y)
  }
  seed=old;return
 }
 g.fillStyle=grad(0,Y,'#94c7cc','#ffe7bc','#ffe1a5');g.fillRect(0,0,W,innerHeight);
 const sunX=w*.706,sunY=H*.314;
 let glow=g.createRadialGradient(sunX,sunY,1,sunX,sunY,.42*H);glow.addColorStop(0,'#fffaca');glow.addColorStop(1,'#fff1b100');
 g.fillStyle=glow;g.fillRect(0,0,W,H);
 g.fillStyle='#fffbd9';g.beginPath();g.arc(sunX,sunY,.109*H,0,TAU);g.fill();
 for(let i=0;i<30;i++){
  let x=range(0,W),y=range(.12,.43)*H,l=range(30,180);
  poly('#fff9dd68',x-l,y,x-.14*l,y-3,x+.36*l,y-7,x+l,y-8,x+.77*l,y-3,x+1.32*l,y-1,x+.4*l,y+2)
 }
 for(let i=0;i<6;i++){let x=range(.47,.624)*w,y=range(.12,.207)*H,k=range(4,10);line('#435752',1.3,x-k,y-2,x-k*.4,y-1,x,y+2,x+k*.6,y-3,x+k,y-3)}
 function ridge(y,amp,base,shade,freq,trees,phase){
  let points=[],last;
  for(let x=-80;x<=W+90;x+=range(21,63)){
   let u=x/W*freq+phase,v=y+amp*(.58*sin(u)+.34*sin(u*2.4)+range(-.25,.25));
   if(last){
    let [a,b]=last;
    poly(base,a-1,b,x+1,v,x+1,Y+60,a-1,Y+60);
    poly(shade,a,b,x,v,x+range(-110,85),v+range(33,149));
    if(trees)for(let j=0;j<12;j++){
     let t=rand(),X=mix(a,x,t),B=mix(b,v,t),k=range(.3,1.25)*trees;
     poly(base,X-k,B+4,X-k*.7,B-k*.82,X+.3*k,B-k,X+k,B,X+k*.5,B+4)
    }
   }
   last=[x,v];points.push(x,v)
  }
 }
 ridge(.406*H,.093*H,'#b2bba6','#9aaf9e',12,0,3);
 ridge(.48*H,.086*H,'#829e90','#738f86',13,3,4.5);
 g.fillStyle=grad(.34*H,Y,'#ffe1ad00','#ffdfb7cc');g.fillRect(0,.34*H,W,.355*H);
 ridge(.56*H,.103*H,'#56776d','#47695f',9,7,4.8);
 // 草地紅白輸電塔
 function tower(x,b,h){
  let wire='#594d43a6',a=h*.102;
  for(let level of [.7,.85,.99]){
   let y=b-level*h;
   for(let s of [-1,1]){
    let sx=x+s*a*1.59;
    g.strokeStyle=wire;g.lineWidth=.93;g.beginPath();g.moveTo(sx,y+6);
    g.quadraticCurveTo(x+W*.29,y+h*.36,W+100,y-h*.42);g.stroke();
    line('#94594b',2,x,y-.043*h,sx,y,x,y);line(wire,2,sx,y,sx,y+7)
   }
  }
  for(let j=0;j<10;j++){
   let t=j/10,n=t+.1,k=b-t*h,b1=b-n*h,p=a*(.27+.8*(1-t)**2),q=a*(.27+.8*(1-n)**2),c=(j===4||j===5||j===8)?'#ebd6ad':'#9b4c37';
   for(let s of [-1,1]){line(c,2.3,x+s*p,k,x+s*q,b1);line(c,1.35,x+s*p,k,x-s*q,b1,x+s*q,b1)}
  }
 }
 tower(w*.91,Y,.452*H);
 ridge(.657*H,.092*H,'#355849','#284b43',12,15,5);
 function tree(x,y,h,c1,c2){
  let k=h*.065;
  poly('#373e32',x-k,y,x+k*.66,y,x-k*.15,y-h*.65,x-k*.95,y-h*.78);
  for(let i=0;i<10;i++){
   let dx=range(-.35,.35)*h,dy=range(.58,1)*h,bx=x+dx,by=y-dy,t=range(.1,.24)*h;
   poly('#384538',x,y-h*.25,x-k*.48,y-h*.46,bx,by);
   poly(pick([c1,c2]),bx-t,by,bx-t*.64,by-t*.66,bx,by-t*.81,bx+t,by-t*.37,bx+t*.92,by+t*.24,bx,by+t*.44);
   poly(c2,bx-t,by,bx-t*.64,by-t*.66,bx+.4*t,by-.45*t,bx+t*.92,by+t*.24,bx,by+t*.44)
  }
 }
 tree(-.038*w,Y,.317*H,'#354f38','#213e34');
 tree(.035*w,Y,.283*H,'#527042','#334c33');tree(w*1.03,Y,.37*H,'#527042','#244635');
 for(let j=0;j<440;j++){
  let x=rand()*W,y=Y+range(0,13),k=range(4,36);
  poly(pick(['#797e36','#a1a547','#5a702e','#354d2e']),x-6,y,x+range(-27,27),y-k,x+5,y)
 }
 g.fillStyle=grad(Y,H,'#cc965f','#e8b577','#a7734b');g.fillRect(0,Y,W,innerHeight-Y);
 for(let j=0;j<450;j++){
  let x=rand()*W,y=range(Y,H),k=range(9,180),a=range(3,30);
  poly(pick(['#a6572a22','#fff0b925','#67271813']),x,y,x+k,y-a*.34,x-k*.38,y+a*.4)
 }
 for(let j=0;j<2000;j++){
  let x=rand()*W,y=range(Y,H),k=range(1,6);poly(pick(['#54291759','#ffe5a99a']),x,y,x+k,y-1,x+2*k,y+range(0,3))
 }
 for(let i=0;i<130;i++){
  let side=rand()<.45?-1:1,x=side<0?range(-.05,.128)*w:range(.882,1.14)*w,y=range(Y,H),k=range(3,24);
  if((side<0?x:w-x)/w<((y-Y)/H)*.38){
   poly('#47342855',x-k*2,y,x+k*.6,y-k*.4,x+k,y,x-k,y+3);
   poly('#66513f',x-k,y,x-k*.3,y-k*.45,x+k*.7,y-k*.33,x+k,y,x,y+.15*k);
   poly('#a4835b',x-k,y,x-k*.3,y-k*.45,x+k*.7,y-k*.33,x,y-.13*k);
   for(let j=0;j<5;j++)poly(pick(['#4a572c','#37472b','#717535']),x-2,y,x+range(-24,24),y-range(4,44),x+5,y)
  }
 }
 // 角落葉片與透光邊緣
 for(let k=0;k<3;k++){
  let a=W-range(-10,41),y=range(-61,-28);
  for(let j=0;j<13;j++){let x=a-range(0,130),b=y+range(3,75);poly('#1a372cc0',a,y,x,b,x+16,b-18)}
 }
 seed=old
}
let gShadow=group(garage);
shadow(gShadow,-.09,.07,1.08,2.8,.66);shadow(gShadow,-.35,.12,.95,2.5,.33);
let contact=[-1,1].map(s=>shadow(gShadow,0,.73*s,.34,.68,.98));
// 車底使用較短的本影，兩輪保留寬的半影。側柱收起時不在空地留下黑點。
const crankShadow=shadow(gShadow,0,-.03,.63,1.32,.53);
const footShadow=shadow(gShadow,0,0,.16,.19,.8),footPoint=V();
function groundContact(m){
 const stand=m.pedals.stand;
 for(let j=0;j<2;j++){
  const wheel=j?m.back:m.front,patch=contact[j];
  patch.position.z=wheel.position.z;
  patch.scale.set(j?.88:.69,.74,1)
 }
 crankShadow.material.opacity=.54-.38*clamp(washBay.lift*3);
 footShadow.visible=false;
 if(!stand.node.visible)return;
 if(stand.mx){
  footShadow.visible=true;footShadow.material.opacity=.72;
  footShadow.position.set(-.322,.003,m.back.position.z);
  footShadow.scale.set(.68,2.6,1);
  return
 }
 if(stand.body.rotation.x<-.85)return;
 stand.body.localToWorld(footPoint.copy(stand.tip));gShadow.worldToLocal(footPoint);
 if(footPoint.y<.065){
  footShadow.scale.set(1,1,1);
  footShadow.visible=true;footShadow.position.set(footPoint.x,.003,footPoint.z);
  footShadow.material.opacity=.8*(1-smooth(.012,.065,footPoint.y))
 }
}
// Preview images are captured from the original garage camera.
function thumbnails(){
 const list=$('list');
 list.style.setProperty('--bike-count',bikes.length);
 bikes.forEach((spec,i)=>{
  const el=document.createElement('button');el.className='choice';
  el.innerHTML='<img draggable="false" alt="" decoding="async" src="previews/'+i+'.webp"><small>'+spec.make.toUpperCase()+'</small><b>'+(i===12?'390 ADV':i===18?'300 SE':spec.name)+'</b>';
  if(i>=16)el.title=spec.make+' '+spec.edition;
  if(i===12)el.title='KTM 390 Adventure SW · 2024';
  el.onclick=()=>choose(i);
  list.append(el)
 });
}
const flatPaint=new WeakMap(),whiteVertices=new WeakSet();
// GS 等車款有不能併入車架的活動零件。給原本純色的網格白色頂點，
// 材質的原色與高光不變，又能共用已編譯的車架著色器。
function shareBikeShader(o){
 const mat=o.material;
 if(!o.isMesh||o.isInstancedMesh||!mat.isMeshPhongMaterial||!mat.flatShading||
    mat.vertexColors||mat.transparent||mat.map)return;
 const g=o.geometry;
 if(g.attributes.color&&!whiteVertices.has(g))return;
 if(!g.attributes.color){
  const white=new Uint8Array(g.attributes.position.count*3).fill(255);
  g.setAttribute('color',new T.BufferAttribute(white,3,true));whiteVertices.add(g)
 }
 if(!flatPaint.has(mat)){
  const paint=mat.clone();paint.vertexColors=true;flatPaint.set(mat,paint)
 }
 o.material=flatPaint.get(mat)
}
function* buildGarageBike(i){
 const m=yield* assembleBike(i);
 m.root.updateMatrixWorld(true);
 m.root.traverse(o=>bakeFinish(o,m.frame));
 m.root.traverse(packGaragePart);
 if(i!==0)m.root.traverse(shareBikeShader);
 yield;
 m.roomBike=captureMotorcycle(m);
 makeRider(m,i);yield;
 paintMud(m,i);
 showroom.prepare(m,i);
 m.rider.torso.visible=m.rider.limbs.visible=false;
 return models[i]=m
}
// 首次選車才組裝完整模型，縮圖由預先渲染的 WebP 提供。
function garageBike(i){
 return models[i]||finishAssembly(buildGarageBike(i))
}
// 手機進入地圖前歸還未選車款的 GPU 資源。保留已組裝的車模，回車庫後由 Three.js 按需上傳。
function releaseGarageBuffers(){
 showroom.release();
 const keep=new Set(),release=new Set();
 for(const m of models){
  if(!m)continue;
  const target=m===models[selected]?keep:release;
  m.root.traverse(o=>{
   if(o.geometry)target.add(o.geometry);
   if(o.material?.map?.isCanvasTexture)target.add(o.material.map);
   if(o.isInstancedMesh)target.add(o)
  })
 }
 for(const item of release)if(!keep.has(item))item.dispose()
}
// 直接進車庫後，將其他車款的試聽運算分散到空閒時間，出發後不再占用騎乘幀。
function warmGarageSounds(i=0){
 if(i>=bikes.length)return;
 const prepare=()=>{
  if(mode!=='garage'||document.hidden)return;
  if(!models[i])return warmGarageSounds(i+1);
  buildDemo(bikes[i]);prepareSignalSounds(models[i].instruments.turn);
  warmGarageSounds(i+1)
 };
 if(window.requestIdleCallback)requestIdleCallback(prepare);
 else setTimeout(prepare,55)
}
async function preloadGarage(){
 // Only prebuild vehicles that are visible at the forest entrance. Compiling the
 // whole fleet before uploading terrain can exhaust mobile WebGL memory.
 const queue=[...new Set([selected,0,1,2,16])],total=queue.length,first=models[selected].root;
 const scissor=renderer.getScissor(new T.Vector4()),clipping=renderer.getScissorTest();
 // 讓瀏覽器在分段之間處理輸入與繪圖。不要讓每一台車和每一批縮圖
 // 都再等待一個完整的垂直同步週期，尤其是在手機的低更新率模式。
 function yieldBuild(){
  return window.scheduler?.yield?window.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0))
 }
 // 讓開關、起動、門片與預設車的方向燈音效跟車模一起準備，不阻塞車庫開放。
 garageCues.prepare();
 prepareSignalSounds(models[selected].instruments.turn);
 // 使用與正式車庫相同的相機、光源與著色器。保持預設車款不變。
 let done=1;
 await paintLoading(round(47*done/total));
 // 首幀直接 render 會讓驅動同步等待所有車漆程式。先提交，再用等待時間組裝其他車。
 showroom.render(models[selected],true);
 await yieldBuild();
 for(const i of queue){
  if(i===selected)continue;
  if(models[i]){done++;continue}
  const build=buildGarageBike(i);
  let slice=performance.now();
  while(!build.next().done){
   if(performance.now()-slice<12)continue;
   await yieldBuild();
   slice=performance.now()
  }
  resetHardware(models[i]);benchMeter(models[i],bikes[i].idle);
  setLoading(round(47*++done/total));
  await yieldBuild()
 }
 await waitForRideShaders();
 displayGarage(0);
 await yieldBuild();
 for(const [slot,i] of queue.entries()){
  if(handheld||titleScreen.departing)break;
  if(i===selected)continue;
  const m=models[i];
  // 預先上傳幾何與貼圖。限制光柵化區域，避免把每台車都畫滿整個螢幕。
  first.visible=false;
  garage.add(m.root);
  try{
   renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);
   showroom.render(m)
  }finally{
   renderer.setScissor(scissor);renderer.setScissorTest(clipping);
   m.root.removeFromParent();first.visible=true
  }
  setLoading(47+round(21*(slot+1)/total));
  await yieldBuild()
 }
 rigidBuffers.clear();
 // 所有準備工作共用進站進度。每幀限制 CPU 建模時間，不把重活留到點開的那一刻。
 async function prepareModels(sequence,start,end,title){
  await paintLoading(start,title);
  let slice=performance.now(),count=0;
  for(const _ of sequence){
   count++;
   if(titleScreen.departing)break;
   if(performance.now()-slice<12)continue;
   const value=start+floor((end-start)*count/(count+32));
   setLoading(value);await yieldBuild();
   slice=performance.now()
  }
 }
 try{
  await prepareModels(wardrobe.prepare(),69,99,'正在準備裝備…')
 }finally{
  renderer.setScissor(scissor);renderer.setScissorTest(clipping)
 }
 displayGarage(0);
 await paintLoading(100,'準備完成')
}
let cockpitView=false,inspectZoom=1;
const benchView=new T.PerspectiveCamera(40,1,.02,12);
function inspectBars(){
 endWash();
 cockpitView=!cockpitView;lastChoice=-1;spin=0;mouse=null;
 $('cockpit').querySelector('span').textContent=cockpitView?'看全車':'看儀表';
 $('cockpit').setAttribute('aria-pressed',String(cockpitView));
 $('menu').classList.toggle('inSeat',cockpitView);
 $('cockpit').title=(cockpitView?'返回整車預覽':'查看車把與儀表')+'（V）';
}
$('cockpit').onclick=inspectBars;
function benchMeter(m,rpm=b.idle,gear='N',km=0,gas=0,cut=false){
 const d=m.instruments,showing=tour?.type==='lights';
 dialFace(d,{rpm,gear,km,distance:0,seconds:0,night:!!wx.night,light:showing?m.headGlare.visible:beamOn,cut,stand:m.pedals.stand.body?.rotation.x>-.85,signal:m.tail.active||0});
 moveControls(m,showing&&m.tail.level===2?1:0,cut?1:0,gas,1);
}
function showBars(W,H){
 const m=models[selected],rec=barLayout[bikes[selected].modelIndex??selected],c=benchView;
 let scale=inspectZoom*min(previewW*(selected===5||selected===12?.485:.541),previewH*.79);
 const sight=riderSight[bikes[selected].code];
 if(sight)scale*=selected===14?.958:selected===15?1.1:1.005;
 let el=sight?.studio??.813,eye=rec[10]*.001,dist=rec[11]*.001;
 c.position.set(0,m.steer.position.y+eye,m.steer.position.z+dist);
 c.rotation.set(-el,0,0);
 c.fov=360/PI*Math.atan(H/(scale*2));c.aspect=W/H;
 c.setViewOffset(W,H,W*.5-previewX,H*.5-previewY-26,W,H);
 gShadow.visible=false;applyCoat(m,coats[selected]);renderer.render(garage,c);gShadow.visible=true
}
function motorLabel(){
 const type=selected===5?'水平對臥雙缸':selected===2?'二行程單缸':selected===4?'氣冷單缸':b.family;
 $('motorType').textContent=type+'　/　'+b.count+' 速'
}
function revealBike(center){
 const rack=$('list'),card=rack.children[selected];
 if(!card||!rack.clientWidth)return;
 const x=card.offsetLeft-rack.children[0].offsetLeft;
 if(center||x<rack.scrollLeft||x+card.offsetWidth>rack.scrollLeft+rack.clientWidth)
  rack.scrollLeft=x-(rack.clientWidth-card.offsetWidth)/2
}
function choose(i){
 if(mode!=='garage')return;
 garageOrbit.clear();
 showroom.release();steadyAt=performance.now()+440;
 if(startPreview)stopListening();
 stopHornDemo();
 endWash();
 const old=models[selected];if(old){resetHardware(old);old.root.removeFromParent()}
 selected=(i+bikes.length)%bikes.length;b=bikes[selected];labelHorn();const m=garageBike(selected);
 wardrobe.equip(m);
 m.root.visible=true;m.root.position.set(0,0,0);m.root.rotation.set(0,0,0);
 if(mirrorOwner===m.instruments)mirrorOwner=null;setGlass(m.instruments,false);inspectZoom=1;
 resetHardware(m);pose(m,0,0,0,0,0,0,0);benchMeter(m);
 garage.add(m.root);
 for(let [j,btn]of Array.from($('list').children).entries()){btn.classList.toggle('selected',j===selected);btn.setAttribute('aria-pressed',selected===j)}
 $('category').textContent=b.tag;$('counter').innerHTML=pad(selected+1)+' <span style="opacity:.48">/ '+bikes.length+'</span>';
 $('maker').innerHTML=b.make.toUpperCase()+'<span id="paint">'+b.paint.map(c=>'<i style="background:#'+C(c).getHexString()+'"></i>').join('')+'</span>';
 $('model').classList.toggle('long',b.name.length>9);$('model').classList.toggle('adv',selected===12||selected===18);
 motorLabel()
 revealBike(true);
 $('model').textContent=b.name;$('desc').textContent=b.desc;
 $('stats').innerHTML=b.stat.map((v,j)=>'<div class="stat"><span>'+['馬力','扭力','車重','避震','操控'][j]+'</span><div class="bar"><i style="width:'+(j===2?v/2.6:v)+'%"></i></div><b>'+v+(j===2?'<small> kg</small>':'')+'</b></div>').join('');
 azimuth=-2.102;spin=0;focusZoom=1;studioElevation=.179;
 if(tour)startTour(tour.type);
 else if(testTime>=0)startListening(listenFrom);
 // 換車時恢復已獲准但遭中斷的音訊。首次播放受限時由操作事件接手。
 if(garageReady&&audioPending())resumeSound();
 syncGarageIdle()
}
let studioElevation=.179,dragY=0,focusZoom=1,previewW,previewH,previewX,previewY,previewTop,pixel;
let bikePreviewHeight;
let steadyAt=0,lastZoom=1;
// 一次手勢只切換一次尺寸。停止操作後等慣性旋轉結束，留給下一次操作的緩衝期。
function previewDensity(m,W,H){
 if(!handheld||!garageReady||mode!=='garage')return;
 const now=performance.now(),full=!washBay.active&&!cockpitView;
 if(mouse!==null||abs(spin)>.003||lastZoom!==focusZoom||tour)steadyAt=now+360;
 lastZoom=focusZoom;
 const still=full&&now>=steadyAt;
 const ratio=full?(still?(focusZoom>1.18?2:1.85):1.4):1.25;
 const next=min(devicePixelRatio,ratio,sqrt((still?1450000:940000)/(W*H)));
 if(pixel!==next){
  pixel=next;renderer.setDrawingBufferSize(W,H,pixel)
 }
 if(still&&focusZoom>1.18)showroom.sharpen(m)
}
function resize(){
 if(washBay.active)lastChoice=-1;
 let W=innerWidth,H=innerHeight;
 let drag=gameRect($(wardrobe.active?'kitStage':'drag'));
 if(mode==='garage'){
  previewW=drag.width;previewH=drag.height;previewTop=drag.top;
  // 寬螢幕的左側有路線縮圖，讓後輪與卡片邊緣留出空間。
  previewX=wardrobe.active?drag.left+previewW*.5:previewW*.504+(W>=1153&&H>600?min(W*.028,46):0);
  // 窄螢幕的視角列位於靴子下方，留出一小段可觸控間距。
  previewY=wardrobe.active?previewTop+previewH*(previewH<345?.465:.49):previewH*.523;
  bikePreviewHeight=previewH;
  if(touchRide&&!wardrobe.active&&!washBay.active&&H<=540){
   revealBike(false);
   // Fit the initial full-bike view above the actual rows, including a wrapped toolbar.
   const bar=gameRect($('garageBar'));
   if(bar.width&&bar.top>0){
    previewX=bar.left+bar.width*.5;
    previewY=bar.top*.61;
    bikePreviewHeight=min(previewH,bar.top*1.19)
   }
  }
  if(touchRide&&H>W&&!wardrobe.active&&!washBay.active){
   const top=gameRect($('tools')).bottom,bottom=gameRect($('garageBar')).top;
   if(bottom>top){previewY=(top+bottom)/2;bikePreviewHeight=(bottom-top)*1.23}
  }
  if(washBay.guided){previewX=drag.left+previewW*.5;previewY=drag.top+previewH*.5}
  if($('journeyTitle').open){
   const tall=H>W;
   previewW=W*(tall?1:.59);previewH=H;bikePreviewHeight=H*(tall?.51:.92);
   previewX=W*(tall?.5:.69);previewY=H*(tall?.46:.54)
  }
  backdrop(previewW,$('journeyTitle').open&&H>W?H*.775:previewH)
 }
 const riding=mode==='ride'||mode==='atlas'||mode==='pause'||mode==='loading'||mode==='countdown'||mode==='fly';
 // 試穿時只畫人偶，以較高取樣保留風鏡、護具與布料邊緣。退出即還原，不改騎乘的畫素預算。
 const mobileRide=handheld&&riding;
 const fitting=handheld&&mode==='garage'&&wardrobe.active;
 pixel=min(devicePixelRatio,fitting?2.5:mobileRide?2:handheld?1.25:1.7,sqrt((fitting?2100000:mobileRide?1450000:2450000)/(W*H)));
 const dpr=pixel*(riding?quality.scale:1);
 if(renderer.getPixelRatio()!==dpr||renderer.domElement.width!==floor(W*dpr)||renderer.domElement.height!==floor(H*dpr)){
  renderer.setDrawingBufferSize(W,H,dpr)
 }
 setRideViewport(riding);
 camera.aspect=W/H;camera.updateProjectionMatrix()
}
function displayGarage(dt){
 if(wardrobe.active)return wardrobe.draw();
 $('menu').classList.toggle('detail',!washBay.active&&focusZoom>1.45);
 if(!mouse){azimuth+=spin*dt;spin*=exp(-dt*4)}
 let W=innerWidth,H=innerHeight;
 plume.cloud.visible=plume.wand.visible=false;
 previewDensity(models[selected],W,H);
 if(!$('modal').hidden)drawStarterDemo(models[selected]);
 if(cockpitView){showBars(W,H);return}
 const bike=models[selected];
 let scale=focusZoom*min(previewW*.369,bikePreviewHeight*.406),dist=H/(2*Math.tan(studio.fov*PI/360)*scale);
 if(washBay.active){
  // 保留車庫的取景比例，縮短觀察距離，沿固定半徑繞行，讓近處格柵與遠牆呈現視差。
  dist=3.55;
  studio.fov=2*Math.atan(H/(2*dist*scale))*180/PI
 }
 const pan=garageOrbit.pan;
 studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX-(washBay.active?0:pan.x*previewW),H*.5-previewY-(washBay.active?0:pan.y*previewH),W,H);
 // 固定在兩輪之間的車身中心。滾輪只改變距離，拖曳只改變方位角。
 const el=studioElevation,centerY=.65+washBay.lift,radius=dist*cos(el);
 studio.position.set(-sin(azimuth)*radius,centerY+dist*sin(el),cos(azimuth)*radius);
 studio.lookAt(0,centerY,0);
 if(washBay.active)washBay.frame(studio);
 plume.draw(bike);applyCoat(bike,washBay.active?washBay.initial:coats[selected]);
 if(washBay.active){groundContact(bike);renderer.render(garage,studio)}
 else{
  // 展示才放下側柱或賽車的車軸支架。懸吊壓縮時讓支架離開地面。
  const stand=bike.pedals.stand;
  const support=tour?.type!=='suspension';
  if(support)setSupport(stand,1);
  try{groundContact(bike);showroom.render(bike)}
  finally{if(support)setSupport(stand,0)}
 }
 if(washBay.active)washBay.positionCare(studio)
}
const garageOrbit=(()=>{
 const pad=$('drag'),points=new Map(),pan={x:0,y:0};
 let pinch=null;
 function clear(){points.clear();pinch=null;mouse=null;pan.x=pan.y=0}
 function midpoint(){
  const [a,b]=points.values();
  return {x:((a.x+b.x)*.5-previewX)/previewW,y:((a.y+b.y)*.5-previewY)/previewH,
   span:max(18,hypot(a.x-b.x,a.y-b.y))}
 }
 function zoomAt(start,end,factor){
  const next=clamp(focusZoom*factor,1,2.74),ratio=next/focusZoom;
  const edge=(next-1)*.45;
  pan.x=clamp(end.x+(pan.x-start.x)*ratio,-edge,edge);
  pan.y=clamp(end.y+(pan.y-start.y)*ratio,-edge,edge);
  focusZoom=next;lastChoice=-1;spin=0
 }
 pad.onpointerdown=e=>{
  if(washBay.active)return washBay.down(e);
  if(mode!=='garage'||cockpitView||e.button||points.size>=2)return;
  pad.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:gameX(e),y:gameY(e)});
  spin=0;
  if(points.size===2)pinch=midpoint();
  else{mouse=gameX(e);dragY=gameY(e)}
 };
 pad.onpointermove=e=>{
  if(washBay.active)return washBay.aim(e);
  const point=points.get(e.pointerId);
  if(!point||mouse===null||mode!=='garage')return;
  point.x=gameX(e);point.y=gameY(e);
  if(pinch){
   const next=midpoint();
   zoomAt(pinch,next,next.span/pinch.span);pinch=next;
   return
  }
  const a=(point.x-mouse)*.011;
  azimuth+=a;studioElevation=clamp(studioElevation+(point.y-dragY)*.006,-.085,.97);
  dragY=point.y;mouse=point.x;lastChoice=-1;spin=clamp(a*35,-3.8,3.8)
 };
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
  if(washBay.active){washBay.release(e);mouse=null}
  if(!points.delete(e.pointerId))return;
  pinch=null;
  if(points.size){
   // Rebase on the remaining finger, independent of which finger came up.
   const left=points.values().next().value;
   mouse=left.x;dragY=left.y;spin=0
  }else mouse=null;
  if(e.type==='pointercancel')spin=0
 };
 return {pan,clear,wheel:f=>zoomAt({x:0,y:0},{x:0,y:0},f)}
})();
$('drag').addEventListener('wheel',e=>{
 if(mode!=='garage'||!$('modal').hidden)return;
 if(washBay.active)return washBay.wheel(e);
 e.preventDefault();
 const factor=exp(-.00112*clamp(e.deltaY,-380,380));
 if(cockpitView){inspectZoom=clamp(inspectZoom*factor,.9,2.35);lastChoice=-1;return}
 garageOrbit.wheel(factor)
},{passive:false});
$('prev').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
window.addEventListener('resize',resize);
