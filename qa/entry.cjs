const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../src/entry.js','utf8');
const memory=new Map();
function boot(shelf='local'){
 const buttons=new Map();
 const el=id=>{
  if(!buttons.has(id))buttons.set(id,{style:{},setAttribute(){},showModal(){this.open=true},close(){this.open=false}});
  return buttons.get(id)
 };
 const forest={free:true,spots:[],spawn:{name:'柏油路起點'}},coast={free:true,spots:[{s:360016,name:'池畔'}],spawn:{name:'西口'},coastal:true,short:"水牛坑",venue:{base:360000},lines:[[{s:360000},{s:360040}]]};
 const env=vm.createContext({
  $:el,URLSearchParams,location:{search:''},localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},
  playerAccount:{user:()=>({shelf})},
  bikes:[{name:'CRF150L'},{name:'Test'}],choose:i=>{env.selected=i;env.b=env.bikes[i]},
  document:{addEventListener(){}},window:{addEventListener(){}},requestAnimationFrame(){},matchMedia:()=>({matches:true}),
  resize(){},resumeSound(){},forestIndex:0,garageRoutes:[forest,coast],coastMap:{load:()=>coast},
  displayGarage(){},islandPicker:{open:()=>env.map=true},switchRoute:i=>env.plan=env.garageRoutes[i],begin(){env.begun=true},
  weatherText:()=> '雨天 45%',weatherLabel:()=> 'rain',icon:()=>'',fieldName:s=>'林道'+s,wx:{},mode:'ride',publicRoom:{active:false},performance:{now:()=>5000},STRIDE:6000,
  floor:Math.floor,tracks:[{from:0,to:55}],resetState:s=>env.p={s,heading:0},plan:forest
 });
 const screen=vm.runInContext(source+'\ntitleScreen',env);
 screen.show();const label=el('journeyGo').textContent;el('journeyGo').onclick();assert.ok(!env.begun&&!env.map);screen.finish();
 assert.ok(env.begun||env.map);
 return {env,screen,el,label}
}
const first=boot();
assert.ok(first.env.begun&&first.env.selected===0);
assert.equal(first.el('journeyPoint').textContent,'柏油路起點');
assert.equal(first.el('journeyWeather').innerHTML,'雨天 45%');
assert.equal(first.label,'開始騎乘');
assert.equal(first.el('journeyMap').hidden,false);
const free=boot();
free.env.selected=1;free.screen.spawn(10);free.env.p={s:42,heading:-2};free.screen.save(true);
const resume=boot();
assert.equal(resume.el('journeyPoint').textContent,'林道42');
assert.equal(resume.label,'繼續騎乘');
assert.equal(resume.el('journeyWhere').textContent,'光華坑');
assert.ok(resume.env.begun&&!resume.el('journeyMap').hidden);resume.screen.spawn(10);
assert.deepEqual(resume.env.p,{s:42,heading:-2});assert.equal(resume.env.selected,1);
assert.ok(boot('other').env.begun);
resume.env.plan=resume.env.garageRoutes[1];resume.env.p.s=360016;resume.screen.save(true);
const beach=boot();assert.equal(beach.el('journeyPoint').textContent,'池畔');beach.screen.spawn(360000);assert.equal(beach.env.p.s,360016);
beach.env.publicRoom.active=true;beach.env.p.s=360020;beach.screen.save(true);
const offline=boot();offline.screen.spawn(360000);assert.equal(offline.env.p.s,360016);
offline.env.p.s=999999;offline.screen.save(true);
const invalid=boot();assert.equal(invalid.el('journeyPoint').textContent,'西口');invalid.screen.spawn(360000);assert.equal(invalid.env.p.s,360000);
console.log('First visit, queued launch, forest and coast resumes, account isolation, public room exclusion and invalid station passed');
