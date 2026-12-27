// 同一件裝備的不同關節共用染色區，車身、車友和未上色的防護零件仍用原材質。
const kitParts=[
 ['安全帽','帽體','帽簷'],['風鏡','鏡片','鏡帶'],['車衣','衣身','護肩'],
 ['車褲','褲身','膝部'],['車靴','靴身','護脛'],['手套','手背','指節']
];
function originalKit(i){
 const suit=i===9?0x166043:bikes[i].paint[0];
 return [white,suit,0xff9223,0x303842,suit,i===5?0x2855af:white,dark,suit,0x2e353e,0xe6e8db,bikes[i].paint[0],white]
}
// 三色款的細條隨同一組主副色變更，共用原有網格與存檔的 12 色區。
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
  boot:dye(8),guard:dye(9),glove:dye(10),knuckle:dye(11)
 }
}
// 在原有合批過程記錄可染色的頂點範圍。第二次合批（騎乘手腳）沿用第一次的區段。
function mapDyes(target,source,offset){
 const dye=source.material.userData.dye,regions=source.geometry.userData.dyes;
 if(!dye&&!regions)return;
 const list=target.userData.dyes??=[];
 if(dye)list.push([dye,offset,offset+source.geometry.attributes.position.count]);
 if(regions)for(const [tag,start,end] of regions)list.push([tag,start+offset,end+offset])
}
function paintDyeGeometry(geometry,colors,previous){
 const regions=geometry.userData.dyes;
 if(!regions)return;
 const attr=geometry.attributes.color;
 for(const [dye,start,end] of regions){
  if(previous?.[dye.zone]===colors[dye.zone]&&(!dye.detail||previous[dye.zone^1]===colors[dye.zone^1]))continue;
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
  paintDyeGeometry(o.geometry,colors,r.colors)
 }
 r.torso.traverse(paint);r.limbs.traverse(paint);
 r.colors=colors
}
