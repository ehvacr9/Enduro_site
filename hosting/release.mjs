// Production is manually promoted from an exact successful Beta build of main.
// Never interpolate workflow input into shell commands or checkout refs.
import assert from 'node:assert/strict';
import {readFileSync,appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const releaseHosts={
 beta:'https://guanghua-enduro-beta.fairaura1.chatgpt.site',
 production:'https://guanghua-enduro.fairaura1.chatgpt.site'
};
const repo='ehvacr9/Enduro_site';
const main='refs/heads/main';
export function validateContext(target,env){
 const beta=target==='beta';
 assert.ok(beta||target==='production');
 assert.equal(env.GITHUB_REPOSITORY,repo);
 assert.equal(env.GITHUB_REF,main);
 assert.match(env.GITHUB_SHA,/^[0-9a-f]{40}$/);
 assert.equal(env.GITHUB_EVENT_NAME,beta?'push':'workflow_dispatch');
 assert.equal(env.GITHUB_WORKFLOW_REF,repo+'/.github/workflows/'+(beta?'beta':'pages')+'.yml@'+main);
 if(!beta){
  assert.equal(env.GITHUB_ACTOR,env.GITHUB_REPOSITORY_OWNER);
  assert.equal(env.GITHUB_TRIGGERING_ACTOR,env.GITHUB_REPOSITORY_OWNER);
  assert.equal(env.GITHUB_RUN_ATTEMPT,'1','Production requires a new manual confirmation')
 }
}
// Builds and manual promotions use the same three numeric components.
export function buildVersion(base,number){
 assert.match(base,/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/);
 if(number===undefined)return base;
 assert.match(number,/^[1-9]\d{0,14}$/);
 return base+'-beta.'+number
}
export function approvedNumber(version,base){
 assert.equal(typeof version,'string');
 const n=version.split('.').at(-1);
 assert.equal(version,buildVersion(base,n),'Enter the exact current Beta version');
 return n
}
export function validateRun(runs,sha,n){
 const ok=runs.some(r=>r.path==='.github/workflows/beta.yml'&&r.event==='push'&&
  r.head_repository?.full_name===repo&&r.head_branch==='main'&&r.head_sha===sha&&String(r.run_number)===n&&
  r.status==='completed'&&r.conclusion==='success');
 assert.ok(ok,'The approved Beta must be a successful push of this exact main commit')
}
export async function checkApproval(env,base){
 validateContext('production',env);
 const n=approvedNumber(env.APPROVED_BETA,base);
 const url='https://api.github.com/repos/'+repo+'/actions/workflows/beta.yml/runs?event=push&branch=main&head_sha='+env.GITHUB_SHA;
 const result=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),
   headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json'}});
 assert.equal(result.status,200,'Cannot verify Beta workflow status');
 validateRun((await result.json()).workflow_runs,env.GITHUB_SHA,n);
 return n
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const n=await checkApproval(process.env,readFileSync('VERSION','utf8').trim());
 appendFileSync(process.env.GITHUB_OUTPUT,'number='+n+'\n');
 console.log('Approved Beta build',n,'matches the tested commit')
}
