let graphicsPaused=false;
let selected=0,b=bikes[0],mode='garage',mouse=null,azimuth=-2.102,spin=0,elapsed=0,check=0,rescues=0,notice=0,muted=false,started=false,worldReady=false;
const keys={},models=[],white=0xf6f4e8,dark=0x171b20,black=0x0b0e12,steel=0x858e94,chrome=0xd1d8df,gold=0xe7a12d;
const materials=new Map(),boxGeo=new T.BoxGeometry(1,1,1),blobGeo=new T.DodecahedronGeometry(1,0),geos=new Map();
