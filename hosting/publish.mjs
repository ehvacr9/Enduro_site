import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

import {releaseHosts,validateContext,approvedNumber,buildVersion} from './release.mjs';

const mode=process.argv[2];
const beta=mode==='--deploy-beta'||mode==='--verify-beta';
const target=beta?'beta':'production';
const home=releaseHosts[target];
const files=['index.html','guide.html','horns.html','horn-guide.html','styles.css','three.min.js','game.js',
 ...Array.from({length:19},(_,i)=>'previews/'+i+'.webp')];
const hash=data=>createHash('sha256').update(data).digest('hex');
const bundle={};
for(const name of files){
 const data=readFileSync('dist/'+name);
 assert.ok(data.length>100,name);
 if(/ehvacr9|enduro_site|github\.(?:com|io)|sourceMappingURL|file:\/\/\/|t1094/i.test(data.toString('latin1')))
  throw Error('Private development reference in '+name);
 bundle[name]=data.toString('base64')
}
const archive=gzipSync(JSON.stringify(bundle),{level:9});
assert.ok(archive.length<8*1024*1024);
console.log(files.length,'public files checked,',archive.length,'bytes');
function matches(name,bytes){
 const expected=Buffer.from(bundle[name],'base64');
 if(expected.equals(bytes))return true;
 if(!name.endsWith('.html'))return false;
 // Cloudflare may insert its per-request browser check before </body> or after the document.
 // Check both static parts byte-for-byte without relying on a fixed script length.
 const end=expected.lastIndexOf('</body>'),at=end<0?expected.length:end;
 const after=bytes.length-(expected.length-at),extra=bytes.subarray(at,after).toString();
 return bytes.subarray(0,at).equals(expected.subarray(0,at))&&bytes.subarray(after).equals(expected.subarray(at))&&
  extra.startsWith('<script>')&&extra.includes('window.__CF$cv$params')&&extra.includes('/cdn-cgi/challenge-platform/')&&
  extra.indexOf('</script>')===extra.length-9
}
const betaBase=readFileSync('VERSION','utf8').trim();
function checkBuild(version){
 const html=Buffer.from(bundle['index.html'],'base64').toString();
 const js=Buffer.from(bundle['game.js'],'base64').toString();
 assert.ok(html.includes('GUANGHUA ENDURO '+version+'</title>'));
 assert.equal(html.includes('class="betaBadge"'),beta);
 assert.ok(js.includes('siteRoom=true')&&js.includes('class SiteChannel'));
 assert.equal(js.includes('guanghua-enduro-ranks.fairaura1.chatgpt.site'),!beta);
 assert.ok(js.includes("location.origin==='"+home+"'"))
}
async function verifyAPIs(){
 // Never replace the game when the room or sync service cannot serve this channel.
 const url=beta?home:'https://guanghua-enduro-ranks.fairaura1.chatgpt.site';
 const read=async endpoint=>{
  const response=await fetch(endpoint,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
  assert.equal(response.status,200,'Missing service '+endpoint);
  return response.json()
 };
 const room=await read(home+'/v1/room');
 assert.ok(room.limit===50&&Array.isArray(room.players));
 // An empty restore request exercises the sync handler without reading or changing a player.
 const sync=await fetch(url+'/v1/restore',{method:'POST',body:'{}',headers:{Origin:home},
  redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
 assert.equal(sync.status,400);assert.equal((await sync.json()).error,'code')
}
async function verify(){
 for(let attempt=0;attempt<5;attempt++){
  if(attempt)await new Promise(r=>setTimeout(r,5500));
  const stale=[];
  for(const name of files){
   const live=await fetch(home+'/'+(name==='index.html'?'':name)+'?verify='+hash(archive).slice(0,15)+'-'+attempt,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
   if(!live.ok||!matches(name,Buffer.from(await live.arrayBuffer())))stale.push(name)
  }
  if(!stale.length){console.log('Verified',files.length,'files at',home);return}
  if(attempt===4)throw Error('Content mismatch: '+stale.join(', '))
 }
}
if(mode==='--bootstrap'){
 writeFileSync(process.argv[3],archive,{flag:'wx'})
}else if(mode==='--deploy-beta'||mode==='--deploy-production'){
 validateContext(target,process.env);
 if(!beta)approvedNumber(process.env.APPROVED_BETA,betaBase);
 checkBuild(beta?buildVersion(betaBase,process.env.GITHUB_RUN_NUMBER??''):buildVersion(readFileSync('PRODUCTION_VERSION','utf8').trim()));
 await verifyAPIs();
 const request=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
 assert.equal(request.protocol,'https:');
 assert.ok(request.hostname.endsWith('.actions.githubusercontent.com'));
 request.searchParams.set('audience',home+'/publish/'+hash(archive));
 const response=await fetch(request,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},redirect:'error'});
 if(!response.ok)throw Error('Identity request failed: '+response.status);
 const {value}=await response.json();
 if(!value)throw Error('Missing workflow identity');
 const published=await fetch(home+'/publish',{method:'PUT',redirect:'error',headers:{'Content-Type':'application/octet-stream','X-Release-Token':value},body:archive});
 if(published.status!==204)throw Error('Publication failed: '+published.status);
 await verify()
}else if(mode==='--verify-beta'){
 approvedNumber(process.env.APPROVED_BETA,betaBase);
 checkBuild(process.env.APPROVED_BETA);
 await verifyAPIs();
 await verify()
}else if(mode==='--verify'){
 await verify()
}else if(mode!==undefined)throw Error('Unknown publication command');
