import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
import {FELIX_ARCADE_BOUNDS as B,FELIX_ARCADE_FLOOR as F,FELIX_ARCADE_CABINETS as CABINETS,FELIX_ARCADE_FURNITURE as FURNITURE,FELIX_ARCADE_DECOR as RUGS,FELIX_ARCADE_HEARTH as HEARTH,FELIX_ARCADE_GAME_TITLES as TITLES,FELIX_ARCADE_LEADERBOARD as BOARD,arcadeCabinetFootprint,arcadeCabinetAccess} from './felix-arcade-layout.mjs';
import {drawArcadeAnnexGround,drawArcadeAnnexFurniture} from './felix-arcade-annex-art.mjs';
import {CABINET_SPRITE_SIZE as SPRITE,CABINET_SPRITE_ROWS as ROWS} from './felix-arcade-cabinet-pixels.mjs';

const px=(c,col,x,y,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const hash=(a,b)=>((Math.imul(a+17,1664525)^Math.imul(b+19,1013904223))>>>0);
const themes=Object.freeze({night:'#f18a72',star:'#7ce7e6',circuit:'#ed91d7',moss:'#a4df9c',race:'#f29487',treasure:'#ebc671',ice:'#a1bce8',burrow:'#e9b16a',bubble:'#c2a6f5',frog:'#9bd78f',duel:'#f38f93',claw:'#87dee1'});
const arcadeColor=o=>themes[o.theme]||themes.night;

export const arcadePalette=Object.freeze({ink:'#171722',floor:'#252936',tile:'#343747',carpet:'#3f2850',carpetHi:'#603862',gold:'#eed08a',cyan:'#6de7e7',pink:'#f6a1d6'});
const font={
 A:['01110','10001','11111','10001','10001'],B:['11110','10001','11110','10001','11110'],
 C:['01111','10000','10000','10000','01111'],D:['11110','10001','10001','10001','11110'],
 E:['11111','10000','11110','10000','11111'],F:['11111','10000','11110','10000','10000'],
 G:['01111','10000','10111','10001','01111'],H:['10001','10001','11111','10001','10001'],
 I:['111','010','010','010','111'],J:['00111','00010','00010','10010','01100'],
 K:['10001','10010','11100','10010','10001'],L:['10000','10000','10000','10000','11111'],
 M:['10001','11011','10101','10001','10001'],N:['10001','11001','10101','10011','10001'],
 O:['01110','10001','10001','10001','01110'],P:['11110','10001','11110','10000','10000'],
 Q:['01110','10001','10101','10010','01101'],R:['11110','10001','11110','10010','10001'],
 S:['01111','10000','01110','00001','11110'],T:['11111','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','01110'],V:['10001','10001','10001','01010','00100'],
 W:['10001','10001','10101','11011','10001'],X:['10001','01010','00100','01010','10001'],
 Y:['10001','01010','00100','00100','00100'],Z:['11111','00010','00100','01000','11111'],
 "'":['1','1','0','0','0'],':':['0','1','0','1','0'], ' ' :['00','00','00','00','00'],
};
function textWidth(s,k=1){return [...s].reduce((n,ch)=>n+((font[ch]||font[' '])[0].length+1)*k,0)-k}
function pixelText(c,text,x,y,k=1,color='#fff',center=false){
 let xx=Math.round(x-(center?textWidth(text,k)/2:0));
 for(const ch of text){
  const glyph=font[ch]||font[' '];for(let j=0;j<5;j++)for(let i=0;i<glyph[j].length;i++)if(glyph[j][i]==='1')px(c,color,xx+i*k,y+j*k,k,k);
  xx+=(glyph[0].length+1)*k;
 }
}
function newCanvas(w,h,kind){
 // These are retained, immutable pixel recipes. A restored GPU-backed
 // OffscreenCanvas can still have its original size but no artwork. Keep
 // their small raster budget CPU-backed and invalidate on 2D restoration.
 if(typeof document==='undefined')return null;
 const {canvas}=railwayRaster(w,h,kind);return railwayRasterReady(canvas)?canvas:null;
}
const sprites=new Map();
function paintCabinetRows(c,theme,dir,left,top){
 const [palette,rows]=(ROWS[theme]||ROWS.night)[(dir|0)&7];
 for(let y=0;y<rows.length;y++){const row=rows[y];for(let i=0;i<row.length;i+=3)px(c,palette[row[i+2]],left+row[i],top+y,row[i+1],1);}
}
export function drawArcadeCabinet(c,o,time=0){
 const key=o.theme+':'+o.dir;
 let img=sprites.get(key);
 if(!railwayRasterReady(img)){sprites.delete(key);img=newCanvas(SPRITE.w,SPRITE.h,'arcade-cabinet');if(img){const pen=img.getContext('2d');pen.imageSmoothingEnabled=false;paintCabinetRows(pen,o.theme,o.dir,0,0);sprites.set(key,img)}}
 const x=Math.round(o.x-SPRITE.x),y=Math.round(o.y-SPRITE.y);
 if(railwayRasterReady(img))c.drawImage(img,x,y);else paintCabinetRows(c,o.theme,o.dir,x,y);

 // Warm, slow-moving cabinet indicators are attached at their projected
 // control deck, not floating particles. The ambient room remains static.
 const a=(o.dir|0)*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 if(co>.5){
   const shade=Math.floor(time*1.5+(hash(o.x,o.y)%7))%3;
   if(shade===0){const xx=o.x+Math.round(4*co-8*si),yy=o.y+Math.round((4*si+8*co)*.57)-15;
    px(c,'#fff4bd',xx,yy,1,1);}
 }

}
// A projection-compatible, chunky 80s carpet recipe. Bold Memphis arcs,
// comets and diamonds are clustered in restrained violet / petrol colors so
// the native character and the illuminated controls read first.
function carpet(c,x,y,w,h,base='#392d4c',hi='#715478'){
 px(c,'#181a28',x-2,y-2,w+4,h+4);
 px(c,'#44374e',x,y,w,h);px(c,hi,x+1,y+1,w-2,h-2);
 px(c,'#292439',x+2,y+2,w-4,h-4);px(c,base,x+4,y+4,w-8,h-8);
 for(const side of [y+5,y+h-6])px(c,'#54405f',x+5,side,w-10,1);
 c.save();c.beginPath();c.rect(x+6,y+6,w-12,h-12);c.clip();
 // Center the full repeated pattern within each identically sized rug.
 const startX=x+w/2-Math.floor((w-24)/38)*19,startY=y+h/2-Math.floor((h-20)/26)*13;
 for(let yy=startY;yy<y+h-7;yy+=13)for(let xx=startX;xx<x+w-12;xx+=19){
  const n=hash(xx-x,yy-y),sx=xx+(n%5)-3,sy=yy+(n%3)-1,cols=['#bd6590','#5496a6','#8877aa','#bd9066'],col=cols[n%4];
  if(n%4===0){px(c,col,sx,sy,3,1);px(c,col,sx+2,sy+1,3,1);px(c,col,sx+4,sy+2,3,1);px(c,col,sx+6,sy+3,2,1)}
  else if(n%4===1){px(c,col,sx+2,sy-2,1,5);px(c,col,sx,sy,5,1);px(c,'#e2bbbf',sx+2,sy,1,1)}
  else if(n%4===2){px(c,col,sx+2,sy-2,2,1);px(c,col,sx,sy-1,6,1);px(c,col,sx-1,sy,1,2);px(c,col,sx+6,sy,1,1);}
  else{px(c,col,sx+3,sy-2);px(c,col,sx+2,sy-1,3,1);px(c,col,sx+1,sy,5,1);px(c,col,sx+3,sy+1);}
  if(n%3===0)px(c,'#262336',sx+6,sy+5,4,1);
 }
 c.restore();
}
function sign(c){
 // A brass-backed tube sign, attached to the rear brickwork and clear of the
 // machine title cards. Pixelated neon spill is stepped, not blurred.
 const x=204,y=4,w=112,h=25;
 px(c,'#20192c',x-3,y-2,w+6,h+5);px(c,'#7c506e',x-1,y-1,w+2,h+2);
 px(c,'#171827',x,y,w,h);
 px(c,'#31213c',x+2,y+2,w-4,h-4);px(c,'#63466c',x+4,y+3,w-8,1);
 px(c,'#a55180',x+8,y+5,4,14);px(c,'#e299bb',x+9,y+6,2,12);
 px(c,'#387b91',x+w-12,y+5,4,14);px(c,'#8ce4dc',x+w-11,y+6,2,12);
 pixelText(c,"FELIX'S",260,y+5,1,'#f6b0d3',true);pixelText(c,'ARCADE',260,y+11,2,'#458f9e',true);
 pixelText(c,'ARCADE',260,y+10,2,'#a6f1e6',true);
}
function wallPoster(c,x,y,col,kind){
 px(c,'#161623',x-12,y-1,24,23);px(c,'#68566f',x-11,y,22,21);
 px(c,col,x-10,y+1,20,19);px(c,'#25273b',x-9,y+2,18,17);
 if(kind===0){
  px(c,'#efbc75',x-1,y+4,2,13);px(c,'#df815f',x-6,y+10,12,2);
  px(c,'#efa775',x-4,y+7,3,7);px(c,'#efa775',x+1,y+7,3,7);
  px(c,'#27283a',x-3,y+8,2,2);px(c,'#27283a',x+1,y+8,2,2);
 }else if(kind===1){
  for(let q=0;q<3;q++){px(c,['#67d9d0','#bd81bc','#eac481'][q],x-6+q*2,y+5+q*3,12-q*4,1);px(c,'#77a9b1',x-5+q*5,y+13-q*2,1,3);}
 }else{
  for(let q=0;q<4;q++)px(c,col,x-5+q*2,y+7+(q%2)*2,2,6-q%2*2);
  px(c,'#e0d3b0',x-4,y+5,8,1);px(c,'#9aa09c',x-5,y+16,10,1);
 }
 px(c,'#dcd5b6',x-7,y+18,14,1);
}
function floorHub(c){
 const middle=RUGS[1],x=middle.x+middle.w/2,y=middle.y+middle.h/2;
 // Eight-point compass / starburst inlaid in the center aisle. Its strong
 // silhouette and restrained trims establish a distinct visual landmark.
 for(let row=-17;row<=17;row++){
  const width=Math.round(34*Math.sqrt(Math.max(0,1-(row/18)**2))),inner=Math.max(0,width-3);
  px(c,'#201e30',x-width-2,y+row,2*width+5,1);px(c,'#6e526e',x-width,y+row,width*2+1,1);
  px(c,'#32283f',x-inner,y+row,2*inner+1,1);
 }
 for(let i=-12;i<=12;i++){
  const w=Math.max(1,Math.round((13-Math.abs(i))*.57));
  px(c,'#5c8390',x-w,y+i,2*w+1);
 }
 px(c,'#b68c88',x-24,y,49,1);px(c,'#b68c88',x,y-12,1,25);
 px(c,'#dcad8d',x-5,y,11,1);px(c,'#dcad8d',x,y-5,1,11);
 for(const side of [-1,1]){
  for(let i=0;i<10;i++){px(c,'#595376',x+side*(20-i),y-10+i,1,1);px(c,'#595376',x+side*(20-i),y+10-i,1,1);}
 }
}
function paintFloor(c){
 px(c,'#13151f',0,0,B.w,B.h);
 px(c,'#202031',F.left-5,F.top-3,F.right-F.left+10,F.bottom-F.top+9);
 for(let y=F.top;y<F.bottom;y+=16)for(let x=F.left;x<F.right;x+=16){
  const w=Math.min(16,F.right-x),h=Math.min(16,F.bottom-y),even=((x-F.left)/16+(y-F.top)/16)%2;
  const n=hash(x,y);const tint=n%7===0?'#343247':even?'#292c3a':'#303344';
  px(c,tint,x,y,w,h);
  px(c,even?'#363a4c':'#414252',x+1,y+1,Math.max(0,w-3),1);
  px(c,'#252636',x,y+h-1,w,1);if(w>5)px(c,'#252636',x+w-1,y,1,h);
  if(n%5===0){px(c,'#3d3c50',x+3,y+5,5,1);px(c,'#242937',x+6,y+7,4,1)}
  if(n%11===0){px(c,'#574458',x+10,y+11,3,1);px(c,'#3b3c4e',x+9,y+9,4,1)}
 }
 // A charcoal-purple rear wall behind layered walnut molding and a
 // continuously routed two-color tube. The warm fireplace remains distinct.
 px(c,'#211d31',3,0,514,F.top);
 for(let y=3;y<F.top-7;y+=6)for(let n=0,x=-4+(y%12===3?8:0);x<514;n++,x+=16){
  const xx=Math.max(5,x),ww=Math.min(515,x+15)-xx;if(ww<=0)continue;
  px(c,['#332840','#3c3147','#332d43','#41344c'][hash(n,y)%4],xx,y,ww,5);
  px(c,'#49415a',xx,y,Math.max(0,ww-2),1);
 }
 for(const x of [7,510]){px(c,'#191a28',x-4,0,8,F.bottom);px(c,'#68485f',x-3,0,2,F.bottom);px(c,'#96667d',x-1,0,1,F.bottom);px(c,'#365264',x+1,33,2,F.bottom-33);}
 px(c,'#52354f',9,28,502,2);px(c,'#ee99c4',9,29,502,1);
 px(c,'#151927',9,30,502,4);px(c,'#3c6e80',9,33,502,1);
 px(c,'#265561',9,34,502,1);
 for(let i=9;i<511;i+=41){px(c,'#cfad8a',i,31,2,2);px(c,'#513e5b',i,36,2,5);}
 for(const pos of [125,202,328,452]){
  px(c,'#242d3e',pos-16,34,32,14);px(c,'#313d4c',pos-12,34,24,9);px(c,'#3e5160',pos-9,34,18,5);
  px(c,'#80b9bd',pos-7,34,14,1);px(c,'#5f7d89',pos-4,35,8,1);
 }
 // Side-wall blacklight fixtures and ground spill in native pixel bands.
 for(const pos of [78,124,188,244]){
  for(const x of [8,511]){
    const left=x===8?x:x-2;
    px(c,'#211b29',left-2,pos-3,5,15);px(c,'#66556e',left,pos-2,2,13);px(c,'#ba8db3',left,pos+1,1,8);
    const at=x===8?x+2:x-9;px(c,'#423548',at,pos,7,10);px(c,'#533c56',x===8?at:at+3,pos+1,4,8);
  }
 }
 px(c,'#201a27',4,F.bottom,512,9);px(c,'#4f4158',5,F.bottom,510,4);
 px(c,'#9d718b',6,F.bottom+1,508,1);px(c,'#2d6170',6,F.bottom+4,508,1);
 // Tiered wall fixtures, each attached to the brick or rail, not hovering
 // above the play space. Original geometric poster designs evoke the era.
 wallPoster(c,21,4,'#dc9369',0);wallPoster(c,112,3,'#66c4cb',1);
 wallPoster(c,336,3,'#b57fae',2);
 sign(c);
 // Three equally sized horizontal rugs, with matching margins. Their actual
 // layout is authored once; the centered middle starburst marks the social aisle.
 for(const [i,r] of RUGS.entries())carpet(c,r.x,r.y,r.w,r.h,i===1?'#332a42':'#3e2b4c',i===1?'#695577':'#71527b');
 floorHub(c);
 drawArcadeAnnexGround(c);
 // Open center and clear access lanes: no redundant PLAY floor labels.
}
let cachedGround;
export function drawArcadeGround(c){
 if(!railwayRasterReady(cachedGround)){cachedGround=null;const img=newCanvas(B.w,B.h,'arcade-ground');if(img){const pen=img.getContext('2d');paintFloor(pen);cachedGround=img;}}
 if(railwayRasterReady(cachedGround))c.drawImage(cachedGround,0,0);else paintFloor(c);
}
export function drawArcadeShadow(c,o,w,h){
 // Layered support shade and oblique contact shadows. No per-frame noise;
 // the shadow stays grounded beneath the same fixture pivot.
 c.save();c.globalAlpha=.27;px(c,'#101522',o.x-w/2+6,o.y-h/2+3,w,h+3);
 c.globalAlpha=.42;px(c,'#171723',o.x-w/2+2,o.y-h/2+1,w,h);
 c.globalAlpha=.28;px(c,'#141624',o.x-w/2+3,o.y+h/2,w-4,3);c.restore();
}
export function drawArcadeContactShadows(c){
 for(const cab of CABINETS){
  const f=arcadeCabinetFootprint(cab);drawArcadeShadow(c,cab,2*f.hx+3,2*f.hy+3);
  const a=cab.dir*Math.PI/4,fx=-Math.sin(a),fy=Math.cos(a),col=arcadeColor(cab);
  c.save();c.globalAlpha=.065;px(c,col,cab.x+fx*13-15,cab.y+fy*12-5,30,11);
  c.globalAlpha=.105;px(c,col,cab.x+fx*13-12,cab.y+fy*11-4,24,8);
  c.globalAlpha=.145;px(c,col,cab.x+fx*12-8,cab.y+fy*9-2,16,5);c.restore();
 }
 for(const o of FURNITURE)if(o.kind!=='leaderboard')drawArcadeShadow(c,o,o.hx*2+3,o.hy*2+3);
}
// Native chalk lettering uses a compact 3×5 stroke alphabet. Each line is
// individually written, with a slightly uneven baseline and chalk residue.
// Exact names, ranks and full scores are available in the inspectable board.
const chalkGlyphs={
 A:['010','101','111','101','101'],B:['110','101','110','101','110'],
 C:['011','100','100','100','011'],D:['110','101','101','101','110'],
 E:['111','100','110','100','111'],F:['111','100','110','100','100'],
 G:['011','100','101','101','011'],H:['101','101','111','101','101'],
 I:['1','1','1','1','1'],J:['001','001','001','101','010'],
 K:['101','101','110','101','101'],L:['100','100','100','100','111'],
 M:['101','111','111','101','101'],N:['101','111','111','111','101'],
 O:['010','101','101','101','010'],P:['110','101','110','100','100'],
 Q:['010','101','101','111','011'],R:['110','101','110','101','101'],
 S:['011','100','010','001','110'],T:['111','010','010','010','010'],
 U:['101','101','101','101','111'],V:['101','101','101','101','010'],
 W:['101','101','111','111','101'],X:['101','101','010','101','101'],
 Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],
 0:['111','101','101','101','111'],1:['010','110','010','010','111'],
 2:['110','001','010','100','111'],3:['110','001','010','001','110'],
 4:['101','101','111','001','001'],5:['111','100','110','001','110'],
 6:['011','100','111','101','111'],7:['111','001','010','010','010'],
 8:['111','101','111','101','111'],9:['111','101','111','001','110'],
 '-':['000','000','111','000','000'],'.':['000','000','000','000','010'],
 ' ':['000','000','000','000','000']
};
function chalkString(word){return String(word).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();}
function chalkWidth(word){return [...chalkString(word)].reduce((n,ch)=>n+(chalkGlyphs[ch]||chalkGlyphs['-'])[0].length+1,0)-1}
function chalkText(c,word,x,y,col='#d6dac5',center=false){
 const str=chalkString(word);
 let offset=x-(center?Math.floor(chalkWidth(str)/2):0);
 for(let i=0;i<str.length;i++){
  const rows=chalkGlyphs[str[i]]||chalkGlyphs['-'];
  for(let j=0;j<5;j++)for(let k=0;k<rows[j].length;k++)if(rows[j][k]==='1'){
   // One pale chalk grain in a continuous stroke, never a random omission.
   const tone=hash(offset+k,y+j)%17===0?'#a1b4a4':col;px(c,tone,offset+k,y+j);
  }
  offset+=rows[0].length+1;
 }
}
const boardRowsFallback=Object.entries(TITLES).map(([gameId,title])=>({gameId,title,score:null,playerName:'—'}));
function fitScore(score){
 if(score==null||!Number.isFinite(score))return '---';
 if(score<1000000)return String(Math.floor(score));
 for(const [n,unit] of [[1e15,'Q'],[1e12,'T'],[1e9,'B'],[1e6,'M']])if(score>=n)return (score/n).toFixed(score/n<10?1:0)+unit;
 return String(Math.floor(score)).slice(0,6);
}
const slateCache=new Map();
export function drawArcadeLeaderboard(c,board=BOARD,rows=boardRowsFallback){
 // A brass-backed 136 x 32 pixel matrix display bolted flush to the rear
 // brick wall; the walk-up anchor remains at the wall's physical floor edge.
 const entries=boardRowsFallback.map(g=>({...g,...rows?.find?.(r=>r?.gameId===g.gameId),title:g.title}));
 const key=entries.map(r=>[r.gameId,r.score]).join('|');
 const width=136,height=32,left=Math.round(board.x-width/2),top=1;
 const short={'midnight-hunt':'HNT','star-runner':'STR','crystal-stack':'STK','ironwood-siege':'SGE','underhold':'HLD','burrow-blitz':'BLZ','bubble-burrow':'BUB','frog-crossing':'FRG','wilds-duel':'DUL','wildbound-rally':'RLY','prize-claw':'CLW','air-hockey':'HCK','ghost-maze':'GST','sky-squadron':'DRG','ember-vanguard':'EMB','wildwest-pinball':'WSP','jungle-temple-pinball':'JTP','skee-ball':'SKE'};
 const scoreFit=n=>n==null||!Number.isFinite(n)?'---':n<10000?String(Math.floor(n)):n<1000000?Math.floor(n/1000)+'K':fitScore(n);
 function paint(p){
  px(p,'#191824',0,0,width,height);px(p,'#604452',1,1,width-2,height-2);
  px(p,'#d5aa78',2,1,width-4,1);px(p,'#ab825f',1,2,1,height-4);px(p,'#3b303e',width-2,2,1,height-4);px(p,'#302734',2,height-2,width-4,1);
  px(p,'#25323c',3,2,width-6,height-4);px(p,'#373947',4,2,width-8,6);px(p,'#695c63',4,7,width-8,1);
  chalkText(p,'LOCAL RECORDS',width/2,2,'#f1d19c',true);
  for(const x of [4,width-5]){px(p,'#e1b981',x,3,1,1);px(p,'#ad8058',x,height-5,1,1);}
  for(let col=1;col<5;col++)px(p,'#4d5962',3+col*26,8,1,23);
  for(let i=0;i<entries.length;i++){
   const row=entries[i],x=4+(i%5)*26,y=Math.round(9+Math.floor(i/5)*5.5);
   chalkText(p,short[row.gameId]||row.title.slice(0,3),x,y,'#99c9bf');
   const score=scoreFit(row.score),sw=chalkWidth(score);
   const fit=sw>11?score.slice(0,3):score;chalkText(p,fit,x+24-chalkWidth(fit),y,row.score==null?'#7e9295':'#f4d190');
  }
  // Three tiny grounded status lights in the otherwise vacant last row.
  // Remaining final cells are empty: no status light over a score row.
 }
 let cached=slateCache.get(key);
 if(!railwayRasterReady(cached)){slateCache.delete(key);const img=newCanvas(width,height,'arcade-records');if(img){const p=img.getContext('2d');p.imageSmoothingEnabled=false;paint(p);cached=img;if(slateCache.size>=2)slateCache.delete(slateCache.keys().next().value);slateCache.set(key,img);}}
 if(railwayRasterReady(cached))c.drawImage(cached,left,top);
 else paint({set fillStyle(v){c.fillStyle=v;},fillRect(x,y,w,h){c.fillRect(x+left,y+top,w,h);}});
}
export function drawArcadeFurniture(c,o,leaderboardRows,time=0,skeeState=null){
 if(drawArcadeAnnexFurniture(c,o,time,skeeState))return;
 const {x,y}=o;
 const r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 if(o.kind==='leaderboard'){drawArcadeLeaderboard(c,o,leaderboardRows);return;}
 if(o.kind==='stool'){
  r('#272331',-8,-3,16,6);r('#484357',-6,-2,3,8);r('#7b7286',4,-2,2,8);
  r('#292130',-9,-12,18,10);r('#6d3f60',-9,-10,18,8);r('#a44d70',-7,-13,14,10);r('#b9678a',-5,-14,10,3);
  r('#db80a3',-6,-12,11,2);r('#dc9cb1',-5,-12,4,1);r('#632f50',-7,-4,14,2);r('#a4a2a1',-5,1,10,1);
 }else if(o.kind==='air-hockey'){
  // Original native cabinet: wide projected ice-blue table with metal edge,
  // red center line, recessed goal mouths, puck and two distinct mallets.
  r('#171825',-29,1,58,6);r('#293344',-26,-9,6,17);r('#57646b',-24,1,2,7);
  r('#293344',20,-9,6,17);r('#57646b',22,1,2,7);
  r('#30283d',-30,-30,60,30);r('#60405e',-29,-29,58,29);
  r('#b16b88',-28,-28,56,3);r('#342b4a',-28,-3,56,3);
  r('#1c243b',-27,-25,54,24);r('#5f8296',-25,-24,50,21);
  r('#b6e2dd',-23,-23,46,18);r('#e0ede0',-21,-22,42,16);
  r('#a7d2d4',-21,-22,42,2);r('#719fb0',-23,-5,46,1);
  for(let i=-19;i<=19;i+=4)for(let j=-19;j<=-8;j+=4)r('#baccd0',i+(Math.abs(j)%2),j,1,1);
  r('#f4f5db',-24,-25,48,1);r('#6fc8d7',-27,-4,54,1);r('#de8bac',-25,-1,50,1);
  r('#bd536f',0,-22,1,17);
  r('#82adb7',-7,-19,14,1);r('#82adb7',-7,-9,14,1);
  r('#82adb7',-8,-18,1,9);r('#82adb7',7,-18,1,9);
  for(const d of [-1,1]){
   const gx=d*22;r('#192c40',gx-1,-17,3,7);r('#488ea9',gx-2,-18,5,1);
   const mx=d*14,rim=d<0?'#a94c69':'#397fa4',light=d<0?'#f7a2aa':'#80dcdf';
   r(rim,mx-3,-16,7,6);r(light,mx-2,-16,5,2);r(rim,mx-1,-17,3,4);
  }
  r('#7da9b2',3,-12,4,1);r('#26374a',2,-15,4,3);r('#51616a',2,-15,3,1);
  for(let i=-22;i<=22;i+=8)r('#e9989d',i,-2,5,1);


 }else if(o.kind==='cocktail'){
  r('#181923',-17,0,34,5);for(let i=0;i<2;i++){r('#4d4358',-15+i*25,-15,4,18);r('#8e818e',-14+i*25,-14,1,15)}
  r('#181a25',-21,-28,42,22);r('#524568',-20,-29,40,21);r('#6f6083',-18,-28,36,2);
  r('#151f2b',-15,-25,30,12);r('#2b5265',-13,-24,26,10);r('#3a6378',-13,-24,26,1);
  for(let i=0;i<8;i++)r('#e7d884',-11+(i*3)%22,-22+(i*5)%8,1,1);
  r('#428fdd',-12,-24,24,1);r('#428fdd',-13,-24,1,10);r('#428fdd',11,-24,1,10);r('#428fdd',-12,-15,24,1);r('#428fdd',-6,-21,4,4);r('#f4d44e',1,-19,3,3);r('#db789f',6,-21,2,3);
  r('#282433',-20,-13,8,4);r('#e7b5b6',-16,-13,1,2);
  r('#282433',12,-13,8,4);r('#e7b5b6',15,-13,1,2);r('#331f35',-19,-8,38,2);
  r('#bba3b3',-16,-26,32,1);r('#70c3c2',-18,-7,36,1);
  r('#273649',-11,-22,3,1);r('#b0e0cb',-9,-21,3,1);r('#e5ba95',8,-20,2,2);
 }else if(o.kind==='counter'){
  r('#272230',-28,-21,56,25);r('#563e51',-26,-20,52,21);
  r('#886079',-25,-19,50,2);r('#3c354a',-22,-14,44,10);
  r('#8fb9a6',-25,-17,50,1);r('#b66d85',-25,0,50,1);
  for(let i=-25;i<24;i+=3)r('#51384b',i,-5,1,5);
  for(let i=0;i<4;i++){r('#715875',-21+i*12,-13,10,8);r('#bb9876',-19+i*12,-12,5,1)}
  pixelText(c,'PRIZES',x,y-9,1,'#d9bc92',true);
  r('#251e2e',-30,-26,60,6);r('#74536e',-29,-27,58,5);r('#b28a90',-28,-26,56,1);
  r('#242934',-20,-32,14,4);r('#6d8692',-18,-35,11,6);r('#c7d1bd',-16,-34,6,1);
  // Token trays, rolls and score tickets on the support surface.
  for(let i=0;i<7;i++)r(i%2?'#d8adb3':'#efd7a0',1+i*3,-29+i%2,2,2);
  r('#342a37',-3,-29,13,3);r('#ab8271',-1,-31,9,2);r('#e1c590',1,-31,5,1);r('#789ca0',20,-34,7,8);r('#c2e3ce',21,-35,5,1);
 }else if(o.kind==='vending'){
  r('#171b28',-12,-44,24,46);r('#4d687b',-11,-43,22,42);
  r('#5db3c7',-9,-42,18,1);r('#142534',-8,-36,16,25);r('#75aaa7',-7,-35,14,15);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){r(['#dbb48a','#b45e8d','#85b9ba'][i],-5+i*5,-33+j*6,3,4);r('#f5e0c6',-5+i*5,-33+j*6,1,1)}
  r('#232939',-6,-10,12,5);r('#d0ac88',8,-24,2,6);r('#27333e',-9,-2,18,3);
  r('#e0b089',-8,-39,16,2);r('#e0e4b9',-5,-38,10,1);r('#c0eadf',-7,-34,1,20);
  r('#8ad5cb',-9,-1,18,1);
 }else if(o.kind==='bench'){
  r('#302833',-25,-3,50,6);r('#83707c',-23,-2,3,8);r('#675564',20,-2,3,8);
  r('#40303f',-25,-14,50,12);r('#88476d',-23,-15,46,11);r('#c47c9f',-22,-14,44,2);
  r('#6a3656',-22,-5,44,2);for(const a of [-11,0,11]){r('#a35780',a,-12,1,7);r('#6a3656',a,-7,1,1);}
  r('#bc7797',-21,-14,42,1);r('#e0a4be',-20,-14,11,1);r('#b4929f',-23,5,46,1);
  if(o.residentBed){
   // A lived-in improvised couch-bed, not a new footprint or another usable
   // seat: faded red upholstery, small soft pillow, folded personal blanket.
   r('#302733',-23,-15,47,13);r('#7c4a63',-22,-14,45,11);
   r('#aa6d89',-21,-14,42,2);r('#673d52',-22,-4,44,2);
   r('#493b3a',-23,-16,15,12);r('#a99a81',-22,-16,13,11);
   r('#dac9a9',-21,-17,11,9);r('#efe0bb',-20,-16,8,2);
   r('#a29888',-22,-7,13,2);r('#75635c',-9,-14,1,7);
   r('#334b50',13,-15,10,12);r('#668785',14,-14,8,10);r('#8eb0a4',15,-14,6,2);
   r('#415e60',14,-8,8,2);r('#a4b7a3',14,-5,8,1);r('#374c50',14,-4,9,2);
  }
 }
}
export function drawArcadeCabinetMarquee(c,cabinet){
 // Rear-facing machines sit alongside the new display bay. Compact lettering
 // and offset tabs stay connected to their silhouette without covering the
 // blackboard or the neighboring cabinet's full name.
 const bottom=cabinet.y>250,compact=bottom||cabinet.id==='prize-claw'||cabinet.kind==='pinball'||cabinet.kind==='skee-ball',title=cabinet.title.toUpperCase(),half=Math.ceil(((compact?chalkWidth(title):textWidth(title))+6)/2);
 const x=Math.max(half+4,Math.min(B.w-half-4,cabinet.x+(cabinet.id==='wildbound-rally'?-21:cabinet.id==='wilds-duel'?-6:cabinet.id==='prize-claw'?4:cabinet.id==='midnight-hunt'?-20:cabinet.id==='crystal-stack'?-6:cabinet.id==='underhold'?-24:cabinet.id==='ironwood-siege'?6:0)));
 const y=Math.max(2,cabinet.y-(cabinet.id==='underhold'?82:cabinet.kind==='cocktail'||cabinet.kind==='air-hockey'?39:cabinet.kind==='pinball'?58:cabinet.kind==='skee-ball'?101:61));
 px(c,'#1b1928',x-half,y-1,half*2,11);px(c,arcadeColor(cabinet),x-half+1,y,half*2-2,9);
 px(c,'#332236',x-half+2,y+1,half*2-4,7);
 if(compact)chalkText(c,title,x,y+2,arcadeColor(cabinet),true);else pixelText(c,title,x,y+2,1,arcadeColor(cabinet),true);
 if(x!==cabinet.x){
  const a=Math.min(x,cabinet.x),b=Math.max(x,cabinet.x);
  px(c,'#49384a',a,y+10,b-a+1,1);px(c,arcadeColor(cabinet),cabinet.x,y+10,1,3);
 }
}
export function drawArcadeHearth(c,time=0,{lit=true,travel=false}={}){
 // A native 54×52 arcade CRT at the exact old fireplace anchor. The fire
 // remains visibly inside its curved screen; it is not burning physical logs.
 const x=HEARTH.x,y=HEARTH.y;
 const r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 c.save();
 if(lit){
  c.globalAlpha=travel?.24:.11;
  r('#3a8ce2',-30,-5,60,14);r('#74d6f1',-20,-4,40,10);c.globalAlpha=1;
 }
 // Grounded stand and stepped plastic casing: brighter left/top rim, dark
 // right and underside. Same solid footprint, safe landing and depth.
 r('#151722',-27,-1,54,9);r('#302b43',-23,-44,46,43);
 r('#171827',-25,-40,50,39);r('#776a8b',-23,-43,46,2);
 r('#5b516c',-25,-39,2,36);r('#413b54',23,-39,2,36);
 r('#2a293d',-23,-40,46,38);r('#494358',-22,-40,44,2);
 r('#1a1d2d',-23,-5,46,5);r('#695978',-21,0,42,2);
 r('#292233',-20,2,40,3);r('#746781',-21,2,42,1);
 // Curved tube glass: stepped corners and a reflected edge.
 r('#141a27',-21,-35,35,28);r('#101b2c',-19,-38,31,3);
 r('#32475b',-20,-36,33,1);r('#26394d',-21,-33,1,22);
 r('#0b182b',-19,-35,31,26);r('#0d2039',-18,-34,29,23);
 r('#183954',-19,-12,30,2);
 r('#466477',-17,-34,9,1);r('#2c465e',-18,-33,1,5);
 // Side speaker and small illuminated tuner LED, a readable CRT silhouette.
 r('#191d29',15,-35,7,25);r('#625a74',15,-36,7,1);
 for(let row=0;row<7;row++)r('#454356',16,-33+row*3,5,1);
 r('#8288ac',16,-8,5,3);r(lit?(travel?'#d5faff':'#69d4f8'):'#322945',17,-8,2,1);
 // Screen content lives inside this step-corner glass opening. All flames
 // use coherent blue clusters, with distinct dark/medium/core ramps.
 if(lit){
  c.save();c.beginPath();c.rect(x-19,y-34,31,24);c.clip();
  const tick=Math.floor(time*12),base=travel?7:0;
  r('#153853',-18,-15,29,4);
  r('#2c76ba',-17,-14,27,3);r('#60c4fa',-12,-13,17,2);
  const cols=['#2559ab','#348de1','#78d9ff','#e2faff'];
  for(let i=0;i<5;i++){
   const a=-16+i*6,height=9+i%2*3+Math.round((Math.sin(tick*.63+i*1.7)+1)*2)+base,lean=Math.round(Math.sin(tick*.48+i)*2);
   for(let row=0;row<height;row++){
    const width=Math.max(1,6-Math.floor(row*5/height)),bias=Math.round(lean*row/height);
    r(cols[0],a-Math.floor(width/2)+bias,-13-row,width,1);
    if(width>=3)r(cols[row<height*.55?2:1],a-Math.floor((width-2)/2)+bias,-13-row,width-2,1);
    if(row<height*.42&&width>=4)r(cols[3],a+bias,-13-row,1,1);
   }
  }
  // Fixed low-opacity CRT scan rows, plus 2 emissive sparks within the glass.
  c.globalAlpha=.17;for(let line=-34;line<=-12;line+=3)r('#061423',-19,line,31,1);
  c.globalAlpha=1;
  for(let i=0;i<2;i++){const a=(tick+i*8)%15;r(i?'#b7eeff':'#67b9e8',-10+i*11+Math.floor(a/4),-16-a,1,1);}
  c.restore();
 }
 // A tiny recessed power label above the appliance replaces the old stone
 // mantel rune. Integrated into casing; no extra floating effect above it.
 r('#211d2e',-9,-48,18,5);r('#665b7e',-8,-47,16,3);
 r('#273e59',-5,-47,10,3);r('#77ddfa',-2,-47,1,3);r('#77ddfa',-2,-47,4,1);
 c.restore();
}
export function drawArcadeAttract(c,o,time=0){
 const tick=Math.floor(time*5),phase=((tick%12)+12)%12;
 if(o.kind==='cocktail'){
  // Tiny moving pellet runner and pursuer stay inside the horizontal glass.
  const x=o.x,y=o.y;
  px(c,'#172d44',x-11,y-23,22,8);
  for(let i=0;i<6;i++)px(c,'#ead68b',x-10+i*3,y-20,1,1);
  px(c,'#f1d25d',x-10+phase,y-21,2,2);px(c,'#da82af',x+8-phase,y-18,2,2);return;
 }
 if(o.kind!=='cabinet')return;
 const a=o.dir*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 if(co<.5)return; // rear and edge projections cannot see the screen
 const point=(x,z,col)=>px(c,col,o.x+Math.round(x*co-6*si),o.y+Math.round((x*si+6*co)*.57)-z,1,1);
 // Projection is exactly the cabinet's voxel face. Keep the moving pixels
 // in the bezel's central 12x5 area; no offscreen canvas or game simulation.
 const colors={night:'#edb173',star:'#a4f3e4',circuit:'#e4b0f7',moss:'#a9e8a5',race:'#eb9c75',burrow:'#ffd39a',bubble:'#d9c5ff',frog:'#a6e8a9',duel:'#f4a0ae',treasure:'#ead787',claw:'#b5e9e7'};
 const col=colors[o.theme]||'#e7d9ac';
 if(o.theme==='circuit'){
  const z=37-(phase%5);for(const x of [-2,-1,0])point(x,z,col);point(0,z-1,col);
 }else if(o.theme==='star'){
  const x=phase-6;point(x,33,col);point(x-1,32,col);point(x+1,32,col);point(Math.max(-6,Math.min(6,6-phase)),37,'#f6d79a');
 }else if(o.theme==='bubble'){
  const z=33+phase%5;point(-3,z,col);point(-2,z+1,col);point(-1,z,col);point(-2,z-1,col);
 }else if(o.theme==='race'){
  const x=phase%5-2;point(x,33,col);point(x+1,33,col);point(x,34,'#fde8b6');
 }else{
  const x=phase-6;point(x,35,col);point(x,34,col);point(x,33,col);point(x+1,34,'#f9e4c9');
 }
}
export function drawArcadeAmbient(c,time,party=[]){
 // Bounded deterministic dust: 12 overhead motes and at most three fading
 // footfall flecks per moving explorer. No timers/particles allocated.
 c.save();
 for(let i=0;i<12;i++){
  const x=24+(i*43)%472+Math.sin(time*.24+i)*7,y=65+(i*53)%220+Math.cos(time*.31+i)*4;
  c.globalAlpha=.10+.07*(1+Math.sin(time*.63+i));px(c,'#e5b9ac',x,y);
 }
 for(const p of party){if(!p.moving||p.hp<=0||p.room)continue;
  for(let i=0;i<3;i++){const q=(time*3+i*.3)%1;c.globalAlpha=(1-q)*.23;
   px(c,'#c1afad',p.x+Math.sin(i*2.4+time)*q*8,p.y+2+q*5);
  }
 }
 for(const x of [125,202,328,452]){
  const glow=.045+.025*Math.sin(time*.8+x);
  c.globalAlpha=glow;px(c,'#9cddd4',x-9,34,18,5);
 }
 c.restore();
}
export function drawArcadeMapFixtures(c){
 // Actual room and cabinet silhouettes used for radar/base capture. Never
 // depend on a stale surface map for this separately partitioned room.
 drawArcadeGround(c);drawArcadeContactShadows(c);
 const list=[...CABINETS.map(c=>({...c,depth:c.y+arcadeCabinetFootprint(c).hy})),...FURNITURE.map(f=>({...f,depth:f.y+f.hy}))].sort((a,b)=>a.depth-b.depth);
 for(const o of list){if(o.kind==='cabinet'){drawArcadeCabinet(c,o);}else drawArcadeFurniture(c,o);}
 drawArcadeHearth(c,0,{lit:true});
}
