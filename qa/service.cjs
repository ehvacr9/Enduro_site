// Free exploration must remain playable without service state.
const fs=require('node:fs'),assert=require('node:assert/strict');
const order=JSON.parse(fs.readFileSync('src/order.json','utf8'));
for(const name of ['service','ride-history','ride-chart','library-sync'])assert.ok(!order.includes(name));
for(const file of ['main','physics','pilot','map','terrain','flight','recovery','ride-log'])
 assert.doesNotMatch(fs.readFileSync('src/'+file+'.js','utf8'),/\bservice\./);
assert.doesNotMatch(fs.readFileSync('src/index.html','utf8'),/garageService|mapSupply|fuelRead|成就/);
