// 手機仍是直式時，原生鍵盤不會隨遊戲畫面轉向。名稱和車牌號使用遊戲內橫向鍵盤。
function editNickname(input){
 if(!turnedScreen){input.focus();return}
 if($('namePad')||input.disabled)return;
 input.blur();
 const plate=input.id==='profilePlate',limit=plate?8:14,prompt=plate?'輸入車牌號':'輸入名稱';
 const pad=document.createElement('dialog');
 pad.id='namePad';pad.setAttribute('aria-label',prompt);
 pad.innerHTML=`<div class="nameLine">
  <button data-act="cancel">取消</button>
  <div><output id="nameDraft" aria-live="polite"></output><small id="nameCount"></small></div>
  <button data-act="clear">清除</button>
  <button data-act="done">完成</button>
 </div>
 <div id="nameChoices"></div><div id="nameLetters"></div>
 <div class="nameLine">
  <button data-act="mode"></button><button data-act="shift">大寫</button>
  <button data-act="system">系統鍵盤</button><button data-act="space">空格</button>
  <button data-act="erase" aria-label="退格">⌫</button>
 </div>`;
 document.body.append(pad);
 const action=id=>pad.querySelector('[data-act="'+id+'"]');
 const choices=$('nameChoices'),letters=$('nameLetters');
 let draft=plate?input.value.normalize('NFKC').toUpperCase():input.value,zh=!plate,upper=plate,reading='',page=0;
 const pageSize=8;
 function key(row,text,act){
  const btn=document.createElement('button');
  btn.textContent=text;btn.dataset.act=act;
  row.append(btn);
  return btn
 }
 function layout(){
  action('mode').textContent=zh?'ABC':'注音';
  action('shift').hidden=zh||plate;
  action('mode').hidden=action('space').hidden=plate;
  action('shift').textContent=upper?'小寫':'大寫';
  letters.replaceChildren();
  const rows=zh?['ㄅㄉˇˋㄓˊ˙ㄚㄞㄢㄦ','ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ','ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ','ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ']:
   ['1234567890','qwertyuiop','asdfghjkl',plate?'zxcvbnm-':'zxcvbnm-_.'];
  for(const row of rows){
   const line=document.createElement('div');
   for(const ch of upper&&!zh?row.toUpperCase():row)key(line,ch,zh?'spell':'type');
   letters.append(line)
  }
 }
 function update(){
  const n=[...draft].length;
  $('nameDraft').textContent=draft||prompt;
  $('nameCount').textContent=n+' / '+limit;
  action('done').disabled=plate?!roadPlate.valid(draft):!!reading||!standings.nickname(draft);
  action('erase').disabled=!reading&&!draft;
  choices.replaceChildren();
  if(!reading){
   choices.textContent=plate?'英文字母和數字，中間可加一個短橫線。清空可恢復預設。':n>=limit?'已達 14 字上限':zh?'輸入注音後點選單字，可加聲調縮小範圍':'可用英文、數字、空格、點、底線與短橫線';
   return
  }
  const options=[...new Set(['','ˊ','ˇ','ˋ','˙'].map(t=>nameReadings[reading+t]||'').join(''))];
  const token=document.createElement('strong');
  token.textContent=reading;choices.append(token);
  if(!options.length){choices.append('請繼續拼音或按退格修正');return}
  key(choices,'‹','prev').disabled=!page;
  for(const c of options.slice(page,page+pageSize))key(choices,c,'type');
  key(choices,'›','next').disabled=page+pageSize>=options.length
 }
 function close(){pad.close();pad.remove()}
 function apply(system){
  input.value=system||plate?draft:standings.nickname(draft);
  close();
  input.dispatchEvent(new Event('input',{bubbles:true}));
  if(system)input.focus()
 }
 pad.oncancel=e=>{e.preventDefault();close()};
 pad.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const act=btn.dataset.act;
  if(act!=='prev'&&act!=='next')page=0;
  switch(act){
   case 'cancel':return close();
   case 'system':return apply(true);
   case 'done':return apply(false);
   case 'clear':reading=draft='';break;
   case 'mode':zh=!zh;reading='';layout();break;
   case 'shift':upper=!upper;layout();break;
   case 'prev':page-=pageSize;break;
   case 'next':page+=pageSize;break;
   case 'erase':
    if(reading)reading=reading.slice(0,-1);
    else draft=[...draft].slice(0,-1).join('');
    break;
   case 'spell':
    if(reading.length<4&&[...draft].length<limit)reading+=btn.textContent;
    break;
   case 'space':
    if(reading){choices.querySelector('[data-act="type"]')?.click();return}
    if(draft&&!draft.endsWith(' ')&&[...draft].length<limit)draft+=' ';
    break;
   case 'type':
    if([...draft].length<limit)draft+=btn.textContent;
    reading='';break
  }
  update()
 };
 layout();update();pad.showModal()
}
// WebKit may suppress the compatibility click after preventing native keyboard focus.
// Open on a completed touch, never while the profile is being scrolled.
let nameTouch;
for(const event of ['pointerdown','pointerup','pointercancel','mousedown','click']){
 document.addEventListener(event,e=>{
  if(event==='pointercancel'||event==='pointerup'){
   if(!nameTouch||nameTouch.id!==e.pointerId)return;
   const {input,x,y}=nameTouch;
   nameTouch=null;
   if(event==='pointerup'&&turnedScreen&&hypot(x-e.clientX,y-e.clientY)<9&&
      input===document.elementFromPoint(e.clientX,e.clientY))editNickname(input);
   return
  }
  if(!turnedScreen)return;
  const input=e.target.closest?.('#entryName,#profileName,#profileAlias,#profilePlate');
  if(!input)return;
  e.preventDefault();
  if(event==='pointerdown'&&e.pointerType==='touch'&&e.isPrimary)
   nameTouch={input,id:e.pointerId,x:e.clientX,y:e.clientY};
  if(event==='click')editNickname(input)
 },true)
}
