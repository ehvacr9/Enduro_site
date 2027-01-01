// Use a separate page lifecycle on the same URL so only one WebGL world is alive.
import {strict as assert} from 'node:assert';
import {posix} from 'node:path';

const dir='prototypes/shuiniukeng/';
const matchOnce=(text,needle,replace)=>{
  assert.ok(text.includes(needle)&&text.indexOf(needle)===text.lastIndexOf(needle),'Expected one '+needle);
  return text.replace(needle,()=>replace);
};

export function coastalMap(read){
  const html=read(dir+'index.html');
  const markup=html.split('<body data-view="map">')[1].split('<script')[0];
  const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>posix.normalize(dir+m[1]));
  assert.equal(scripts.shift(),'vendor/three.min.js');
  const code=scripts.map(file=>read(file)).join('\n;\n');
  const ground=matchOnce(markup,'<b><i></i>光華坑林道</b><span>地圖試作</span>',
    '<a id="toGarage" href="./index.html" aria-label="回到光華坑林道車庫">‹　回車庫</a><span>林口水牛坑</span>');
  const mapStyle=read(dir+'style.css')+`
#toGarage {display:flex;align-items:center;justify-content:center;padding:0 12px;height:44px;background:#102323ee;border:1px solid #fff5;border-radius:10px;color:white;text-decoration:none;pointer-events:auto;font-size:14px}
#toGarage:hover,#toGarage:focus-visible {color:#ffc288}
@media(max-width:375px){header span{display:none}}`;

  function bundle(game){
    return `'use strict';
if (onCoastalMap) {
  (function launchShuiniukeng(){
    document.title='林口水牛坑｜光華坑林道';
    document.querySelector('link[rel=stylesheet]').remove();
    const css=document.createElement('style');
    css.textContent=${JSON.stringify(mapStyle)};
    document.head.append(css);
    document.body.dataset.view='map';
    document.body.innerHTML=${JSON.stringify(ground)};
    document.documentElement.removeAttribute('data-map-loading');
    ${code}
  })();
} else {
${game}
}
`;
  }

  function page(source){
    // Keep both the phone orientation prompt and the audio warm-up out of the map.
    let out=matchOnce(source,'<script>\n// Apply the full background',`<script>
const onCoastalMap=new URLSearchParams(location.search).get('map')==='shuiniukeng';
if(onCoastalMap)document.documentElement.setAttribute('data-map-loading','');
// Apply the full background`);
    out=matchOnce(out,'const phoneLaunch=(()=>','const phoneLaunch=!onCoastalMap&&(()=>');
    out=matchOnce(out,'const takePreparedAudio=(()=>','const takePreparedAudio=!onCoastalMap&&(()=>');
    const button=out.match(/<button class="cta" id="lockRoute">.*?<\/button>/)[0];
    return matchOnce(out,button,`<div id="routeActions">
   <a id="coastalTrial" href="./index.html?map=shuiniukeng">水牛坑 <span aria-hidden="true">›</span></a>
   ${button}
  </div>`);
  }

  return {bundle,page,styles:read(dir+'entry.css')};
}
