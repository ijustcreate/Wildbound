// Register scalp, nape, and long locks from the supplied turnarounds on the player head.
import fs from 'node:fs';
import {PNG} from 'pngjs';
const root=new URL('../assets/brinebell/',import.meta.url),output=new PNG({width:8*96,height:6*96});
const fits=[
 ['village',0,'auburn',[49,47,47,46,48,46,47,47],[[59,92],[76,95],[72,94],[56,88],[49,76],[36,57],[38,55],[33,52]]],
 ['village',4,'brown',[50,46,48,49,50,49,46,48],[]],
 ['village',2,'silver',[52,52,52,53,52,53,52,52],[]],
 ['village',3,'silver',[47,45,46,44,44,44,45,45],[]],
 ['harbor',1,'silver',[48,47,46,46,45,46,46,47],[]],
 ['outskirts',4,'brown',[44,44,44,46,46,46,44,44],[]],
];
for(const [index,[group,row,tint,collar,tails]] of fits.entries()){
 const source=PNG.sync.read(fs.readFileSync(new URL('cast-'+group+'.png',root)));
 for(let view=0;view<8;view++){
  const color=(x,y)=>{const i=4*((row*160+y)*source.width+view*128+x);return source.data.subarray(i,i+4);};
  let x0=128,x1=0;
  for(let y=9;y<28;y++)for(let x=0;x<128;x++)if(color(x,y)[3]>128){x0=Math.min(x0,x);x1=Math.max(x1,x);}
  const cx=Math.round((x0+x1)/2),back=view>=3&&view<=5;
  const silver=(r,g,b)=>r>85&&r-g>=0&&r-g<32&&g-b>=-1&&g-b<24&&r-b<52;
  const skin=(r,g,b)=>tint==='silver'?r-g>44&&g-b>20:tint==='auburn'?r>199&&r-g>40&&g-b<66:r>145&&r-g>37&&g-b>25;
  const face=[];
  for(let y=0;y<96;y++){
   const xs=[];
   if(!back&&y>18&&y<=collar[view]+1)for(let x=cx-23;x<=cx+23;x++){
    const [r,g,b,a]=color(x,y);if(a&&skin(r,g,b))xs.push(x);
   }
   face.push(xs.length?[xs[0]-1,xs.at(-1)+1]:null);
  }
  for(let y=0;y<93;y++)for(let x=cx-46;x<cx+46;x++){
   const [r,g,b,a]=color(x,y);if(!a)continue;
   const inFace=face[y]&&x>=face[y][0]&&x<=face[y][1];
   if(inFace)continue;
   if(y>collar[view]){
    if(tint==='silver'&&[2,4].includes(index)){
     if(!silver(r,g,b)||y>90)continue;
     // Below the chin only the hanging locks belong to the hairstyle.
     const bounds=index===2?
      [[28,93],[71,95],[72,98],[63,98],[32,94],[34,67],[33,58],[31,55]]:
      [[0,0],[78,98],[72,96],[66,88],[53,81],[37,62],[36,58],[31,50]];
     const [left,right]=bounds[view];if(x<left||x>right)continue;
    }else if(index===0){
     if(view===0||x<tails[view][0]||x>tails[view][1]||r<45||r-g<10||g-b>53||g>117||y>88)continue;
    }else continue;
   }
   if(tint==='silver'&&(r-g>44||g-b>35))continue;
   if(tint==='brown'&&(r>143||Math.abs(r-g)>50))continue;
   // The kerchief remains undyed when the player changes the braid color.
   const fabric=tint==='auburn'&&r>150&&g>105&&(g-b>54||y<22);
   const light=.24*r+.60*g+.16*b;
   const unit=tint==='silver'?(light-42)/184:tint==='auburn'?(light-22)/108:(light-20)/79;
   const ox=view*96+x-cx+48,oy=index*96+y;
   const i=(oy*output.width+ox)*4;
   if(fabric){output.data.set([r,g,b,254],i);continue;}
   const grey=Math.max(0,Math.min(255,Math.round(unit*255)));
   output.data.set([grey,grey,grey,255],i);
  }
 }
}
// Crop collar pixels left in the ringlet cutouts. The profile and diagonal
// locks have their own masks, so the neckline can be cleaned per view.
for(const [d,limit,left,right] of [[0,60,0,95],[1,58,60,95],[2,61,59,95],[6,61,0,39],[7,58,0,42]]){
 for(let y=limit;y<96;y++)for(let x=0;x<96;x++){
  if(d!==0&&x>=left&&x<=right&&!(d===7&&y>=64&&x>=32))continue;
  output.data.fill(0,((192+y)*output.width+d*96+x)*4,((192+y)*output.width+d*96+x)*4+4);
 }
}

