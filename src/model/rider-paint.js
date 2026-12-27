// 同一件裝備的不同關節共用染色區，車身、車友和未上色的防護零件仍用原材質。
const kitParts=[
 ['越野帽','帽體','帽簷'],['護目鏡','鏡片','鏡帶'],['越野衣','衣身','肩布'],
 ['越野褲','褲身','側片'],['越野車靴','靴身','護脛'],['越野手套','手背','指節'],
 ['越野護甲','胸背板','肩帶'],['護膝','膝蓋','束帶'],['護肘','肘杯','前臂帶']
];
function originalKit(i){
 const suit=i===9?0x166043:bikes[i].paint[0];
 return [white,suit,0xff9223,0x303842,suit,i===5?0x2855af:white,dark,suit,0x2e353e,0xe6e8db,bikes[i].paint[0],white,0x222529,0x454b50,0x222529,0x454b50,0x222529,0x454b50]
}
// 三色款的細條隨同一組主副色變更，共用原有網格與存檔的 18 色區。
function dyeColor(colors,{zone,shade,detail}){
 let rgb=colors[zone];
 if(detail){
  const i=zone>>1;
  const paint=kitFinishes[i][detail].find(p=>p.main===colors[2*i]&&p.accent===colors[2*i+1]);
  rgb=paint?.detail??rgb
 }
 const color=C(rgb);
 if(shade<0)color.multiplyScalar(1+shade);
 if(shade>0)color.lerp(C(0xfff9ea),shade);
 return color
}
function riderDyes(i){
 const initial=originalKit(i);
 function dye(zone,shade=0){
  // 不可直接改 mat() 的共用色，否則同色的車殼與其他騎士會一起變色。
  const paint=mat(white).clone();
  paint.userData.dye={zone,shade};
  paint.color.copy(dyeColor(initial,paint.userData.dye));
  return paint
 }
 return {
  jersey:dye(4),pad:dye(5),pants:dye(6),knee:dye(7),
  boot:dye(8),guard:dye(9),glove:dye(10),knuckle:dye(11),
  shell:dye(12),strap:dye(13),cup:dye(14),band:dye(15),elbow:dye(16),cuff:dye(17)
 }
}
// 在原有合批過程記錄可染色的頂點範圍。第二次合批（騎乘手腳）沿用第一次的區段。
function mapDyes(target,source,offset){
 const dye=source.material.userData.dye,regions=source.geometry.userData.dyes;
 if(!dye&&!regions)return;
 if(source.geometry.userData.printAreas){
  const areas=target.userData.printAreas??=[];
  for(const [part,id,start,end] of source.geometry.userData.printAreas)areas.push([part,id,start+offset,end+offset])
 }
 const list=target.userData.dyes??=[];
 if(dye)list.push([dye,offset,offset+source.geometry.attributes.position.count]);
 if(regions)for(const [tag,start,end] of regions)list.push([tag,start+offset,end+offset])
}
function paintPrint(attr,start,end,paint,zone){
 const data=attr.array,style=paint?.print||0;
 if(!style&&data[4*start]<8)return;
 // 鏡帶不能借用鏡片的色碼，方格旗與美國色分別用黑、白紅。
 const ink=zone===3?(style===4?0x16191a:paint?.detail??white):paint?.accent;
 const edge=paint?.detail??(style===8?0xe02c37:ink);
 const pack=shift=>((ink>>shift)&240)|((edge>>(shift+4))&15);
 const x=pack(16),y=pack(8),z=pack(0);
 for(let i=4*start;i<4*end;i+=4){
  data[i]=(data[i]&7)+style*8;
  data[i+1]=x;data[i+2]=y;data[i+3]=z
 }
 attr.needsUpdate=true
}
function paintDyeGeometry(geometry,colors,previous){
 const regions=geometry.userData.dyes;
 if(!regions)return;
 kitMarks.finish(geometry,colors,previous);
 const attr=geometry.attributes.color,tag=geometry.attributes.kitMaterial;
 let lastModel,lastZone,paint;
 for(const [dye,start,end] of regions){
  if(previous?.[dye.zone]===colors[dye.zone]&&(!(dye.detail||dye.model)||previous[dye.zone^1]===colors[dye.zone^1]))continue;
  if(tag&&dye.model){
   const part=dye.zone>>1;
   if(lastModel!==dye.model||lastZone!==part){
    paint=kitFinishes[part][dye.model].find(p=>p.main===colors[2*part]&&p.accent===colors[2*part+1]);
    lastZone=part;lastModel=dye.model
   }
   paintPrint(tag,start,end,paint,dye.zone)
  }
  const c=dyeColor(colors,dye);
  for(let i=start;i<end;i++)attr.setXYZ(i,c.r,c.g,c.b);
  attr.needsUpdate=true
 }
}
function paintRider(m,colors){
 const r=m.rider;
 if(r.colors===colors)return;
 function paint(o){
  if(!o.isMesh)return;
  const tag=o.material.userData.dye;
  if(tag)o.material.color.copy(dyeColor(colors,tag));
  if(o.kitSource)dressMesh(o,colors);
  else paintDyeGeometry(o.geometry,colors,r.colors)
 }
 r.torso.traverse(paint);r.limbs.traverse(paint);
 r.colors=colors
}
