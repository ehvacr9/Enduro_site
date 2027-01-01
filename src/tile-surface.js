// 道路、場坪與植被共同使用的邊界。Worker 收到與主執行緒相同的 southEdge。
function southWall(x){
 if(x<=southEdge[0][0])return southEdge[0][1];
 for(let i=1;i<southEdge.length;i++){
  const [to,b]=southEdge[i];
  if(x<=to){
   const [from,a]=southEdge[i-1];
   return mix(a,b,(x-from)/(to-from))
  }
 }
 return southEdge.at(-1)[1]
}
// 頂湖圍牆內遠景。依道路內緣和航照概括場地形狀，和可騎乘的道路分開。
// 按南北位置估算東西界。北側保留原有廠房與巷口，南側貼合既有折牆。
function insideYard(x,z){
 if(z<=-355||z>=-10||x<=0||x>=453)return false;
 const west=z<-310?mix(24,10,(z+355)/45):max(0,(-z-85)*.043);
 const east=z<-212?mix(390,453,(z+355)/143):
  z<-145?mix(453,342,(z+212)/67):z<-40?mix(342,310,(z+145)/105):
  mix(310,250,(z+40)/30);
 return x>west&&x<east&&(x>148?z<mix(-15,-10,clamp((x-148)/102)):z<southWall(x)-.8)
}
const yardRows=[[-300,48,6],[-259,46,11],[-206,45,12],[-150,51,8],[-116,52,8],[-92,52,8]];
// 灰褐色碎石坪之間留出淺色鋪面，靠牆轉成土坡與不連續的草帶。
function yardGravel(x,z,c,dirt,stone,asphalt,grass){
 const patch=sin(.078*x+.051*z)*cos(.19*z)+.51*sin(.17*x-.24*z);
 const edge=min(x-11+z*.028,-z-19,z+346,355-x+.27*(z+218));
 const green=max(1-smooth(-3,13,edge+6*patch),smooth(-62,-21,z)*.79,smooth(287,337,x)*(1-smooth(160,204,-z)));
 c.copy(dirt).lerp(asphalt,.47+.1*patch).lerp(grass,.85*green);
 if(z>-65||x<31)return;
 for(const [line,left,n] of yardRows){
  const d=z-line,u=x-left;
  if(d< -14||d>26||u< -4||u>28*n+4)continue;
  const track=abs(d-22)<2.7||abs(u-28*round(u/28))<1.75;
  if(track)c.lerp(stone,.35);
  else{
   c.lerp(asphalt,.22+.18*cos(u*.63)*sin(d*.45)+.1*patch);
   if(abs(d-8)<5&&abs(u%28-14)<10)c.multiplyScalar(.64)
  }
  break
 }
}
// 白色板牆之間的入口接回林地。清除會擋住開口的隨機樹幹和林下植被。
function panelOpening(x,z){return z>14&&z<29&&(x>.4&&x<4.84||x>-15&&x<-.6&&z<25)}
function litterField(x,z){return .52*sin(.111*x+.071*z)+.38*cos(.18*z-.062*x)+.18*sin(.4*x+.293*z)}

