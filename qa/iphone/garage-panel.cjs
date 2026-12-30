// Exercise the actual garage markup, release CSS and all bike labels without
// holding 19 WebGL models in memory. The full game flows run in check.cjs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'../..'));
const browsers=path.resolve('node_modules/.pw-browsers');
if(fs.existsSync(browsers))process.env.PLAYWRIGHT_BROWSERS_PATH??=browsers;
const {webkit,chromium,devices}=require('playwright');
const read=f=>fs.readFileSync(f,'utf8');
const out='test-results/garage-panel';
const data=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain'];
const fleet=vm.runInNewContext(data.map(f=>read('src/'+f+'.js')).join('\n')+'\nbikes.map(({name,stat,tag,family,count,desc,make})=>({name,stat,tag,family,count,desc,make}))');
assert.equal(fleet.length,19);
const pageText=read('dist/index.html');
const garage=pageText.slice(pageText.indexOf('<div id="menu" inert>'),pageText.indexOf('<section id="wardrobe"')).replace(' inert>','>');
const styles=read('dist/styles.css').replace(/env\(safe-area-(?:max-)?inset-(top|right|bottom|left)\s*(?:,\s*0px)?\)/g,'var(--edge-$1,0px)');
const body='<!doctype html><html lang="zh-Hant"><base href="https://garage.test/">'+pageText.match(/<meta name="viewport"[^>]*>/)[0]+
  pageText.match(/<style>[^]*?<\/style>/)[0]+'<style>'+styles+'</style><body><div id="viewMeasure"></div>'+garage+'</div></body></html>';
