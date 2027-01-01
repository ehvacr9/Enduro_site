// Rebuild only. The game and node build.mjs never need network access.
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const cache=fileURLToPath(new URL('../../test-results/kids/source/',import.meta.url));
const list=JSON.parse(readFileSync(new URL('./sources.json',import.meta.url),'utf8'));
const digest=data=>createHash('sha256').update(data).digest('hex');
for(const [file,url,checksum] of list){
 if(!/^[a-z0-9_]+\/[a-z0-9_]+\.(bin|jpg|png|gltf)$/.test(file)||!url.startsWith('https://dl.polyhaven.org/file/ph-assets/'))throw Error(file);
 const target=join(cache,file);
 if(existsSync(target)&&digest(readFileSync(target))===checksum)continue;
 mkdirSync(join(cache,file.split('/')[0]),{recursive:true});
 const data=execFileSync('curl',['-fsSL','--retry','3','-A','GuanghuaEnduro-LocalArtStudy/1.0',url],{maxBuffer:8*1024*1024});
 if(digest(data)!==checksum)throw Error('Recheck Poly Haven revision for '+file);
 writeFileSync(target,data)
}
console.log('Verified',list.length,'source files')
