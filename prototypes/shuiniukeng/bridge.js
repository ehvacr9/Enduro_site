// 與正式遊戲分離的最小模型環境。只引用原專案的共用零件、輕量騎士和姿勢動畫。
const T=THREE,world=new T.Scene(),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c);
// geometry.js 用 chrome 作材質表鍵值。僅宣告，不覆寫 Chromium 的同名全域物件。
var chrome;
const steel=0x858e94,gold=0xe7a12d;
function enduroHelmet(parent,shell,paint){parent.add(trailHelmet(paint))}
const materials=new Map(),boxGeo=new T.BoxGeometry(),blobGeo=new T.DodecahedronGeometry(1),geos=new Map();
function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;return el;
}
const field=buildShuiniukeng(),wx={groove:0},getHeight=field.height;
function footprint(x,z){return {y:getHeight(x,z)}}
