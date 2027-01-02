const icons={
 signalL:'M10 4 2 12l8 8v-5h11V9H10z',signalR:'M14 4l8 8-8 8v-5H3V9h11z',
 leanIn:'M14 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM12 9l-6 6 6 1 2 5m-2-12 4 4h5M2 7l5-5 4 4M7 2v8',
 leanOut:'M6 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM7 9l3 7h5l2 5M7 9l6 3 7-2M2 15l4 5 4-4M6 20v-8',
 leftBoot:'M14 3h6l-2 12 2 3v3H4v-4l7-3zM12 10l6 1M5 18h14M3 6h6M6 3 3 6l3 3',
 rightBoot:'M10 3H4l2 12-2 3v3h16v-4l-7-3zM12 10l-6 1m13 7H5M21 6h-6m3-3 3 3-3 3',
 clutch:'M3 16h14v4H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1ZM6 16v4m3-4v4m8-2h5v-6l-3-2-4-1L5 6a1.65 1.65 0 1 1 .2-2.8l11 2.4L21 9m-10-.5V14m-2.4-2.5L11 14l2.4-2.5',
 gearUp:'M5 12l7-7 7 7m-14 6 7-7 7 7',
 gearDown:'M5 6l7 7 7-7M5 12l7 7 7-7',
 startMotor:'M12 2v10m-5-7a9 9 0 1 0 10 0',
 rescue:'M4 12a8 8 0 1 0 2-5L3 10m0-6v6h6m3 7v-7m-3 3 3-3 3 3',
 settings:'M19.4 9.9L21.9 10.4L21.9 13.6L19.4 14.1L18.7 15.7L20.1 17.9L17.9 20.1L15.7 18.7L14.1 19.4L13.6 21.9L10.4 21.9L9.9 19.4L8.3 18.7L6.1 20.1L3.9 17.9L5.3 15.7L4.6 14.1L2.1 13.6L2.1 10.4L4.6 9.9L5.3 8.3L3.9 6.1L6.1 3.9L8.3 5.3L9.9 4.6L10.4 2.1L13.6 2.1L14.1 4.6L15.7 5.3L17.9 3.9L20.1 6.1L18.7 8.3Z M15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0Z',
 profile:'M20 21v-2.2c0-3.2-3.3-5.4-8-5.4s-8 2.2-8 5.4V21z M16.2 7a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0Z',
 globe:'M12 2a8 8 0 1 1 0 16 8 8 0 1 1 0-16Zm-5 16-2 4h14l-2-4M5 13l4-5 4 5 2-3 4 4M14 6h.1',
 cup:'M6 3h12v5a6 6 0 0 1-12 0Zm0 2H2q0 6 5 6m11-6h4q0 6-5 6m-5 3v6m-4 1h8',
 turnCCW:'M4 4v6h6M4.5 10a8 8 0 1 1 1 7',
 turnCW:'M20 4v6h-6M19.5 10a8 8 0 1 0-1 7',
 fly:'M2 10 22 2 14 22l-3-9-9-3zM11 13 22 2',
 aim:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 north:'m12 3 8 18-8-5-8 5z',
 mountain:'M2 19 9 5l5 9 3-5 5 10H2zM6 11l3 2 3-2',
 flag:'M5 22V3m0 1c6-4 9 4 16 0v10c-6 4-10-4-16 0',
 home:'M3 10 12 2l9 8v11h-6v-7H9v7H3ZM1 12l2-2m18 0 2 2',
 lock:'M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 rain:'M6 15a4 4 0 1 1 0-8 6 6 0 0 1 11.5 1.5 3.5 3.5 0 1 1 .5 6.5M10 14l-2 4m6-4-3 7m6-4-2 4',
 mud:'M13 2C9 7 7 9 7 12a6 6 0 0 0 12 0c0-3-2-5-6-10M10 12c0 2 1 3 3 3M3 18l-1 2h6m9 0h5l-1-2M9 22h7',
 night:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12M18 3v6m-3-3h6',
 down:'M6 9l6 6 6-6',beam:'M13 5c-3 3-3 11 0 14 5 0 9-2 9-7s-4-7-9-7M2 8l6-2M2 13l6-2M2 18l6-2',
 outfit:'M2 13a10 10 0 0 1 18-6l2 2h-9l-1 3 8 3-2 5H7l-5-4zM7 13h1m3 4h4',
 wash:'M12 2S5 10 5 14a7 7 0 0 0 14 0c0-4-7-12-7-12M8 14a4 4 0 0 0 4 4',
 speedometer:'M2 18a10 10 0 0 1 20 0M2 18h3m.1-7 2 2M12 8v2.5M19 11l-2 2m2 5h3M12 18l3.2-4.2M13 18a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 rotate:'M7 8C-3 12 3 18 12 18s15-6 5-10M9 15l4 3-4 3M12 4v7',
 trailPath:'M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM9 18h9a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h9',
 birdView:'M12 2v12m-5-5 5 5 5-5M6 12H4l-2 8h20l-2-8h-2',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6 3V5',
 keys:'M2 5h20v14H2zM5 9h.1M9 9h.1M13 9h.1M17 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 go:'M4 5l7 7-7 7M13 5l7 7-7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 play:'M6 4 20 12 6 20Z',stop:'M5 5H19V19H5Z',pause:'M8 5v14M16 5v14',close:'M5 5l14 14M19 5 5 19'
};
const icon=n=>'<svg class="icon-'+n+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c),pad=n=>('0'+n).slice(-2),key=i=>String(i).padStart(2,'0');
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
// 手機內嵌瀏覽器的網頁與繪圖資源共用裝置記憶體。iPad 也可能要求桌面版網站。
const handheld=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const touchRide=handheld||matchMedia('(pointer: coarse)').matches;
const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:!handheld,alpha:true,powerPreference:'high-performance'});
renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
const garage=new T.Scene(),world=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.035,280),studio=new T.PerspectiveCamera(23,1,.05,70);
let shadowLight;
function lights(scene,gameplay){
 const sky=new T.HemisphereLight(0xfff7e6,0xd9c2c2,gameplay?1.72:1.85);scene.add(sky);
 const sun=new T.DirectionalLight(0xfff1d8,gameplay?2.05:2.35);sun.position.set(4,8,5);scene.add(sun);
 if(gameplay){
  shadowLight=sun;scene.add(sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.022;sun.shadow.bias=-.00036;
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:72});sun.shadow.camera.updateProjectionMatrix();
  sky.intensity=1.96;sun.intensity=2.41
 }
 const rim=new T.DirectionalLight(0xe4f3ff,gameplay?.59:1.6);rim.position.set(-4,3,-6);scene.add(rim);
}
lights(garage,false);lights(world,true);
