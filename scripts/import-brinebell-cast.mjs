// Register the fifteen supplied eight-view turnarounds without mirroring a hand or an item.
import fs from 'node:fs';
import {PNG} from 'pngjs';
const [group,input]=process.argv.slice(2);
if(!['village','harbor','outskirts'].includes(group)||!input)throw Error('Expected sheet group and input PNG');
const original=PNG.sync.read(fs.readFileSync(input));
if(original.width!==1744||original.height!==1056)throw Error('Expected the 1744 × 1056 turnaround board');
const cw=128,ch=160,sheet=new PNG({width:8*cw,height:5*ch});
const xs=[356,528,711,892,1066,1246,1428,1606],tops=[152,323,493,663,833];
for(let row=0;row<5;row++)for(let d=0;d<8;d++){
 const left=xs[d]-69,top=tops[row],width=139,height=164;
 const rgba=(x,y)=>4*((top+y)*original.width+left+x);
 const sample=original.data.subarray(rgba(0,0),rgba(0,0)+3);
 // Matte the connected paper, preserving enclosed cream paint such as a cuff or bonnet.
 const paper=new Uint8Array(width*height),queue=[];
 const visit=(x,y)=>{
  if(x<0||y<0||x>=width||y>=height||paper[y*width+x])return;
  const i=rgba(x,y);
  if([0,1,2].some(c=>Math.abs(original.data[i+c]-sample[c])>=5))return;
  paper[y*width+x]=1;queue.push(y*width+x);
 };
 for(let x=0;x<width;x++){visit(x,0);visit(x,height-1);}
 for(let y=0;y<height;y++){visit(0,y);visit(width-1,y);}
 for(let j=0;j<queue.length;j++){const n=queue[j],x=n%width,y=Math.floor(n/width);visit(x+1,y);visit(x-1,y);visit(x,y+1);visit(x,y-1);}
 // Exact paper also shows through closed iron hoops and between legs.
 const empty=(x,y)=>{
  const i=rgba(x,y);
  return paper[y*width+x]||[0,1,2].every(c=>original.data[i+c]===sample[c]);
 };
 let x0=width,x1=0,y0=height,y1=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!empty(x,y)){
  x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
 }
 const scale=Math.min(148/(y1-y0+1),122/(x1-x0+1)),dw=Math.round((x1-x0+1)*scale),dh=Math.round((y1-y0+1)*scale);
 const sx=Math.round((cw-dw)/2)+d*cw,sy=row*ch+154-dh;
 for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
  const sourceX=Math.min(x1,x0+Math.floor(x/scale)),sourceY=Math.min(y1,y0+Math.floor(y/scale));
  const i=rgba(sourceX,sourceY);
  if(!empty(sourceX,sourceY))original.data.copy(sheet.data,((sy+y)*sheet.width+sx+x)*4,i,i+4);
 }
}
fs.writeFileSync(new URL('../assets/brinebell/cast-'+group+'.png',import.meta.url),PNG.sync.write(sheet));
console.log(group+' · 40 registered views');
