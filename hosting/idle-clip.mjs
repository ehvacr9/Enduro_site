// Render a short, non-looping attack for the default garage bike. Using the
// game's model keeps it in sync with changes to the CRF idle and exhaust.
export function idleClip({PressureMotor,initial}){
 // Cover the observed 0.4–0.9 second cold clock delay before fading.
 const rate=24000,frames=Math.round(rate*1.05);
 const motor=new PressureMotor(rate);
 motor.setup({s:initial,rpm:initial.idle,throttle:0,load:0,coast:0});
 const samples=new Float32Array(frames);
 motor.render(samples,new Float32Array(frames));
 const wav=Buffer.alloc(44+frames*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
 wav.write('data',36);wav.writeUInt32LE(frames*2,40);
 // Approximate the live output's 29 Hz high-pass, soft clipping and master.
 // Bake the release into PCM because some phones ignore media element volume.
 const k=1-Math.exp(-2*Math.PI*29/rate);
 let dc=0;
 for(let i=0;i<frames;i++){
  dc+=k*(samples[i]-dc);
  const x=samples[i]-dc;
  const fade=Math.min(1,(frames-i-1)/(.14*rate));
  const y=.53*.89*Math.tanh(1.49*(x+.064*x*x));
  wav.writeInt16LE(Math.round(32767*y*fade),44+2*i)
 }
 return wav.toString('base64')
}
