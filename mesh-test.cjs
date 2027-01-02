// Run after build.mjs with Playwright and Chrome. Inject diagnostics only in the test page.
const {chromium}=require('./qa/iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');

function checkTileIndex(indices){
 // Coarser terrain must cover the tile once and match every full-resolution edge.
 const edges=new Set();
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
}
async function compareMeshes(){
 checkTileIndex(distantIndex.array);checkTileIndex(farIndex.array);
 await prepareField();
 if(document.documentElement.dataset.field!=='worker')throw Error('Worker fallback');
 // Compare the transferred colours and the state handed to foliage with the main-thread path.
 const sample=surfaceSampler(surfacePalette()),before=seed;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const actual=tileSurfaces[i+j*cols],expected=sample(i,j);
  if(expected.seed!==actual.seed||expected.clr.length!==actual.clr.length||
   !expected.clr.every((channel,k)=>channel===actual.clr[k]))throw Error('Worker surface mismatch '+[i,j])
 }
 seed=before;
 // Test every packed normal against Three.js before positions are quantized for the GPU.
 const compact=packFoliage;
 let normals=0;
 packFoliage=()=>{
  const test=new T.BufferGeometry(),scratch=new Map();
  for(const {geometry:g,material} of chunks){
   if(material!==trailMat)continue;
   const n=g.attributes.position.count;
   if(!scratch.has(n))scratch.set(n,new T.BufferAttribute(new Float32Array(n*3),3));
   test.setAttribute('position',g.attributes.position);
   test.setAttribute('normal',scratch.get(n));test.setIndex(g.index);
   test.computeVertexNormals();
   const reference=test.attributes.normal.array;
   if(!g.attributes.normal.array.every((value,k)=>value===round(reference[k]*127)))throw Error('Terrain normal mismatch');
   normals+=n
  }
  compact()
 };
 // 建置時的每一格都要能還原到相同順序的碰撞物件，包括位移 0 的首格。
 const pack=packStemCells;
 let packed=0;
 packStemCells=()=>{
  const cells=new Map(forestGrid);
  pack();
  for(const [key,list] of cells){
   const offset=forestGrid.get(key);
   if(stemIndex[offset]!==list.length||list.some((tree,i)=>tree!==stems[stemIndex[offset+i+1]]))
    throw Error('Changed tree collision cell '+key)
  }
  packed=cells.size
 };
 await prepare();
 packFoliage=compact;
 if(tileSurfaces||!normals)throw Error('Tile transfer or packing incomplete');
 console.log('Verified vegetation seeds, ground colours and packed normals',normals);
 packStemCells=pack;
 if(!packed)throw Error('Missing tree collision index');
 changeSky();
 let saved=0;
 for(const m of chunks){
  const g=m.geometry;
  if(!g.userData.worldSphere)continue;
  const {center,radius}=tileBounds(g),sphere=g.boundingSphere.clone().applyMatrix4(m.matrix);
  if(!center.equals(sphere.center)||abs(sphere.radius-radius)>.001)throw Error('Bad foliage transform');
  if(!(g.attributes.position.array instanceof Int16Array))throw Error('Unexpected foliage buffer');
  saved+=g.attributes.position.array.byteLength
 }
 if(!saved)throw Error('Missing packed foliage');
 console.log('Foliage bytes saved',saved);
 if(chunks.some(o=>o.name==='Yard roof'||o.name==='Yard skyline')||stems.some(o=>o.z<Z0))throw Error('Scenery outside trail area');
 for(const name of ['Yard green belts','Yard aprons']){
  const part=chunks.find(o=>o.name===name);
  if(!part||!part.geometry.attributes.position.array.every(Number.isFinite))throw Error('Missing entrance '+name)
 }
 const detail=forestDetailTiles();
 if(detail.every(Boolean))throw Error('Foliage must follow the trail network');
 for(const tr of tracks)for(const {x,z} of tr.list){
  if(min(x-rideBounds.left,rideBounds.right-x,z-rideBounds.top,rideBounds.bottom-z)<32)throw Error('Clipped trail '+tr.id);
  if(detail[floor((z-Z0)/side)*cols+floor((x-X0)/side)]!==2)throw Error('Missing trail tile '+tr.id)
 }
 for(const {x,z,name} of forestRoute.spots){
  if(x<rideBounds.left||x>rideBounds.right||z<rideBounds.top||z>rideBounds.bottom||!Number.isFinite(getHeight(x,z)))throw Error('Invalid spawn '+name)
 }
 const groundTiles=chunks.filter(o=>o.material===trailMat);
 if(groundTiles.length!==tileCount||builtRegions!==regionCount)throw Error('Missing scenery');
 // Check the centreline, actual rut offsets and brush response outside the trail.
 let centres=0,ruts=0,shoulders=0,edgeSamples=0;
 for(const tr of tracks)for(let s=tr.from+1;s<tr.to-1;s+=.5){
  const q=at(s),w=width(s),spacing=gauge(s);
  if(undergrowth(q.x,q.z)[0]>0)throw Error('Brush on centreline at '+s);
  centres++;
  for(const side of [-1,1]){
   if(undergrowth(...offset(q,side*(w+.55)))[0]>.05)shoulders++;
   edgeSamples++;
   if(!spacing&&side===1)continue;
   const d=rutOffset(s)+side*spacing;
   if(Math.abs(d)>w-.12)continue;
   if(undergrowth(...offset(q,d))[0]>0)throw Error('Brush on rut at '+s+' / '+d);
   ruts++
  }
 }
 if(!centres||!ruts||shoulders<edgeSamples*.6)throw Error('Insufficient trail or shoulder coverage');
 console.log('Verified vegetation',JSON.stringify({centres,ruts,shoulders,edgeSamples}));
 const original=chunks.slice(),dry=H.slice();
 for(const groove of [2,0]){
  wx=climateFor(groove,0);
  changeSky();
  if(chunks.length!==original.length||chunks.some((mesh,i)=>mesh!==original[i]))throw Error('Rebuilt scenery');
  let moved=0;
  for(const mesh of groundTiles){
   const vertices=mesh.userData.vert;
   if(!vertices)continue;
   const position=mesh.geometry.attributes.position;
   for(let i=0;i<vertices.length;i+=2){
    const k=vertices[i+1];
    const id=vertices[i],y=position.getY(id)*mesh.scale.y+mesh.position.y;
    const tolerance=position.array instanceof Int16Array?1/2048:0;
    if(abs(y-H[k])>tolerance)throw Error('Mesh and collision heights differ '+[y,H[k]]);
    if(position.getX(id)*mesh.scale.x+mesh.position.x!==X0+(k%N)*.5||
       position.getZ(id)*mesh.scale.z+mesh.position.z!==Z0+floor(k/N)*.5)
     throw Error('Terrain shifted off the collision grid');
    if(dry[k]!==H[k])moved++
   }
  }
  if((groove===2)!==(moved>0))throw Error('Unexpected rut deformation')
 }
 return groundTiles.length;
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  const code=fs.readFileSync('dist/game.js','utf8');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',()=> checkTileIndex.toString()+';window.compareMeshes='+compareMeshes.toString()+';thumbnails();choose(0);')}));
  page.on('console',m=>{if(/worker|Verified vegetation/.test(m.text()))console.log(m.text())});
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#journeyGo',{timeout:90000});
  const count=await page.evaluate(()=>window.compareMeshes());
  assert.equal(count,34*47);
  console.log('Verified dry/mud/dry transitions on',count,'tiles');
 }finally{await browser.close()}
})();