// Match the half-pixel grid used by the player's body. Keep the scarf's
// original colors and remove isolated pixels from the painted cutout edge.
for(let y=0;y<output.height;y+=2)for(let x=0;x<output.width;x+=2){
 const cell=[y*output.width+x,y*output.width+x+1,(y+1)*output.width+x,(y+1)*output.width+x+1].map(i=>i*4);
 const solid=cell.filter(i=>output.data[i+3]);
 const fabric=solid.filter(i=>output.data[i+3]===254);
 const selected=fabric.length>=2?fabric:solid.filter(i=>output.data[i+3]===255);
 const rgba=solid.length>=3&&selected.length?[
  ...[0,1,2].map(k=>Math.round(selected.reduce((sum,i)=>sum+output.data[i+k],0)/selected.length)),
  fabric.length>=2?254:255,
 ]:[0,0,0,0];
 for(const i of cell)output.data.set(rgba,i);
}

// Remove disconnected scraps without cutting the tips off attached locks.
for(let row=0;row<6;row++)for(let d=0;d<8;d++){
 const visit=new Uint8Array(96*96),offset=n=>4*((row*96+Math.floor(n/96))*output.width+d*96+n%96);
 for(let i=0;i<visit.length;i++){
  if(visit[i]||!output.data[offset(i)+3])continue;
  const component=[i];visit[i]=1;
  for(let j=0;j<component.length;j++){
   const n=component[j],x=n%96;
   for(const next of [x>0?n-1:-1,x<95?n+1:-1,n-96,n+96]){
    if(next<0||next>=visit.length||visit[next]||!output.data[offset(next)+3])continue;
    component.push(next);visit[next]=1;
   }
  }
  if(component.length<64)for(const n of component)output.data.fill(0,offset(n),offset(n)+4);
 }
}
fs.writeFileSync(new URL('hair-masks.png',root),PNG.sync.write(output));

const faces=new PNG({width:8*96,height:3*64});
for(const [row,[group,person,chin,tone]] of [
 ['outskirts',4,[46,47,48,0,0,0,48,47],[224,159,106]],
 ['village',4,[52,52,49,0,0,0,50,52],[249,185,128]],
 ['village',3,[49,48,48,0,0,0,48,49],[143,92,68]],
].entries()){
 const original=PNG.sync.read(fs.readFileSync(new URL('cast-'+group+'.png',root)));
 for(const view of [0,1,2,6,7]){
  const pixel=(x,y)=>original.data.subarray(4*((person*160+y)*original.width+view*128+x),4*((person*160+y)*original.width+view*128+x)+4);
  const crown=[];
  for(let y=9;y<28;y++)for(let x=0;x<128;x++)if(pixel(x,y)[3])crown.push(x);
  const cx=Math.round((Math.min(...crown)+Math.max(...crown))/2);
  for(let y=23;y<=chin[view];y++){
   const flesh=[];
   for(let x=cx-23;x<=cx+23;x++){
    const [r,g,b,a]=pixel(x,y);
    if(a&&r-g>40&&g-b>15&&Math.abs(r-tone[0])<59&&Math.abs(g-tone[1])<51)flesh.push(x);
   }
   if(!flesh.length)continue;
   for(let x=flesh[0];x<=flesh.at(-1);x++){
    const [r,g,b,a]=pixel(x,y);if(!a)continue;
    // Store the reference expression separately from the skull and hair. Skin
    // planes can be tinted independently while the lashes and eye whites stay crisp.
    const skin=r-g>37&&g-b>13&&r>tone[0]*.52;
    const light=Math.max(0,Math.min(255,Math.round(128+(g-tone[1])*1.6)));
    const i=4*((row*64+y)*faces.width+view*96+x-cx+48);
    if(skin)faces.data.set([light,light,light,255],i);
    else faces.data.set([r,g,b,254],i);
   }
  }
 }
}
fs.writeFileSync(new URL('face-planes.png',root),PNG.sync.write(faces));
