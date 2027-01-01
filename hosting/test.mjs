import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {releaseHosts} from './release.mjs';
import './publish.mjs';

// Scan the files players actually receive, including the generated guide.
for(const name of ['index.html','game.js','styles.css','guide.html']){
 let text=readFileSync('dist/'+name,'utf8');
 // J now opens manual bike handling. Reject any additional J bindings.
 if(name==='game.js'){
  for(const binding of ["if(k==='KeyJ'){toggleHandling();return true}","'KeyR','KeyJ','KeyM'","rideButtonDown({code:plan.free&&!p.pilot?'KeyJ':'KeyR'})"]){
   assert.ok(text.includes(binding),'Missing handling shortcut '+binding);
   text=text.replace(binding,'')
  }
 }
 assert.doesNotMatch(text,/排行榜|排名|上榜|查榜|名次|計時憑證|\bKeyJ\b|\b(?:finishRanks|rideRanks|pauseRanks|rankResult|rankList)\b/,name)
}

const files={};
for(const path of ['index.html','game.js','three.min.js','styles.css','guide.html','horn-guide.html','horns.html',
 ...Array.from({length:19},(_,i)=>'previews/'+i+'.webp')])files[path]=readFileSync('dist/'+path).toString('base64');
const pack=gzipSync(JSON.stringify(files));
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const worker=readFileSync(new URL('./worker.mjs',import.meta.url),'utf8');
for(const [channel,origin] of Object.entries(releaseHosts)){
const beta=channel==='beta';
const source=worker.replace("const channel='production';","const channel='"+channel+"';");
const site=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const workflow=name=>'ehvacr9/Enduro_site/.github/workflows/'+name+'.yml@refs/heads/main';
const now=Math.floor(Date.now()/1000);
const claims={repository:'ehvacr9/Enduro_site',repository_id:'1507201692',repository_owner_id:'165200642',repository_visibility:'private',
 ref:'refs/heads/main',actor_id:'165200642',workflow_ref:workflow(beta?'beta':'pages'),event_name:beta?'push':'workflow_dispatch',runner_environment:'github-hosted',
 run_id:'12',exp:now+180,nbf:now-1,iat:now,iss:'https://token.actions.githubusercontent.com',
 aud:origin+'/publish/'+createHash('sha256').update(pack).digest('hex')};
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function token(extra={}){
 const data=b64({alg:'RS256',kid:'fixture'})+'.'+b64({...claims,...extra});
 return data+'.'+sign('sha256',Buffer.from(data),privateKey).toString('base64url')
}
let live;
const env={BUCKET:{
 get:async()=>live,head:async()=>live,
 async put(key,body,options){
  assert.equal(key,'current.gz');
  assert.deepEqual(options.onlyIf,live?{etagMatches:live.etag}:{etagDoesNotMatch:'*'});
  return live={body,etag:'test',customMetadata:options.customMetadata}
 }
}};
globalThis.fetch=async url=>{
 assert.equal(url,claims.iss+'/.well-known/jwks');
 return Response.json({keys:[{kid:'fixture',...publicKey.export({format:'jwk'})}]})
};
const serve=(path,init)=>site.fetch(new Request(origin+path,init),env);
const push=(jwt,body=pack)=>serve('/publish',{method:'PUT',headers:{'X-Release-Token':jwt},body});
for(const path of ['/.git/config','/README.md','/src/keyboard.js','/worker.mjs','/publish','/previews/19.webp','/.github/workflows/pages.yml'])
 assert.equal((await serve(path)).status,404);
for(const jwt of ['',token().slice(0,-8),token({repository_id:'1'}),token({ref:'refs/heads/test'}),token({exp:now-1}),
 token({event_name:beta?'workflow_dispatch':'push'}),token({workflow_ref:workflow(beta?'pages':'beta')}),
 token({aud:claims.aud.replace(origin,releaseHosts[beta?'production':'beta'])}),
 token({event_name:'pull_request'}),token({workflow_ref:'other'}),token({repository_visibility:'public'})])
 assert.equal((await push(jwt)).status,403);
if(!beta)assert.equal((await push(token({actor_id:'1'}))).status,403);
assert.equal((await push(token(),Buffer.from('changed'))).status,403);
assert.equal(live,undefined);
assert.equal((await push(token())).status,204);
assert.equal((await push(token({run_id:'11'}))).status,409);
for(const [file,data] of Object.entries(files)){
 const r=await serve(file==='index.html'?'/':'/'+file);
 assert.equal(r.status,200);
 assert.equal(r.headers.get('X-Enduro-Channel'),channel);
 assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');
 assert.ok(Buffer.from(await r.arrayBuffer()).equals(Buffer.from(data,'base64')),file)
}
assert.equal((await serve('/',{headers:{'If-None-Match':'"test"'}})).status,304);
console.log(channel,'verified release authorization, rollback protection and 26 public files');
}
