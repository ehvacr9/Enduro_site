// Bake the garage's idle between two matching quiet points. Use the same
// motor rate as a phone, then low-pass before storing mono at half that rate.
const rate=48000;
function biquad(f,kind){
 const w=2*Math.PI*f/rate,c=Math.cos(w),a=Math.sin(w)/2;
 // BiquadFilter defaults to Q=1 dB on high/low pass filters.
 const q=a/10**.05,g=10**(1.15/40),p=a/.91;
 const [b0,b1,b2,a0,a1,a2]=kind==='peak'
  ?[1+p*g,-2*c,1-p*g,1+p/g,-2*c,1-p/g]
  :kind==='high'?[(1+c)/2,-1-c,(1+c)/2,1+q,-2*c,1-q]
  :[(1-c)/2,1-c,(1-c)/2,1+q,-2*c,1-q];
 let x1=0,x2=0,y1=0,y2=0;
 return x=>{
  const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;
  x2=x1;x1=x;y2=y1;y1=y;
  return y
 }
}

export function idleClip({PressureMotor,initial}){
 const motor=new PressureMotor(rate),period=120/initial.idle,cycles=24;
 motor.setup({s:initial,rpm:initial.idle,throttle:0,load:0,coast:0});
 const left=new Float32Array(128),right=new Float32Array(128);
 const samples=new Float32Array(Math.ceil(rate*period*(cycles+5)));
 const high=biquad(29,'high'),pipe=biquad(208,'peak'),body=biquad(7200,'low');
 // Warm up the exhaust and keep ~2 s contiguous, avoiding a media seek
 // even if a slow first resume takes longer than the old 1.05 s clip.
 const lead=.018;
 let start,end,n=0;
 while(end===undefined){
  if(n+left.length>samples.length)throw Error('Missing idle pulses');
  motor.render(left,right);
  for(let i=0;i<left.length;i++){
   const x=high((left[i]+right[i])*.5);
   samples[n++]=body(pipe(.89*Math.tanh(1.49*(x+.064*x*x))))*.53
  }
  const boundary=Math.round(motor.lastFire-rate*lead);
  if(motor.fires===3)start=boundary;
  if(motor.fires===3+cycles)end=boundary
 }
 const frames=Math.floor((end-start)/2);
 const wav=Buffer.alloc(44+frames*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate/2,24);wav.writeUInt32LE(rate,28);
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
 wav.write('data',36);wav.writeUInt32LE(frames*2,40);
 // Put the fades in the PCM so they also work with fixed-volume media.
 for(let i=0;i<frames;i++){
  const fade=Math.min(1,i/120,(frames-i-1)/(lead*rate/2));
  const x=samples[start+2*i]*fade;
  wav.writeInt16LE(Math.round(32767*Math.max(-1,Math.min(1,x))),44+2*i)
 }
 return {base64:wav.toString('base64'),lead}
}
