// 只在碰撞位置展開一小段半透明網格。兩面共用幾何和著色器，跟隨場景預編譯。
const boundaryPanels=(()=>{
 const geo=new T.PlaneGeometry(10,7);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{age:{value:0},strength:{value:0},fade:{value:0}},
  vertexShader:`varying vec2 offset;
   void main(){
    offset=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 offset;
   uniform float age,strength,fade;
   void main(){
    float d=length(offset);
    float front=.12+(3.1+strength)*age;
    float wave=1.-smoothstep(.0,.23,abs(d-front));
    float rim=1.-smoothstep(.0,.024,abs(d-front));
    float inside=1.-smoothstep(front,front+.36,d);
    vec2 pitch=vec2(1.,1.73205), q=offset/.29;
    vec2 a=mod(q,pitch)-pitch*.5, b=mod(q-pitch*.5,pitch)-pitch*.5;
    vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
    float line=.5-max(cell.x,dot(cell,vec2(.5,.866025)));
    float aa=clamp(fwidth(line),.001,.13);
    float grid=1.-smoothstep(.013,.015+aa,line);
    float halo=1.-smoothstep(.0,1.1,d);
    float pulse=.87+.13*cos(6.*age-4.*d);
    float alpha=(.055+.44*grid+.16*halo)*inside*pulse+.28*wave+.43*rim;
    alpha*=fade*(.76+.24*strength)*(1.-smoothstep(1.2,3.45,d));
    vec3 amber=mix(vec3(1.,.41,.075),vec3(1.,.91,.58),wave+.32*halo);
    gl_FragColor=vec4(amber,clamp(alpha,0.,.92));
   }`
 });
 return [material,material.clone()].map((mat,i)=>{
  const panel=new T.Mesh(geo,mat);
  panel.rotation.y=i?0:PI/2;panel.visible=false;panel.renderOrder=9;
  world.add(panel);return panel
 })
})();
function hideBoundary(){
 for(const panel of boundaryPanels)panel.visible=false
}
function showBoundary(walls=p.walls){
 for(let i=0;i<2;i++){
  const edge=walls[i],panel=boundaryPanels[i];
  panel.visible=edge.quiet<1.12;
  if(!panel.visible)continue;
  panel.rotation.y=edge.angle??(i?0:PI/2);
  panel.position.set(edge.x,edge.y,edge.z);
  const u=panel.material.uniforms;
  u.age.value=edge.age;u.strength.value=edge.strength;
  u.fade.value=1-smooth(.32,1.12,edge.quiet)
 }
}
