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
const fleet=vm.runInNewContext(data.map(f=>read('src/'+f+'.js')).join('\n')+'\nbikes.map(({name,stat,tag,family,count})=>({name,stat,tag,family,count}))');
assert.equal(fleet.length,19);
const pageText=read('dist/index.html');
const garage=pageText.slice(pageText.indexOf('<div id="menu" inert>'),pageText.indexOf('<section id="wardrobe"')).replace(' inert>','>');
const styles=read('dist/styles.css').replace(/env\(safe-area-(?:max-)?inset-(top|right|bottom|left)\s*(?:,\s*0px)?\)/g,'var(--edge-$1,0px)');
const body='<!doctype html><html lang="zh-Hant"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>'+styles+'</style><body>'+garage+'</div></body></html>';
const rows=read('src/garage.js');
// Render the same labels and stats as choose(), without loading a whole course.
const binding=rows.match(/\$\('category'\)\.textContent=b\.tag[^]*?\$\('stats'\)\.innerHTML=[^\n]+/)[0];
const motor=rows.match(/function motorLabel\(\)\{[^}]+\}/)[0];
const inputs=[
  ['report',852,393,59,21],['short',844,304,47,21],['se',667,295,0,0],
  ['max',932,430,59,21],['small',640,280,0,0],['wide',915,412,32,15],
  ['smallBars',800,262,24,21],['narrow',740,360,0,0]
];
async function check(engine,phone,options){
  const browser=await engine.launch(options),problems=[];
  const platform=engine.name();
  try{
    const page=await browser.newPage({...devices[phone],deviceScaleFactor:1,viewport:{width:852,height:393}});
    page.on('pageerror',err=>problems.push(err.message));
    await page.setContent(body);
    await page.addScriptTag({content:
      'const bikes='+JSON.stringify(fleet)+', $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,"0");'+
      'const revealBike=()=>{};function choose(selected){const b={...bikes[selected],make:"",paint:[]};'+motor+'\n'+binding+'\n}'});
    await page.evaluate(()=>{
      for(const i of document.querySelectorAll('[data-icon]'))i.outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4 L16 12 L6 20"/></svg>';
      window.taps=[];
      for(const id of ['start','onlineRide'])document.getElementById(id).onclick=()=>window.taps.push(id);
    });
    let samples=0;
    for(const [name,width,height,edge,bottom] of inputs){
      await page.setViewportSize({width,height});
      for(const large of [false,true]){
        const result=await page.evaluate(({width,height,edge,bottom,large})=>{
          const root=document.documentElement;
          root.classList.toggle('shortGarage',height<364);
          for(const [key,value] of Object.entries({'app-width':width,'app-height':height,'edge-left':edge,'edge-right':edge,'edge-bottom':bottom}))
            root.style.setProperty('--'+key,value+'px');
          // Stress inherited line spacing without changing button positions or the panel dimensions.
          document.body.style.lineHeight=large?'2.7':'';
          const bad=[],rect=id=>document.getElementById(id).getBoundingClientRect();
          const top=rect('tools').bottom,end=rect('rack').top;
          let summary;
          for(let i=0;i<bikes.length;i++){
            choose(i);
            const panel=rect('spec'),start=rect('start'),model=rect('model');
            if(i===7)summary=[panel.top,panel.bottom,start.top,start.bottom,end].map(Math.round);
            if(panel.top<top-.5||panel.bottom>end+.5||model.left<panel.left-1||model.right>panel.right+1||
               model.top<panel.top||model.bottom>rect('family').top+1)bad.push([i,'bounds']);
            for(const id of ['start','onlineRide','dynoButton']){
              const r=rect(id),el=document.getElementById(id);
              if(r.width<1||r.height<1||r.top<top||r.bottom>end+.5||r.left<edge||r.right>width-edge+.5||
                 !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))||el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)
                bad.push([i,id]);
            }
            const stats=rect('stats');
            if(stats.bottom>start.top+1||rect('family').bottom>stats.top+1)bad.push([i,'overlap']);
            for(const item of document.querySelectorAll('#stats .stat')){
              const r=item.getBoundingClientRect();
              if(r.top<stats.top-1||r.bottom>stats.bottom+1||r.height<9||r.width<1)bad.push([i,'stat']);
            }
          }
          choose(7);
          return {bad,summary};
        },{width,height,edge,bottom,large});
        samples+=fleet.length;
        const id=platform+'-'+name+(large?'-large':'');
        if(name==='report'||result.bad.length)console.log(id,'[panel top/bottom, start top/bottom, tray]',result.summary,'errors',result.bad.length,result.bad.slice(0,3));
        if(name==='report'||name==='smallBars'||name==='se')await page.screenshot({path:out+'/'+id+'.png',scale:'css'});
        if(result.bad.length)problems.push(id);
        else{
          await page.tap('#start');await page.tap('#onlineRide');
          assert.deepEqual(await page.evaluate(()=>window.taps.splice(0)),['start','onlineRide']);
        }
      }
    }
    console.log(platform,samples,'cases, failed layouts',problems);
    if(problems.length)process.exitCode=1;
  }finally{await browser.close()}
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  await check(webkit,'iPhone 14 Pro',{});
  await check(chromium,'Pixel 7',{channel:'chrome'});
})().catch(error=>{console.error(error);process.exitCode=1});
