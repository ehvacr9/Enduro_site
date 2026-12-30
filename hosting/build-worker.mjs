// Run in the Sites checkout, never in the game web root.
import {mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const channel=process.argv[2];
assert.ok(['beta','production'].includes(channel),'Select beta or production explicitly');
const source=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
const manifest=JSON.parse(source('.openai/hosting.json'));
assert.equal(manifest.r2,'BUCKET');assert.equal(manifest.d1,'DB');
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/.openai',{recursive:true});
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
cpSync('drizzle','dist/drizzle',{recursive:true});
const seed=readFileSync('initial.gz').toString('base64');
// The two sites use their own D1 and R2. Production keeps its existing sync service.
let support=source('room.mjs')+'\n';
let routes="if(path==='/v1/room')return await room(request,env.DB);";
if(channel==='beta'){
 const account=source('rank.mjs').replace('https://guanghua-enduro.fairaura1.chatgpt.site','https://guanghua-enduro-beta.fairaura1.chatgpt.site')
  .replace('export default {','return {');
 support+='const account=(()=>{\n'+account+'\n})();\n';
 routes+="\n   if(path.startsWith('/v1/'))return await account.fetch(request,env);";
}
const worker=source('worker.mjs').replace("const channel='production';","const channel='"+channel+"';")
 .replace('// @site-services',()=>routes);
writeFileSync('dist/server/index.js',support+worker+'\nconst initialBuild='+JSON.stringify(seed)+';\n');
const service=(await import('./dist/server/index.js')).default;
const env={BUCKET:{get:async()=>null}};
const page=await service.fetch(new Request('https://localhost/'),env);
assert.equal(page.status,200);
assert.equal(page.headers.get('X-Enduro-Channel'),channel);
assert.match(await page.text(),/<title>光華坑林道/);
console.log('Validated first launch without a previous publication');
