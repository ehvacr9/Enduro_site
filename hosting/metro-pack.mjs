// Delta-coded signed integers keep the road network out of the JS parser's literal pool.
export function packMetro(source){
 const {points,edges,...other}=JSON.parse(source.split('const metroData=')[1].trim().slice(0,-1));
 const bytes=[];
 function write(n){
  let v=(n<<1)^(n>>31);
  while(v>=128){bytes.push(128|(v&127));v>>>=7}
  bytes.push(v)
 }
 for(const records of [points,edges]){
  write(records.length);
  const previous=new Int32Array(records[0].length);
  for(const row of records)for(let i=0;i<row.length;i++){
   write(row[i]-previous[i]);previous[i]=row[i]
  }
 }
 const data=Buffer.from(bytes).toString('base64');
 return '// © OpenStreetMap contributors, ODbL 1.0. MOI 20m DTM.\nconst metroData=('+unpack.toString()+')("'+data+'",'+JSON.stringify(other)+');'
}
function unpack(encoded,data){
 const bytes=atob(encoded);
 let i=0;
 function read(){
  let shift=0,value=0,c;
  do{c=bytes.charCodeAt(i++);value|=(c&127)<<shift;shift+=7}while(c&128);
  return (value>>>1)^-(value&1)
 }
 function rows(width){
  const n=read(),out=new Array(n),previous=new Int32Array(width);
  for(let k=0;k<n;k++){
   const row=new Array(width);
   for(let j=0;j<width;j++)row[j]=previous[j]+=read();
   out[k]=row
  }
  return out
 }
 data.points=rows(3);data.edges=rows(5);return data
}
