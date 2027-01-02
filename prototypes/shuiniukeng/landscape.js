// 地貌遠近共用一個網格。預烘地形遮蔽與西曬，在片段著色器混合車轍、沉積帶和草土。
function buildLandscape(scene,f,shade,lighting=null){
  const {nx,nz,step,x0,z0,H,hash,noise,offset}=f;
  const time={value:0};
  const sun=V(-.83,.45,-1).normalize();
  const data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++)data[i]=floor(256*hash(i,95));
  const grit=new T.DataTexture(data,256,256);
  grit.wrapS=grit.wrapT=T.RepeatWrapping;
  grit.generateMipmaps=true;grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter;
  grit.needsUpdate=true;
  const uniforms={originX:{value:scene.position.x},clock:time,dust:{value:grit},sun:{value:sun},haze:{value:1},
    climate:{value:lighting?.climate??new T.Vector4()},lamp:{value:lighting?.lamp??new T.Vector4()},
    beam:{value:lighting?.beam??V()}};
  const vertex=`
    varying vec3 pos;
    void main(){
      pos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`;
  const header=`
    uniform float originX;
    uniform float clock;
    uniform float haze;
    uniform vec4 climate,lamp;
    uniform vec3 beam;
    uniform vec3 sun;
    uniform sampler2D dust;
    varying vec3 pos;
    float grain(vec2 p){return texture2D(dust,p/256.).r-.5;}
    vec3 ambient(vec3 c){
      vec3 clouds=vec3(.77,.86,.91)*dot(c,vec3(.29,.61,.1));
      c=mix(c,clouds,.77*climate.x);
      c*=mix(vec3(1.),vec3(1.13,.80,.61),climate.w);
      return mix(c,c*vec3(.13,.20,.33),climate.y);
    }
    vec3 sky(vec3 dir){
      float day=max(dir.y,0.);
      float glare=max(0.,dot(dir,sun));
      vec3 horizon=mix(vec3(.89,.92,.81),vec3(1.,.84,.62),pow(glare,6.));
      vec3 blue=mix(vec3(.46,.69,.75),vec3(.14,.38,.57),smoothstep(.16,.88,day));
      return mix(horizon,blue,1.-exp(-day*5.8));
    }
  `;
  const dome=new T.Mesh(new T.SphereGeometry(1640,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,vertexShader:vertex,fragmentShader:header+`
    void main(){
      vec3 dir=normalize(pos-cameraPosition);
      vec3 c=sky(dir);
      float glow=length(dir-sun);
      vec2 p=dir.xz/max(.03,dir.y)*vec2(1.5,4.)+vec2(clock*.017,0.);
      float mist=grain(p)+.5*grain(p*2.25)+.2*grain(p*6.);
      c=mix(c,vec3(1.,.93,.82),.56*smoothstep(.025,.54,mist)*smoothstep(.05,.29,dir.y));
      c+=vec3(.35,.23,.1)*exp(-glow*6.);
      c=mix(c,vec3(1.,1.,.91),1.-smoothstep(.031,.033,glow));
      gl_FragColor=vec4(ambient(c),1.);
    }`
  }));
  dome.renderOrder=-3;scene.add(dome);
  const sea=new T.Mesh(new T.PlaneGeometry(3000,1190),new T.ShaderMaterial({
    uniforms,vertexShader:vertex,fragmentShader:header+`
    void main(){
      vec3 v=normalize(pos-cameraPosition);
      float range=length(pos-cameraPosition);
      float d=range*min(1.35,haze);
      vec2 uv=vec2(pos.x-originX,pos.z)*vec2(.28,2.);
      float wave=grain(uv+vec2(0.,clock*.74))+.45*grain(uv*.31-clock*.24);
      float glitter=dot(normalize(sun.xz),normalize(v.xz));
      vec3 water=mix(vec3(.16,.49,.51),vec3(.32,.56,.64),smoothstep(160.,400.,d));
      water+=.12*wave+vec3(.64,.39,.19)*pow(max(glitter,0.),72.)*max(0.,.62+wave*2.);
      float beach=pos.z+300.-3.*sin(.041*(pos.x-originX))-2.*sin(.092*(pos.x-originX));
      water=mix(water,vec3(.88,.90,.82),.72*smoothstep(-8.,1.,beach+wave*6.)*
        smoothstep(.1,.8,sin(beach*2.+wave*3.-clock*1.6)));
      vec3 horizon=sky(v)+vec3(.35,.23,.1)*exp(-length(v-sun)*6.);
      float farWater=max(smoothstep(475.,1140.,d),smoothstep(1010.,1320.,range));
      gl_FragColor=vec4(ambient(mix(water,horizon,farWater)),1.);
    }`
  }));
  sea.rotation.x=-PI/2;sea.position.z=-865;scene.add(sea);

  // 海側池塘及谷底淺水在各自的等高面與網格相交，共用一個材質。
  const poolMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:header+`
    void main(){
      vec3 view=pos-cameraPosition,dir=normalize(view);
      vec2 p=vec2(pos.x-originX,pos.z)*vec2(1.,4.);
      float wave=grain(p+clock*.46)+.42*grain(p*3.-clock*.71);
      float rim=pow(1.-abs(dir.y),3.);
      vec3 color=pos.y<6.||pos.y>25.?vec3(.34,.48,.40):vec3(.49,.37,.235);
      color=mix(color,sky(vec3(dir.x,-dir.y,dir.z)),.11+.55*rim)+.063*wave;
      gl_FragColor=vec4(ambient(mix(color,sky(dir),1.-exp(-.00000188*dot(view,view)*haze*haze))),1.);
    }`});
  for(const p of [f.pond,f.mudFlat]){
    const size=p===f.pond?3.1:2;
    const tile=new T.Mesh(new T.PlaneGeometry(p.w*size,p.d*size),poolMaterial);
    tile.rotation.x=-PI/2;tile.position.set(p.x,p.y,p.z);scene.add(tile);
  }
  const stream=[],faces=[];
  for(let i=0;i<=60;i++){
    const t=i*.5-15,mid=f.creekCenter(t);
    for(const sign of [-1,1]){
      const [x,z]=f.cavePoint(t,mid+sign*2.86);
      stream.push(x,29.76-.017*t,z)
    }
    const n=2*i;
    if(i)faces.push(n-2,n-1,n,n,n-1,n+1)
  }
  const bed=new T.BufferGeometry();
  bed.setAttribute('position',new T.Float32BufferAttribute(stream,3));bed.setIndex(faces);
  scene.add(new T.Mesh(bed,poolMaterial));
  const site=new Uint8Array(H.length*4);
  const xyz=new Float32Array(H.length*3),paint=new Float32Array(H.length*4);
  const ids=new Uint32Array((nx-1)*(nz-1)*6);
  for(let j=0,n=0;j<nz;j++)for(let i=0;i<nx;i++,n++){
    const x=x0+i*step,z=z0+j*step;
    // 只拉伸可騎邊界外的網格，保留場內高度取樣與輪胎接地點的一致性。
    const tail=max(0,z-f.nearZ),edge=max(0,abs(x)-f.nearX);
    xyz[n*3]=x+Math.sign(x)*edge*edge*.43;
    xyz[n*3+1]=H[n]+smooth(0,56,tail)*(23+15*noise(x,z,30));
    xyz[n*3+2]=z+tail*tail*.32;
    // 沿地平線取樣，將陡壁在溝底投下的長陰影及窪地的柔和遮蔽烘在頂點上。
    let block=0,ao=0;
    for(let m=2;m<min(j,106);m+=1+(m>>3)){
      const h=H[n-m*nx-min(i,round(.83*m))]-H[n];
      block=max(block,h/(step*m));
    }
    for(const m of [2,7,19]){
      if(i<m||j<m||i+m>=nx||j+m>=nz)continue;
      const dif=H[n-m]+H[n+m]+H[n-nx*m]+H[n+nx*m]-4*H[n];
      ao+=clamp(dif/(step*m*3));
    }
    site[n*4]=round(f.width[n]*85);
    site[n*4+1]=f.clearing[n];
    site[n*4+2]=f.woods[n];
    const creek=f.creek(x,z);
    site[n*4+3]=round(255*max(
      creek?1-smooth(1.8,4.6,abs(creek.u)):0,
      (1-smooth(f.mudFlat.y+.1,f.mudFlat.y+.5,H[n]))*(1-smooth(18,26,abs(x)))*(1-smooth(9,15,abs(z-f.mudFlat.z))),
      (1-smooth(4.1,5.2,H[n]))*(1-smooth(26,34,abs(x-20)))*(1-smooth(16,21,abs(z+116)))));
    paint[n*4]=offset[n];
    paint[n*4+1]=abs(offset[n]);
    paint[n*4+2]=(.98-.28*smooth(.27,.61,block)-.10*ao)*(1-shade[n]/255);
    paint[n*4+3]=.6*noise(x,z,18)+.4*noise(x,z,6);
  }
  const g=new T.BufferGeometry();
  // 10 公尺分塊，車道、溪谷和峽谷保留逐格三角面；遠坡共用邊界頂點避免裂縫。
  let k=0;
  const tri=(a,b,c)=>{ids[k++]=a;ids[k++]=b;ids[k++]=c};
  for(let j=0;j<nz-1;j+=8)for(let i=0;i<nx-1;i+=8){
    const a=j*nx+i,b=a+nx*8,c=a+4*nx+4,x=x0+(i+4)*step,z=z0+(j+4)*step;
    if(abs(offset[c])<15||z<110&&z> -185&&abs(x)<205||hypot(x-f.cave.x,z-f.cave.z)<48){
      for(let m=0;m<8;m++)for(let u=a+m*nx;u<a+m*nx+8;u++){
        tri(u,u+nx,u+1);tri(u+1,u+nx,u+nx+1)
      }
    }else for(let u=0;u<8;u++){
      tri(c,a+u+1,a+u);tri(c,b+u,b+u+1);
      tri(c,a+u*nx,a+(u+1)*nx);tri(c,a+8+(u+1)*nx,a+8+u*nx)
    }
  }
  g.setIndex(new T.BufferAttribute(ids.subarray(0,k),1));
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('soil',new T.BufferAttribute(paint,4));
  g.setAttribute('surface',new T.BufferAttribute(site,4,true));
  g.computeVertexNormals();
  const terrain=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,vertexShader:`attribute vec4 soil; attribute vec4 surface;
      varying vec4 tint,site; varying vec3 norm;
    `+vertex.replace('pos=','site=surface;tint=soil;norm=normal;pos='),
    fragmentShader:header+`
      varying vec4 tint,site; varying vec3 norm;
      void main(){
        vec3 normal=normalize(norm);
        float slope=1.-normal.y;
        vec2 p=vec2(pos.x-originX,pos.z)+pos.y*vec2(.47,.87);
        float grit=grain(p*15.)*.7+grain(p*42.)*.4;
        float pebble=grain(p*5.6)+grit*.37;
        float stone=smoothstep(.26,.41,pebble);
        float mottled=grain(p*1.22)+.45*grain(p*4.6)+.25*grit;
        float drift=.23*tint.w+.19*mottled;
        float grass=smoothstep(-.085,.13,.156-slope+drift);
        vec3 turf=mix(vec3(.267,.388,.161),vec3(.646,.606,.282),smoothstep(-.52,.43,tint.w-.67*mottled));
        turf=mix(turf,vec3(.18,.31,.19)+.125*mottled,site.z*.89);
        // 黃土壁的水平礫石帶與順坡沖蝕痕。
        float runnel=grain(vec2(p.x*.71-pos.y*.33,pos.y*.094));
        float layers=pos.y+.41*sin((pos.x-originX)*.096)+.46*tint.w+.20*mottled;
        float strata=grain(vec2(layers*.39,2.))+.28*grain(vec2(layers*1.8,1.));
        float wash=grain(vec2(pos.x-originX,pos.z)*.58)+.32*grain(vec2(pos.x-originX,pos.z)*1.35);
        float ledge=smoothstep(.235,.38,grain(vec2(layers*1.65,4.))+drift*.24);
        vec3 cliff=mix(vec3(.495,.291,.169),vec3(.954,.768,.542),clamp(.52+strata*.59+drift+.28*wash,0.,1.));
        cliff+=.091*stone-.061*smoothstep(.21,.37,-pebble)+.024*sin(layers*9.)+.075*mottled-.155*ledge;
        cliff=mix(cliff,vec3(.58,.42,.245),.19)+.13*runnel-.087*smoothstep(.24,.38,runnel);
        float gravelBand=smoothstep(.12,.42,grain(vec2(layers*1.06,2.7)));
        cliff+=gravelBand*(.23*pebble-.093);
        vec3 land=mix(cliff,turf,max(grass,site.z*.72*(1.-smoothstep(.24,.53,slope))));
        // 只在中心線穿越網格的區域內插正負距離，避免平行車轍之間多出一條假路。
        float dist=tint.y<1.1?abs(tint.x):tint.y;
        float width=site.x*3.;
        float narrow=1.-smoothstep(1.4,2.1,width);
        float edge=1.-smoothstep(.51,1.22,dist/max(width,.35)+.25*mottled+.22*tint.w);
        float lane=edge*smoothstep(.12,.41,width);
        float ruts=1.-smoothstep(.06,.33,abs(dist-.72+drift*.62));
        float seam=1.-smoothstep(.07,.57,dist);
        float doubleTrack=smoothstep(-.4,.32,tint.w+.24*mottled);
        lane*=1.-narrow*doubleTrack*seam*.87;
        vec3 trail=mix(vec3(.66,.482,.315),vec3(.913,.757,.508),.45+drift);
        trail=mix(trail,vec3(.59,.397,.239)+.09*mottled+.04*grit,smoothstep(118.,190.,pos.z)*(.58+.38*site.z));
        trail-=.109*mix(ruts,seam,narrow*(1.-doubleTrack))+.04*smoothstep(1.75,2.2,dist)*edge;
        // 採掘面前的沖積礫地有交錯輪痕。避開整片平地被染成一條連續公路。
        float fan=smoothstep(.1,.88,site.y+.31*mottled+.19*tint.w)*(1.-smoothstep(.07,.29,slope));
        float prints=grain(vec2((pos.x-originX)*.086,(pos.z+.44*(pos.x-originX))*4.5))+.45*grain(vec2(.14*(pos.x-originX),pos.z*3.));
        vec3 gravel=mix(vec3(.631,.522,.395),vec3(.824,.735,.589),.55+drift)+.11*prints;
        land=mix(land,gravel,fan);
        float access=abs((pos.x-originX)+142.-.22*pos.z-3.*sin(.06*pos.z));
        float asphalt=(1.-smoothstep(3.3,4.45,access+.37*mottled))*smoothstep(-146.,-140.,pos.z)*(1.-smoothstep(84.,125.,pos.z));
        land=mix(land,vec3(.45,.42,.37)+.08*prints,asphalt);
        land=mix(land,trail,lane*(1.-.73*fan));
        land+=.132*grit+.084*mottled+(.118*stone-.069*smoothstep(.24,.38,-pebble))*max(fan,lane);
        land*=1.-.37*site.w;
        float shore=pos.z+300.-3.*sin((pos.x-originX)*.041)-2.*sin((pos.x-originX)*.092);
        land=mix(vec3(.58,.56,.51)+grit*.1,land,smoothstep(9.,26.,shore+mottled*4.));
        float road=abs(pos.z+159.-3.*sin((pos.x-originX)*.014));
        if(road<19.){
          float local=abs(road-14.9);
          land=mix(vec3(.33,.32,.31)+grit*.046,land,smoothstep(3.2,3.6,local));
          land=mix(land,vec3(.91,.89,.8),1.-smoothstep(.05,.14,abs(local-2.9)));
          land*=.73+.27*smoothstep(9.,14.,road);
        }
        float light=.98+.32*dot(normal,sun)+.09*(normal.y-1.);
        land*=light*tint.z;
        land+=vec3(.052,.07,.11)*(1.-tint.z);
        vec3 view=pos-cameraPosition;
        land=mix(land,sky(normalize(view)),1.-exp(-.00000188*dot(view,view)*haze*haze));
        float fade=smoothstep(720.,1150.,max(abs((pos.x-originX)),pos.z));
        float film=climate.z*(1.-fade)*max(lane,fan);
        vec3 rgb=ambient(mix(land,sky(normalize(view)),fade))*(1.-.34*film);
        rgb+=vec3(.11,.13,.15)*film*pow(1.-clamp(dot(normalize(-view),normal),0.,1.),4.)*(1.-climate.y);
        if(lamp.w>0.){
          vec3 ray=pos-lamp.xyz;
          float cone=smoothstep(.84,.985,dot(normalize(ray),beam));
          rgb+=lamp.w*cone*(land+.16)*vec3(1.,.93,.78)/(1.+.0054*dot(ray,ray));
        }
        gl_FragColor=vec4(rgb,1.);
      }`
  }));
  scene.add(terrain);
  if(!lighting){
    scene.fog=new T.FogExp2(0xffdcad,.00137);
    scene.add(new T.HemisphereLight(0xfff2d9,0xb2896a,1.68));
    const light=new T.DirectionalLight(0xffdea6,2.1);
    light.position.set(-67,55,-75);scene.add(light);
  }else lighting.dome=dome;
  return (t,camera,haze)=>{
    time.value=t;dome.position.copy(camera.position);
    dome.scale.setScalar(min(1,camera.far*.91/1640));
    uniforms.haze.value=haze;if(!lighting)scene.fog.density=.00137*haze;
  };
}

