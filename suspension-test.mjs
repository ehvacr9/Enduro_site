// Exercise the production contact model with repeatable ground and loads, without WebGL.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync('src/'+name+'.js','utf8');
const sources=['math','data/bikes','data/damping','suspension','powertrain','physics'];
const {bikes,tunes,step,advanceSuspension,contact}=runInNewContext(
 sources.map(read).join('\n')+`
 ;({bikes,tunes:suspensionTuning,step,advanceSuspension,
   contact(bike,state,init){
    b=bike;model={l:b.base/2,frontR:b.front,rearR:b.back};p=state;
    contactRide(step,init)
   }})
 `,{b:null,world:null,shadow:()=>null,woodResponse(){},hit(){},footprint:()=>({y:0,penetration:0})}
);
assert.equal(step,1/120);

function pulse(axis){
 const state={cf:0,cr:0,vf:0,vr:0,kick:0};
 state[axis.v]=1;
 let peak=0,last=0;
 for(let i=1;i<=2/step;i++){
  advanceSuspension(state,axis,0,step);
  peak=Math.max(peak,state[axis.u]);
  if(Math.abs(state[axis.u])>.001)last=i;
 }
 assert.ok(peak>0&&peak<=axis.limit&&last*step<1);
 return {mm:Math.round(peak*1000),ms:Math.round((last+1)*1000*step)}
}
function ride(bike){
 const state={x:0,z:0,heading:0,lift:0,throttle:0,braking:0,vy:0,weight:0,bal:0,kick:0,air:false,cf:0,cr:0,vf:0,vr:0,acc:-6};
 contact(bike,state,true);
 function run(n){
  for(let i=0;i<n;i++){
   contact(bike,state,false);
   assert.ok(Number.isFinite(state.pitch),bike.code);
   for(const a of [bike.frontAxis,bike.rearAxis]){
    assert.ok(state[a.u]>=-a.droop&&state[a.u]<=a.limit,bike.code);
    assert.ok(Number.isFinite(state[a.v]),bike.code)
   }
  }
 }
 run(100);
 assert.ok(state.cf>0&&state.cr<0,bike.code+' braking');
 const dive=state.cf;
 state.acc=4;
 run(100);
 assert.ok(state.cf<0&&state.cr>0,bike.code+' acceleration');
 state.acc=0;state.air=true;state.height=.5;state.vy=-1;
 run(12);
 assert.ok(state.cf<0&&state.cr<0,bike.code+' droop');
 run(29);
 assert.ok(state.cf>0&&state.cr>0&&state.kick>0,bike.code+' landing');
 run(240);
 assert.ok(Math.abs(state.cf)+Math.abs(state.cr)<.0001,bike.code+' settling');
 return dive
}
const report=readFileSync('docs/damping.md','utf8'),dives={};
for(const bike of bikes){
 const {code,frontAxis:f,rearAxis:r}=bike,tune=tunes[code];
 dives[code]=ride(bike);
 const a=pulse(f),b=pulse(r);
 const cells='| '+f.k.toFixed(2)+' / '+r.k.toFixed(2)+' | '+(tune.rear.motionRatio==null?'直接估支撐':
  code==='XG'?'66/172':code==='DT125'?'84/155':tune.rear.motionRatio)+' | '+a.mm+' / '+b.mm+' | '+a.ms+' / '+b.ms+' |';
 assert.ok(report.includes(cells),code+' impulse comparison');
 for(const [,url] of [...tune.refs,...tune.videos])assert.ok(report.includes('('+url+')'),code+' source '+url)
}
assert.ok(dives.GS<dives.CRF*.5);
console.log('Verified braking, acceleration, droop, landing, settling and documented impulse responses for',bikes.length,'bikes');
