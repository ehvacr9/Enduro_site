import {cpSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {publishGuides} from './hosting/guides.mjs';
import {Script,runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const read = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const order = JSON.parse(read('src/order.json'));
assert.equal(new Set(order).size, order.length, 'Duplicate entry in order.json');
// Leave blank for a same-origin upgrade. A separate host must use secure WebSockets.
const roomURL=process.env.ENDURO_ROOM_URL||'';
if(roomURL){
 const u=new URL(roomURL);
 assert.ok(u.protocol==='wss:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/v1/room','Expected wss://host/v1/room');
}
const modules = order.map(name => {
  const file = 'src/' + name + '.js';
  const source = name==='public-room'?read(file).replace('/* room-url */""',()=>JSON.stringify(roomURL)):read(file);
  new Script(source, {filename:file});
  return '// --- ' + file + ' ---\n' + source;
});
// Embed a worker for file:// and Pages. Both contexts run the same field code.
const worker = "'use strict';\nself.onmessage=({data:{tracks,STRIDE,topo,towerXY,pinsByName,filmingRoads}})=>{\n" +
  ['math','datum','field','data/trail'].map(name=>read('src/'+name+'.js')).join('\n') +
  '\nbuildField(progress=>self.postMessage({progress}));self.postMessage({H,S,D},[H.buffer,S.buffer,D.buffer]);};';
new Script(worker, {filename:'field-worker.js'});
// 離線以 file:// 開啟時也能解碼工具聲，不依賴額外網路請求。
const washAudio=['water','foam','air','lube','rust'].map(key=>readFileSync('src/wash-audio/'+key+'.mp3').toString('base64'));
const garageAudio=Object.fromEntries(['switch','starter','kick','shutter-up','shutter-down'].map(key=>[key,readFileSync('src/wash-audio/'+key+'.mp3').toString('base64')]));
const game = read('src/boot.js') + 'function workerCode(){return '+JSON.stringify(worker)+ ';}\n' + '\nfunction game(T) {\nconst garageClips='+JSON.stringify(garageAudio)+',washSounds='+JSON.stringify(washAudio)+';\n' + modules.join('\n') + '\n}\n';
new Script(game, {filename:'game.js'});
mkdirSync('dist',{recursive:true});
const version=read('VERSION').trim();
assert.match(version,/^0\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
// 啟動階段只帶入預設車的參數與正式合成器，不必等待 Three.js 和地形資料。
const startup=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/voices'].map(name=>read('src/'+name+'.js')).join('\n');
const motor=runInNewContext(startup+'\n'+read('src/audio.js').split('function startListening(')[0]+
  '\n;({spec:motorConfig(bikes[0]),engineNm,PressureMotor})');
const engineSource=['const mix=(a,b,t)=>a+(b-a)*t;',motor.engineNm,motor.PressureMotor,read('src/motor-output.js'),
  'const initial='+JSON.stringify(motor.spec)+';'].join('\n');
const unlock=read('src/audio-unlock.js').replace('// @initialMotor',()=>engineSource);
new Script(unlock,{filename:'src/audio-unlock.js'});
writeFileSync('dist/index.html',read('src/index.html').replaceAll('{{VERSION}}',version)
  .replace('{{AUDIO_UNLOCK}}',()=>unlock));
copyFileSync('vendor/three.min.js','dist/three.min.js');
copyFileSync('src/styles.css','dist/styles.css');
// Keep the listening guide usable offline with the same profiles as the game.
writeFileSync('dist/horns.html',read('horns.html').replace('<script src="src/data/horns.js"></script>',
  ()=>'<script>\n'+read('src/data/horns.js')+'</script>'));
cpSync('previews','dist/previews',{recursive:true});
writeFileSync('dist/game.js',game);
publishGuides();
console.log('Built dist/index.html from', order.length, 'game components');
