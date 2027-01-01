const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
await page.addInitScript(()=>{
 const raf=window.requestAnimationFrame.bind(window);
 window.framesMs=[];
 window.requestAnimationFrame=f=>raf(t=>{
 if(f.name==='tick'&&!document.querySelector('#hud').hidden)framesMs.push(t);
 f(t);
 });
 new MutationObserver(()=>{for(const id of ['loader','hud']){
 const el=document.getElementById(id);
 if(el&&el.hidden===(id==='loader')&&!window[id+'At'])window[id+'At']=performance.now()
 }}).observe(document,{attributes:true,attributeFilter:['hidden'],subtree:true});
});
await page.goto(require('url').pathToFileURL(process.argv[2]||'dist/index.html').href);
await page.click('#introSkip');
await page.waitForSelector('#loader',{state:'hidden',timeout:90000});
console.log('garage',await page.evaluate(()=>loaderAt));
await page.click('#routeSelect');await page.click('#twForest');await page.click('[data-route="0"]');await page.click('#lockRoute');
await page.evaluate(()=>{window.clickAt=performance.now();document.querySelector('#start').click()});
await page.waitForSelector('#hud',{timeout:120000});
console.log('ride',await page.evaluate(()=>hudAt-clickAt));
await page.keyboard.press('e');await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
await page.keyboard.down('Space');await page.keyboard.press('ShiftLeft');await page.keyboard.up('Space');await page.keyboard.down('ArrowUp');
await page.waitForFunction(()=>framesMs.length>=121,null,{timeout:150000});
console.log(await page.evaluate(()=>({first:framesMs[1]-framesMs[0],width:document.querySelector('#scene').width,ms:framesMs.slice(21,121).map((t,i)=>Math.round(t-framesMs[i+20])).sort((a,b)=>a-b).filter((v,i)=>[49,94,99].includes(i)),fps:100000/(framesMs[120]-framesMs[20])})));
await page.keyboard.up('ArrowUp');
await page.keyboard.press('m');
await page.waitForSelector('#atlas');
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await page.click('#pauseHome');await page.click('#confirmOK');
await page.waitForSelector('#menu');
await page.evaluate(()=>{
 const cards=[...document.querySelectorAll('#list button')];
 if(cards.length!==19||cards.some(card=>!card.querySelector('img').naturalWidth))throw Error('Missing thumbnails');
 for(const card of cards)card.click();
 cards[0].click();
});
require('node:assert/strict').deepEqual(errors,[]);
console.log('Map, garage and vehicle checks passed');
}finally{await browser.close()}
})();
