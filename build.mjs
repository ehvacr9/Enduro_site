import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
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
const game = read('src/boot.js') + '\nfunction game(T) {\n' + modules.join('\n') + '\n}\n';
new Script(game, {filename:'game.js'});
mkdirSync('dist',{recursive:true});
for (const path of ['src/index.html','src/styles.css','vendor/three.min.js']) {
  copyFileSync(path, 'dist/' + path.split('/').pop());
}
writeFileSync('dist/game.js',game);
console.log('Built dist/index.html from', order.length, 'game components');
