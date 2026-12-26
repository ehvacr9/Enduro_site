const fs=require('node:fs');
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function phoneTest(install,test,onLoading,from){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,viewport:{width:844,height:390},userAgent:phone.userAgent+' Line/15.0.0'});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,520))});
  page.setDefaultTimeout(110000);
  const client=await page.context().newCDPSession(page);
  await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,bottom:21,top:0}});
  const entry='thumbnails();choose(0);';
  const code=fs.readFileSync('dist/game.js','utf8').replace(entry,()=>'('+install.toString()+')();'+entry);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  // Hold the renderer download to reproduce a first tap on a slow connection.
  let release;
  if(onLoading){
   const gate=new Promise(resolve=>release=resolve);
   await page.route(/\/three\.min\.js(?:\?.*)?$/,async route=>{await gate;await route.continue()});
   await page.addInitScript(()=>{
    window.outputs=[];
    // Track the signal at the actual destination, including any path bypassing the master.
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(next,...args){
     if(next===this.context.destination){
      const tap=this.context.createAnalyser(),samples=new Float32Array(1024);
      tap.fftSize=samples.length;connect.call(this,tap);
      window.outputPeak=()=>{
       tap.getFloatTimeDomainData(samples);
       return samples.reduce((n,x)=>Math.max(n,Math.abs(x)),0)
      };
      window.loadingPeak=0;
      requestAnimationFrame(function scan(){
       if(document.getElementById('loader').hidden)return;
       loadingPeak=Math.max(loadingPeak,outputPeak());
       requestAnimationFrame(scan)
      })
     }
     return connect.call(this,next,...args)
    };
    window.AudioContext=class extends AudioContext{
     constructor(...args){super(...args);outputs.push(this)}
    }
   })
  }
  if(from)await page.goto(pathToFileURL('dist/'+from).href);
  await page.goto(pathToFileURL('dist/index.html').href,{waitUntil:'commit'});
  if(onLoading)try{
   await page.waitForFunction(()=>window.outputPeak&&outputs.length===1,null,{timeout:8000});
   assert.equal(await page.locator('#soundUnlock').count(),0);
   assert.doesNotMatch(await page.innerText('#loader'),/點一下.*音效/);
   await onLoading(page)
  }finally{release()}
  await page.waitForLoadState('load');
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  await test(page,send);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}

module.exports={phoneTest,assert};
