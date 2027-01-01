// Parked vehicles face local -Z. Collision proxies remain in parkingArea.
// One indexed mesh per car, with independent normals across the panel gaps.
const parkingBodies=new Map();
let lotFinish;
function parkingMaterial(){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x161918,shininess:35});
 m.onBeforeCompile=s=>{
  s.uniforms.skyImage=surfaceFinish.skyUniform();s.uniforms.lotWet=weatherUniform.wet;
  s.vertexShader='attribute float coat;varying float varnish;varying vec3 lotWorld,bodyPoint;\n'+
   s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   varnish=coat;lotWorld=(modelMatrix*vec4(position,1.)).xyz;bodyPoint=position;`);
  s.fragmentShader='uniform float lotWet;varying float varnish;varying vec3 lotWorld,bodyPoint;\n'+s.fragmentShader;
  kidsHill.light(s);
  // Local reflection approximation. Sample the existing filtered foliage and
  // sky in the reflection direction, no extra camera, readback or cubemap pass.
  s.fragmentShader=s.fragmentShader.replace('void main() {',surfaceFinish.skyCode+'\nvoid main() {');
  forestLight.shade(s,`
   float depth=length(vViewPosition);
   vec3 v=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-v,normal),viewMatrix);
   // Cylindrical projection, including elevation. Using ray.xz by itself
   // collapses to thin horizontal bands at the horizon of a windscreen.
   vec2 hit=vec2(atan(ray.z,ray.x)*.95493,ray.y*.48)+lotWorld.xy*.068+lotWorld.zy*.073;
   float level=4.2+smoothstep(3.,19.,depth)*1.85;
   float foliage=textureLod(hillLeaves,fract(hit),level).a+textureLod(hillLeaves,fract(hit.yx*2.),level+.2).a;
   float glade=smoothstep(-.04,.63,ray.y)*(1.-smoothstep(.09,.78,foliage));
   vec3 reflection=mix(vec3(.081,.062,.053),vec3(.033,.066,.061),smoothstep(-.52,.16,ray.y));
   reflection=mix(reflection,min(skyRadiance(ray,2.35),vec3(1.3)),glade*.74);
   float fresnel=pow(1.-clamp(dot(v,normal),0.,1.),4.);
   float glass=step(.98,varnish);
   float sheen=varnish*(.057+.37*fresnel+.095*lotWet)+glass*.15;
   float dust=(1.-smoothstep(.22,.76,bodyPoint.y+.023*sin(bodyPoint.z*34.)))*.34;
   vec3 grime=texture2D(hillLeaves,fract(bodyPoint.zy*.47+bodyPoint.xy*.41)).rgb;
   outgoingLight=mix(outgoingLight,vec3(.165,.102,.066)*(1.-hillNight),dust*(.22+grime.g));
   outgoingLight=woodland(lotWorld,outgoingLight,depth,0.);
   outgoingLight+=reflection*sheen*(1.-.57*hillCloud)*(1.-.98*hillNight);
  `)
 };
 return m
}
function parkingLevel(m,near,range,name){
 const far=m.children[0],lod=new T.LOD();
 m.name='停車場 '+name;
 lod.addLevel(near,0);lod.addLevel(far,range,.12);
 m.add(lod);far.visible=false;return lod
}
// A second index buffer for the parked bike. Share the showroom positions,
// packed normals and paint. Weld small details only within the same joint.
function parkingFrame(g){
 const {position,bikeJoint}=g.attributes;
 const p=position.array,joint=bikeJoint.array;
 const bins=new Map(),ids=new Uint32Array(position.count);
 for(let i=0;i<ids.length;i++){
  // Packed positions have 12000 units per metre. A 16 mm cell projects to
  // approximately one pixel at the middle of the secondary viewing range.
  const x=round(p[3*i]/192),y=round(p[3*i+1]/192),z=round(p[3*i+2]/192);
  const key=x+512*(y+512*(z+512*joint[i]));
  let id=bins.get(key);
  if(id===undefined){id=i;bins.set(key,id)}
  ids[i]=id
 }
 const faces=[],ix=g.index.array;
 for(let k=0;k<ix.length;k+=3){
  const a=ids[ix[k]],b=ids[ix[k+1]],c=ids[ix[k+2]];
  if(a!==b&&a!==c&&b!==c)faces.push(a,b,c)
 }
 const out=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(g.attributes))out.setAttribute(name,attr);
 out.setIndex(faces);out.boundingSphere=g.boundingSphere;
 return out
}
function parkedDirtBike(m,index){
 // The showroom already owns the stationary neutral-pose geometry. No second
 // rider, independent drivetrain or live instrument display is needed here.
 const data=models[index]?.roomBike;
 if(!data)return;
 if(!data.ready)for(const step of prepareMotorcycles([index])){/* one static bike */}
 const bike=nearMotorcycle(index);
 bike.move({yaw:.43,wheel:0});
 const near=bike.root;
 near.position.y=.014;
 rod(near,0x30322e,[-.09,.385,.084],[-.39,.024,.172],.016);
 box(near,0x2d312f,-.39,.025,.172,.066,.016,.094);
 const lod=parkingLevel(m,near,24,bikes[index].name);
 const mid=new T.Group(),frame=bike.panels[0];
 near.updateMatrixWorld(true);
 const chassis=mesh(mid,parkingFrame(frame.geometry),frame.material);
 chassis.position.y=near.position.y;
 for(const o of bike.panels.slice(1)){
  if(!o.material.map&&o.geometry.attributes.position.count<40)continue;
  const panel=mesh(mid,o.geometry,o.material);
  panel.matrixAutoUpdate=false;panel.matrix.copy(o.matrixWorld)
 }
 mid.visible=false;lod.addLevel(mid,5.6,.09)
}
function parkedVehicle(m,type,paint){
 const cache=type+':'+paint;
 if(!parkingBodies.has(cache))parkingBodies.set(cache,buildParkingBody(type,paint));
 const near=new T.Mesh(parkingBodies.get(cache),lotFinish??=parkingMaterial());
 near.castShadow=near.receiveShadow=true;
 parkingLevel(m,near,48,type);
 kidsHill.bay(m.position.x,m.position.z,m.rotation.y);
 const {axles,track}=near.geometry.userData,co=cos(m.rotation.y),si=sin(m.rotation.y);
 // Fit the body to all four tyre patches on the cambered shoulder. Neither
 // the parking bays nor the collision shapes depend on the detail level.
 const [front,rear]=axles.map(z=>[-track,track].map(x=>{
  const a=m.position.x+co*x+si*z,b=m.position.z+co*z-si*x;
  kidsHill.contact(a,b,.42,.91);
  return getHeight(a,b)
 }));
 const f=(front[0]+front[1])*.5,r=(rear[0]+rear[1])*.5;
 m.position.y=mix(f,r,-axles[0]/(axles[1]-axles[0]));
 m.rotation.x=Math.atan((f-r)/(axles[1]-axles[0]));
 m.rotation.z=Math.atan((front[1]-front[0]+rear[1]-rear[0])/(4*track))
}
function buildParkingBody(type,paint){
 const truck=type==='flatbed',car=type==='hatch',van=type==='van';
 const rubber=0x191b1c,trim=0x282d30,gap=0x101718,glass=0x192c33,metal=0x9a9d98,alloy=0xc7c8c1;
 const amber=0xee8115,red=0xb31712,lens=0xe6eae2;
 const parts=new T.Group(),sides=[-1,1];
 const track=car?.77:.722,axles=truck?[-1.38,1.09]:van?[-1.28,1.155]:[-1.29,1.275];
 const w=car?.895:.845,nose=car?-2.011:truck?-2.31:-2.258,tail=car?2.01:truck?-.63:2.248;
 const belt=car?.867:1.117,roof=car?1.493:truck?1.88:1.96;
 const rim=car?.315:.33;
 const coat=c=>c===glass?1:c===paint?.48:c===metal||c===alloy||c===lens?.81:c===red||c===amber?.67:.07;
 const block=(...args)=>box(parts,...args);
 const bar=(c,a,b,r,n=6)=>rod(parts,c,a,b,r,r,n);
 // Rings through panel stations. The flat decks and quarter panels can keep
 // hard edges, while the bonnet, corners and roof roll smoothly into the light.
 function strip(c,rings,closed=true,caps=false){
  const p=[],ids=[],n=rings[0].length;
  for(const row of rings)for(const v of row)p.push(...v);
  for(let i=1;i<rings.length;i++)for(let j=0;j<(closed?n:n-1);j++){
   const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
   ids.push(a,a+n,b,b,a+n,b+n)
  }
  if(caps){
   // A shared lid tilts the windscreen normals toward the sky. Give each
   // end its own rim so the window reflects its actual rake.
   const first=p.length/3,last=first+n;
   for(const row of [rings[0],rings.at(-1)])for(const v of row)p.push(...v);
   for(let i=1;i<n-1;i++)ids.push(first,first+i,first+i+1,last,last+i+1,last+i)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);g.computeVertexNormals();
  return mesh(parts,g,c)
 }
 function shell(c,sections){
  return strip(c,sections.map(([y,x,a,b,r])=>{
   const pts=[];
   for(let k=0;k<4;k++)for(let j=0;j<=4;j++){
    const t=(k+j/4)*PI/2;
    pts.push([(k===0||k===3?1:-1)*(x-r)+r*cos(t),y,(k<2?b-r:a+r)+r*sin(t)])
   }
   return pts
  }),true,c!==glass)
 }
 function rounded(c,x,y,z,width,height,length,r,turn=0){
  const a=-length/2,b=-a,u=width/2,h=height/2;
  r=min(r,u*.91,h*.91,b*.91);
  const q=shell(c,[[-h,u-r*.65,a+r*.65,b-r*.65,r*.3],[-h+r,u,a,b,r],[h-r,u,a,b,r],[h,u-r*.65,a+r*.65,b-r*.65,r*.3]]);
  q.position.set(x,y,z);q.rotation.y=turn;return q
 }
 function tire(side,z){
  const x=track*side,r=rim,y=r-.011;
  // A turned sidewall, bead, tread channels and dished, vented metal rim.
  function turn(c,path){
   strip(c,path.map(([depth,radius])=>Array.from({length:28},(_,i)=>{
    const a=i*TAU/28;return [x+side*depth,y+cos(a)*radius,z+sin(a)*radius]
   })))
  }
  turn(rubber,[[-.093,.17],[-.104,r*.74],[-.094,r*.94],[-.079,r],[-.043,r],[-.04,r-.007],[-.036,r],[.036,r],[.04,r-.007],[.043,r],[.079,r],[.094,r*.94],[.107,r*.77],[.095,.192],[.083,.17]]);
  turn(0x363633,[[.104,r*.79],[.107,r*.8],[.103,r*.825]]);
  turn(car?metal:alloy,[[.09,.19],[.101,.187],[.102,.176],[.085,.163],[.071,.148],[.08,.104],[.098,.079],[.088,.01]]);
  const cap=(c,d,a,b,r,h,n=9)=>axle(parts,c,x+d*side,y+a,z+b,r,h,n);
  cap(trim,.084,0,0,.058,.042,14);cap(metal,.11,0,0,.042,.021,14);
  for(let i=0;i<10;i++){
   const a=TAU*i/10;
   cap(gap,.084,.133*cos(a),.133*sin(a),.023,.008,8);
   if(i%2===0)cap(0x545558,.101,.069*cos(a),.069*sin(a),.011,.016,6)
  }
  if(car)for(let j=0;j<5;j++){
   const a=TAU*j/5;
   block(alloy,x+side*.103,y+cos(a)*.111,z+sin(a)*.111,.014,.143,.029,a)
  }
  block(trim,x,.265,z+.38,.184,.29,.024,-.05)
 }
 for(const side of sides)for(const z of axles)tire(side,z);
 block(gap,0,.359,truck?.08:0,1.28,.215,truck?4.27:tail-nose-.32);
 // Side skirts stop at each wheel. Form the arch returns into the dark wells.
 const shoulder=car?.748:.811;
 const arches=truck?axles.slice(0,1):axles;
 const archR=rim+.066;
 for(const side of sides){
  const profile=[];
  let start=nose+.131;
  for(const z of arches){
   profile.push([start,.346],[z-archR,.346]);
   const outer=[],inner=[],well=[],lining=[];
   for(let i=0;i<=16;i++){
    const a=PI*i/16,cy=.345+sin(a)*archR,cz=z-cos(a)*archR;
    profile.push([cz,cy]);
    inner.push([side*(w+.019),cy,cz]);
    outer.push([side*(w+.004),cy+.036*sin(a),cz-.036*cos(a)]);
    well.push([side*(w-.24),cy-.015,cz])
    lining.push([side*(w-.212),.31,cz])
   }
   strip(car?trim:paint,[outer,inner],false);strip(gap,[inner,well],false);
   strip(gap,[well,lining],false);
   start=z+archR
  }
  profile.push([start,.346],[tail-.131,.346]);
  const edge=profile.map(([z,y])=>[side*w,y,z]);
  strip(paint,[edge,profile.map(([z])=>[side*w,shoulder+.012,z])],false);
  for(let j=0;j<arches.length+1;j++){
   const a=j?arches[j-1]+archR:nose+.12,b=j===arches.length?tail-.12:arches[j]-archR;
   if(b-a>.04)block(trim,(w-.022)*side,.342,(a+b)/2,.048,.052,b-a)
  }
 }
 shell(paint,[[.39,w-.29,nose+.06,tail-.06,.13],[shoulder-.03,w-.29,nose,tail,.12],[shoulder,w,nose,tail,.13],
  [shoulder+.044,w+.004,nose,tail,.136],[belt-.038,w-.008,nose+.03,tail-.028,.15],[belt,w-.026,nose+(car?.28:.064),tail-.068,.14]]);
 for(const side of sides){
  for(const end of [nose+.08,tail-.08])block(paint,side*(w-.121),.58,end,.238,.421,.133);
 }
 // Green-grey safety glass with a distinct sloping screen and pillars.
 const a=car?-1.254:nose+.072,b=tail-.076,u=w-.038,t=roof-.105;
 const f=a+(car?.71:.344),back=b-(car?.36:.078),top=u-(car?.123:.063);
 if(car)shell(paint,[[.821,.862,nose+.095,a+.06,.14],[.861,.839,nose+.235,a+.054,.146],[.914,.777,a-.085,a+.077,.073]]);
 const sill=car?.884:belt;
 shell(trim,[[sill-.028,u+.01,a-.02,b+.019,.117],[sill+.013,u+.007,a,b,.112]]);
 shell(glass,[[sill,u,a,b,.104],[mix(sill,t,.53),mix(u,top,.47),mix(a,f,.48),mix(b,back,.48),.109],[t,top,f,back,.098]]);
 shell(paint,[[t-.014,top+.021,f-.043,back+.038,.113],[t+.028,top+.022,f-.037,back+.034,.117],
  [roof-.023,top-.011,f+.012,back-.011,.139],[roof,top-.089,f+.109,back-.108,.146]]);
 for(const side of sides){
  const x=side*w;
  const pillar=(c,z1,z2,width,dx=0)=>{
   const bottom=side*(u+dx),high=side*(top+dx);
   const row=(v,y,z)=>[[v-side*.052,y,z-width/2],[v,y,z-width/2],[v,y,z+width/2],[v-side*.052,y,z+width/2]];
   strip(c,[row(bottom,sill-.016,z1),row(high,t+.026,z2)],true,true)
  };
  pillar(paint,a+.083,f+.076,.118,.019);pillar(paint,b-.086,back-.085,car?.268:.158,.018);
  const joins=truck?[]:van?[-.89,.373,1.47]:[-.065,1.067];
  for(const end of joins){
   pillar(trim,end,end+(car?.085:0),.123,.016);
   if(van)pillar(paint,end,end,.074,.022)
  }
  const doors=truck?[tail-.16]:van?[-.89,.373]:[-.065,1.067];
  for(const z of doors){
   const bottom=abs(z-axles[1])<.393?.749:abs(z-axles[0])<.393?.77:.369;
   bar(0x393938,[x+side*.002,bottom,z],[x+side*.006,shoulder+.021,z],.006);
   bar(0x393938,[x+side*.006,shoulder+.021,z],[x-side*.012,sill,z],.006);
   const latch=z-.164;
   block(trim,side*(w+.007),sill-.094,latch,.034,.058,.18);
   block(car?metal:0x495052,side*(w+.026),sill-.081,latch,.021,.024,.147)
  }
  if(van){
   block(trim,x,.842,0,.028,.039,4.23);
   block(metal,x,.804,0,.021,.012,4.21);
   block(trim,x,sill-.061,1.257,.017,.026,1.56)
  }
  bar(trim,[side*(w-.063),sill+.048,a+.25],[side*(w+.116),sill+.127,a+.246],.029);
  rounded(car?paint:trim,side*(w+.122),sill+.174,a+.248,.201,car?.105:.195,.122,.045,-side*.26);
  block(glass,side*(w+.132),sill+.171,a+.309,.154,car?.072:.161,.013,0,-side*.26);
  // Parked wiper arms lie along the two slopes of the glass.
  const dx=side*.39,z1=a-.051;
  bar(trim,[dx-.181,sill-.001,z1],[dx+.107,sill+.084,z1+.076],.009);
  bar(gap,[dx-.285,sill+.057,z1+.063],[dx+.25,sill+.089,z1+.083],.012);
  if(!truck)for(const k of [0,.797]){
   const z=mix(f,back,.133+k);
   block(trim,side*(top-.086),roof+.009,z,.047,.065,.122)
  }
  if(!truck)bar(trim,[side*(top-.078),roof+.055,f+.14],[side*(top-.078),roof+.055,back-.16],.021)
 }

 function plate(z,y,sign){
  block(trim,0,y,z,.413,.187,.026);
  block(0xe8e7da,0,y,z+.017*sign,.388,.16,.012);
  for(const x of [-.15,.15])block(0x636862,x,y+.058,z+.025*sign,.011,.011,.008)
 }
 // Recessed grille with a painted bumper surround, separate reflectors and
 // indicator lenses. No baked headlights or fictitious registration numbers.
 const front=car?.686:.892;
 rounded(car?paint:trim,0,.444,nose+.02,w*2+.023,.217,.245,.058);
 rounded(paint,0,.649,nose+.045,w*1.94,.244,.171,.068);
 const g=car?.873:.802;
 block(gap,0,front,nose-.032,g,.201,.069);
 for(let j=0;j<4;j++)block(j===3?metal:0x3d4447,0,front-.074+j*.046,nose-.075,g,.013,.014);
 block(gap,0,.425,nose-.107,1.18,.115,.033);
 for(let j=-5;j<=5;j++)block(0x414344,j*.097,.428,nose-.127,.018,.111,.011);
 plate(nose-.128,.463,-1);
 for(const side of sides){
  const x=side*(g/2+.182),z=nose-.038;
  rounded(trim,x,front,z,.382,.205,.098,.038);
  block(metal,x,front,z-.056,.328,.149,.019);
  for(let k=0;k<2;k++){
   const px=x+side*(k*.119-.088);
   rod(parts,0x657379,[px,front,z-.074],[px,front,z-.086],.064,.061,14);
   rod(parts,lens,[px,front,z-.086],[px,front,z-.096],.057,.048,14)
  }
  block(amber,x+side*.139,front,z-.069,.045,.128,.018);
  block(alloy,x,front+.076,z-.071,.319,.014,.026);
  block(amber,side*(w+.003),front,nose+.214,.022,.051,.116);
  if(!truck){
   const rz=tail+.006,px=side*(w-.156);
   rounded(trim,px,.827,rz,car?.36:.167,car?.202:.51,.107,.036);
   block(red,px,.876,rz+.058,car?.317:.149,car?.098:.323,.017);
   block(lens,px,car?.808:.817,rz+.069,car?.304:.147,.038,.014);
   block(amber,px,car?.761:.676,rz+.06,car?.294:.139,.047,.017);
   bar(trim,[side*.59,sill,tail-.017],[side*.59,.54,tail+.008],.006)
  }
 }
 if(!truck){
  rounded(trim,0,.426,tail-.021,w*2+.013,.187,.207,.05);
  rounded(paint,0,.612,tail-.055,1.614,.251,.173,.061);
  plate(tail+.03,.679,1);
  block(trim,0,.818,tail+.029,.337,.044,.037);
  bar(trim,[-.11,sill+.112,b+.01],[.389,sill+.048,b+.029],.013);
  block(red,0,t-.038,back+.029,.388,.038,.029);
  bar(0x74736e,[-.47,.26,tail-.401],[-.47,.26,tail+.076],.033,10)
 }else{
  // Drop-side bed with pressed ribs, gate latches, hinge pins, a folded
  // loading ramp and a toolbox secured by two tie-downs.
  const start=-.55,end=2.417,len=end-start,mid=(start+end)*.5;
  block(trim,0,.658,mid,1.63,.124,len);
  block(0x6d6b5d,0,.741,mid,1.68,.085,len);
  for(let i=-8;i<=8;i++)block(0x827964,i*.094,.791,mid,.08,.023,len-.045);
  for(const s of sides){
   const x=s*.847;
   block(paint,x,.968,mid,.054,.413,len);
   for(let i=0;i<3;i++)block(i===0?metal:0xc1c2b9,x+.029*s,.797+i*.122,mid,.027,.036,len);
   for(let i=0;i<=4;i++){
    const z=start+.061+(len-.122)*i/4;
    block(paint,x+.035*s,.968,z,.032,.42,.069);
    bar(0x606766,[x+.049*s,.756,z-.061],[x+.049*s,.756,z+.061],.024);
    block(trim,x+.061*s,1.096,z,.018,.025,.034)
   }
   block(metal,x,1.187,mid,.068,.039,len+.043);
   block(0x424c4b,s*.51,.566,end-.023,.529,.177,.138);
   block(red,s*.53,.579,end+.049,.26,.111,.031);
   block(amber,s*.725,.579,end+.049,.103,.112,.032);
   block(lens,s*.327,.579,end+.047,.101,.106,.031);
   bar(metal,[s*.781,.752,start],[s*.781,1.854,start],.032);
   bar(metal,[s*.781,.783,start+.388],[s*.781,1.55,start],.024);
   block(metal,s*.311,.433,1.625,.138,.146,1.41)
  }
  block(paint,0,.964,end,1.713,.426,.057);
  for(let i=0;i<3;i++)block(0xc1c2b9,0,.796+i*.153,end+.031,1.65,.031,.027);
  for(const x of [-.753,-.38,.38,.753])block(metal,x,.956,end+.039,.054,.422,.026);
  block(0x3b4141,0,.368,end-.045,1.6,.097,.094);
  plate(end+.027,.559,1);
  for(const y of [1.151,1.84])bar(metal,[-.78,y,start],[.78,y,start],.032);
  for(let j=-4;j<=4;j++)bar(metal,[j*.157,1.15,start],[j*.157,1.84,start],.012);
  for(const x of [.263,.689])block(alloy,x,.893,.985,.037,.126,2.41);
  for(let i=0;i<18;i++)block(metal,.476,.908,-.18+i*.137,.397,.042,.068);
  rounded(0x384d50,-.313,1.008,.082,.726,.4,.783,.047);
  rounded(0x282e30,-.313,1.207,.082,.75,.09,.801,.032);
  for(const x of [-.536,-.106]){
   block(0xe37317,x,1.261,.082,.041,.019,.818);
   for(const s of sides)block(0xc05a11,x,1.028,.082+s*.405,.042,.448,.018)
  }
 }
 // Flatten only the stationary props. Keep materials shared and store the
 // clearcoat weight as a normalized byte; no new mesh for individual fasteners.
 let vertices=0,count=0;
 for(const q of parts.children){
  vertices+=q.geometry.attributes.position.count;count+=q.geometry.index?.count??q.geometry.attributes.position.count
 }
 const pos=new Float32Array(vertices*3),nor=new Int8Array(vertices*3),colors=new Uint8Array(vertices*3);
 const reflect=new Uint8Array(vertices),index=vertices>65535?new Uint32Array(count):new Uint16Array(count);
 const basis=new T.Matrix3(),v=V();
 let i=0,k=0;
 for(const part of parts.children){
  const geo=part.geometry,{position,normal}=geo.attributes,base=i;
  part.updateMatrix();basis.getNormalMatrix(part.matrix);
  const c=part.material.color,strength=round(255*coat(c.getHex()));
  for(let j=0;j<position.count;j++,i++){
   v.fromBufferAttribute(position,j).applyMatrix4(part.matrix).toArray(pos,i*3);
   const ao=.48+.52*smooth(.15,.87,v.y);
   colors[3*i]=round(255*c.r*ao);colors[3*i+1]=round(255*c.g*ao);colors[3*i+2]=round(255*c.b*ao);
   v.fromBufferAttribute(normal,j).applyNormalMatrix(basis);
   nor[3*i]=round(v.x*127);nor[3*i+1]=round(v.y*127);nor[3*i+2]=round(v.z*127);
   reflect[i]=strength
  }
  if(geo.index)for(const j of geo.index.array)index[k++]=base+j;
  else for(let j=base;j<i;j++)index[k++]=j
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.BufferAttribute(nor,3,true));
 geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
 geo.setAttribute('coat',new T.BufferAttribute(reflect,1,true));
 geo.setIndex(new T.BufferAttribute(index,1));
 geo.userData={track,axles};geo.computeBoundingSphere();return geo
}
