// Hand-authored native leaf-mass stamps. Each glyph is a shade in the tree's
// seasonal seven-color ramp; empty cells are transparent. Contiguous leaf
// clusters, not single-pixel noise or overlapping smooth vector ellipses.
// These are painted only into existing per-crown cached raster layers.
const sprites=[
  [
    "     23 3     ",
    "   2344433    ",
    "  455565444   ",
    "  4556554443  ",
    " 455554544443 ",
    " 4555444433332",
    "3445444433332 ",
    " 344433223322 ",
    " 233333232210 ",
    "  2323222100  ",
    "  112 2110    ",
    "      10      "
  ],
  [
    "      344     ",
    "   3344554    ",
    " 23344565543  ",
    " 34555665543  ",
    "3455554444443 ",
    " 3455444444332",
    "2345433433332 ",
    " 234443332322 ",
    "  23333223221 ",
    "  1123222110  ",
    "     211 0    ",
    "       0      "
  ],
  [
    "    334       ",
    "  3455533     ",
    "  345565543   ",
    " 345565554443 ",
    " 4555544454432",
    "3454544444332 ",
    " 3444334433321",
    "  34433332221 ",
    "  23333221221 ",
    "  1232211110  ",
    "    1121 00   ",
    "      00      "
  ],
  [
    "      223     ",
    "   23345543   ",
    "  344556654   ",
    "  3455655543  ",
    "34565544544432",
    "3455444444333 ",
    " 3454544333221",
    " 344433333221 ",
    " 233332223221 ",
    "  1223322110  ",
    "   1112  10   ",
    "       0      "
  ]
];
// Staggered painter order: shaded rear boundary, middle masses, then the
// independently lit upper-left lobes and pendant front leaf clusters. The
// existing authored crown center/radius and ±1 native wind sway are unchanged.
const masses=[
 [-.54,-.25,.46,.51,-1], [.43,-.27,.55,.50,-.65],
 [-.56,.18,.47,.47,-1], [.52,.20,.47,.49,-1],
 [0,.43,.52,.44,-.65], [0,-.25,.59,.59,0],
 [-.43,-.46,.39,.42,1], [.34,-.48,.43,.37,.35],
 [-.16,.03,.55,.48,.30], [.39,.11,.47,.43,.18],
 [-.35,.27,.39,.36,-.25], [.11,.46,.37,.36,-.7]
];
const rnd=(seed,i)=>{const n=Math.sin(seed*91.7+i*137.3)*43758.5453;return n-Math.floor(n);};
const cap=(n,l,h)=>n<l?l:n>h?h:n;
const W=14,H=12;
// Compile glyph runs once. Drawing contiguous spans avoids the old many
// tiny overlapping row paints. Only a handful of deterministic stamps are
// needed per crown; no new texture, random state, or work on warm draws.
const masks=sprites.map(sprite=>sprite.map(row=>{
 const runs=[];for(let i=0;i<W;){const v=row[i]||' ';let j=i+1;while(j<W&&(row[j]||' ')===v)j++;if(v!==' ')runs.push([i,j,+v]);i=j;}return runs;
}));
function paintMask(c,mask,x,y,rx,ry,palette,bias,flip,silhouette=false){
 const l=Math.round(x-rx),t=Math.round(y-ry),w=Math.max(2,Math.round(rx*2)),h=Math.max(2,Math.round(ry*2));
 for(let py=0;py<h;py++){
  const yy=Math.min(H-1,Math.floor((py+.5)*H/h));
  for(const [a,b,v] of mask[yy]){
   const aa=flip?W-b:a,bb=flip?W-a:b;
   const x0=Math.round(aa*w/W),x1=Math.round(bb*w/W);
   if(x1<=x0)continue;
   c.fillStyle=palette[silhouette?0:cap(Math.round(v+bias+(v<2&&!silhouette?.5:0)),0,6)];
   c.fillRect(l+x0,t+py,x1-x0,1);
  }
 }
}
// Reuse the same native pixel stamps across every tree and branch. This
// bounded 192 KiB pool stores only 14×12 raster strips per exact seasonal
// palette and half-step light bias. Existing per-crown cache still owns wind.
const stampCache=new Map(),STAMP_LIMIT=288;
function stamp(c,mask,x,y,rx,ry,palette,bias,flip,silhouette=false){
 const l=Math.round(x-rx),t=Math.round(y-ry),w=Math.max(2,Math.round(rx*2)),h=Math.max(2,Math.round(ry*2));
 if(typeof c.drawImage!=='function'||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){
  paintMask(c,mask,x,y,rx,ry,palette,bias,flip,silhouette);return;
 }
 bias=Math.round(bias*2)/2;
 const key=masks.indexOf(mask)+':'+palette.join(',')+':'+(silhouette?'base':bias)+':'+(+flip);
 let im=stampCache.get(key);
 if(!im){
  im=typeof document==='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas');im.width=W;im.height=H;
  const ctx=im.getContext('2d');paintMask(ctx,mask,W/2,H/2,W/2,H/2,palette,bias,flip,silhouette);
  if(stampCache.size>=STAMP_LIMIT)stampCache.delete(stampCache.keys().next().value);
  stampCache.set(key,im);
 }
 c.imageSmoothingEnabled=false;c.drawImage(im,l,t,w,h);
}
export function paintForestCanopy(c,x,y,rx,ry,palette,seed,{exposure=0}={}){
 const mirror=rnd(seed,1)>.5?-1:1;
 const patches=masses.map(([dx,dy,sx,sy,shade],i)=>({mask:masks[(i+Math.floor(rnd(seed,i+31)*4))%4],
  x:x+(dx*mirror+(rnd(seed,i+2)-.5)*.14)*rx,
  y:y+(dy+(rnd(seed,i+21)-.5)*.12)*ry,
  rx:rx*sx*(.90+rnd(seed,i+71)*.13),ry:ry*sy*(.94+rnd(seed,i+100)*.11),
  flip:rnd(seed,i+80)>.5,bias:shade+exposure*1.75-dx*mirror*.45-Math.max(0,dy)*.24}));
 // Broad contiguous deep mass guarantees there are no detached leaf islands.
 stamp(c,masks[0],x,y,rx*.79,ry*.78,palette,0,false,true);
 for(const p of patches)stamp(c,p.mask,p.x,p.y,p.rx,p.ry,palette,p.bias,p.flip);
}
