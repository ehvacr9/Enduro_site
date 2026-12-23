// Relative amplitudes at integer multiples of hz. Source notes in docs/horns.md.
const hornProfiles=[
 {name:'BMW R 1250 GS',tag:'三支影片對照',code:'GS',bike:5,hz:360,amps:[49,7,1,4,8,9,12,18,100,54,13],
  note:'第 9 諧波突出。原片先聽兩次短鳴，後兩聲為改裝對照。',link:'watch?v=kSZduhEXYBo&t=531s',label:'原片 8:51'},
 {name:'Honda CRF300L',tag:'Rally 同料號參照',code:'CRF',bike:0,hz:441,amps:[100,27,7,4,3,18,25,25,3,2,3],
  note:'影片車是 Rally。第一聲基音很清楚，與標準版共用喇叭料號。',link:'watch?v=Qw37ef_Q-Mg&t=2s',label:'原片 0:02'},
 {name:'Honda XR650L',tag:'林道連按',code:'XR650L',bike:14,hz:427,amps:[19,2,4,4,0,12,100,43,20,6,4],
  note:'第 7 諧波讓聲音更尖亮。賽道實拍，未確認年式與改裝狀態。',link:'shorts/43g3Lo3dkEw',label:'原片開頭'},
 {name:'Honda CRF150L',tag:'維修後實車',code:'150',bike:6,hz:413,amps:[100,23,22,16,21,82,22,39,91,15,13],
  note:'依實車兩次試按調音。同型號市售品標稱 440 Hz，與片中有差異。',link:'watch?v=3v4phiHqqQQ&t=227s',label:'原片 3:47'},
 {name:'Yamaha Serow 250',tag:'調整後短鳴',code:'SEROW',bike:9,hz:436,amps:[76,16,9,5,8,15,100,32,10,23,10],
  note:'依調整螺絲後的單次短鳴估算。未確認出廠音高與年式。',link:'watch?v=lGmQG3avh3g&t=41s',label:'原片 0:41'},
 {name:'Kawasaki KLX230',tag:'輔助燈連動試按',code:'KLX',bike:4,hz:412,amps:[20,1,0,1,2,21,44,100,23,2,0],
  note:'示範喇叭連動時連按兩次，第 8 諧波最強。影片車的年式與喇叭料號未確認。',link:'watch?v=ZE8y0LNfjRw&t=55s',label:'原片 0:55'},
 {name:'KTM 390 Adventure SW',tag:'Adventure 車系參照',code:'390',bike:12,hz:400,amps:[35,5,3,8,6,6,100,32,34,6,4],
  note:'採用換裝前的單音，第 7 諧波最強。影片同列 250 和 390，所查兩款共用料號，未確認影片車為 SW。',link:'watch?v=dDtWsGbCFDk&t=58s',label:'原片 0:58'},
 {name:'Suzuki DR-Z400S',tag:'SM 換裝實車參照',code:'DR-Z',bike:3,hz:440,amps:[100,25,2,0,8,19,17,63,11,25,26,0],
  note:'取自 DR-Z400SM 換裝後的兩次短鳴，約 439–440 Hz。未確認替換件料號，不能視為 S 版的原廠音高。',link:'watch?v=9I27uHD4nz8&t=58s',label:'原片 0:58'},
 {name:'Yamaha XG250 Tricker',tag:'噴射版電裝示範',code:'XG',bike:7,hz:397,amps:[23,13,0,0,0,12,7,100,25,33,9,13],
  note:'約 29.8 秒的短鳴，第 8 次諧波最強。影片可辨認噴射版 Tricker，未核實年式及原廠料號。',link:'watch?v=_O12HbQ5Hro&t=28s',label:'原片 0:28'},
 {name:'Yamaha DT125',tag:'電裝整理後試鳴',code:'DT125',bike:13,hz:431,amps:[43,8,3,3,3,39,100,77,30,9,6,0],
  note:'約 28 秒操作左把手時短鳴。以第 7、8 次諧波估算，未確認影片車的供電規格與喇叭料號。',link:'watch?v=UNzGSEIKIR8&t=27s',label:'原片 0:27'},
 // 兩支影片均為 2018 EXC 安裝示範，只供比較或選裝，不推定 79711060033 的標稱頻率。
 {name:'2018 KTM EXC · Ryan Hawker',tag:'2018 EXC · A',option:true,bike:2,hz:425,amps:[3,3,0,0,0,5,38,100,7,5,0,0],
  note:'約 2:46 的短鳴，第 8 次諧波最強。這是舊款 EXC 的選用音色，未確認與現行總成相同。',link:'watch?v=g2zRfKkaG6Y&t=164s',label:'原片 2:44'},
 {name:'2018 KTM EXC · therealgabber',tag:'2018 EXC · B',option:true,bike:2,hz:465,amps:[2,2,3,0,3,60,100,2,0,0,0,0],
  note:'約 3:20–3:22 連按，第 6、7 次諧波突出。與另一輛 2018 EXC 的音高相差約 40 Hz。',link:'watch?v=l4lFy5YI9hU&t=198s',label:'原片 3:18'},
 {name:'HELLA S70',tag:'模擬加裝',hz:460,amps:[27,23,8,3,28,100,62,89,16,13,12,15],
  note:'採 012588061 的標稱 460 Hz。以單體試鳴的相對諧波重建音色，供缺少原車錄音的車款使用。',label:'單體試鳴',link:'watch?v=YXGxoJS6RGQ&t=1s'}
];
const referenceHorn=hornProfiles.at(-1);
const enduroHorns=[referenceHorn,...hornProfiles.filter(p=>p.option)];
const hornChoices=new Map();
function hornProfile(code){
 return hornChoices.get(code)||hornProfiles.find(profile=>profile.code===code)||referenceHorn
}
