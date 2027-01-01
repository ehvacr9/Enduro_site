// Offline game texture packing. Chrome supplies a WebP encoder even on Windows.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../../qa/iphone/node_modules/playwright');
const cache=path.resolve(__dirname,'../../test-results/kids');
const assets=[
 ['soil','red_dirt_mud_01',1024],['floor','forest_leaves_03',1024],
 ['bark','bark_brown_01',768],['stone','rock_moss_set_01',512],['fern','fern_02',1024]
];
function atlas(kind,n,files){
 const page=document.createElement('canvas');page.width=page.height=n;
 const ctx=page.getContext('2d',{willReadFrequently:true});
 const exportPage=q=>page.toDataURL('image/webp',q).split(',')[1];
 let state=99103;
 const next=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 if(kind==='spray')return Promise.all(files.map(async file=>{
  const im=new Image();im.src=file;await im.decode();return im
 })).then(([scan,mask])=>{
  // Use intact parts of the scanned atlas. The source includes UV bleed
  // beyond individual leaf islands, so sample inside a curved silhouette.
  ctx.drawImage(scan,0,0);
  const pixels=ctx.getImageData(0,0,n,n);
  ctx.drawImage(mask,0,0);
  const matte=ctx.getImageData(0,0,n,n).data;
  for(let p=0;p<matte.length;p+=4)pixels.data[p+3]=matte[p];
  const sheet=document.createElement('canvas');sheet.width=sheet.height=n;
  sheet.getContext('2d').putImageData(pixels,0,0);ctx.clearRect(0,0,n,n);
  const blades=[[249,423,160,90],[273,774,157,96],[286,912,147,82],[284,683,143,69],[246,185,126,66]];
  function branch(x,y,a,length,w,level,bank){
   let dx=Math.sin(a),dy=-Math.cos(a);
   ctx.lineWidth=w;ctx.strokeStyle=level?'#524634':'#677345';
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*length,y+dy*length);ctx.stroke();
   const count=level?16:bank?10:14;
   for(let i=1;i<=count;i++){
    let t=.073+.84*(i+next()-.5)/count,angle=a+(i%2?-1:1)*(.32+next()*1.17);
    let u=x+t*length*dx,v=y+t*length*dy;
    if(level){branch(u,v,angle*.82,length*(.26-.105*t)*(.71+next()*.58),w*.39,0,bank);continue}
    const l=(bank?41+next()*44:27+next()*34)*(1-.24*t),b=l*(.13+.16*next());
    const leaf=blades[next()*blades.length|0];
    ctx.save();ctx.translate(u,v);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-b,-l*.18,-b*1.19,-l*.54,0,-l);
    ctx.bezierCurveTo(b,-l*.67,b*1.3,-l*.26,0,1);ctx.closePath();ctx.clip();
    ctx.save();ctx.rotate(Math.PI/2);
    ctx.drawImage(sheet,...leaf,-l,-b,l,b*2);ctx.restore();
    const g=ctx.createLinearGradient(-b,0,b,0);
    const warm=next()<.21,shine=next()*.29;
    g.addColorStop(0,warm?'#ccaa444a':'#203e3c70');
    g.addColorStop(.48,'rgba(192,221,85,'+shine+')');
    g.addColorStop(.51,'#06271982');g.addColorStop(1,'#46915f2f');
    ctx.fillStyle=g;ctx.fillRect(-b,-l,b*2,l);ctx.restore()
   }
  }
  for(let bank of [0,1]){
   ctx.save();ctx.translate(bank*512,0);
   ctx.beginPath();ctx.rect(4,5,504,1018);ctx.clip();
   branch(256,1020,bank?.043:-.018,954,9,1,bank);
   ctx.restore()
  }
  return [exportPage(.9)]
 })
 if(kind==='shield'){
  let g=ctx.createLinearGradient(0,0,n,0);
  for(let [stop,c] of [[0,'#4b812a'],[.35,'#447728'],[.483,'#31632d'],[.5,'#9eae4e'],[.514,'#3c6e31'],[.87,'#588332'],[1,'#76943d']])g.addColorStop(stop,c);
  ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  for(let side of [-1,1])for(let i=0;i<105;i++){
   ctx.strokeStyle=i%10?'#cce47817':'#d4e37566';ctx.lineWidth=i%10?.6:1.6;
   let y=i*3.58-23;
   ctx.beginPath();ctx.moveTo(128,y);ctx.quadraticCurveTo(128+side*56,y-9,128+side*130,y-68-9*Math.sin(i*.27));ctx.stroke()
  }
  for(let i=0;i<4000;i++){
   const x=next()*256,y=next()*256;
   ctx.fillStyle=i%43?'#0a1a101c':'#c7883e74';
   ctx.beginPath();ctx.arc(x,y,.22+next()**5*2.3,0,Math.PI*2);ctx.fill()
  }
  return [exportPage(.92)]
 }
 return Promise.all(files.map(async s=>{
  const img=new Image();img.src=s;await img.decode();
  ctx.drawImage(img,0,0,n,n);return ctx.getImageData(0,0,n,n)
 })).then(([base,normal,rough,mask])=>{
  for(let i=0;i<base.data.length;i+=4){
   // Store tangent XY and roughness. Reconstruct positive Z when sampling.
   normal.data[i+2]=rough.data[i+(kind==='floor'||kind==='fern'?1:0)];
   if(mask)base.data[i+3]=mask.data[i];
   if(kind==='floor'||kind==='fern'){
    const ao=.37+.63*rough.data[i]/255;
    for(let c=0;c<3;c++)base.data[i+c]*=ao
   }
  }
  ctx.putImageData(base,0,0);let result=[exportPage(.87)];
  ctx.putImageData(normal,0,0);result.push(exportPage(.9));return result
 })
}
async function pack(){
 const input=fs.readFileSync(path.join(cache,'kit.glb'));
 let start=20+input.readUInt32LE(12),doc=JSON.parse(input.toString('utf8',20,start));
 let bin=input.subarray(start+8);
 doc.extras={hillPages:{},version:1};
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage();
  for(let [kind,name,size] of [...assets,['spray',null,1024],['shield',null,256]]){
   const files=kind==='spray'?['diff_1k.jpg','alpha_1k.png'].map(key=>'data:image/'+(key.endsWith('png')?'png':'jpeg')+';base64,'+
    fs.readFileSync(path.join(cache,'source/tree_small_02/tree_small_02_leaves_'+key)).toString('base64')):
    name?['diff','nor_gl',['floor','fern'].includes(kind)?'arm':'rough',...(kind==='fern'?['alpha']:[])].map(type=>{
    const png=type==='alpha',f=png?'alpha.png':name+'_'+type+'_1k.jpg';
    return 'data:image/'+(png?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(cache,'source',name,f)).toString('base64')
   }):[];
   const images=await page.evaluate(([k,n,f,fn])=>Function('return ('+fn+')')()(k,n,f),[kind,size,files,atlas.toString()]);
   images.forEach((base,i)=>{
    const bytes=Buffer.from(base,'base64');assert.equal(bytes.toString('ascii',8,12),'WEBP');
    doc.extras.hillPages[kind+(i?'NR':'')]=doc.bufferViews.length;
    doc.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:bytes.length});
    bin=Buffer.concat([bin,bytes,Buffer.alloc((-bytes.length)&3)])
   })
  }
 }finally{await browser.close()}
 doc.buffers[0].byteLength=bin.length;
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((-json.length)&3,32);
 const size=json.length+pad.length,header=Buffer.alloc(20),body=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+size+bin.length,8);
 header.writeUInt32LE(size,12);header.write('JSON',16);body.writeUInt32LE(bin.length);body.write('BIN',4);
 const output=Buffer.concat([header,json,pad,body,bin]);
 fs.writeFileSync(path.join(__dirname,'children.glb'),output);
 console.log('Packed',doc.nodes.length,'meshes,',Object.keys(doc.extras.hillPages).length,'texture pages,',output.length,'bytes')
}
pack().catch(e=>{console.error(e);process.exitCode=1})
