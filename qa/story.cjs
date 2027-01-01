const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const storage=new Map();
function load(){
 const env=vm.createContext({
  atob,Path2D:class{lineTo(){}moveTo(){}},console,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  playerAccount:{user:()=>null},bikes:[{name:'other'},{name:'CRF150L'}],
  group:()=>({}),blob(){},box(){},model:{rider:{helm:{children:[{}]},legs:[]}},discardRideParts(){},wardrobe:{tryStarter(){}},selected:0,choose:i=>env.selected=i,journey:{home:true},publicRoom:{},plan:{},p:{},
  pauseRide:()=>env.mode='pause',hideBox:()=>env.mode='ride',tell:()=>{},
  $:()=>({replaceChildren(){}}),showBox:(title,body,action,go)=>Object.assign(env,{title,body,go})
 });
 env.story=vm.runInContext([read('math'),'const STRIDE=6000;',...['data/corridor','data/city','data/shopping','corridor'].map(read),read('story'),'story'].join('\n'),env);
 env.story.prepare();return env
}
let game=load();
assert.equal(game.selected,1);
game.story.intro();const buy=game.go;buy();buy();
assert.equal(game.story.step,1);
game=load();game.story.intro();
const route=game.story.road.route;
assert.equal(game.story.spawn(),route.spawn.s);
assert.ok(route.len>13000&&route.len<14000);
game.p.s=route.shops[0].s-20;game.story.check();assert.equal(game.mode,'ride');
game.p.s+=18;game.story.check();assert.equal(game.title,'伊摩多中和店');game.go();
assert.match(game.body,/12,500/);assert.match(game.body,/帽圍.*靴子/);
game=load();game.story.intro();
assert.equal(game.story.spawn(),game.story.road.route.shops[0].s);
game.p.s=route.shops[1].s;game.story.check();assert.equal(game.title,'伊摩多安坑店');assert.match(game.body,/安全帽.*靴子/);game.go();
assert.match(game.body,/1,700/);
assert.equal(load().story.active,false);
console.log('Story purchases, duplicate input, store checkpoints and reloads passed');
