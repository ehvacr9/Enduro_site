// Run from repository root. Keep the DTM and ODbL derivative separate.
const fs=require('node:fs'),zlib=require('node:zlib'),geo=require('../src/world-geo');
const read=kind=>zlib.gunzipSync(Buffer.from(fs.readFileSync('world/linkou/'+kind+'/7-8.js','utf8').split("'")[1],'base64'));
const x=15120,z=16560,grid=read('terrain'),elevations=[];
for(let j=-240;j<=1420;j+=20){
 const row=[];
 for(let i=-500;i<=380;i+=20){
  const t=geo.tile(x+i,z+j);
  if(t.key!=='7-8')throw Error(t.key);
  row.push(Math.round(grid.readInt32LE((t.v/20*101+t.u/20)*4)/10))
 }
 elevations.push(row)
}
function save(file,credit,key,data){
 fs.writeFileSync('src/data/'+file+'.js','// '+credit+' — see docs/zhongkeng.md\nconst '+key+'=[\n '+data.map(row=>JSON.stringify(row)).join(',\n ')+'\n];\n')
}
save('zhongkeng-dtm','內政部 2026 DTM, OGDL 1.0, 20 m grid in decimetres','zkDTM',elevations);
const ways=new Map(JSON.parse(read('roads')).map(([id,t,line])=>[id,line]));
const ids=[775716907,935390571,935390337,787966993,787966992,940574831,775716906,1435258016];
save('zhongkeng-tracks','© OpenStreetMap contributors, ODbL 1.0','zkTracks',ids.map(id=>[id,ways.get(id).map(([,a,b])=>[Math.round(a/100-x),Math.round(b/100-z)]).filter(([a,b],i,l)=>!i||a!==l[i-1][0]||b!==l[i-1][1])]));
for(let j=0;j<=1300;j+=100)console.log(j,elevations[(j+240)/20].slice(10,36).filter((_,i)=>i%2===0).map(v=>Math.round(v/10)).join(' '))
