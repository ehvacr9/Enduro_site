const PI=Math.PI,TAU=2*PI,{sin,cos,atan2,abs,sqrt,exp,hypot,min,max,floor,round,pow}=Math,
 clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,k)=>a+(b-a)*k,smooth=(a,b,x)=>{let f=clamp((x-a)/(b-a));return f*f*(3-2*f)},
 approach=(v,t,k,h)=>mix(v,t,1-exp(-k*h)),delta=a=>atan2(sin(a),cos(a));
