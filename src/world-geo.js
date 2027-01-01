// WGS84 (lon,lat) ↔ TWD97 / TM2 zone 121 (EPSG:3826) ↔ local metres.
// GRS80, scale .9999. For game positioning only; no epoch or geoid transform.
const linkouGeo=(()=>{
 const a=6378137,f=1/298.257222101,e=f*(2-f),ep=e/(1-e),rad=Math.PI/180,k=.9999;
 const E=270000,N=2786000,width=30000,height=32000,span=2000,step=20;
 function project(lon,lat){
  const phi=lat*rad,L=(lon-121)*rad,s=Math.sin(phi),c=Math.cos(phi),t=Math.tan(phi);
  const v=a/Math.sqrt(1-e*s*s),T=t*t,C=ep*c*c,A=c*L;
  const m=a*((1-e/4-3*e**2/64-5*e**3/256)*phi
   -(3*e/8+3*e**2/32+45*e**3/1024)*Math.sin(2*phi)
   +(15*e**2/256+45*e**3/1024)*Math.sin(4*phi)-35*e**3/3072*Math.sin(6*phi));
  const east=250000+k*v*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120);
  const north=k*(m+v*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720));
  return {x:east-E,z:N-north}
 }
 function unproject(x,z){
  let lon=121+(E+x-250000)/101000,lat=(N-z)/110760;
  for(let i=0;i<5;i++){
   const q=project(lon,lat);lon+=(x-q.x)/101000;lat-=(z-q.z)/110760
  }
  return {lon,lat}
 }
 const forest=project(121.361296,25.033748),coast=project(121.31760658433923,25.119673608101554);
 function fromScene(x,z,coastal=false){
  // Existing terrainDatum uses a local tangent plane. West gate anchored to OSM 7369407640.
  if(coastal)return {x:coast.x+x+4090,z:coast.z+z-44};
  return {x:forest.x+.9999478682*x+.0026676268*z,z:forest.z-.0027048011*x+.9998977030*z}
 }
 function toScene(x,z,coastal=false){
  if(coastal)return {x:x-coast.x-4090,z:z-coast.z+44};
  const dx=x-forest.x,dz=z-forest.z,d=.9999478682*.9998977030+.0026676268*.0027048011;
  return {x:(.9998977030*dx-.0026676268*dz)/d,z:(.0027048011*dx+.9999478682*dz)/d}
 }
 function tile(x,z){
  if(!(x>=0&&x<=width&&z>=0&&z<=height))return null;
  const i=Math.min(width/span-1,Math.floor(x/span)),j=Math.min(height/span-1,Math.floor(z/span));
  return {key:i+'-'+j,u:x-i*span,v:z-j*span}
 }
 function sample(cm,u,v,stride=101){
  if(!(u>=0&&v>=0&&u<=(stride-1)*step&&v<=(cm.length/stride-1)*step))return null;
  const i=Math.min(stride-2,Math.floor(u/step)),j=Math.min(cm.length/stride-2,Math.floor(v/step));
  const t=u/step-i,r=v/step-j,b=j*stride+i;
  let sum=0;
  for(const [index,w] of [[b,(1-t)*(1-r)],[b+1,t*(1-r)],[b+stride,(1-t)*r],[b+stride+1,t*r]]){
   if(!w)continue;
   if(cm[index]===-2147483648)return null;
   sum+=cm[index]*w
  }
  return sum/100
 }
 return {E,N,width,height,span,step,project,unproject,fromScene,toScene,tile,sample,forest,coast}
})();
if(typeof module!=='undefined')module.exports=linkouGeo;
