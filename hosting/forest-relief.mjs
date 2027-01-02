import {readFileSync} from 'node:fs';
import {crc32,deflateSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

// MOI 2026 DTM (world/README.md), TWD97/TM2 121. Use the same 20 m grid as src/data/terrain.js.
// The garage and riding physics do not need to load the regional elevation grid.
export function forestRelief(){
 const data=readFileSync('world/linkou/overview.js','utf8').split("'")[1];
 const grid=gunzipSync(Buffer.from(data,'base64'));
 const {width,height,step}=JSON.parse(readFileSync('world/linkou/terrain.json'));
 const stride=width/step+1;
 assert.equal(grid.length,4*stride*(height/step+1));
 // The upper left sample of the original forest cutout is column 787, row 813.
 const base=813*stride+787;
 assert.equal(grid.readInt32LE(base*4),24809);
 const metres=new Float32Array(grid.length/4);
 for(let i=0;i<metres.length;i++)metres[i]=Math.max(0,grid.readInt32LE(i*4)/100);
 const n=2048,pitch=10;
 const zmap=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5-n/2)*pitch,z=(j+.5-n/2)*pitch;
  // Same local projection as terrainDatum, without clipping to the riding rectangle.
  const u=(719.40486244+.9999478682*x+.0026676268*z)/step;
  const v=(175.79533850-.0027048011*x+.9998977030*z)/step;
  const a=Math.floor(u),b=Math.floor(v),dx=u-a,dz=v-b,k=base+a+b*stride;
  zmap[j*n+i]=(1-dz)*((1-dx)*metres[k]+dx*metres[k+1])+dz*((1-dx)*metres[k+stride]+dx*metres[k+stride+1])
 }
 // Indexed terrain colours keep the map lightweight. The light comes from the northwest.
 const palette=Buffer.alloc(768),pixels=Buffer.alloc((n+1)*n);
 for(let i=0;i<256;i++){
  palette[3*i]=9+.35*i;palette[3*i+1]=29+.58*i;palette[3*i+2]=33+.4*i
 }
 const limit=t=>Math.max(0,Math.min(1,t));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,h=zmap[k];
  const dx=(zmap[i<n-1?k+1:k]-zmap[i?k-1:k])/(2*pitch);
  const dz=(zmap[j<n-1?k+n:k]-zmap[j?k-n:k])/(2*pitch);
  const light=(.65+.56*dx+.51*dz)/Math.sqrt(1+dx*dx+dz*dz);
  const contour=limit(1-Math.abs(h-20*Math.round(h/20))/1.5)*limit(8*(Math.abs(dx)+Math.abs(dz)));
  const value=46+47*limit((h-100)/165)+103*(light-.65)+12*contour;
  pixels[j*(n+1)+i+1]=Math.round(255*limit(value/255))
 }
 const header=Buffer.alloc(13);
 header.writeUInt32BE(n);header.writeUInt32BE(n,4);header[8]=8;header[9]=3;
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('PLTE',palette),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
}
function chunk(type,bytes){
 const out=Buffer.alloc(12+bytes.length);
 out.writeUInt32BE(bytes.length);out.write(type,4);bytes.copy(out,8);
 out.writeUInt32BE(crc32(out.subarray(4,-4)),out.length-4);
 return out
}
