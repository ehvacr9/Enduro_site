// 在本機 file:// 入口驗證地圖，不啟動遊戲伺服器或連線服務。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'),local=path.join(root,'node_modules/.pw-browsers');
if(fs.existsSync(local))process.env.PLAYWRIGHT_BROWSERS_PATH??=local;
const {webkit,chromium,devices}=require(require.resolve('playwright',{paths:[path.join(root,'qa/iphone')]}));
const built=process.argv.includes('--built');
const output=path.join(root,'test-results/shuiniukeng',built?'bundle':'');
fs.mkdirSync(output,{recursive:true});

async function test(phone){
  const browser=await (phone?webkit:chromium).launch(phone?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(phone?{...devices['iPhone 12'],deviceScaleFactor:1,viewport:{width:844,height:390}}:
      {viewport:{width:1440,height:810}});
    const errors=[];
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,280))}});
    await page.addInitScript(()=>{
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,opts){
        if(this.id==='scene'&&type.startsWith('webgl'))opts={...opts,preserveDrawingBuffer:true};
        return context.call(this,type,opts);
      };
      addEventListener('webglcontextlost',()=>console.error('WebGL context lost'),true);
    });
    if(built){
      // 本機建置驗證。只供應 dist 靜態檔，拒絕實際連線。
      const origin='https://local.test';
      await page.route(/^https?:/,route=>{
        const url=new URL(route.request().url()),file=url.pathname.slice(1)||'index.html';
        if(url.origin!==origin||!/^(index\.html|styles\.css|game\.js|three\.min\.js)$/.test(file)){
          errors.push('unexpected request '+url.pathname);return route.abort();
        }
        return route.fulfill({path:path.join(root,'dist',file)});
      });
      await page.goto(origin+'/?map=shuiniukeng',{timeout:100000});
      assert.equal(await page.getAttribute('#toGarage','href'),'./index.html');
    }else await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href,{timeout:100000});
    assert.equal(errors.length,0);
    await page.waitForSelector('#status',{state:'hidden'});
    const click=q=>phone?page.tap(q):page.click(q);
    async function shot(name){
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      const issues=await page.evaluate(()=>{
        const live=[...document.querySelectorAll('button, header, #intro, #mini, #hud, .tips, #note, #pastureLine, .keys')]
          .map(el=>[el,el.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height);
        const issues=[];
        if(document.body.dataset.view==='map'&&live.filter(([b])=>b.className==='pin').length!==7)issues.push('missing start points');
        for(let i=0;i<live.length;i++){
          const [a,r]=live[i],id=a.id||a.textContent||a.className;
          if(a.matches('button')&&!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push('blocked '+id);
          if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push('clipped '+id);
          for(const [b,v] of live.slice(i+1))if(Math.min(r.right,v.right)-Math.max(r.left,v.left)>1&&
            Math.min(r.bottom,v.bottom)-Math.max(r.top,v.top)>1)issues.push(id+' overlaps '+(b.id||b.textContent));
        }
        // Windows WebKit 擷取時有時略過加速圖層。依照既有 iPhone 檢查流程複製當幀。
        const el=document.getElementById('scene'),m=document.createElement('canvas');
        m.id='snap';m.width=el.width;m.height=el.height;
        m.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
        const g=m.getContext('2d');g.drawImage(el,0,0);el.after(m);
        const t=document.createElement('canvas');t.width=32;t.height=16;
        const c=t.getContext('2d');c.drawImage(m,0,0,32,16);
        if(new Set(c.getImageData(0,0,32,16).data).size<25)issues.push('empty canvas');
        return issues;
      });
      console.log(name,issues);
      await page.screenshot({path:path.join(output,name+'.png'),scale:'css'});
      await page.evaluate(()=>document.getElementById('snap').remove());
      errors.push(...issues);
    }
    async function size(w,h,edge,top,bottom){
      await page.setViewportSize({width:w,height:h});
      await page.evaluate(([edge,top,bottom])=>{
        const root=document.documentElement.style;
        root.setProperty('--x','max(2.7vw,'+edge+'px)');
        root.setProperty('--top','max(10px,'+top+'px)');
        root.setProperty('--base','max(11px,'+bottom+'px)');
      },[edge,top,bottom]);
    }
    if(phone)await size(844,390,47,0,21);
    const label=phone?'iphone-L':'desktop';
    await shot(label+'-map');
    const bubble=text=>page.waitForFunction(expected=>{
      const el=document.getElementById('pastureLine');
      return !el.hidden&&el.textContent.includes(expected)&&Number(el.style.opacity)>.95;
    },text,{timeout:25000});
    for(const [n,view,location] of [[1,'west','西口集結地'],[5,'pond','池畔彎道'],[6,'coast','海風草徑']]){
      await click('#pins button:nth-child('+n+')');
      await click('#ride');
      assert.equal(await page.innerText('#zone'),location);
      if(n===1)await bubble('一牛力');
      else assert.equal(await page.isVisible('#pastureLine'),false);
      await shot(label+'-'+view);
      if(n===1&&phone){
        await size(390,844,0,47,34);await shot('iphone-P-west');
        await size(844,390,47,0,21);
      }
      if(n===6){
        await bubble('哞');
        await shot(label+'-calf');
        if(phone){
          await size(390,844,0,47,34);await shot('iphone-P-calf');
          await size(844,390,47,0,21);
        }
        // 用方向鍵切入草徑外側，等低速時觸發保護，再確認可以倒退出去。
        await page.keyboard.down('ArrowRight');
        await page.keyboard.down('ArrowUp');
        await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=10);
        await page.keyboard.up('ArrowRight');
        await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=20);
        assert.equal(await page.isVisible('#pastureLine'),false);
        await shot(label+'-grazing');
        await page.waitForFunction(()=>document.querySelector('#note').textContent.includes('距離')&&
          document.querySelector('#speed').textContent==='0');
        await shot(label+'-yield');
        await page.keyboard.up('ArrowUp');
        await page.keyboard.down('ArrowDown');
        await page.waitForFunction(()=>document.querySelector('#speed').textContent.startsWith('−'));
        await page.keyboard.up('ArrowDown');
        await click('#rescue');
        assert.equal(await page.innerText('#note'),'');
      }
      await click('#back');
    }
    await click('#pins button:nth-child(7)');
    assert.match(await page.innerText('#sector'),/山腰草徑/);
    await click('#ride');
    assert.equal(await page.innerText('#zone'),'山腰草徑');
    await click('#rescue');
    await shot(label+'-spur');
    await click('#back');
    await click('#next');
    await click('#more');await click('#less');await click('#reset');
    await click('#next');
    assert.match(await page.innerText('#sector'),/黃土峽谷/);
    await click('#ride');
    assert.equal(await page.innerText('#zone'),'黃土峽谷');
    await shot(label+'-valley');
    if(phone){
      const btn=page.locator('[data-key=gas]');
      const b=await btn.boundingBox();
      await page.mouse.move(b.x+20,b.y+20);await page.mouse.down();
      try{await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>0)}
      finally{await page.mouse.up()}
      await click('#rescue');
      await size(390,844,0,47,34);await shot('iphone-P-ride');
      await click('#back');await shot('iphone-P-map');
      await size(375,548,0,0,0);await shot('se-P-map');
      await size(932,380,59,0,21);await shot('max-L-map');
      await size(667,295,0,0,0);await shot('se-map');
      await click('#tour');await shot('se-ride');
      await click('#back');await size(844,304,47,0,21);await shot('iphone-L-short');
    }else{
      await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowLeft');
      await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>2);
      await page.keyboard.up('ArrowUp');await page.keyboard.up('ArrowLeft');
      await page.keyboard.press('r');await page.keyboard.press('m');
      await page.mouse.move(620,360);await page.mouse.down();await page.mouse.move(700,330);await page.mouse.up();
      await click('#reset');
    }
    await click('#next');await click('#ride');
    await shot(label+'-ramps');await click('#back');
    await click('#next');await click('#tour');
    await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>11);
    await shot(label+'-ridge');
    await click('#auto');assert.equal(await page.locator('#auto').getAttribute('aria-pressed'),'false');
    await click('#back');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{
  if(!process.argv.includes('--desktop'))await test(true);
  if(!process.argv.includes('--phone'))await test(false);
})().catch(e=>{console.error(e);process.exitCode=1});
