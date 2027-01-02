// Offline generation only. Mapzen Terrarium z9 tiles from
// https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{x}/{y}.png
// Save as test-results/dem-{x}-{y}.png then run node hosting/taiwan-relief.cjs.
const fs=require('node:fs'),{PNG}=require('../qa/iphone/node_modules/playwright-core/lib/utilsBundle.js');
const tiles=new Map();
for(let x=425;x<=429;x++)for(let y=218;y<=224;y++)
 tiles.set(x*1000+y,PNG.sync.read(fs.readFileSync('test-results/dem-'+x+'-'+y+'.png')).data);
const w=960,h=1450,out=new PNG({width:w,height:h}),grid=new Float32Array(w*h);
// Local tangent plane centred near the forest. 300 m per output pixel.
for(let j=0;j<h;j++){
 const lat=(25.1-(j*300-50000)/110800)*Math.PI/180;
 const v=Math.floor(65536*(1-Math.asinh(Math.tan(lat))/Math.PI));
 for(let i=0;i<w;i++){
  const lon=121.35+(i*300-190000)/(111320*Math.cos(lat));
  const u=Math.floor((lon+180)/360*131072);
  const t=tiles.get((u>>8)*1000+(v>>8)),p=((v&255)*256+(u&255))*4;
  if(t)grid[j*w+i]=Math.max(0,t[p]*256+t[p+1]+t[p+2]/256-32768)
 }
}
// Keep the connected mainland of Taiwan, omitting neighbouring coasts.
const land=new Uint8Array(w*h),stack=[700*w+470];
while(stack.length){
 const i=stack.pop();
 if(land[i]||!grid[i])continue;
 land[i]=1;stack.push(i-1,i+1,i-w,i+w)
}
for(let i=0;i<grid.length;i++){
 if(!land[i])continue;
 const z=grid[i],a=grid[i-1],b=grid[i-w],coast=!a||!b||!grid[i+1]||!grid[i+w];
 const line=[a,b].some(n=>Math.floor(n/250)!==Math.floor(z/250));
 const light=Math.max(-20,Math.min(28,(a+b-2*z)*.13))+z*.016;
 out.data.set(coast?[140,204,182,255]:[34+light+(line?29:0),77+light+(line?32:0),72+light*.59+(line?23:0),255],4*i)
}
fs.writeFileSync('art/taiwan-relief.png',PNG.sync.write(out));
console.log(land.reduce((a,b)=>a+b)*.09,'km²')
