// The hosting project bundles this Worker and one first-launch snapshot. Only the
// allowlisted static files below are served. A push replaces one atomic R2 object.
// The Sites build selects one channel per Worker. No host or path is chosen by a request.
const channel='production';
const beta=channel==='beta';
const home=beta?'https://guanghua-enduro-beta.fairaura1.chatgpt.site':'https://guanghua-enduro.fairaura1.chatgpt.site';
const workflow=beta?'beta.yml':'pages.yml';
const issuer='https://token.actions.githubusercontent.com';
const repo='ehvacr9/Enduro_site';
const pages=['index.html','guide.html','horns.html','horn-guide.html','styles.css','three.min.js','game.js',
 ...Array.from({length:19},(_,i)=>'previews/'+i+'.webp')];
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp'};
const utf8=new TextEncoder();
const decode=s=>{
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
 const str=atob(s),data=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)data[i]=str.charCodeAt(i);
 return data
};
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
const jwtBytes=part=>decode(part.replaceAll('-','+').replaceAll('_','/'));
const readPart=part=>JSON.parse(new TextDecoder().decode(jwtBytes(part)));
let keys,validUntil=0;
// The token is short-lived, names this exact archive as its audience and can only
// come from this repository's main workflow. Never log it or return its claims.
async function authorize(token){
 if(!token||token.length>12000||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))return;
 const [h,p,s]=token.split('.'),header=readPart(h),claims=readPart(p);
 const now=Date.now()/1000;
 if(header.alg!=='RS256'||typeof header.kid!=='string'||header.crit||header.b64!==undefined||
    claims.iss!==issuer||claims.repository!==repo||claims.repository_id!=='1507201692'||
    claims.repository_owner_id!=='165200642'||claims.repository_visibility!=='private'||
    claims.ref!=='refs/heads/main'||claims.workflow_ref!==repo+'/.github/workflows/'+workflow+'@refs/heads/main'||
    claims.event_name!==(beta?'push':'workflow_dispatch')||(!beta&&claims.actor_id!==claims.repository_owner_id)||claims.runner_environment!=='github-hosted'||
    !Number.isSafeInteger(claims.exp)||!Number.isSafeInteger(claims.iat)||!Number.isSafeInteger(claims.nbf)||
    claims.exp<=now||claims.iat>now+30||claims.iat<now-360||claims.nbf>now+30||
    !/^\d{1,18}$/.test(claims.run_id)||typeof claims.aud!=='string'||!claims.aud.startsWith(home+'/publish/'))return;
 if(!keys||validUntil<now){
  const res=await fetch(issuer+'/.well-known/jwks',{redirect:'error',headers:{'User-Agent':'Enduro publication'}});
  if(!res.ok)throw Error('issuer unavailable');
  keys=(await res.json()).keys;validUntil=now+180
 }
 const jwk=keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));
 if(!jwk)return;
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,jwtBytes(s),utf8.encode(h+'.'+p)))return claims
}
async function unpack(gz){
 const stream=new Response(gz).body.pipeThrough(new DecompressionStream('gzip'));
 const data=await new Response(stream).json();
 if(Object.keys(data).length!==pages.length)throw Error('Unexpected files');
 const files=new Map();
 for(const page of pages){
  if(typeof data[page]!=='string'||!data[page])throw Error('Missing file');
  files.set(page,decode(data[page]))
 }
 return files
}
const live='current.gz';
let cached,refreshAt=0;
async function current(bucket){
 if(cached&&Date.now()<refreshAt)return cached;
 const obj=await bucket.get(live,cached?.etag?{onlyIf:{etagDoesNotMatch:cached.etag}}:{});
 if(obj?.body){
  cached={etag:obj.etag,files:await unpack(obj.body)}
 }else if(!obj&&!cached){
  cached={etag:null,files:await unpack(decode(initialBuild))}
 }
 refreshAt=Date.now()+4000;
 return cached
}
const empty=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
async function publish(request,bucket){
 let claims;
 try{claims=await authorize(request.headers.get('X-Release-Token'))}catch{return empty(401)}
 if(!claims)return empty(403);
 if(Number(request.headers.get('content-length'))>8*1024*1024)return empty(413);
 const body=await request.arrayBuffer();
 if(body.byteLength>8*1024*1024)return empty(413);
 if(claims.aud!==home+'/publish/'+await digest(body))return empty(403);
 try{await unpack(body)}catch{return empty(422)}
 const prior=await bucket.head(live);
 if(prior&&BigInt(prior.customMetadata.run)>BigInt(claims.run_id))return empty(409);
 const onlyIf=prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'};
 const updated=await bucket.put(live,body,{onlyIf,customMetadata:{run:String(claims.run_id)}});
 refreshAt=0;
 return empty(updated?204:409)
}
export default {
 async fetch(request,env){
  try{
   const path=new URL(request.url).pathname;
   // @site-services
   if(request.method==='PUT'&&path==='/publish')return await publish(request,env.BUCKET);
   if(request.method!=='GET'&&request.method!=='HEAD')return empty(405);
   const page=path==='/'?'index.html':path.slice(1);
   if(!pages.includes(page))return empty(404);
   const {files,etag}=await current(env.BUCKET);
   const headers={'Content-Type':types[page.split('.').at(-1)],'Cache-Control':'public, no-cache',
    'X-Enduro-Channel':channel,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
   if(etag){
    headers.ETag='"'+etag+'"';
    if(request.headers.get('If-None-Match')===headers.ETag)return new Response(null,{status:304,headers})
   }
   return new Response(request.method==='HEAD'?null:files.get(page),{headers})
  }catch{return empty(503)}
 }
};
