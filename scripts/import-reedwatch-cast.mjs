import fs from 'node:fs';
import {PNG} from 'pngjs';

const review=new URL('../docs/design/reedward-circle/',import.meta.url);
const output=new URL('../assets/reedwatch/',import.meta.url);
const groups=[
 ['turnaround-talia-archer-spirit-ventress-v2.png',[0,278,568,852,1168],[38,40,43,41]],
 ['turnaround-daka-talzin-trooper-merrin.png',[0,285,582,871,1168],[40,47,43,40]],
 ['turnaround-great-mothers.png',[0,389,780,1168],[46,47,41]],
];
const centers=[198,447,674,902,1142];
const lefts=[0,318,551,782,1015];
const width=64,height=56;
const sheet=new PNG({width:width*5,height:height*11});
let row=0;

for(const [file,ys,heights] of groups){
 const source=PNG.sync.read(fs.readFileSync(new URL(file,review)));
 if(source.height!==1168||Math.abs(source.width-1347)>1)throw Error('Unexpected Reedwatch sheet dimensions: '+file);
 const pixel=(x,y)=>(y*source.width+x)*4;
 const painted=i=>{
  const [r,g,b,a]=source.data.subarray(i,i+4);
  return a>128&&!(r>85&&b>72&&Math.min(r,b)-g>46&&b>r*.78&&r>b*.82);
 };
 for(const [index,target] of heights.entries()){
  const frames=centers.map((center,col)=>{
   const left=lefts[col],right=lefts[col+1]??source.width,top=ys[index],bottom=ys[index+1];
   let first=bottom,last=top,count=0;
   for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(painted(pixel(x,y))){
    first=Math.min(first,y);last=Math.max(last,y);count++;
   }
   if(count<2000||last-first<130)throw Error('Missing pose in '+file+' row '+index+', facing '+col);
   return {center,left,right,first,last};
  });
  const scale=target/Math.max(...frames.map(f=>f.last-f.first+1));
  for(const [col,frame] of frames.entries())for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const sourceX=Math.round(frame.center+(x-width/2)/scale);
   const sourceY=Math.round(frame.last+(y-(height-3))/scale);
   if(sourceX<frame.left||sourceX>=frame.right||sourceY<frame.first||sourceY>frame.last)continue;
   const start=pixel(sourceX,sourceY);
   if(!painted(start))continue;
   source.data.copy(sheet.data,((row*height+y)*sheet.width+col*width+x)*4,start,start+4);
  }
  row++;
 }
}

fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(new URL('cast.png',output),PNG.sync.write(sheet));
console.log('Reedwatch cast · 55 keyed poses');
