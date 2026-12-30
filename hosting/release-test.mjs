import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {buildVersion,validateContext,approvedNumber,validateRun,checkApproval,releaseHosts} from './release.mjs';

const base=readFileSync('VERSION','utf8').trim();
const stable=readFileSync('PRODUCTION_VERSION','utf8').trim();
const repo='ehvacr9/Enduro_site',sha='e'.repeat(40),ref='refs/heads/main';
const workflow=name=>repo+'/.github/workflows/'+name+'.yml@'+ref;
const beta={GITHUB_REPOSITORY:repo,GITHUB_SHA:sha,GITHUB_REF:ref,GITHUB_EVENT_NAME:'push',
 GITHUB_WORKFLOW_REF:workflow('beta'),GITHUB_RUN_NUMBER:'7',GITHUB_RUN_ATTEMPT:'1'};
const prod={...beta,GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_WORKFLOW_REF:workflow('pages'),
 GITHUB_ACTOR:'ehvacr9',GITHUB_TRIGGERING_ACTOR:'ehvacr9',GITHUB_REPOSITORY_OWNER:'ehvacr9',APPROVED_BETA:base+'-beta.7'};
const run={head_repository:{full_name:repo},head_branch:'main',head_sha:sha,event:'push',
 path:'.github/workflows/beta.yml',conclusion:'success',status:'completed',run_number:7};
const yaml=file=>readFileSync('.github/workflows/'+file+'.yml','utf8').replaceAll('\r\n','\n');
assert.match(yaml('pages'),/\non:\n  workflow_dispatch:\n/);
assert.doesNotMatch(yaml('pages'),/\bpush:|--deploy-beta/);
assert.match(yaml('beta'),/\non:\n  push:\n    branches: \["main"\]/);
assert.doesNotMatch(yaml('beta'),/workflow_dispatch|--deploy-production/);
validateContext('beta',beta);
validateContext('production',prod);
assert.throws(()=>validateContext('beta',prod));
assert.throws(()=>validateContext('production',beta));
for(const change of [{GITHUB_REF:'refs/heads/topic'},{GITHUB_ACTOR:'other'},{GITHUB_TRIGGERING_ACTOR:'other'},
 {GITHUB_RUN_ATTEMPT:'2'},{GITHUB_WORKFLOW_REF:workflow('beta')},{GITHUB_EVENT_NAME:'push'}])
 assert.throws(()=>validateContext('production',{...prod,...change}));
for(const v of ['0.63.1','1.0.0','1.12.3','10.0.1']){
 assert.equal(buildVersion(v),v);
 assert.equal(buildVersion(v,'122'),v+'-beta.122');
 assert.equal(approvedNumber(v+'-beta.122',v),'122')
}
for(const bad of ['01.0.0','1.00.0','1.0.01','1.0','1.0.0.1','v1.0.0','1.0.0-beta.1','-1.0.0']){
 assert.throws(()=>buildVersion(bad));
 assert.throws(()=>approvedNumber(bad+'-beta.7',bad))
}
for(const bad of ['','0','07','1234567890123456','7;echo'])assert.throws(()=>buildVersion(base,bad));
assert.throws(()=>approvedNumber('0.63.1-beta.121','1.0.0'));
if(stable!==base)assert.throws(()=>approvedNumber(stable+'-beta.7',base));
for(const bad of [undefined,base,'latest',base+'-beta.0',base+'-beta.07',base+'-beta.7;echo'])
 assert.throws(()=>approvedNumber(bad,base));
for(const change of [{status:'queued'},{conclusion:'failure'},{head_branch:'topic'},{head_sha:'1'.repeat(40)},
 {head_repository:null},{path:'.github/workflows/pages.yml'},{event:'pull_request'},{run_number:6}])
 assert.throws(()=>validateRun([{...run,...change}],sha,'7'));
