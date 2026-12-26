import {cpSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {publishGuides} from './hosting/guides.mjs';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';

const read = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const order = JSON.parse(read('src/order.json'));
assert.equal(new Set(order).size, order.length, 'Duplicate entry in order.json');
const modules = order.map(name => {
  const file = 'src/' + name + '.js';
  const source = read(file);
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
const unlock=read('src/audio-unlock.js');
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
