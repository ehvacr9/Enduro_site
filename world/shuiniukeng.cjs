// Run from the repository root. Reuse the two separately licensed Linkou layers.
const fs=require('node:fs'),zlib=require('node:zlib'),geo=require('../src/world-geo');
const tiles=new Map(),ways=new Map();
function read(kind,key){
 const path='world/linkou/'+kind+'/'+key+'.js';
 if(!tiles.has(path))tiles.set(path,zlib.gunzipSync(Buffer.from(fs.readFileSync(path,'utf8').split("'")[1],'base64')));
 return tiles.get(path)
}
const origin=geo.fromScene(-4000,0,true);
const grid=[],keys=new Set();
for(let z=6520;z<=7560;z+=20){
 const row=[];
 for(let x=11640;x<=12600;x+=20){
  const t=geo.tile(x,z);keys.add(t.key);
  const cm=read('terrain',t.key).readInt32LE((t.v/20*101+t.u/20)*4);
  if(cm===-2147483648&&z>=6780)throw Error('Missing inland elevation');
  row.push(cm===-2147483648?0:Math.round(cm/10))
 }
 grid.push(row)
}
function save(name,credit,key,rows){
 const output='// '+credit+' — see docs/shuiniukeng.md\nconst '+key+'=[\n '+rows.map(row=>JSON.stringify(row)).join(',\n ')+'\n];\n';
 fs.writeFileSync('prototypes/shuiniukeng/'+name+'.js',output+"if(typeof module!=='undefined')module.exports="+key+";\n")
}
save('elevation','內政部 2026 DTM, OGDL 1.0 · 20 m grid · decimetres','skElevation',grid);
for(const key of keys)for(const [id,,line] of JSON.parse(read('roads',key)))ways.set(id,line);
const ids=[602680576,944600038,944600037,715060135,944600046,909710222,715060134,788215105,909710216];
save('tracks','© OpenStreetMap contributors, ODbL 1.0 · metres east and south of the game origin','skWays',
 ids.map(id=>[id,ways.get(id).map(([,x,z])=>[Math.round(x/100-origin.x),Math.round(z/100-origin.z)])]));
console.log('Grid origin:',11640-origin.x,6520-origin.z,'size:',grid[0].length,grid.length,'ways:',ids.length);