globalThis.fetch=async url=>{
 assert.equal(url,'https://api.github.com/repos/'+repo+'/actions/workflows/beta.yml/runs?event=push&branch=main&head_sha='+sha);
 return Response.json({workflow_runs:[run]})
};
assert.equal(await checkApproval(prod,base),'7');
await assert.rejects(checkApproval({...prod,APPROVED_BETA:base+'-beta.6'},base));
globalThis.fetch=async()=>new Response(null,{status:403});
await assert.rejects(checkApproval(prod,base));

// Exercise the actual publish path against a local fetch stub. No live credentials or requests.
for(const file of ['index.html','guide.html','horn-guide.html','horns.html','game.js','styles.css','three.min.js'])
 assert.ok(!readFileSync('dist/'+file).includes(13),'Non-canonical line endings in '+file);
const icon=readFileSync('src/icon-192.png').toString('base64');
for(const file of ['index.html','guide.html','horn-guide.html','horns.html']){
 const page=readFileSync('dist/'+file,'utf8');
 assert.ok(page.includes('<link rel="icon" type="image/png" sizes="192x192" href="data:image/png;base64,'+icon+'">'),'Missing game favicon in '+file);
}
const html=readFileSync('dist/index.html','utf8');
const number=html.match(/-beta\.(\d+)<\/title>/)?.[1];
const version=number?buildVersion(base,number):buildVersion(stable);
assert.equal(html.match(/GUANGHUA ENDURO　\/　([^\s<]+)/)?.[1],version);
assert.ok(readFileSync('dist/guide.html','utf8').includes('光華坑林道 '+version+'｜官方操作指南'));
// Catch stale cache keys and mismatched script preload URLs.
for(const file of ['styles.css','three.min.js','game.js']){
 const key=number?version:createHash('sha256').update(readFileSync('dist/'+file)).digest('hex').slice(0,12);
 const url=file+'?v='+key;
 assert.ok(html.includes('href="'+url+'"'),'Missing stylesheet or preload '+url);
 if(file.endsWith('.js'))assert.ok(html.includes('src="'+url+'"'),'Missing script '+url)
}
const liveBeta=!!number;
const home=releaseHosts[liveBeta?'beta':'production'];
const mock=liveBeta?{...beta,GITHUB_RUN_NUMBER:number}:prod;
const tokenURL='https://fixture.actions.githubusercontent.com/token';
Object.assign(process.env,mock,{ACTIONS_ID_TOKEN_REQUEST_URL:tokenURL,ACTIONS_ID_TOKEN_REQUEST_TOKEN:'test'});
process.argv[2]=liveBeta?'--deploy-beta':'--deploy-production';
console.log('Local simulation only. All publication requests below use a stub.');
let published=false,verified=0,ready=false;
globalThis.fetch=async(url,opts={})=>{
 if(String(url)===home+'/v1/room')return ready?Response.json({players:[],limit:50}):new Response(null,{status:404});
 const sync=liveBeta?home:'https://guanghua-enduro-ranks.fairaura1.chatgpt.site';
 if(String(url)===sync+'/v1/restore'){
  assert.equal(opts.method,'POST');assert.equal(opts.headers.Origin,home);assert.equal(opts.body,'{}');
  return Response.json({error:'code'},{status:400})
 }
 assert.ok(ready);
 if(String(url).startsWith(tokenURL+'?')){
  const audience=new URL(url).searchParams.get('audience');
  assert.ok(audience.startsWith(home+'/publish/'));
  return Response.json({value:'local-fixture'})
 }
 assert.equal(new URL(url).origin,home);
 if(opts.method==='PUT'){
  assert.equal(url,home+'/publish');
  assert.equal(opts.headers['X-Release-Token'],'local-fixture');
  assert.equal(published,false);
  published=true;
  return new Response(null,{status:204})
 }
 assert.ok(published);
 verified++;
 return new Response(readFileSync('dist/'+(new URL(url).pathname.slice(1)||'index.html')))
};
await assert.rejects(import('./publish.mjs?unready'),/Missing service/);
assert.equal(published,false);
ready=true;
await import('./publish.mjs?mock');
assert.ok(published);
assert.equal(verified,26);
console.log('Passed approval gates and simulated publishing for',liveBeta?'Beta':'Production');
