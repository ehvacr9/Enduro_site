import {readFileSync} from 'node:fs';

// Only the two player guides belong to the public game. Keep links to independent sources,
// but never link to the working tree or publish contributor/maintenance files.
const shared={'guide.md':'guide.html','horns.md':'horn-guide.html'};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function inline(s){
 return escape(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,label,target)=>{
  const rel=target.replace('https://guanghua-enduro.fairaura1.chatgpt.site/','');
  const url=shared[rel]||(['','horns.html'].includes(rel)?rel||'index.html':/^(?:https?:\/\/|#[\p{L}\p{N}-]+$)/u.test(rel)?rel:null);
  return url?'<a href="'+url+'" rel="noreferrer">'+label+'</a>':label
 }).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
}
function block(s,manual){
 const rows=s.split('\n'),head=s.match(/^(#{1,4}) (.+)$/);
 if(head){
  // Match GitHub fragments for the manual's plain-text section titles.
  const id=manual&&head[1]==='##'&&/^[\p{L}\p{N} ]+$/u.test(head[2])?' id="'+head[2].toLowerCase().replaceAll(' ','-')+'"':'';
  return '<h'+head[1].length+id+'>'+inline(head[2])+'</h'+head[1].length+'>'
 }
 if(s.startsWith('|')){
  const cells=(row,tag)=>'<tr>'+row.replace(/^\||\|\s*$/g,'').split('|').map(c=>'<'+tag+'>'+inline(c.trim())+'</'+tag+'>').join('')+'</tr>';
  return '<div class="scroll"><table><thead>'+cells(rows[0],'th')+'</thead><tbody>'+rows.slice(2).map(r=>cells(r,'td')).join('')+'</tbody></table></div>'
 }
 const list=/^\d+\. /.test(s)?'ol':s.startsWith('- ')?'ul':null;
 if(list)return '<'+list+'>'+rows.map(r=>'<li>'+inline(r.replace(/^(?:\d+\.|-) /,''))+'</li>').join('')+'</'+list+'>';
 return '<p>'+inline(s)+'</p>'
}
export function publishGuides(writePage,version){
 for(const [source,file] of Object.entries(shared)){
  const sections=readFileSync('docs/'+source,'utf8').replaceAll('\r\n','\n').trim().split(/\r?\n\s*\r?\n/).filter(s=>!s.startsWith('[開啟遊戲]'));
  const manual=source==='guide.md';
  if(manual&&version)sections[0]=sections[0].replace('台灣越野錄｜','台灣越野錄 '+version+'｜');
  const title=escape(sections[0].slice(2));
  writePage(file,`<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${title}</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 clamp(18px,5vw,60px) 80px;max-width:1060px;background:#101518;color:#dbe3e7;font:17px/1.85 system-ui,sans-serif;overflow-wrap:anywhere}
nav{display:flex;gap:1.3em;flex-wrap:wrap;border-bottom:1px solid #455058;padding:20px 0;font-weight:700}
h1,h2,h3,h4,strong{color:#fff;line-height:1.4}h1{font-size:clamp(26px,4.5vw,40px)}h2{margin-top:2em;border-left:4px solid #ff8739;padding-left:.6em}a{color:#ffab69;text-underline-offset:4px}a:hover{color:#fff}
.scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:550px;font-size:16px}td,th{padding:.75em;text-align:left;vertical-align:top;border-bottom:1px solid #35414b}th{background:#202b31}li{margin:.5em 0}${manual?`
h1{text-wrap:balance}h2{scroll-margin-top:12px}main a[href^="#"]{display:inline-block;white-space:nowrap;padding-block:.25em}
@media(max-width:620px){nav{gap:.6em;justify-content:space-between;font-size:clamp(15px,4vw,17px)}table{min-width:0}td,th{padding:.55em}code{white-space:nowrap}}`:''}
</style>
<nav><a href="index.html">回到遊戲</a><a href="guide.html">操作指南</a><a href="horns.html">喇叭試聽</a><a href="horn-guide.html">喇叭考證</a></nav>
<main>${sections.map(s=>block(s,manual)).join('\n')}</main></html>\n`)
 }
}
