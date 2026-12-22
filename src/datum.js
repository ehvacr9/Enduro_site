// TWD97 / TM2 121。直接查詢原始 20 m 格網，避免在另一個原點重複內插。
// 以停車點為基準做局部投影，保留網格相對真北的小角度旋轉。
function terrainDatum(x,z){
 const dx=clamp((719.40486244+0.9999478682*x+0.0026676268*z)*.05,0,topo.n-1.0001);
 const dz=clamp((175.79533850+-0.0027048011*x+0.9998977030*z)*.05,0,topo.m-1.0001);
 const i=floor(dx),j=floor(dz),k=i+j*topo.n,t=dx-i,u=dz-j,a=topo.cm;
 return mix(mix(a[k],a[k+1],t),mix(a[k+topo.n],a[k+topo.n+1],t),u)*.01-247
}
