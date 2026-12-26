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
    window.AudioContext=class extends AudioContext{
     constructor(...args){super(...args);outputs.push(this)}
    }
   })
  }
  if(from)await page.goto(pathToFileURL('dist/'+from).href);
  await page.goto(pathToFileURL('dist/index.html').href,{waitUntil:'commit'});
  if(onLoading)try{await onLoading(page)}finally{release()}
  await page.waitForLoadState('load');
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  await test(page,send);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}

module.exports={phoneTest,assert};