// 主執行緒以 Three.js 將色票轉為線性 RGB。工作執行緒只需數值，不用再載入 Three.js。
function surfacePalette(){
 return {asphalt:C(0x515557),lot:C(0xb59974),shoulder:C(0x765f45),litter:C(0x785535),whiteRock:C(0xbcbab1),red:C(0x995e3b),yellow:C(0xe1ac72),moss:C(0x607a38),bank:C(0x997039),grassy:C(0x455f33),mud:C(0x76462d),dirt:C(0xa59074)}
}
function surfaceSampler({asphalt,lot,shoulder,litter,whiteRock,red,yellow,moss,bank,grassy,mud,dirt}){
 const lod=new Uint8Array(rows*cols);
 const c={
  copy(t){this.r=t.r;this.g=t.g;this.b=t.b;return this},
  lerp(t,f){this.r+=(t.r-this.r)*f;this.g+=(t.g-this.g)*f;this.b+=(t.b-this.b)*f;return this},
  multiplyScalar(f){this.r*=f;this.g*=f;this.b*=f;return this}
 };
 return function sample(i,j){
  // 使用舊地塊座標與亂數種子，讓擴圖前的林木保持原位。
  const oldRow=j-1,original=i<34&&oldRow>=10;
  regionSeed(original?(oldRow-10)*34+i:oldRow>=0&&i<37?5000+oldRow*37+i:9000+j*cols+i);
  // 林道保留 0.5 m 細節。離路較遠處使用 2 m 網格，邊界以相鄰低解析度的邊線收口。
  const dense=(i,j)=>{
   if(i<0||i>=cols||j<0||j>=rows)return false;
   const id=j*cols+i;if(lod[id])return lod[id]===1;
   for(let a=0;a<=64;a+=8)for(let b=0;b<=64;b+=8)if(D[i*64+a+(j*64+b)*N]<10.4){lod[id]=1;return true}
   lod[id]=2;return false
  };
  const step=dense(i,j)?1:4,rowSize=64/step+1,west=!dense(i-1,j),east=!dense(i+1,j),north=!dense(i,j-1),south=!dense(i,j+1);
  const nearPad=landings.some(([x,z])=>abs(x-X0-i*32-16)<31&&abs(z-Z0-j*32-16)<31);
  const clr=new Uint8Array(rowSize*rowSize*4);
  let index=0;
  for(let v=0;v<=64;v+=step)for(let u=0;u<=64;u+=step){
   let a=i*64+u,b=j*64+v,k=a+b*N,x=X0+a*.5,z=Z0+b*.5,dist=D[k],s=S[k],id=roadID(s),roadWidth=dist===1000?0:width(s),pad=nearPad?towerPad(x,z):0;
   let canopy=0,light=range(.90,1.09)*(.94+.08*sin(x*.5+z*.44)+.052*cos(z*.91));
   if(dist<10.5){
    let cover=trailCover(s),dry=leafSlope(s),trail=single(s),edge=dist-roadWidth+.155*sin(x*3+z*2.95)+.14*cover;
    canopy=(.36+.48*cover+.24*dry)*(1-smooth(6.8,10.5,dist))*smooth(start+12,start+41,s)*(1-pad);
    c.copy(red).lerp(yellow,.26+.18*sin(.039*s)+.09*trail);
    if(trail>.32)c.lerp(mud,.23*trail*(1-smooth(.02,.49,dist)));
    if(s<start+26)c.lerp(dirt,1-smooth(start+12,start+25,s));
    for(let n=0;n<stones.length;n++){
     const spanRock=stones[n],from=spanRock[0],to=spanRock[1];
     if(s>from-3&&s<to+3)c.lerp(whiteRock,.57*smooth(from-3,from+1,s)*smooth(to+3,to-1,s))
    }
    if(!id&&segment(s)===5)c.lerp(mud,.71);
    if(id===11&&s<span(11,.32))c.lerp(yellow,.29*(1-smooth(.21,.88,dist)));
    if((id===13&&s>tracks[13].pins[9])||(id===14&&s<tracks[14].pins[4]))c.lerp(yellow,.34);
    if(!id&&s>=marks[61]&&s<marks[62])c.lerp(grassy,.63*splitGroove(s)*(1-smooth(.02,.32,dist)));
    if(id===1)c.lerp(mud,.24);
    if(id===11&&s>span(11,.65)||id===12&&s<span(12,.08))c.lerp(dirt,.42);
    if(id===6||!id&&s>pin.base&&s<marks[60])c.lerp(yellow,.4);
    if(!id&&s>=marks[114]&&s<marks[118]||id>=26&&id<=30){
     const face=id===26?.64:id?0:kidsFace(s);
     c.lerp(yellow,.27+.18*face);
     c.lerp(mud,.22*(1-face)*(1-smooth(.09,.5,dist)));
     if(face&&dist<roadWidth+.36){
      // 只在這座短坡還原有正負的橫向距離。深色胎印、淡色磨土與隆起的土脊共用輪跡位置。
      const q=at(s),d=(z-q.z)*q.fx-(x-q.x)*q.fz,groove=grooveDistance(s,d);
      const wear=1-smooth(.1,.46,groove);
      c.lerp(red,.56*face).lerp(yellow,.62*face*wear);
      c.lerp(litter,face*(1-wear)*smooth(.51,1.35,dist)*.58);
      light*=1+face*(.08*wear+.043*sin(s*2.7+d*4));
     }
     if(!id){
      // 橫徑和坡頂剛開闊時保持連續裸土，離開樹島後才收窄。
      const opening=max(patchZone(s,marks[115]-1.3,marks[115]+1,2),patchZone(s,marks[116]+1,marks[117]-2,3));
      c.lerp(dirt,.4*opening*(1-smooth(.4,roadWidth,dist)));
      canopy*=1-.46*opening
     }
     if(!id&&s>marks[117])c.lerp(grassy,.82*smooth(.3,.9,dist)*patchZone(s,marks[117]+3,marks[118]-1,2))
    }
    if(id===10)c.lerp(grassy,smooth(.41,.93,dist)*.62);
    if(!id&&s>finish-6)c.lerp(dirt,.84*smooth(finish-6,finish-2,s));
    if(edge>-.38){
     c.lerp(bank,smooth(-.38,.32,edge)*.86);
     c.lerp(id===3||!id&&[3,4].includes(segment(s))?bank:moss,smooth(.04,1.1,edge)*.94);
     c.lerp(grassy,smooth(1.4,6.5,edge)*.96)
    }
    if(dry>0)c.lerp(litter,dry*smooth(-.64,.21,edge)*.91);
    if(cover>0)c.lerp(grassy,cover*smooth(-.12,.91,edge)*.68);
    let lane=glassLane(s),rockFan=fan(s);
    if(rockFan)c.lerp(yellow,.69*rockFan*(1-smooth(-.3,.7,edge)));
    if(lane){
     canopy*=1-lane*.86;
     c.lerp(yellow,.86*lane);
     c.lerp(grassy,lane*smooth(.24,.71,dist+.083*sin(s*.93)))
    }
    if(gorge(s)>.01)c.lerp(grassy,gorge(s)*smooth(.34,.94,dist)*.77)
   }else c.copy(grassy);
   if(z>-14&&z<27&&abs(x)<16){
    const d=abs(x+.224*z),area=(1-smooth(4.4,6.3,d))*smooth(-14,-8,z)*(1-smooth(16,26,z));
    if(area){
     c.lerp(lot,area*.91).lerp(shoulder,area*smooth(1.6,4.6,d)*.87);
     canopy=mix(canopy,.65+.14*cos(.72*z+.6*x),area);
     c.lerp(asphalt,.35*area*(1-smooth(.6,2.1,d))*(1-smooth(9,21,z)));
     light*=1+area*(.07*sin(x*3+z)*cos(2*z)-.06)
    }
   }
   // 入口落葉止於單轍兩側。回程從窄線下到同一片壓實的土坪。
   if(!id&&(s<marks[3]||s>marks[118]-3)){
    const belt=s<marks[3]?patchZone(s,marks[2]-3,marks[2]+4,4):patchZone(s,marks[118],finish-5,2);
    c.lerp(s<marks[3]?shoulder:grassy,belt*smooth(.35,.92,dist)*.83);
    c.lerp(lot,(1-smooth(.36,.78,dist))*belt*.75);
    if(s>finish-6)c.lerp(lot,.9*smooth(finish-6,finish-2,s)*(1-smooth(1.8,4.8,dist)))
   }
   // 坡頂兩條短轍繞過樹島，過樹後匯回同一條窄線。
   if(z>24.8&&z<34&&x>13&&x<21){
    const k=(z-24.8)/9.2,spur=abs(x-(14.89-.84*k+3.94*sin(PI*k)));
    c.lerp(lot,.83*(1-smooth(.19,.59,spur)))
   }
   if(x>0&&panelOpening(x,z))c.lerp(lot,(1-smooth(.61,1.13,abs(x-2.55)))*smooth(14,18,z)*(1-smooth(26,29,z)));
   if(x>-14&&x<1&&z>12&&z<27){
    const patch=(1-smooth(3.7,5.9,abs(z-20+.14*(x+6))))*(1-smooth(3.5,5.8,abs(x+6)));
    c.lerp(lot,.6*patch).lerp(asphalt,.48*patch);light*=1+.54*patch;
   }
   if(id===33){
    const u=tracks[33].pins,apron=loadingApron(s,u);
    if(apron&&dist>roadWidth-.35){
     const q=at(s),left=q.fz*(x-q.x)-q.fx*(z-q.z);
     if(left>0)c.lerp(whiteRock,apron*(1-smooth(8.7,10.18,dist)))
    }
    // 巷內柏油鋪到牆腳，北側裝卸區與巷內水泥地採用不同明度。
    const paved=1-smooth(roadWidth+.08,roadWidth+.85,dist);
    c.lerp(asphalt,paved);
    if(paved){
     const trees=s<u[5]||s>u[17]+14;
     const shade=trees?.76+.17*sin(z*.87-x*.57)*cos(z*.48+x*.77):.93;
     light=mix(light,shade,paved*.74)
    }
   }else if(id>=31&&dist<roadWidth+.4){
    const shoulder=1-smooth(roadWidth-.3,roadWidth+.25,dist+.07*sin(2*x+z));
    const paved=id===32?1:smooth(launchS-4.85,launchS-3.12,s);
    const apron=id===31?1-smooth(-15,-11.5,z):0;
    c.lerp(lot,shoulder).lerp(asphalt,shoulder*(paved+.31*apron*(1-paved)));
    light*=1+.69*apron*shoulder*(1-paved);
    light*=1-.09*paved*shoulder*(1-smooth(.12,.59,abs(dist-1.03)));
   }
   clr[index*4+3]=round(canopy*255);
   if(dist>roadWidth+1.04)c.lerp(litter,smooth(-.14,.34,litterField(x,z))*.79*smooth(1.04,2.35,dist-roadWidth));
   if(x>335&&z<-124){
    const d=dinghu.lateral(x,z),t=dinghu.along(x,z);
    const road=1-smooth(-.22,.22,dinghu.edge(d,t));
    if(road){c.lerp(asphalt,road);clr[index*4+3]*=1-road;light=mix(light,.98,road*.64)}
   }
   if(dist>4&&insideYard(x,z)){
    yardGravel(x,z,c,dirt,whiteRock,asphalt,grassy);
    light*=.91;clr[index*4+3]=0
   }
   if(dist>1&&pad>0)c.lerp(yellow,pad*.74);
   clr[index*4]=round(255*clamp(c.r*light));
   clr[index*4+1]=round(255*clamp(c.g*light));
   clr[index*4+2]=round(255*clamp(c.b*light));
   index++;
  }
  return {step,rowSize,west,east,north,south,clr,seed}
 }
}
function sampleSurfaces(palette,progress){
 const sample=surfaceSampler(palette),surfaces=[];
 for(let j=0;j<rows;j++){
  for(let i=0;i<cols;i++)surfaces.push(sample(i,j));
  progress(j+1,rows)
 }
 return surfaces
}
