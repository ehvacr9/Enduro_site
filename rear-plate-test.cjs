// Verify the actual tail texture, including bikes assembled before the profile is edited.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 window.checkPlates=()=>{
  const numbers=models.map(m=>m.tail.plate?.image.toDataURL()??null);
  return {numbers,number:roadPlate.read(),xr:bikes[8].name}
 }
}
phoneTest(inspect,async page=>{
 const tap=id=>page.tap('#'+id,{timeout:id==='introSkip'?110000:14000}),read=()=>page.evaluate(()=>checkPlates());
 const submit=async value=>{await page.fill('#profilePlate',value);await tap('plateSave')};
 await tap('introSkip');
 const initial=await read();
 assert.equal(initial.xr,'XR400R');
 assert.equal(initial.numbers.length,19);
 assert.deepEqual(initial.numbers.flatMap((p,i)=>p?[]:[i]),[1,8,11]);
 assert.equal(new Set(initial.numbers.filter(Boolean)).size,16);
 await tap('profileOpen');
 const alias=await page.inputValue('#profileAlias');
 await submit('AB--12');
 assert.equal(await page.getAttribute('#profilePlate','aria-invalid'),'true');
 assert.deepEqual(await read(),initial);
 await submit('abc-1234');
 const custom=await read();
 assert.equal(custom.number,'ABC-1234');
 assert.equal(new Set(custom.numbers.filter(Boolean)).size,1);
 custom.numbers.forEach((p,i)=>initial.numbers[i]?assert.notEqual(p,initial.numbers[i]):assert.equal(p,null));
 assert.equal(await page.inputValue('#profileAlias'),alias);
 await page.reload();await tap('introSkip');
 assert.deepEqual(await read(),custom);
 await page.setViewportSize({width:390,height:844});
 await tap('list button:nth-child(9)');assert.equal(await page.innerText('#model'),'XR400R');
 await tap('profileOpen');assert.match(await page.innerText('#plateHint'),/沒有牌架/);
 await tap('profilePlate');
 const key=label=>page.locator('#namePad').getByRole('button',{name:label,exact:true}).tap({timeout:5000});
 for(const label of ['清除','X','R','-','4','0','0','完成'])await key(label);
 await tap('plateSave');assert.equal((await read()).number,'XR-400');
 await tap('profilePlate');await key('清除');await key('完成');await tap('plateSave');
 assert.deepEqual(await read(),initial);
 console.log('16 road plates, 3 unplated models, XR400R, validation, reload, rotated keyboard and reset passed')
}).catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1})