const rows=read('src/garage.js');
// Render the same labels and stats as choose(), without loading a whole course.
const binding=rows.match(/\$\('category'\)\.textContent=b\.tag[^]*?\$\('stats'\)\.innerHTML=[^\n]+/)[0];
const motor=rows.match(/function motorLabel\(\)\{[^}]+\}/)[0];
const {inputs,profiles,screens}=require('./garage-viewports.cjs');
const core=read('src/core.js').match(/^.*?document\.querySelectorAll\('\[data-icon\]'\)[^\n]*/s)[0];
const display=read('src/display.js').split('\nmeasureScreen();')[0];
const report=[];
function save(){
  fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
  const groups=Map.groupBy(report,r=>r.profile||r.platform);
  const cards=Array.from(groups,([name,items])=>{
    const failed=items.filter(r=>r.bad.length);
    const thumb=items.find(r=>r.shot),engine=items[0].platform==='webkit'?'WebKit':'Chrome';
    const label=items[0].profile||'其他尺寸';
    const rows=items.map(r=>'<tr><td>'+r.width+' × '+r.height+'</td><td>'+(r.large?'加大':'正常')+'</td><td>'+
      r.summary[2]+'–'+r.summary[3]+'</td><td>'+(r.summary[4]-r.summary[3])+' px</td><td>'+(r.bad.join('、')||'通過')+'</td></tr>').join('');
    return '<article><h2>'+label+' <small>'+engine+'</small></h2>'+
      (thumb?'<a href="'+thumb.shot+'"><img loading="lazy" alt="'+name+'" src="'+thumb.shot+'"></a>':'')+
      '<details'+(failed.length?' open':'')+'><summary>'+items.length*fleet.length+' 組檢查 · '+
      (failed.length?failed.length+' 種版面異常':'全部通過')+'</summary><table><tr><th>視窗</th><th>行距</th><th>按鈕 Y</th><th>距選車列</th><th>結果</th></tr>'+rows+'</table></details></article>';
  });
  fs.writeFileSync(out+'/index.html','<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>手機車庫檢查</title><style>body{margin:4%;background:#0d1b1b;color:#fff9ea;font:15px/1.6 system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}article{min-width:0;padding:15px;background:#192a2a;border-radius:12px}h2{font-size:18px;margin:0 0 12px}small,summary{color:#8ce6cf}img,table{width:100%}details{overflow:auto}summary{cursor:pointer}td,th{text-align:left;font-size:12px}</style>'+
    '<h1>車庫測試 · '+report.length*fleet.length+' 組</h1><p>每個視窗與行距都檢查 '+fleet.length+' 款車。截圖只呈現介面，未載入 3D 場景。這是瀏覽器模擬，尚未經手機實機驗證。</p>'+
    '<p>點按檢查結果可看 XG250 Tricker「開始騎乘」的上下邊界與底部間距，單位為 CSS 像素。</p><main>'+cards.join('')+'</main></html>');
}
async function fixture(browser,phone){
  const page=await browser.newPage({...devices[phone],viewport:{width:852,height:393}});
  page.on('pageerror',err=>{console.error(err.message);process.exitCode=1});
  await page.route('https://garage.test/previews/*',r=>r.fulfill({path:'dist'+new URL(r.request().url()).pathname}));
  await page.setContent(body);
  await page.addScriptTag({content:[
    core, 'const touchRide=true,{abs,round,max}=Math;',
    display,
    'const bikes='+JSON.stringify(fleet)+', $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,"0");',
    rows.slice(rows.indexOf('function thumbnails()'),rows.indexOf('const flatPaint')),
    'let selected=7;'+rows.slice(rows.indexOf('function revealBike('),rows.indexOf('function choose(i)')),
    'function choose(i){selected=i;const b={...bikes[i],paint:[]};'+motor+'\n'+binding+'\n}',
    "thumbnails();$('weatherSelect').innerHTML=icon('sun')+'<span>晴天</span>'+icon('down');",
    "document.querySelector('#tools .sound').innerHTML=icon('sound');"
  ].join('\n')});
  await page.evaluate(()=>{
    document.querySelector('[data-fullscreen]').remove();
    document.getElementById('routeLabel').textContent='萊爾富陡坡';
    window.taps=[];
    for(const id of ['start','onlineRide'])document.getElementById(id).onclick=()=>window.taps.push(id);
  });
  return page;
}
function inspect({v,large}){
  const {width,height,left,bottom,right,top}=v;
  const root=document.documentElement;
  for(const key of ['left','right','bottom','top'])root.style.setProperty('--edge-'+key,v[key]+'px');
  document.body.style.lineHeight=large?'2.7':'';
  measureScreen();
  const bad=new Set(),rect=id=>document.getElementById(id).getBoundingClientRect();
  const toolbar=rect('tools'),end=rect('rack').top;
  if(Math.abs(innerWidth-width)>1||Math.abs(innerHeight-height)>1)bad.add('viewport');
  const hit=(el,r)=>el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  const clip=el=>el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2;
  const overlaps=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
  choose(7);
  const brand=rect('brand'),panel=rect('spec');
  if(overlaps(brand,toolbar)||overlaps(brand,rect('garageBar')))bad.add('brand');
  const buttons=[];
  for(const el of document.querySelectorAll('#garageBar button,#tools button,#rack>.arrow')){
    const r=el.getBoundingClientRect(),id=el.id||el.className;
    if(r.width<1||r.height<1||r.top<top-.5||r.bottom>height-bottom+.5||r.left<left-.5||r.right>width-right+.5||
       !hit(el,r)||overlaps(panel,r)||buttons.some(b=>overlaps(b,r)))bad.add('bounds-'+id);
    if(clip(el))bad.add('clip-'+id);
    buttons.push(r);
  }
  let summary;
  for(let i=0;i<bikes.length;i++){
    choose(i);
    const tile=document.getElementById('list').children[i],card=tile.getBoundingClientRect();
    if(!hit(tile,card)||card.top<end-1||card.bottom>height-bottom+1||clip(tile))bad.add('tile-'+i);
    const panel=rect('spec'),start=rect('start'),model=rect('model');
    if(i===7)summary=[panel.top,panel.bottom,start.top,start.bottom,end].map(Math.round);
    if(panel.top<toolbar.bottom-.5||panel.bottom>end+.5||model.left<panel.left-1||model.right>panel.right+1||
       model.top<panel.top||model.bottom>rect('family').top+1)bad.add('panel');
    if(clip(document.getElementById('model')))bad.add('model-'+i);
    for(const id of ['start','onlineRide','dynoButton']){
      const r=rect(id),el=document.getElementById(id);
      if(r.width<1||r.height<(id==='dynoButton'?24:34)||r.top<toolbar.bottom||r.bottom>end+.5||r.left<left||r.right>width-right+.5||
         !hit(el,r)||clip(el)||r.bottom>panel.bottom+.5)bad.add(id);
    }
    const stats=rect('stats');
    if(!stats.height){
      // Only the smallest panels can defer details to the always-tested specs button.
      if(panel.height>154||rect('family').bottom>start.top)bad.add('missing-stats');
      continue;
    }
    if(stats.bottom>start.top+1||rect('family').bottom>stats.top+1)bad.add('overlap');
    for(const item of document.querySelectorAll('#stats .stat')){
      const r=item.getBoundingClientRect();
      if(r.top<stats.top-1||r.bottom>stats.bottom+1||r.height<9||r.width<1)bad.add('stat');
    }
  }
  choose(7);
  return {bad:[...bad],summary};
}
async function check(engine,phone,options){
  const browser=await engine.launch(options),platform=engine.name();
  const names=profiles(platform);
  try{
    for(const profile of [null,...names]){
      const page=await fixture(browser,profile||phone);
      for(const v of profile?screens(profile):inputs(platform)){
        await page.setViewportSize({width:v.width,height:v.height});
        for(const large of [false,true]){
          const result=await page.evaluate(inspect,{v,large});
          const id=platform+'-'+v.id+(large?'-large':'');
          const record={platform,profile,...v,large,...result};
          report.push(record);
          if(['report','smallBars','se','tiny','compact','foldBars','inApp','thin','foldWide','fold','cover','coverTall','open'].includes(v.id)||
             (profile&&!large&&v.id.endsWith('-2'))||(result.bad.length&&report.filter(r=>r.bad.length).length<8)){
            record.shot=id+'.png';
            await page.screenshot({path:out+'/'+record.shot,scale:'css'});
          }
          if(!result.bad.length&&(profile||!v.id.startsWith('range'))){
            await page.tap('#start');await page.tap('#onlineRide');
            assert.deepEqual(await page.evaluate(()=>window.taps.splice(0)),['start','onlineRide']);
          }
        }
      }
      await page.close();
    }
    const rows=report.filter(r=>r.platform===platform),failed=rows.filter(r=>r.bad.length);
    console.log(platform,names.length,'profiles,',rows.length*fleet.length,'cases,',failed.length,'failed layouts');
    if(failed.length){
      console.log(failed.slice(0,5).map(r=>[r.id,r.bad,r.summary]));
      process.exitCode=1;
    }
  }finally{
    save();
    await browser.close();
  }
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  await check(webkit,'iPhone 14 Pro',{});
  await check(chromium,'Pixel 7',{channel:'chrome'});
})().catch(error=>{console.error(error);process.exitCode=1});
