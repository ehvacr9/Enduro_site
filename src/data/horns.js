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
 {name:'Suzuki DR-Z400S',tag:'DR650SE 原車參照',code:'DR-Z',bike:3,hz:315,amps:[94,24,8,4,9,11,19,55,100,52,56,2],
  note:'取自 2006 DR650SE 約 8–10 秒換裝前的兩聲。用於模擬同廠林道車音色，未確認與 DR-Z400S 共用零件。',link:'watch?v=adoUAqleqAo&t=7s',label:'原片 0:07'},
 {name:'Suzuki DR-Z400SM',tag:'SM 換裝參照',option:'DR-Z',bike:3,hz:440,amps:[100,25,2,0,8,19,17,63,11,25,26,0],
  note:'取自 DR-Z400SM 換裝後的兩次短鳴，約 439–440 Hz。未確認替換件料號，不能視為 S 版的原廠音高。',link:'watch?v=9I27uHD4nz8&t=58s',label:'原片 0:58'},
 {name:'Yamaha XG250 Tricker',tag:'噴射版電裝示範',code:'XG',bike:7,hz:397,amps:[23,13,0,0,0,12,7,100,25,33,9,13],
  note:'約 29.8 秒的短鳴，第 8 次諧波最強。影片可辨認噴射版 Tricker，未核實年式及原廠料號。',link:'watch?v=_O12HbQ5Hro&t=28s',label:'原片 0:28'},
 {name:'Yamaha DT125',tag:'電裝整理後試鳴',code:'DT125',bike:13,hz:431,amps:[43,8,3,3,3,39,100,77,30,9,6,0],
  note:'約 28 秒操作左把手時短鳴。以第 7、8 次諧波估算，未確認影片車的供電規格與喇叭料號。',link:'watch?v=UNzGSEIKIR8&t=27s',label:'原片 0:27'},
 {name:'Honda XR400R',tag:'XR400R · Tusk 加裝',option:'XR',bike:8,hz:435,amps:[13,3,4,6,4,14,100,14,19,4,5,2],
  note:'展示 Tusk 燈組時的短鳴，第 7 次諧波最強。未核實影片車的年式、喇叭料號或日規出廠音高。',link:'watch?v=KpkeKxPTeeg&t=38s',label:'原片 0:38'},
 {name:'Hartford VR150H',tag:'VR150H · 路試參照',code:'VR',bike:10,hz:430,amps:[100,6,21,0,4,52,32,14,16,33,0,0],
  note:'尼泊爾路試約 9:47.9 的短鳴，基音與第 6 次諧波突出。左手按鍵未入鏡，無法確證聲源或台規原件音高。',link:'watch?v=rtTlvTqgJqE&t=586s',label:'原片 9:46'},
 // 兩款 MX 的配線圖均未列喇叭。保留遊戲按鍵，借用同廠林道車的實車音色。
 {name:'Yamaha YZ250F / YZ125',tag:'TT250 林道車參照',code:'YZ',bike:1,hz:406,amps:[100,3,2,1,0,9,41,20,3,11,6,1],trim:.44,
  note:'參照 TT250 約 10.7–13.4 秒的試鳴，以低音為主。兩款 YZ 的 2024 配線圖都未列喇叭，此為遊戲模擬。',link:'watch?v=yQsJzRa8Q6s&t=10s',label:'原片 0:10'},
 {name:'Yamaha YZ125',tag:'車主加裝喇叭',option:'YZ125',bike:11,hz:450,amps:[13,7,4,0,3,38,54,100,87,31,21,3],
  note:'2012 年上傳的改裝車影片，約 31 秒可見左手操作。綜合五次試鳴，第 8、9 次諧波突出。年式與零件型號未確認。',link:'watch?v=OKiYnUcPQJc&t=30s',label:'原片 0:30'},
 // 兩支影片均為 2018 EXC 安裝示範，只供比較或選裝，不推定 79711060033 的標稱頻率。
 {name:'2018 KTM EXC · Ryan Hawker',tag:'2018 EXC · A',option:'exc',bike:2,trim:.55,hz:425,amps:[3,3,0,0,0,5,38,100,7,5,0,0],
  note:'約 2:46 的短鳴，第 8 次諧波最強。這是舊款 EXC 的選用音色，未確認與現行總成相同。',link:'watch?v=g2zRfKkaG6Y&t=164s',label:'原片 2:44'},
 {name:'2018 KTM EXC · therealgabber',tag:'2018 EXC · B',code:'EXC',bike:2,trim:.65,hz:465,amps:[2,2,3,0,3,60,100,2,0,0,0,0],
  note:'約 3:20–3:22 連按，第 6、7 次諧波突出。300 EXC、EC 300 與 Sherco 300 SE Factory 借用此音色，原廠音高待確認。',link:'watch?v=l4lFy5YI9hU&t=198s',label:'原片 3:18'},
 // 同料號換裝前試鳴和跨車型代用分開標示，不能從料號推定實車音高。
 {name:'Husqvarna TE 300',tag:'FE 501s 同料號',code:'TE300',bike:16,trim:.56,hz:418,amps:[13,2,1,1,1,4,47,100,18,6,2,1],
  note:'FE 501s 換裝 HELLA 前的三段試鳴，第 8 次諧波最強。兩車零件圖同列 79711060033。',link:'watch?v=AegjN-g4FOQ&t=149s',label:'FE 原片 2:29'},
 {name:'KTM 450 Rally',tag:'500 EXC-F 代用',code:'RALLY',bike:17,trim:.56,attack:.016,hz:420,amps:[100,4,5,1,3,17,21,5,1,8,1,1],
  note:'參照 500 EXC-F 維修後的六聲短鳴，以基音為主。兩車料號不同，尚未取得 Rally 原廠件的獨立試鳴。',link:'watch?v=C8f0AZ80eDI&t=279s',label:'EXC-F 原片 4:39'},
 // 機車通用加裝音色取自畫面有型號的試鳴，沒有指定為任何一款車的原廠音。
 {name:'Daytona 96227',tag:'96227 加裝',option:'kit',badge:'96227',hz:457,amps:[18,5,3,1,18,100,30,24,15,9,4,2],
  note:'70 mm 碟式喇叭。依 Daytona 示範的兩短一長估算，第 6 次諧波最強。另一輛車的同型喇叭約 487 Hz。',link:'watch?v=Og_ybYs51sw&t=30s',label:'原片 0:30'},
 {name:'PIAA MHO-1',tag:'MHO-1 加裝',option:'kit',badge:'MHO-1',hz:419,amps:[54,100,88,56,22,8,21,5,1,4,9,6],
  note:'標稱 400 Hz。採用片尾換裝後約 419 Hz 的短鳴，第 2、3 次諧波比基音強。',link:'watch?v=beSa2b-QVYE&t=14s',label:'原片 0:14'},
 {name:'PIAA MHO-2',tag:'MHO-2 加裝',option:'kit',badge:'MHO-2',hz:519,amps:[100,82,57,46,25,14,4,2,3,0,0,0],
  note:'標稱 500 Hz。採用畫面標示 PIAA 時約 519 Hz 的短鳴，基音最強。前一聲未採用。',link:'watch?v=S0XsuqjyjVY&t=12s',label:'原片 0:12'},
 {name:'HELLA S70',tag:'S70 加裝',badge:'S70',hz:460,amps:[27,23,8,3,28,100,62,89,16,13,12,15],
  note:'採 012588061 的標稱 460 Hz。以單體試鳴的相對諧波重建音色，供選裝比較。',label:'單體試鳴',link:'watch?v=YXGxoJS6RGQ&t=1s'}
];
// 每個選單的第一項也是該車的預設音。跨車型參照沿用同一份頻譜和來源。
const primaryHorns=new Map(hornProfiles.filter(p=>p.code).map(p=>[p.code,p]));
const alternate=code=>hornProfiles.find(p=>p.option===code);
const s70=hornProfiles.at(-1);
const kits=[s70,...hornProfiles.filter(p=>p.option==='kit')];
const enduroHorns=[primaryHorns.get('EXC'),alternate('exc'),s70];
const xrReference={...primaryHorns.get('CRF'),tag:'CRF300L Rally 參照',
 note:'取自 Honda CRF300L Rally 試鳴，供 XR400R 模擬同廠林道車的聲音。未確認兩車喇叭相同。'};
