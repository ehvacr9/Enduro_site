// Run after build.mjs with Playwright and Chrome. Inject diagnostics only in the test page.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');

async function compareMeshes(){
 // Coarser terrain must cover the tile once and match every full-resolution edge.
 const indices=distantIndex.array,edges=new Set();
 let area=0;
 for(let k=0;k<indices.length;k+=3){
  const [a,b,c]=indices.subarray(k,k+3);
  const x=i=>i%65,z=i=>Math.floor(i/65);
  const twice=(z(b)-z(a))*(x(c)-x(a))-(x(b)-x(a))*(z(c)-z(a));
  if(twice<=0)throw Error('Inverted terrain face');
  area+=twice/2;
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   const id=Math.min(u,v)*4225+Math.max(u,v);
   if(edges.has(id))edges.delete(id);else edges.add(id)
  }
 }
 if(area!==4096||edges.size!==256)throw Error('Inconsistent terrain boundary');
 await prepareField();
 if(!regionWorker)throw Error('Worker fallback');
 await prepare();
 changeSky();
 const samples=new Set([regions[0],regions[rows*cols-1]]);
 for(const t of tracks){
  const r=regions.find(r=>r.job.s===t.from);
  samples.add(r);
  const {x,z}=at(t.from);
  samples.add(regions[floor((z-Z0)/side)*cols+floor((x-X0)/side)]);
 }
 for(const r of samples){
  r.distance=0;
  const data=await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('No reply for '+r.id)),5000);
   regionWorker.addEventListener('message',e=>{clearTimeout(timeout);resolve(e.data)},{once:true});
   regionWorker.postMessage({epoch,id:r.id,...r.job})
  });
  buildRegion(r);
  if(r.meshes.length!==data.meshes.length||r.stems.length!==data.trunks.length)throw Error('Region count '+r.id);
  r.meshes.forEach((mesh,index)=>{
   for(const [key,attr] of Object.entries(mesh.geometry.attributes)){
    const values=data.meshes[index].attributes[key].array;
    if(attr.array.length!==values.length||attr.array.some((v,i)=>v!==values[i]))throw Error('Geometry mismatch '+r.id+' '+key)
   }
  });
  unloadRegions([r]);
  buildRegion(r,data);unloadRegions([r])
 }
 return samples.size;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  const code=fs.readFileSync('dist/game.js','utf8');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',()=> 'window.compareMeshes='+compareMeshes.toString()+';return;')}));
  page.on('console',m=>{if(m.text().includes('worker'))console.log(m.text())});
  await page.goto(pathToFileURL('dist/index.html').href);
  const count=await page.evaluate(()=>window.compareMeshes());
  assert.ok(count>=30);
  console.log('Matched mesh data for',count,'regions');
 }finally{await browser.close()}
})();
