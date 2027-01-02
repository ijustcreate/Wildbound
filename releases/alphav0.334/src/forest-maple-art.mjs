// Maple foliage is not the rounded birch stamp. These native, irregular
// clusters group several broad lobed leaves into angular sprays. Highlights
// belong to overlapping small leaves, never a single oversized leaf icon.
export const MAPLE_BARK = {
 shadow:'#3f352e',bark:'#6a4c36',highlight:'#bd8b59',rings:'#815c40',root:'#78553c'
};
const autumn=['#4d352c','#6e4431','#965031','#b66b37','#d68b43','#e7ac55','#f3c777'];
const summer=['#263d31','#36563e','#467044','#5a8a48','#7ca352','#a2bb63','#c9d47d'];
export const mapleFoliageColors=season=>season==='summer'?summer:autumn;

// Each run is one native paint span. Four broad palmate sprays, with
// smaller overlapping facets. The asymmetric notches interrupt the edge.
const glyphs=[
 [
 "       3 4     ",
 "   3   454  3  ",
 "  454 45565443 ",
 " 34555556554443",
 "   45554444432 ",
 "3455445544433  ",
 " 34444443333321",
 "  344333323321 ",
 " 133332232211  ",
 "  2332222210   ",
 "   12 22110    ",
 "      110      "
 ],
 [
 "     3   34    ",
 "  3 454 4564   ",
 " 455565555544  ",
 "34555554444443 ",
 "  455454443323 ",
 " 34445544333321",
 "34544443333332 ",
 "  34333323221  ",
 " 233323222110  ",
 "  123222110    ",
 "    21  10     ",
 "     1         "
 ],
 [
 "        34     ",
 "  3  345554 3  ",
 " 455 455654543 ",
 " 3455555554432 ",
 "3455544544443  ",
 " 3454454433332 ",
 "  3444433333221",
 "1344333322210  ",
 "  33322322110  ",
 "   2322211     ",
 "    12  10     ",
 "       0       "
 ],
 [
 "    34   3     ",
 "  34554 454  3 ",
 "  455655565543 ",
 "34555555444443 ",
 "  4555445544332",
 " 345444444333  ",
 " 3444334333321 ",
 "13433333232210 ",
 "  33323222110  ",
 "   2322110     ",
 "   10  1       ",
 "       0       "
 ],
 [
 "       4       ",
 "   34 454  3   ",
 "  45556554454  ",
 " 3455555544433 ",
 "34555444544332 ",
 " 3454454433332 ",
 "  3444334433321",
 " 233333322321  ",
 "  23322322110  ",
 "   12 22110    ",
 "     10  0     ",
 "       0       "
 ]
];
const W=15,H=12,limit=240,cache=new Map();
const masks=glyphs.map(rows=>rows.map(row=>{
 const result=[];for(let i=0;i<W;){const shade=row[i]||' ';let j=i+1;while(j<W&&(row[j]||' ')===shade)j++;
  if(shade!==' ')result.push([i,j,+shade]);i=j;
 }return result;
}));
const rand=(s,i)=>{const n=Math.sin(s*91.7+i*137.3)*43758.5453;return n-Math.floor(n);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function brush(c,index,x,y,rx,ry,palette,bias,flip,base=false){
 const w=Math.max(2,Math.round(rx*2)),h=Math.max(2,Math.round(ry*2)),l=Math.round(x-rx),t=Math.round(y-ry);
 bias=Math.round(bias*2)/2;
 const paint=(ctx,width,height,left,top)=>{
  for(let py=0;py<height;py++){
   const sy=Math.min(H-1,Math.floor((py+.5)*H/height));
   for(const [a,b,v] of masks[index][sy]){
    const aa=flip?W-b:a,bb=flip?W-a:b,x0=Math.round(aa*width/W),x1=Math.round(bb*width/W);
    if(x1<=x0)continue;ctx.fillStyle=palette[base?0:clamp(Math.round(v+bias),0,6)];ctx.fillRect(left+x0,top+py,x1-x0,1);
   }
  }
 };
 if(typeof c.drawImage!=='function'||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){paint(c,w,h,l,t);return;}
 const key=index+':'+palette.join(',')+':'+(base?'base':bias)+':'+(+flip);
 let im=cache.get(key);
 if(!im){
  im=typeof document==='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas');im.width=W;im.height=H;
  paint(im.getContext('2d'),W,H,0,0);
  if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,im);
 }
 c.imageSmoothingEnabled=false;c.drawImage(im,l,t,w,h);
}
// Irregular layered leaf masses: shallower horizontal tiers, overlapping
// center, upper warm facets, and a cooler lower serrated edge.
const sprays=[
 [-.57,-.17,.45,.55,-.80],[.49,-.20,.51,.51,-.75],
 [-.52,.23,.48,.48,-.85],[.55,.17,.48,.49,-.65],
 [0,.46,.57,.43,-.78],[-.10,-.24,.62,.59,-.08],
 [-.36,-.49,.45,.40,.78],[.32,-.47,.47,.37,.45],
 [-.24,.02,.54,.48,.36],[.43,.04,.43,.42,.12],
 [-.33,.32,.43,.39,-.15],[.14,.42,.42,.36,-.35]
];
// Little lobed facets on the upper plane of each spray. Their native size
// is just 4-6 pixels (never a giant leaf symbol); varied groups make the
// maple's angular outer clusters and veined light distinguishable at 1x.
const tips=[
 ["  5  "," 454 ","45554"," 343 ","  2  "],
 [" 4  5"," 455 ","45554"," 344 ","  2  "],
 ["  4  "," 4545","45554"," 343 ","   2 "],
 ["  5  ","4454 "," 5554"," 343 "," 2   "]
];
const tipPositions=[[-.72,-.22],[-.44,-.63],[.08,-.66],[.77,-.19],[-.60,.34],[.53,.34]];
const tipCache=new Map();
function tip(c,x,y,p,bias,shape,flip,scale){
 const left=Math.round(x-2*scale),top=Math.round(y-2*scale),size=Math.max(3,Math.round(5*scale));
 function paint(ctx,l,t,s){for(let py=0;py<5;py++)for(let i=0;i<5;i++){
  const v=tips[shape][py][flip?4-i:i];if(!v||v===' ')continue;
  const a=Math.round(i*s),b=Math.round((i+1)*s),y0=Math.round(py*s),y1=Math.round((py+1)*s);
  if(b<=a||y1<=y0)continue;
  ctx.fillStyle=p[clamp(+v+bias,0,6)];ctx.fillRect(l+a,t+y0,b-a,y1-y0);
 }}
 if(typeof c.drawImage!=='function'||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){paint(c,left,top,size/5);return;}
 const key=shape+':'+p.join(',')+':'+bias+':'+(+flip);
 let im=tipCache.get(key);
 if(!im){im=typeof document==='undefined'?new OffscreenCanvas(5,5):document.createElement('canvas');im.width=5;im.height=5;
  paint(im.getContext('2d'),0,0,1);if(tipCache.size>=96)tipCache.delete(tipCache.keys().next().value);tipCache.set(key,im);
 }
 c.imageSmoothingEnabled=false;c.drawImage(im,left,top,size,size);
}
export function paintMapleFoliageCluster(ctx,x,y,rx,ry,seed,shadeIndex,season='autumn',override=null){
 const p=override||mapleFoliageColors(season),s=seed*91+shadeIndex*7.3;
 const exposure=([-0.18,-0.23,.16,.27,.38,-.03][shadeIndex]??0),mirror=rand(s,1)>.5?-1:1;
 brush(ctx,0,x,y,rx*.86,ry*.81,p,0,false,true);
 for(let i=0;i<sprays.length;i++){
  const [dx,dy,sx,sy,shade]=sprays[i];
  const px=x+(dx*mirror+(rand(s,i+2)-.5)*.13)*rx,py=y+(dy+(rand(s,i+22)-.5)*.11)*ry;
  const bias=shade+exposure*1.55-dx*mirror*.46-dy*.24;
  brush(ctx,(i+Math.floor(rand(s,i+30)*5))%5,px,py,rx*sx*(.92+.10*rand(s,i+70)),ry*sy*(.94+.11*rand(s,i+100)),p,bias,rand(s,i+80)>.5);
 }
 // Spread small asymmetric leaf facets through the crown with a restrained
 // highlight. Their lobed tips follow the same authored crown envelope.
 const size=clamp(rx/19,.85,1.2);
 for(let i=0;i<tipPositions.length;i++){const [dx,dy]=tipPositions[i];
  const px=x+(dx*mirror+(rand(s,140+i)-.5)*.16)*rx,py=y+(dy+(rand(s,150+i)-.5)*.14)*ry;
  const bias=dy<-.2?(rand(s,160+i)>.85?1:0):-1;
  tip(ctx,px,py,p,bias,Math.floor(rand(s,170+i)*4),rand(s,180+i)>.5,size);
 }
}
