import {packMetro} from './hosting/metro-pack.mjs';
import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {idleClip} from './hosting/idle-clip.mjs';
import {phoneStyles} from './hosting/phone-styles.mjs';
import {publishGuides} from './hosting/guides.mjs';
import {buildVersion} from './hosting/release.mjs';
import {Script,runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const read = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const target=process.argv[2];
const pages=target==='--pages';
const beta=target==='--beta',hosted=beta||target==='--production';
assert.ok(!target||hosted||pages,'Use --pages, --beta <run number>, --production, or no argument for local play');
const productionVersion=buildVersion(read('PRODUCTION_VERSION').trim());
const version=beta?buildVersion(read('VERSION').trim(),process.argv[3]??''):productionVersion;
const order = JSON.parse(read('src/order.json'));
// Keep the optional desktop environment out of the garage bootstrap.
// Loading a sibling script also works when the player opens dist/index.html offline.
const hill=gzipSync(readFileSync('art/kids-hill/children.glb'),{level:9});
const hillID=createHash('sha256').update(hill).digest('hex').slice(0,12);
assert.equal(new Set(order).size, order.length, 'Duplicate entry in order.json');
// Leave blank for a same-origin upgrade. A separate host must use secure WebSockets.
const roomURL=hosted||pages?'':process.env.ENDURO_ROOM_URL||'';
if(roomURL){
 const u=new URL(roomURL);
 assert.ok(u.protocol==='wss:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/v1/room','Expected wss://host/v1/room');
}
const districts=Object.fromEntries(JSON.parse(read('src/blocks/index.json')).map(id=>{
 assert.match(id,/^-?\d+_-?\d+$/);
 const digest=createHash('sha256').update(read('src/blocks/'+id+'.js')).digest('hex');
 return [id,pages?digest:id]
}));
const modules = order.map(name => {
  const file = 'src/' + name + '.js';
  let source=read(file);
  if(name==='data/metro')source=packMetro(source);
  if(name==='streets')source=source.replace('/* block manifest */{}',JSON.stringify(districts));
  if(pages&&name==='player-account')source=source.replace(/ const service=.*\n const online=.*\n/,' const service="",online=false;\n');
  if(name==='coast')source=source.replace('/* coastal terrain */',()=>['terrain','herd','pasture','landmarks','landscape']
    .map(part=>read('prototypes/shuiniukeng/'+part+'.js').split('function addTrailSpray')[0].replace(/^if\(typeof module.*$/gm,'')).join('\n'));
  if(name==='kids-hill')source=source.replace('{{HILL_ID}}',hillID);
  if(name==='public-room'){
   source=source.replace('/* room-url */""',()=>JSON.stringify(roomURL));
   if(hosted)source=read('src/room-channel.js')+'\n'+source.replace('/* site-room */false','true')
  }
  if(beta&&name==='player-account'){
   source=source.replace('https://guanghua-enduro-ranks.fairaura1.chatgpt.site/v1/','/v1/')
    .replace('https://guanghua-enduro.fairaura1.chatgpt.site','https://guanghua-enduro-beta.fairaura1.chatgpt.site')
    .replace('/* beta */false','true')
  }
  if(beta&&name==='public-room')source=source.replace('光華坑　/　晴天','光華坑 BETA　/　晴天');
  new Script(source, {filename:file});
  return '// --- ' + file + ' ---\n' + source;
});
// Embed a worker for file:// and Pages. Both contexts run the same field code.
const worker = "'use strict';\nself.onmessage=({data:{tracks,STRIDE,topo,towerXY,pinsByName,filmingRoads,southEdge,palette}})=>{\n" +
  ['math','random','datum','field','data/trail','tile-surface'].map(name=>read('src/'+name+'.js')).join('\n') +
  `
buildField(progress=>self.postMessage({progress}));
const surfaces=sampleSurfaces(palette,(row,count)=>self.postMessage({row,count}));
self.postMessage({H,S,D,surfaces},[H.buffer,S.buffer,D.buffer,...surfaces.map(t=>t.clr.buffer)]);
};`;
new Script(worker, {filename:'field-worker.js'});
// 離線以 file:// 開啟時也能解碼工具聲，不依賴額外網路請求。
const washAudio=['water','foam','air','lube','rust'].map(key=>readFileSync('src/wash-audio/'+key+'.mp3').toString('base64'));
const garageAudio=Object.fromEntries(['switch','starter','kick','shutter-up','shutter-down'].map(key=>[key,readFileSync('src/wash-audio/'+key+'.mp3').toString('base64')]));
const game = read('src/boot.js') + 'function workerCode(){return '+JSON.stringify(worker)+ ';}\n' + '\nfunction game(T) {\nconst garageClips='+JSON.stringify(garageAudio)+',washSounds='+JSON.stringify(washAudio)+';\n' + modules.join('\n') + '\n}\n';
new Script(game, {filename:'game.js'});
mkdirSync('dist',{recursive:true});
mkdirSync('dist/blocks',{recursive:true});
for(const [id,key] of Object.entries(districts))writeFileSync('dist/blocks/'+key+'.js',read('src/blocks/'+id+'.js'));
writeFileSync('dist/blocks/index.json',JSON.stringify(districts));
writeFileSync('dist/children.js','document.currentScript.hill="'+hill.toString('base64')+'";\n');
// Use the same data and synthesizer as the game for the initial idle attack.
const motor=runInNewContext('const Math=globalThis.Math;\n'+
  ['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/voices'].map(name=>read('src/'+name+'.js')).join('\n')+
  '\n'+read('src/audio.js').split('function startListening(')[0]+
  '\n;({engineNm,PressureMotor,initial:motorConfig(bikes[0])})');
assert.equal(motor.initial.code,'CRF');
const idle=idleClip(motor);
const engineSource=['const mix=(a,b,t)=>a+(b-a)*t;',motor.engineNm,motor.PressureMotor,read('src/motor-output.js')].join('\n');
const unlock=read('src/audio-unlock.js').replace('// @initialMotor',()=>engineSource);
new Script(unlock,{filename:'src/audio-unlock.js'});
// Reuse the home screen artwork on every tab, including offline copies.
const icon192=readFileSync('src/icon-192.png').toString('base64');
const favicon='<link rel="icon" type="image/png" sizes="192x192" href="data:image/png;base64,'+icon192+'">';
function writePage(file,html){
  writeFileSync('dist/'+file,html.replace('<title>',favicon+'\n<title>'));
}
// The public version can stay the same when a release is consolidated.
// Hash the exact bytes written to disk so old clients fetch the correct files.
function writeAsset(file,content){
  writeFileSync('dist/'+file,content);
  return beta?version:createHash('sha256').update(content).digest('hex').slice(0,12);
}
writePage('index.html',read('src/index.html').replaceAll('{{VERSION}}',version)
  .replaceAll('{{STYLES_ID}}',writeAsset('styles.css',phoneStyles(read('src/styles.css'))))
  .replaceAll('{{THREE_ID}}',writeAsset('three.min.js',read('vendor/three.min.js')))
  .replaceAll('{{GAME_ID}}',writeAsset('game.js',game))
  .replace('{{PHONE_LAUNCH}}',()=>read('src/phone-launch.js'))
  .replace('{{ICON192}}',icon192)
  .replace('{{ICON512}}',readFileSync('src/icon-512.png').toString('base64'))
  .replace('{{CHANNEL}}',beta?' <b class="betaBadge">BETA</b>':'')
  .replace('{{IDLE_CLIP}}',()=>idle.base64)
  .replace('{{IDLE_LEAD}}',String(idle.lead))
  .replace('{{AUDIO_UNLOCK}}',()=>unlock));
// Keep the listening guide usable offline with the same profiles as the game.
writePage('horns.html',read('horns.html').replace('<script src="src/data/horns.js"></script>',
  ()=>'<script>\n'+read('src/data/horns.js')+'</script>'));
cpSync('previews','dist/previews',{recursive:true});
publishGuides(writePage);
if(beta)writeFileSync('dist/guide.html',read('dist/guide.html').replaceAll(productionVersion+'｜',version+'｜'));
if(pages){
  writeFileSync('dist/revision.txt',(process.env.GITHUB_SHA||'local')+'\n');
  cpSync('LICENSE','dist/LICENSE.txt')
}
console.log('Built dist/index.html from', order.length, 'game components');
