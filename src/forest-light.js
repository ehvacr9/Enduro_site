// Shared linear lighting. No render targets or weather-specific shader permutations.
// The two axes are the light camera's right/up, not the world's X/Z.
const forestLight=(()=>{
 const day=V(15,24,11),dusk=V(-.41,.235,1);
 const sun=day.clone().normalize(),right=V(),up=V(),zenith=V(0,1,0);
 const uniforms={forestSun:{value:sun},sunColor:{value:V(1,.88,.68)},duskMix:{value:0},forestTone:{value:V(1,1,1)}};
 const tones=[[1.02,1,.965],[.92,.993,1.06],[1.035,1,.93],[.87,.985,1.14],[1.095,.976,.925]];
 const code='uniform vec3 forestSun,sunColor,forestTone;uniform float duskMix;\n';
 const garageSun=garage.children.find(n=>n.isDirectionalLight);
 function set(w){
  const n=w.night,d=w.sunset;
  if(d)sun.copy(dusk);
  else if(n)sun.set(.26,.38,-.85);
  else sun.copy(day);
  sun.normalize();right.crossVectors(zenith,sun).normalize();up.crossVectors(sun,right);
  uniforms.duskMix.value=d?1:0;
  uniforms.forestTone.value.fromArray(tones[d?4:w.id]);
  const strength=n?.085:w.rain?.09*(1-w.rain):w.id===2?.57:1;
  uniforms.sunColor.value.set(1,n?1.31:d?.555:.89,n?2.08:d?.213:.7).multiplyScalar(strength);
  garageSun.position.copy(sun).multiplyScalar(10);
  garageSun.color.set(d?0xffc089:n?0xbcd8ff:w.rain?0xdae7ff:0xfff1d8);
  garageSun.intensity=d?2.68:2.35
 }
 function snap(v){
  const pixel=44/shadowLight.shadow.mapSize.x;
  for(const axis of [right,up]){
   const x=v.dot(axis);
   v.addScaledVector(axis,round(x/pixel)*pixel-x)
  }
 }
 // Tint the shaded scene in linear space before fog. Preserve UI whites.
 function shade(s,body=''){
  Object.assign(s.uniforms,uniforms);
  s.fragmentShader=code+s.fragmentShader.replace('#include <opaque_fragment>',body+'\noutgoingLight*=forestTone;\n#include <opaque_fragment>')
 }
 return {set,snap,sun,day,dusk,uniforms,code,shade}
})();
