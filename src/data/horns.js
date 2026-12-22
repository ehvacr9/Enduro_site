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
 {name:'HELLA S70',tag:'其餘 9 款共用',hz:460,amps:[100,62,36,77,57,41,29,9,5,2.5],
  note:'音高尚待確認的車款採用模擬加裝喇叭。頻率依產品規格，諧波為遊戲設定。',label:'規格表',
  source:'https://www.hella.com/horns/assets/documents/2245_Product-Information-Sheets_Horns_CSA_HELLA_EN_S70.pdf'}
];
function hornProfile(code){
 return hornProfiles.find(profile=>profile.code===code)||hornProfiles.at(-1)
}