// 後輪穿越谷底淺水時改噴泥點，離開後恢復風向吹散的砂塵。重用同一組粒子。
function addTrailSpray(scene,f){
  const count=32,geo=new T.BufferGeometry(),xyz=new Float32Array(count*3);
  const tint=new Float32Array(count*4),vel=new Float32Array(count*3);
  const pos=new T.BufferAttribute(xyz,3),fx=new T.BufferAttribute(tint,4);
  geo.setAttribute('position',pos);geo.setAttribute('spray',fx);
  const particles=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 spray;
      varying vec4 plume;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(spray.z/max(.2,-p.z),1.,96.);
        plume=spray;
      }`,
    fragmentShader:`
      varying vec4 plume;
      void main(){
        float falloff=1.-smoothstep(.04,.49,length(gl_PointCoord-.5));
        vec3 tint=mix(vec3(.83,.706,.53),vec3(.53,.402,.26),plume.y);
        gl_FragColor=vec4(tint,plume.x*falloff*plume.w);
      }`
  }));
  particles.frustumCulled=false;
  scene.add(particles);
  let cursor=0,carry=0;
  return (s,dt,pixels)=>{
    if(!dt){tint.fill(0);carry=0;particles.visible=false;return}
    const h=s.point.heading,x=s.x-.69*sin(h),z=s.z+.69*cos(h);
    const wet=f.wet(x,z),speed=abs(s.speed);
    const intensity=clamp((speed-1.4)/7)*(wet?1:s.away>4?.24:.62);
    carry+=dt*intensity*(wet?65:25);
    while(carry>=1){
      carry--;cursor=(cursor+1)%count;
      const k=cursor*3,j=cursor*4,r=f.hash(cursor,33),side=(r-.5)*(wet?5:1.6);
      xyz[k]=x;xyz[k+1]=wet?f.mudFlat.y:f.height(x,z)+.055;xyz[k+2]=z;
      vel[k]=cos(h)*side+.37;vel[k+1]=(wet?2.45:.64)*(.38+f.hash(cursor,16));vel[k+2]=sin(h)*side;
      tint[j]=1;tint[j+1]=Number(wet);tint[j+3]=(wet?.92:.31)*intensity;
    }
    let live=false;
    for(let j=0,k=0;j<tint.length;j+=4,k+=3){
      if(tint[j]<=0)continue;
      const splash=tint[j+1];
      tint[j]=max(0,tint[j]-dt*(splash?2.2:1.18));
      tint[j+2]=pixels*(splash?.087:.24+.98*(1-tint[j]));
      vel[k+1]-=dt*splash*9.8;
      xyz[k]+=vel[k]*dt;xyz[k+1]+=vel[k+1]*dt;xyz[k+2]+=vel[k+2]*dt;
      live=true;
    }
    particles.visible=live;
    if(live)pos.needsUpdate=fx.needsUpdate=true;
  };
}
