// Run after node build.mjs. Only the local Playwright page uses this camera.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');

function captureGarage(from){
 renderer.setDrawingBufferSize(420,230,1);
 const preview=new T.OrthographicCamera(-1.36,1.36,.75,-.75,.01,25);
 preview.position.set(6,1.35,-1.5);
 // The garage also contains wash hoses at the origin before its first update.
 for(const child of garage.children)if(!child.isLight)child.visible=false;
 preview.lookAt(0,.72,0);
 preview.updateMatrixWorld(true);
 window.snapshots=bikes.map((spec,i)=>{
  if(i<from)return null;
  const m=makeBike(i);
  m.root.updateMatrixWorld(true);
  // Fit visible geometry in camera space, including mirrors and the rally screen.
  const bounds=new T.Box3(),matrix=new T.Matrix4(),point=new T.Vector3();
  m.root.traverseVisible(o=>{
   const a=o.geometry?.attributes.position;
   if(!a||o.isInstancedMesh)return;
   matrix.multiplyMatrices(preview.matrixWorldInverse,o.matrixWorld);
   for(let j=0;j<a.count;j++)bounds.expandByPoint(point.fromBufferAttribute(a,j).applyMatrix4(matrix))
  });
  const center=bounds.getCenter(point),size=bounds.getSize(new T.Vector3());
  preview.left=center.x-1.36;preview.right=center.x+1.36;
  preview.top=center.y+.75;preview.bottom=center.y-.75;
  preview.zoom=Math.min(1,2.60/size.x,1.42/size.y);
  preview.updateProjectionMatrix();
  garage.add(m.root);
  renderer.render(garage,preview);
  garage.remove(m.root);
  return renderer.domElement.toDataURL('image/webp',.91).split(',')[1];
 });
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  const from=Number(process.argv[2]??0);
  if(!Number.isInteger(from)||from<0)throw Error('Expected a non-negative starting index');
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  const source=fs.readFileSync('dist/game.js','utf8');
  const marker='thumbnails();choose(0);';
  if(!source.includes(marker))throw Error('Garage startup changed');
  await page.route(/\/game\.js(?:\?.*)?$/,route=>route.fulfill({
   contentType:'text/javascript',
   body:source.replace(marker,()=> '('+captureGarage.toString()+')('+from+');return;')
  }));
  await page.goto(pathToFileURL('dist/index.html').href,{timeout:90000});
  const images=await page.evaluate(()=>window.snapshots);
  if(!images?.[from])throw Error('No previews generated');
  fs.mkdirSync('previews',{recursive:true});
  images.forEach((data,i)=>data&&fs.writeFileSync('previews/'+i+'.webp',Buffer.from(data,'base64')));
  console.log('Updated',images.length-from,'previews. Run node build.mjs again.');
 }finally{await browser.close()}
})();
