// Generate an offline shortcut for inspecting the slope without moving the real start.
const fs=require('node:fs'),assert=require('node:assert/strict');
const dir='test-results/kids';
fs.mkdirSync(dir,{recursive:true});
const original=fs.readFileSync('dist/game.js','utf8');
const code=original.replace('if(!hiddenOnEntry())openGarage()','switchRoute(trails.findIndex(t=>t.free))')
 .replace('resetState(plan.lesson?plan.nodes[0].s:launchS,true);',
  'resetState(plan.lesson?plan.nodes[0].s:plan.free&&!publicRoom.active?marks[114]:launchS,true);');
assert.ok(code.includes('switchRoute(trails.findIndex(t=>t.free))')&&code.includes('active?marks[114]:launchS'));
fs.writeFileSync(dir+'/trial.js',code);
const html=fs.readFileSync('dist/index.html','utf8')
 .replace('<head>','<head><base href="../../dist/">')
 .replaceAll('game.js?v=','../test-results/kids/trial.js?v=')
 .replace(/<title>.*?<\/title>/,'<title>台灣越野錄 · 兒童坡試騎</title>');
assert.ok(html.includes('trial.js?v=')&&html.includes('base href='));
fs.writeFileSync(dir+'/index.html',html);
console.log(dir+'/index.html')
