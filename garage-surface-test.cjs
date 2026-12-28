// Actual two-finger pointer input, then inspect all motorcycles after the renderer restores the ride materials.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 window.bikeView=()=>({
  angle:azimuth,tilt:studioElevation,zoom:focusZoom,pan:[garageOrbit.pan.x,garageOrbit.pan.y],
  moving:mouse!==null,dpr:renderer.getPixelRatio(),pageScale:visualViewport.scale,
  high:models[selected].studioParts.filter(p=>p.paint.map!==p.source.map).length
 });
 window.fleetMaterials=async()=>{
  // Check the fast, contiguous buffer path against Three before packing.
  for(const shape of [new T.CylinderGeometry(.4,.28,1,16),new T.BoxGeometry(),new T.TorusGeometry(.75,.11,8,32),new T.PlaneGeometry(1,1,254,271)]){
   shape.rotateY(.178);shape.scale(.2,.94,.71);
   shape.computeVertexNormals();
   const n=rigidNormals(shape.attributes.position.array,shape.index.array);
   if(!shape.attributes.normal.array.every((v,j)=>v===n[j]))throw Error('mismatched normals on '+shape.type);
   shape.dispose()
  }
  const result=[];
  for(let i=0;i<bikes.length;i++){
   choose(i);
   const m=models[i],parts=m.studioParts,seen=new Set(),materials=new Set();
   const mode=i%5;
   wx=climateFor(mode,mode===1?.5:0);weatherUI();
   coats[i]=(i%3)*.32;
   for(const p of parts){
    materials.add(p.paint.customProgramCacheKey());
    const a=p.o.geometry.attributes;
    if(a.studioTag){
     if(a.position.count!==a.studioTag.count||!a.finishTag)throw Error('invalid tag count');
     for(const v of a.studioTag.array)seen.add(v>>4)
    }
   }
   const expected=[machining.header,machining.tread,machining.spoke,machining.can,machining.slider];
   if(i!==5)expected.push(machining.cover,machining.link,machining.sprocket);
   for(const n of expected)if(!seen.has(n))throw Error(bikes[i].code+' class '+n+' missing');
   for(const type of ['tank','vinyl','machine','graphic','plastic']){
    if(!materials.has('showroom-'+type))throw Error(bikes[i].code+' lacks '+type+' '+[...materials])
   }
   focusZoom=2.1;displayGarage(0);
   for(let n=0;n<2;n++){showroom.sharpen(m);displayGarage(0);await new Promise(requestAnimationFrame)}
   let bytes=0;
   for(const {o,source,paint} of parts){
    if(o.material!==source)throw Error('showroom material left on ride mesh');
    if(paint.map!==source.map){
     const t=paint.map.image;
     if(t.width!==640||source.map.image.width!==384)throw Error('incorrect paint size');
     bytes+=t.width*t.height*4*4/3
    }
   }
   if(!bytes||bytes>8*1024*1024)throw Error('texture budget '+bytes);
   const error=renderer.getContext().getError();
   if(error)throw Error('GL error '+error+' on '+bikes[i].code);
   result.push(bytes)
  }
  choose(0);displayGarage(0);
  return {count:result.length,max:Math.ceil(Math.max(...result)),retained:models.some(m=>m.studioParts.some(p=>p.source.map!==p.paint.map))}
 }
}
phoneTest(inspect,async(page,send)=>{
 const errors=[];
 page.on('console',m=>{
  if(/Shader Error|INVALID_OPERATION|GL_INVALID|CONTEXT_LOST|VALIDATE_STATUS/i.test(m.text())&&!errors.length){
   errors.push(m.text().slice(-1400));console.error(errors[0])
  }
 });
 const point=(id,x,y=139)=>({id,x,y}),read=()=>page.evaluate(()=>bikeView());
 await page.tap('#introSkip');
 await page.waitForFunction(()=>bikeView().dpr===1.85);
 for(const dropLeft of [true,false]){
  const initial=await read();
  const a=point(1,204),b=point(2,324);
  await send('Start',a);await send('Start',a,b);
  const l=point(1,171,123),r=point(2,363,123);
  await send('Move',l,r);
  const mid=await read();
  assert.ok(mid.zoom>1.5&&mid.pan[1]<0);assert.equal(mid.angle,initial.angle);
  const other=dropLeft?r:l;
  await send('End',dropLeft?l:r);
  const one=await read();assert.equal(one.angle,mid.angle);assert.equal(one.zoom,mid.zoom);
  await send('Move',point(other.id,other.x+4,other.y));
  const moved=await read();
  assert.ok(Math.abs(moved.angle-one.angle-.044)<.001,JSON.stringify({one,moved}));
  await send('Cancel');
  await page.waitForFunction(()=>bikeView().dpr===2&&bikeView().high===2);
  const end=await read();assert.equal(end.moving,false);assert.equal(end.pageScale,1);
  await page.evaluate(()=>document.querySelector('#list button').click());
  assert.equal((await read()).high,0)
 }
 console.log('PASS garage pinch, pan, release order, one finger rebase, cancel and sharp view');
 const report=await page.evaluate(()=>fleetMaterials());
 assert.equal(report.count,19);assert.equal(report.retained,false);
 assert.deepEqual(errors,[]);
 console.log('PASS 19 showroom models with weather, dirt, zoom and release',report)
}).catch(e=>{console.error(e);process.exitCode=1});
