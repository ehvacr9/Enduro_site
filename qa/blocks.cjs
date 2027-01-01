const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('src/blocks/index.json'));
const built=JSON.parse(fs.readFileSync('dist/blocks/index.json'));
const counts=[0,0,0,0,0];
for(const id of manifest){
 assert.match(id,/^-?\d+_-?\d+$/);
 const src=fs.readFileSync('src/blocks/'+id+'.js','utf8').replaceAll('\r','');
 assert.equal(src,fs.readFileSync('dist/blocks/'+built[id]+'.js','utf8'));
 const currentScript={};
 vm.runInNewContext(src,{document:{currentScript}});
 for(const [tile,rows] of Object.entries(currentScript.tiles)){
  assert.equal(tile.split('_').map(n=>Math.floor(n/10)).join('_'),id);
  for(const [kind,a,b,ring] of rows){
   assert(Number.isInteger(kind)&&kind>=0&&kind<counts.length);
   assert(Number.isFinite(a)&&Number.isFinite(b));
   if(!kind)assert(a>0&&b>=0&&b<7&&ring.length>=6&&ring.length%2===0&&ring.every(Number.isFinite));
   counts[kind]++
  }
 }
}
console.log(manifest.length,'districts verified',counts);