const hornMenus=new Map([
 ['YZ',[primaryHorns.get('YZ'),...kits]],
 ['YZ125',[primaryHorns.get('YZ'),alternate('YZ125'),...kits]],
 ['XR',[xrReference,alternate('XR'),...kits]],
 ['VR',[primaryHorns.get('VR'),...kits]],
 ['DR-Z',[primaryHorns.get('DR-Z'),alternate('DR-Z')]],
 ['EXC',enduroHorns],['EC300',enduroHorns],
 ['TE300',[primaryHorns.get('TE300'),...enduroHorns]],
 ['RALLY',[primaryHorns.get('RALLY'),...enduroHorns]],
 // 10301 沒有可核實的試鳴。另一組跨車型音色沿用 Sherco 的混音，不套用 Rally 頭罩效果。
 ['SE300',[{...enduroHorns[0],trim:.63,attack:.011,tag:'2018 EXC 代用',
  note:'尚未找到 10301 的獨立試鳴。暫用 2018 EXC 連按的聲音，未採用改裝道路套件。'},
  {...primaryHorns.get('RALLY'),trim:.63,attack:.011,
   note:'另一組代用音，取自 KTM 500 EXC-F 六次短鳴。未證實與 Sherco 共用喇叭。'},
  ...enduroHorns.slice(1)]]
]);
const hornChoices=new Map();
function hornOptions(code){return hornMenus.get(code)}
function hornProfile(code){
 return hornChoices.get(code)||hornOptions(code)?.[0]||primaryHorns.get(({CT:'150',XLR:'CRF'})[code]||code)
}
