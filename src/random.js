// 地形工作執行緒與遊戲共用同一亂數序列。
let seed=153;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
function regionSeed(id){
 seed=(695+Math.imul(id,2654435761))>>>0
}
