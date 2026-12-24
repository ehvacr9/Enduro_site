// 頂湖六街、桃 11、頂湖路 76 巷。拍攝點與場景取捨見 docs/parking.md。
// d 是行進方向右側，t 向前。幹道以雙黃線為零，巷內則以教學線為零。
function outerRoad(){
 const saved=seed,route=tracks[33],u=route.pins;
 seed=419237;
 let batch=new Batch(),point;
 const white=0xeeeadd,yellow=0xf2bb38,red=0xc95548,iron=0x454e50;
 function finish(){
  const m=batch.finish();
  if(m){m.userData.parking=true;m.castShadow=true}
  batch=new Batch()
 }
 function frame(s){
  const q=at(s);
  point=(d,t)=>[q.x-q.fz*d+q.fx*t,q.z+q.fx*d+q.fz*t]
 }
 function pos(d,t,h=0){
  const [x,z]=point(d,t);
  return [x,getHeight(x,z)+h,z]
 }
 // 合併靜態幾何，保留公尺座標；斜坡上長標線取樣兩端高度。
 function block(color,d,t,h,w,l,height){
  const [x,y,z]=pos(d,t,h),[x1,z1]=point(d+w*.5,t+l*.5),[x2,z2]=point(d-w*.5,t+l*.5);
  const base=batch.p.length/3,c=batchColor(color);
  for(const v of [-.5,.5]){
   for(const [a,b] of [[x1,z1],[x2,z2],[2*x-x1,2*z-z1],[2*x-x2,2*z-z2]])batch.vertex(a,y+height*v,b,c)
  }
  for(let i=0;i<4;i++){
   const a=base+i,b=base+(i+1)%4;
   batch.faces.push(a,b,b+4,a,b+4,a+4)
  }
  batch.faces.push(base,base+2,base+1,base,base+3,base+2,base+4,base+5,base+6,base+4,base+6,base+7)
 }
 function quad(a,b,c,d,tint){
  batch.tri(a,b,c,tint);batch.tri(a,c,d,tint)
 }
 function stripe(color,d,t,d2,t2,w,h=.023){
  // 雙黃線處有路拱；跨越兩個坡面的線段在分水線切開。
  if(point===dinghu.point&&d*d2<0){
   const mid=mix(t,t2,d/(d-d2));
   stripe(color,d,t,0,mid,w,h);stripe(color,0,mid,d2,t2,w,h);return
  }
  const x=d2-d,z=t2-t,r=w*.5/hypot(x,z),a=r*z,b=-r*x;
  quad(pos(d-a,t-b,h),pos(d+a,t+b,h),pos(d2+a,t2+b,h),pos(d2-a,t2-b,h),color)
 }
 function pole(d,t,h,r=.085){
  const a=pos(d,t,-.18),b=pos(d,t,h);
  batch.log(a,b,r,r*.79,0x878a87,8);trunk(a,b,r,r*.79,5);
  for(let j=0;j<6;j++)batch.log(pos(d,t,.1+j*.19),pos(d,t,.29+j*.19),r+.006,r+.006,j%2?0x343637:yellow,7);
  return b
 }
 function wall(a,b,h,skirt,post){
  const lift=(p,y)=>[p[0],p[1]+y,p[2]];
  function band(y1,y2,c){
   quad(lift(a,y1),lift(a,y2),lift(b,y2),lift(b,y1),c)
  }
  band(-.5,.17,0x54554d);
  band(.17,skirt,pick([0x686961,0x69685f,0x706e64]));
  // 牆身伸縮縫與雨水痕，避免長直線只剩大塊平色。
  const joint=lift(a,skirt);
  batch.log(lift(a,.16),joint,.022,.022,0x54554e,4);
  if(post){
   const at=(f,y)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)+y,mix(a[2],b[2],f)];
   batch.log(at(.24,.17),at(.24,range(.25,.74)),.061,.012,0x5c5d55,4);
   batch.log(at(.72,skirt),at(.72,skirt-range(.17,.73)),.079,.009,0x595953,4)
  }
  band(skirt,h,pick([0x99988e,0x93948c,0x929286]));
  for(let y=skirt+.38;y<h-.05;y+=.38)batch.log(lift(a,y),lift(b,y),.014,.014,0x76766d,3);
  batch.log(lift(a,h),lift(b,h),.092,.092,0x818174,4);
  batch.log(lift(a,skirt-.08),lift(a,h),.105,.105,0x77786e,4);
  if(post)batch.log(lift(a,h),lift(a,h+.75),.033,.033,iron,4);
  for(const y of [.21,.48,.71])batch.log(lift(a,h+y),lift(b,h+y),.013,.013,iron,3);
  trunk(lift(a,.95),lift(b,.95),.17,.17,5)
 }
 // 廠房臨路面。鋼皮倉、窗帶、雨棚、捲門和裝卸口依街段配置。
 function factory(d,t,length,h,wallColor,trim,levels=1,depth=15){
  const sign=Math.sign(d),front=d-sign*.1;
  block(wallColor,d+sign*depth/2,t,h*.5-.7,depth,length,h+1.4);
  block(trim,d+sign*depth/2,t,h,depth+.65,length+.55,.54);
  block(0x7b7d74,d,t,.39,.32,length,1.62);
  for(const end of [-1,1]){
   block(trim,front,t+end*(length*.5-.72),h*.48,.35,1.35,h);
   block(trim,d+sign*2,t+end*length*.5,h*.48,4,.17,h)
  }
  for(let i=0;i<levels;i++){
   const y=h-1.78-i*2.7;
   block(0x37505d,front,t,y,.16,length-3,1.27);
   for(let k=-length*.5+2;k<length*.5-1.5;k+=2.36){
    block(0x73929d,front-sign*.09,t+k,y+.29,.04,1.68,.41);
    block(wallColor,front-sign*.1,t+k+.98,y,.11,.21,1.42)
   }
  }
  for(const k of length>=21?[-5,5]:[0]){
   block(0x424e52,front,t+k,1.94,.28,6,3.89);
   block(0x8c9697,front-sign*.12,t+k,1.88,.13,5.6,3.68);
   for(let j=1;j<10;j++)block(0x717875,front-sign*.21,t+k,.36*j,.04,5.5,.045);
   block(trim,d-sign*1.06,t+k,4.07,2.3,6.56,.24)
  }
  trunk(pos(d,t-length/2,.68),pos(d,t+length/2,.68),.24,.24,5)
 }
 function shrub(d,t,h=3){
  d+=range(-.34,.34);
  const root=pos(d,t),top=pos(d+range(-.67,.67),t+.36,h);
  if(h>3.5){
   batch.log(root,top,.19,.115,0x564c3d);
   const reach=h*.44;
   const branch=pos(d+range(-1,1),t-1.75,h*.75);
   batch.log(pos(d,t,h*.48),branch,.1,.047,0x594536);
   batch.rock(branch,reach*.74,reach*.69,reach*.93,0x658047,h);
   for(const side of [-1,1])batch.rock(pos(d+side*1.16,t+side*.72,h+.34*side),reach,reach*.92,reach*1.22,pick([0x3e6234,0x57783b,0x3c5633]),t)
  }
  batch.rock(pos(d,t,.49),1.25,range(.87,1.72),range(1.57,2.3),pick([0x526f33,0x58733d,0x425c34]),d)
 }
 // 北側車列中的貨櫃、箱型貨車和曳引車頭。不使用商標。
 function truck(d,t,color,long=false){
  const dir=d>0?1:-1,l=long?11.8:6.4,cab=t+dir*(l/2+1.21);
  block(0x354041,d,t+dir,.7,2.24,l+2.53,.35);
  block(color,d,cab,1.63,2.27,2.45,2.29);
  block(0x304451,d,cab+dir*.31,2.06,2.31,1.87,.79);
  block(color,d,cab,2.77,2.35,2.58,.18);
  block(white,d,cab+dir*1.23,.68,2.24,.12,.24);
  block(iron,d,cab+dir*1.244,1.13,1.26,.058,.53);
  for(let j=0;j<3;j++)block(0x919998,d,cab+dir*1.28,1.01+.14*j,1.2,.025,.036);
  block(white,d,cab+dir*1.32,.65,.46,.04,.17);
  for(const sign of [-1,1]){
   block(iron,d+sign*1.29,cab+dir*.95,1.98,.21,.23,.44);
   block(iron,d+sign*1.17,cab+dir*.95,2.16,.33,.13,.075)
  }
  block(long?0xe2e3df:color,d,t,2.23,2.45,l,2.53);
  block(0xa3a9a8,d,t-dir*l*.5,2.14,2.34,.12,2.22);
  for(const k of [-1,1]){
   block(iron,d+.67*k,t-dir*(l/2+.07),2.17,.056,.07,2.1);
   block(red,d+.87*k,t-dir*(l/2+.09),.83,.42,.078,.2);
   block(white,d+.82*k,cab+dir*1.24,1,.45,.05,.2);
   if(long)for(let a=-5.7;a<5.8;a+=.64)block(0xbabdbc,d+k*1.23,t+a,2.23,.043,.072,2.41)
  }
  for(const z of [t-dir*(l/2-1.1),t-dir*(l/2-2.16),cab]){
   batch.log(pos(d-1.2,z,.51),pos(d+1.2,z,.51),.49,.49,0x20282b,10);
   for(const k of [-1,1]){
    const cap=(a,r,c)=>batch.rock(pos(d+k*a,z,.51),.085,r,r,c);
    cap(1.19,.49,0x252728);cap(1.26,.24,0x9a9e9b)
   }
  }
  trunk(pos(d,t-dir*(l/2-1),.85),pos(d,cab,.85),1.2,1.2,5)
 }
 // 西牆中段收窄，轉過西北角後先見裝卸棚，再見兩側停放的貨車。
 function verge(m){
  const west=m<u[6],north=m<u[13],lane=m>=u[17],w=width(m);
  const narrow=patchZone(m,u[0]+60,u[4]-14,23);
  const inside=west?w+1.21-.92*narrow:lane?2.29+1.41*smooth(u[21],u[24],m):w+.64;
  const level=west?4.2+2.55*narrow:lane?6.38-2.86*smooth(u[19],u[24],m):5.65-2.45*smooth(u[7],u[10],m);
  const q=at(m),[x,z]=offset(q,inside);
  return {p:[x,getHeight(x,z),z],level,inside,w,narrow}
 }
 function roadside(from,to){
  let a=verge(from);
  const count=Math.ceil((to-from)/3.25);
  for(let i=0;i<count;i++){
   const m=mix(from,to,(i+.5)/count),b=verge(mix(from,to,(i+1)/count));
   const {level,inside,w,narrow}=a;
   frame(m);
   wall(a.p,b.p,level,level-2.34,i%2===0);
   if(m<u[7]||m>u[17]){
    // 連續低擋牆與分離護塊交替；在廠房出入口中斷。
    if(m<u[5]||m>u[17]+26&&abs(m-u[19])>11){
     const edge=-w-.18;
     if(narrow>.52){
      block(0x646552,edge,0,.24,.25,3.43,.84);
      trunk(pos(edge,-1.63,.33),pos(edge,1.63,.33),.14,.14,5)
     }else for(const t of [-.8,.8]){
      block(0x888977,edge,t,.15,.42,.79,.63);
      trunk(pos(edge,t,-.15),pos(edge,t,.46),.29,.29,5)
     }
    }
    if((m>u[0]+3&&m<u[5])||(m>u[17]+16&&abs(m-u[19])>13)){
     shrub(-w-1.94,0,i%2?range(4,7):2);
     if(i%3===1)shrub(-w-6,0,range(6,10))
    }
   }else if(m>u[8]&&m<u[12]){
    block(0x808275,-w-.73,0,.55,.25,3.42,1.79);
    if(i%2===1)shrub(-w-2.62,0,range(5,8))
   }
   if(m>u[8]&&m<turn-4&&i%4===1)shrub(-w-9,0,range(6,10));
   if(m<u[9]&&m>u[5]){
    stripe(0x373f40,inside-.22,-1.64,inside-.22,1.64,.37);
    for(let j=-1.5;j<=1.5;j+=.32)stripe(0x7c827f,inside-.43,j,inside-.06,j,.071,.033)
   }
   if(i%16===5)for(let k=0;k<12;k++){
    const p=j=>pos(-.38+.31*sin(j*PI/6),.31*cos(j*PI/6),.021);
    batch.tri(pos(-.38,0,.021),p(k),p(k+1),0x494c4a)
   }
   a=b;
   if(i%17===16)finish()
  }
  finish()
 }
 const turn=u[13]-7,alley=u[17]+8;
 roadside(route.from,turn);roadside(alley,route.to);
 frame(u[7]+6);
 factory(-11,0,29,8.3,0xd1d3ca,0x467ca1,1,12);
 for(let i=-12;i<=12;i+=6)block(0x54748b,-6.6,i,4.7,.27,.29,10.7);
 block(0x5a91b8,-9.3,0,9.9,6.1,30,.29);
 for(let i=-12;i<=12;i+=6)block(0x93acbb,-9.3,i,9.62,5.74,.17,.48);
 for(const atS of [u[7]+39,u[7]+76,u[7]+115]){
  frame(atS);
  factory(-13.4,0,33,8.3,0xc2c9cb,0x63839b,1,12);
  for(let i=-13;i<=13;i+=5)block(0x758795,-11.7,i,3.7,.24,.23,7.83);
  block(0xa3a9ac,-12.4,0,7.69,2.77,33,.24)
 }
 finish();
 for(const [s,d,c,long] of [[54,-3.64,0xefebe4,true],[72,-3.64,0xcaccc8,true],[104,-4.1,0xddddd8,false],
  [153,-4.11,0xc04829,false],[181,4.15,0xedbd3c,false],[225,-4.08,0xd4d5cb,false],[244,4.13,0x487f78,false],
  [287,-4.08,0xde642f,false],[299,-4.12,0xd05327,false],[305,4.04,0xf3f2ee,false],[322,4.15,0x2e6161,false]]){
  frame(u[6]+s);truck(d,0,c,long);if(long||s===181||s===244)finish()
 }
 finish();
 // 76 巷內側向左折，路旁鐵皮廠的車道有橫向排水溝與收起的紅色伸縮門。
 frame(u[19]+4);
 factory(-10,0,21,7.24,0x7f8b82,0x65797c,1,12);
 stripe(0x565b58,-3.5,-7,-3.5,7,.33);
 for(let i=0;i<8;i++)for(const y of [0,1]){
  batch.log(pos(-4.2,3.5+i*.52,.14+1.1*y),pos(-4.2,4.02+i*.52,1.24-1.1*y),.052,.052,0xb44639)
 }
 frame(u[17]+14);
 for(let j=0;j<4;j++){
  const t=-3+j*2.1;
  block(iron,-1.78,t,.041,.39,.39,.077);
  batch.log(pos(-1.78,t,.07),pos(-1.78,t,.62),.18,.04,0xf07524,8);
  batch.log(pos(-1.78,t,.33),pos(-1.78,t,.43),.119,.098,white,8)
 }
 finish();
 // 幹道按地面座標連續鋪標線，避免隨教學轉彎的切線拐進 76 巷。
 point=dinghu.point;
 const heading=atan2(dinghu.fx,-dinghu.fz);
 function lettering(text,d,t,dir,color){
  const cn=canvas(160,160),g=cn.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  g.font='900 122px "Microsoft JhengHei",sans-serif';g.fillText(text,80,85,150);
  const geo=new T.PlaneGeometry(1.48,2.65);
  geo.rotateX(-PI/2);geo.rotateY(-heading+(dir<0?PI:0));geo.translate(...pos(d,t,.036));
  geo.computeBoundingSphere();
  const mat=new T.MeshLambertMaterial({map:texture(cn),alphaTest:.4});
  const o=mesh(world,geo,mat);o.receiveShadow=true;o.userData.parking=true;chunks.push(o)
 }
 function streetLight(d,t){
  const top=pole(d,t,6.5,.108),s=Math.sign(d);
  const curve=pos(d-.44*s,t,7.39),tip=pos(d-s*2,t,7.91);
  batch.log(top,curve,.079,.062,iron);batch.log(curve,tip,.062,.05,iron);
  block(0xe2e5db,d-s*2.15,t,7.91,.84,.29,.14)
 }
 function walk(d,t,last){
  const side=Math.sign(d);
  for(let i=t;i<last;i+=3){
   const j=min(last,i+3);
   block(0xae7869,d,(i+j)/2,.036,1.83,j-i,.16);
   block(0x969489,d-side*.92,(i+j)/2,.05,.19,j-i,.17);
   if(round(i)%4===1)stripe(iron,side*8.28,i,side*8.28,j-.85,.26)
  }
 }
 function parkingBays(dir,from,n){
  const edge=6.48*dir;
  stripe(white,edge,from,edge,from+n*6,.088);
  for(let i=0;i<=n;i++){
   const t=from+6*i;
   stripe(white,edge,t,8.28*dir,t,.085)
  }
 }
 // 街景中的「50」在路口南方兩個車道各一處，76 巷以南改為白色慢字。
 for(let t=-23;t<260;t+=3){
  if(t>=-8&&t<10)continue;
  for(const side of [-1,1]){
   stripe(yellow,side*.117,t,side*.117,t+3,.117);
   if((t+23)%9===0)stripe(white,side*3.23,t,side*3.23,t+3.7,.114);
   if(side<0||t<198||t>207)stripe(white,side*6.33,t,side*6.33,t+3,.12)
  }
  if(t===70||t===148||t===217)finish()
 }
 for(const d of [1.63,4.83]){
  lettering('50',d,32,1,'#f8cb4e');lettering('慢',d,231,1,'#fff6de')
 }
 for(const [dir,t,n] of [[1,58,4],[1,92,4],[1,133,5],[1,171,4],[1,211,4],[-1,26,5],[-1,110,6],[-1,160,6]])parkingBays(dir,t,n);
 for(const [d,a,b] of [[-9.5,-22,-4],[-9.5,4,259],[9.5,-23,-9],[9.5,10,200],[9.5,207,256]])walk(d,a,b);
 for(const [d,a,b] of [[8.32,10,58],[8.32,116,133],[8.32,195,200],[8.32,207,211],[-8.32,4,26]])stripe(red,d,a,d,b,.14);
 for(let t=20;t<252;t+=28)streetLight(9.09,t);
 for(let t=35;t<249;t+=39)streetLight(-9.12,t);
 finish();
 // 六街是設有號誌的路口，對面是較窄的廠區巷口。黃網依邊界裁去多餘的斜線。
 const x=6.26,z=5.28;
 for(const side of [-1,1]){
  stripe(yellow,side*x,-z,side*x,z,.14);
  stripe(yellow,-x,side*z,x,side*z,.14);
  for(let k=-10;k<=10;k+=2.5){
   const a=max(-x,-z-k),b=min(x,z-k);
   stripe(yellow,a,side*(a+k),b,side*(b+k),.091)
  }
  for(let j=-6;j<=6;j++)stripe(white,j*.968,side*6.34,j*.968,side*9.07,.48);
  stripe(white,0,-10.68*side,6.38*side,-10.68*side,.39);
  // 綠底轉角與紅色邊線。
  const pivot=pos(11.95,side*9.68,.021);
  for(let i=0;i<10;i++){
   const corner=j=>[11.95-3.73*cos(j*PI/20),side*(9.68-3.88*sin(j*PI/20))];
   const a=corner(i),b=corner(i+1);
   batch.tri(pivot,pos(...a,.021),pos(...b,.021),0x48bca1);
   stripe(red,...a,...b,.134,.046)
  }
 }
 for(let i=-5;i<=5;i++)stripe(white,9.18,.9*i,11.76,.9*i,.43);
 stripe(white,13.67,.05,13.67,5.35,.36);
 // 橫式燈組僅作地標，進入教學方向顯示通行，橫向顯示紅燈。
 function lights(d,t,dx,dz){
  const end=pole(d,t,5.77,.117),a=d+dx,b=t+dz;
  batch.log(end,pos(a,b,5.77),.083,.063,iron,7);
  block(0x1c3432,a,b,5.39,dx?1.47:.39,dx?.39:1.47,.54);
  for(let j=-1;j<=1;j++){
   const f=dx?a-.45*j:a,r=dx?b:b+.45*j;
   const lit=dx?j===-1:j===1;
   batch.log(pos(f,r,5.39),pos(f+(dx?0:.245),r-(dx?.245:0),5.39),.197,.175,0x132827,10);
   batch.rock(pos(f+(dx?0:.246),r-(dx?.246:0),5.39),.164,.164,.164,lit?(dx?0xf34428:0x39ff93):0x152023)
  }
 }
 lights(9.28,-9.8,-5.4,0);lights(-9.19,4.36,0,-3.6);
 // 西北角樹下的矮牆；沿街三角窗與小巷後方的鐵皮廠。
 for(let i=0;i<4;i++)shrub(18+5*i,-8.77,range(5.4,7.7));
 block(0x777a72,22,-6.43,.53,16.6,.28,1.5);
 block(0xc3c6b8,22,-6.43,1.33,16.65,.39,.12);
 factory(-33,14,19,7.3,0x9caaaa,0x6c878a,1,12);
 factory(-44,-11,13,6.7,0xd1c7a6,0x816e5f);
 // 面向六街的騎樓招牌、窗型冷氣與右側玻璃帷幕。
 block(0x603939,-12.02,10.4,4.86,.32,12.83,1.19);
 block(0x32564b,-11.99,8.55,3.76,.32,8.88,.97);
 for(let i=0;i<4;i++){
  block(0xf0dbb1,-11.84,7.22+.77*i,4.86,.07,.47,.52);
  block(0xd3d5d1,-12.23,7+3.2*i,6.18,.73,1.05,.72);
  block(0x737d7c,-11.85,7+3.2*i,6.18,.07,.73,.46)
 }
 block(0x4a7684,-15.33,35,6.16,.32,23,7.58);
 for(let t=24;t<=46;t+=3.6)block(0xb1b4b3,-15.03,t,5.91,.42,.39,9.29);
 block(0xb1b4b3,-15.03,35,6.07,.42,23,.43);
 for(const t of [25,37,48]){
  const p=pos(-11.92,t,7.3);
  batch.log(pos(-11.92,t),p,.19,.13,0x756153);
  for(let i=0;i<8;i++){
   const a=PI*i/4;
   batch.tri(p,pos(-11.92+2.46*cos(a),t+2.46*sin(a),6.78),pos(-11.92+1.37*cos(a+.37),t+1.37*sin(a+.37),7.87),0x497034)
  }
 }
 for(const d of [-11.13,11.19]){
  const t=d>0?-6.51:6.83;
  pole(d,t,7.42)
 }
 // 角落兩列藍底豎招、綠底路牌和橫跨路口的線纜，保留外形而省略商標。
 for(const d of [12.47,13.45]){
  for(const dx of [-.37,.37])batch.log(pos(d+dx,6.62),pos(d+dx,6.62,7.68),.055,.046,iron);
  for(let i=0;i<6;i++){
   block(white,d,6.62,2.97+i*.87,.9,.21,.86);
   block(0x385583,d,6.62,2.97+i*.87,.82,.24,.78)
  }
 }
 block(0x2c805d,11.2,6.77,2.69,2.16,.17,.61);
 for(let j=0;j<3;j++)batch.log(pos(11.19,-6.51,6.82+j*.24),pos(-11.13,6.83,6.76+j*.24),.029,.029,iron,4);
 finish();
 // 頂湖路東側入口兩間廠房隔著小巷相望，後續為玻璃窗帶與金屬浪板交替。
 factory(-13.35,-14,19,7.5,0xbbba9f,0x667963);
 factory(-12.55,12.7,17.8,13.18,0xd0d1cb,0x798994,3);
 factory(-15.7,35,25,10.8,0xb3b6ae,0x607e84,2);
 factory(-17,65,28,8.35,0xc0c3b9,0x879ca0);
 factory(-12.7,90,20,10,0x94a494,0x667c79);
 finish();
 for(const t of [118,149,185,220,249]){
  factory(-15.8,t,26,range(7.6,10.1),0xb2b3ae,0x63727a);
  shrub(-11.84,t-10,4.6)
 }
 finish();
 // 南向右側的牆後有常綠樹與廠區量體。留出 76 巷的巷口及視距。
 wall(verge(turn).p,pos(11.15,6.42),3.35,1.19,true);
 for(let t=6.42;t<198;t+=3.2){
  const end=min(t+3.2,198);
  wall(pos(11.15,t),pos(11.15,end),3.35,1.19,true);
  if(t>12&&t<47||t>134){
   batch.rock(pos(13.9,t,4.27),1.9,3.04,2.12,pick([0x375436,0x42643f,0x496e3e]),t)
  }else if(abs(t-93)<1.62){
   block(0x795d4a,10.23,t,.43,.88,6,.86);
   for(let i=-1;i<=1;i++)batch.rock(pos(10.23,t+i*1.88,1.11),.89,.74,.94,0x496535)
  }
  if(t>66&&t<69||t>127&&t<130)finish()
 }
 factory(21,38,32,7.8,0xcbbeaa,0x928878);
 factory(18,103,46,7.4,0xb5b3a4,0x889788);
 finish();
 // 76 巷只有降低的緣石及兩根短柱，無斑馬線。入口後是高出路面的雙層牆。
 wall(pos(11.15,198),pos(12.42,201.2),4.25,2,true);
 wall(pos(12.42,201.2),verge(alley).p,4.69,2.33,true);
 for(const t of [201.35,206.52]){
  const p=pos(12,t);
  block(0x423f39,12,t,.54,.41,.46,1.08);
  block(0xe2c66f,12,t,.94,.419,.469,.082);
  trunk(p,pos(12,t,1.1),.26,.26,5)
 }
 for(let t=208.9;t<252;t+=4)shrub(12.93,t,t<218?5:2);
 factory(19,229,37,10.8,0xd6d5c8,0x525f63,1,18);
 for(const d of [19.15,21.3,23.45])block(0xe3b534,d,210.27,5.3,1.86,.42,10.7);
 block(0xe3b534,18.75,211.59,5.3,.58,2.26,10.7);
 block(0x556466,19,229,5,.88,36,1);
 // 黃白廠房前的縮減車道警告牌。
 pole(9.38,211.1,3.61);
 for(const [c,r] of [[0xc23a2a,.73],[0xf3efe2,.56]]){
  const t=c===0xc23a2a?211.1:211.07;
  batch.tri(pos(9.38-r,t,3.13-r*.55),pos(9.38+r,t,3.13-r*.55),pos(9.38,t,3.13+r),c)
 }
 for(const i of [-1,1])batch.log(pos(9.38+i*.182,211.02,2.96),pos(9.38+i*.11,211.02,3.36),.042,.042,iron,5);
 finish();seed=saved
}
