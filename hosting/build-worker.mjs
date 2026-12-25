// Run in the Sites checkout, never in the game web root.
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/.openai',{recursive:true});
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
const seed=readFileSync('initial.gz').toString('base64');
const worker=readFileSync('worker.mjs','utf8')+'\nconst initialBuild='+JSON.stringify(seed)+';\n';
writeFileSync('dist/server/index.js',worker);
const service=(await import('./dist/server/index.js')).default;
const env={BUCKET:{get:async()=>null}};
const page=await service.fetch(new Request('https://localhost/'),env);
assert.equal(page.status,200);
assert.match(await page.text(),/<title>光華坑林道/);
console.log('Validated first launch without a previous publication');
