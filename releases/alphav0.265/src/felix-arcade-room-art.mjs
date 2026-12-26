import {FELIX_ARCADE_BOUNDS as B,FELIX_ARCADE_FLOOR as F,FELIX_ARCADE_CABINETS as CABINETS,FELIX_ARCADE_FURNITURE as FURNITURE,FELIX_ARCADE_HEARTH as HEARTH,arcadeCabinetFootprint,arcadeCabinetAccess} from './felix-arcade-layout.mjs';
import {CABINET_SPRITE_SIZE as SPRITE,CABINET_SPRITE_ROWS as ROWS} from './felix-arcade-cabinet-pixels.mjs';

const px=(c,col,x,y,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const hash=(a,b)=>((Math.imul(a+17,1664525)^Math.imul(b+19,1013904223))>>>0);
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
function newCanvas(w,h){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 return null;
}
const sprites=new Map();
function paintCabinetRows(c,theme,dir,left,top){
 const [palette,rows]=(ROWS[theme]||ROWS.night)[(dir|0)&7];
 for(let y=0;y<rows.length;y++){const row=rows[y];for(let i=0;i<row.length;i+=3)px(c,palette[row[i+2]],left+row[i],top+y,row[i+1],1);}
}
export function drawArcadeCabinet(c,o){
 const key=o.theme+':'+o.dir;
 let img=sprites.get(key);
 if(!img){img=newCanvas(SPRITE.w,SPRITE.h);if(img){const pen=img.getContext('2d');pen.imageSmoothingEnabled=false;paintCabinetRows(pen,o.theme,o.dir,0,0);sprites.set(key,img)}}
 const x=Math.round(o.x-SPRITE.x),y=Math.round(o.y-SPRITE.y);
 if(img)c.drawImage(img,x,y);else paintCabinetRows(c,o.theme,o.dir,x,y);
 if(o.id==='crystal-stack'&&o.dir===0){
  px(c,'#432c57',o.x-14,o.y-46,28,9);px(c,'#a668b4',o.x-14,o.y-46,28,1);
  pixelText(c,'STACK',o.x,o.y-44,1,'#fff1ce',true);
 }
 if(o.id==='prize-claw'){
  const X=o.x,Y=o.y,r=(col,a,b,w,h)=>px(c,col,X+a,Y+b,w,h);
  // Clear glass chamber, visible side pane and transparent-looking highlights.
  r('#111c29',-14,-53,29,34);r('#5d7f89',-13,-52,27,32);r('#284752',-11,-50,23,28);
  r('#48757f',-11,-50,2,28);r('#86b3ba',-12,-51,1,30);
  r('#406674',10,-50,3,28);r('#94ccd0',12,-50,1,28);
  r('#345766',-9,-49,18,24);r('#416d78',-8,-48,16,2);
  r('#142a39',-10,-26,21,5);r('#d7b983',-10,-25,20,2);
  // Metal rail and recognizable three-pronged claw suspended over prizes.
  r('#829a9d',-8,-47,17,2);r('#dae1c9',-7,-47,14,1);
  r('#b7bca9',0,-46,1,8);r('#263540',-3,-39,7,3);r('#d4d5ba',-2,-39,5,2);
  r('#b6c9ba',-4,-36,2,4);r('#b6c9ba',3,-36,2,4);r('#d9ddcb',-3,-32,2,1);r('#d9ddcb',2,-32,2,1);
  // Distinct prizes read at native zoom; ruby, soft green charm, golden chest.
  r('#aa4c79',-9,-30,6,4);r('#f3a1b7',-8,-31,4,2);r('#75ad81',-1,-29,5,3);r('#bbedd0',0,-30,3,2);
  r('#956136',6,-31,5,5);r('#e9bf6d',6,-31,5,1);r('#f6dda2',8,-29,1,2);
  r('#c7f0e8',-9,-48,1,6);r('#82adbc',-8,-47,1,3);
  r('#633d5c',-14,-55,29,4);r('#cc88af',-13,-54,27,1);r('#f5d0ae',-5,-53,11,1);
  r('#4c324a',-14,-22,29,4);r('#d9949d',-13,-22,27,1);
 }

}
function carpet(c,x,y,w,h){
 px(c,'#202035',x-2,y-2,w+4,h+4);
 px(c,'#5b3e69',x,y,w,h);px(c,'#261d3a',x+2,y+2,w-4,h-4);px(c,'#432b57',x+5,y+5,w-10,h-10);
 c.save();c.beginPath();c.rect(x+6,y+6,w-12,h-12);c.clip();
 for(let yy=y+9;yy<y+h-7;yy+=16)for(let xx=x+9;xx<x+w-7;xx+=21){
  const n=hash(xx,yy),sx=xx+(n%5),sy=yy+(n%3),cols=['#f986ad','#69bbc2','#b08ac4','#dfa56e'];
  if(n%3===0){px(c,cols[n%4],sx,sy,3,1);px(c,cols[n%4],sx+2,sy+1,3,1);px(c,cols[n%4],sx+4,sy+2,3,1)}
  else if(n%3===1){px(c,cols[n%4],sx+2,sy-2,1,5);px(c,cols[n%4],sx,sy,5,1)}
  else{px(c,cols[n%4],sx+2,sy-2);px(c,cols[n%4],sx+1,sy-1,3,1);px(c,cols[n%4],sx,sy,5,1)}
  px(c,'#6b437d',sx+2,sy+4,3,1);px(c,'#242139',sx+7,sy+7,4,1);
 }
 c.restore();
}
function sign(c){
 // Original neon tubing, painted into the native pixel grid. Two color clusters
 // per tube instead of a noisy blurred high-res text effect.
 const x=186,y=7,w=148,h=26;
 px(c,'#101321',x-2,y-2,w+4,h+4);px(c,'#60567d',x,y,w,h);
 px(c,'#251f3c',x+2,y+2,w-4,h-4);px(c,'#47305b',x+4,y+4,w-8,h-8);
 px(c,'#b071ac',x+5,y+3,w-10,1);px(c,'#56a9bd',x+5,y+h-4,w-10,1);
 pixelText(c,"FELIX'S",260,y+6,1,'#f6a1d6',true);pixelText(c,'ARCADE',260,y+13,2,'#76e8e4',true);
}
function paintFloor(c){
 px(c,'#13151f',0,0,B.w,B.h);
 px(c,'#1d1d2d',F.left-5,F.top-3,F.right-F.left+10,F.bottom-F.top+9);
 for(let y=F.top;y<F.bottom;y+=16)for(let x=F.left;x<F.right;x+=16){
  const w=Math.min(16,F.right-x),h=Math.min(16,F.bottom-y),even=((x-F.left)/16+(y-F.top)/16)%2;
  px(c,even?'#292e3b':'#303543',x,y,w,h);
  px(c,even?'#363b49':'#3b4050',x+1,y+1,Math.max(0,w-3),1);
  if(hash(x,y)%6===0)px(c,'#4b485a',x+5,y+9,3,1);
  px(c,'#242837',x,y+h-1,w,1);
  const n=hash(x+2,y+11);
  if(n%5===0){px(c,'#353746',x+3,y+5,5,1);px(c,'#282a39',x+6,y+7,4,1)}
  if(n%11===0){px(c,'#564959',x+11,y+12,2,1);px(c,'#3b3c4e',x+10,y+10,3,1)}

 }
 // Neon-coated black brick and polished brass bumper rails. The lower wall
 // remains a thin visible edge, just as in the native lobby.
 px(c,'#211d31',3,0,514,F.top);
 for(let y=3;y<F.top-6;y+=6)for(let n=0,x=-4+(y%12===3?8:0);x<514;n++,x+=16){
  const xx=Math.max(5,x),ww=Math.min(515,x+15)-xx;if(ww<=0)continue;
  px(c,['#332840','#3c3147','#332d43','#41344c'][hash(n,y)%4],xx,y,ww,5);
  px(c,'#49415a',xx,y,Math.max(0,ww-2),1);
 }
 px(c,'#151724',3,F.top-5,514,5);px(c,'#9c537d',8,F.top-5,504,1);
 px(c,'#4d536a',8,F.top-2,504,1);
 // Layered skirting / edging in slate rather than a flat border.
 for(let x=15;x<505;x+=13){const n=hash(x,31);px(c,n%4===0?'#956d7b':'#51445c',x,31,Math.min(8,n%8+2),1);if(n%3===0)px(c,'#292030',x+3,29,1,2);}
 for(const x of [2,511]){px(c,'#171722',x,3,7,310);px(c,'#55435c',x+2,3,2,308);px(c,'#785e83',x+4,34,1,275)}
 px(c,'#171722',4,F.bottom,512,9);px(c,'#50455e',5,F.bottom,510,3);px(c,'#75657a',6,F.bottom+1,508,1);
 for(const x of [115,405]){px(c,'#1e172b',x-24,10,49,15);px(c,'#4e4b67',x-23,11,47,13);px(c,'#27323f',x-22,12,45,11);px(c,'#6da9bc',x-20,14,40,1);pixelText(c,x===115?'TOKENS':'PRIZES',x,16,1,x===115?'#f4d491':'#98dff0',true);}
 sign(c);
 // Original wall posters and colored light accents: the empty wall has
 // arcade score motifs, not branding taken from a real franchise.
 for(const [x,color] of [[18,'#dc9369'],[167,'#70bbca'],[337,'#db81b6'],[495,'#f2cf83']]){
  px(c,'#191826',x-9,9,18,20);px(c,color,x-7,10,14,17);px(c,'#27253f',x-6,11,12,15);
  if(x===18||x===495){px(c,color,x-5,16,10,2);px(c,color,x-3,12,6,10);px(c,'#27253f',x-3,17,2,2);px(c,'#27253f',x+2,17,2,2)}
  else{px(c,color,x-2,12,4,12);px(c,color,x-4,16,8,2);px(c,'#e3d7b8',x,13,1,5)}
 }
 // Distinct cabinet gallery lane and centered main attract rug. Distances
 // leave an actor-sized aisle between the rugs and every furniture footprint.
 carpet(c,88,97,350,43);carpet(c,226,139,68,88);carpet(c,83,227,355,27);
 // Three playable cabinets use matching brass-edged inlays.
 for(const cabinet of CABINETS.filter(o=>o.playable)){
  const a=arcadeCabinetAccess(cabinet),f={x:a.x-cabinet.x,y:a.y-cabinet.y};const norm=Math.hypot(f.x,f.y)||1;const x=cabinet.dir?a.x+f.x/norm*8:cabinet.x,y=cabinet.dir?a.y+f.y/norm*8-9:cabinet.y;const color=cabinet.theme==='star'?'#70c2c2':cabinet.theme==='circuit'?'#db81b6':cabinet.theme==='moss'?'#8ec69c':'#f6d093';
  const h=cabinet.dir?18:30;px(c,'#392748',x-21,y,42,h);px(c,'#bd8c62',x-21,y,42,1);px(c,color,x-21,y+h-1,42,1);
  pixelText(c,'PLAY',x,y+(cabinet.dir?7:21),1,color,true);
 }
 // Raised counter brick facing and room exits are purely scenery; hearth has
 // the room's own reachable network exit.
}
let cachedGround;
export function drawArcadeGround(c){
 if(!cachedGround){const img=newCanvas(B.w,B.h);if(img){const pen=img.getContext('2d');paintFloor(pen);cachedGround=img;}}
 if(cachedGround)c.drawImage(cachedGround,0,0);else paintFloor(c);
}
export function drawArcadeShadow(c,o,w,h){
 // Quantized cast contact with a little separation. Lighting is room-source
 // dependent, but attached props reuse this stable ground anchor.
 c.save();c.globalAlpha=.43;px(c,'#171723',o.x-w/2+4,o.y-h/2+3,w,h);c.globalAlpha=.28;px(c,'#1a1825',o.x-w/2+7,o.y+h/2-1,w-3,3);c.restore();
}
export function drawArcadeContactShadows(c){
 for(const cab of CABINETS){
  const f=arcadeCabinetFootprint(cab);drawArcadeShadow(c,cab,2*f.hx+3,2*f.hy+3);
  const a=cab.dir*Math.PI/4,fx=-Math.sin(a),fy=Math.cos(a);
  const col={night:'#e16a72',star:'#73d9e2',circuit:'#d67aad',moss:'#82c49d',race:'#e29777',treasure:'#d4b26c',ice:'#91abd2'}[cab.theme];
  c.save();c.globalAlpha=.11;px(c,col,cab.x+fx*13-12,cab.y+fy*10-3,24,7);
  c.globalAlpha=.15;px(c,col,cab.x+fx*12-8,cab.y+fy*9-2,16,4);c.restore();
 }
 for(const o of FURNITURE)drawArcadeShadow(c,o,o.hx*2+3,o.hy*2+3);
}
export function drawArcadeFurniture(c,o){
 const {x,y}=o;
 const r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 if(o.kind==='stool'){
  r('#272331',-8,-3,16,6);r('#484357',-6,-2,3,8);r('#7b7286',4,-2,2,8);
  r('#433147',-9,-12,18,10);r('#a44d70',-8,-13,16,10);r('#db80a3',-7,-12,14,2);r('#632f50',-7,-4,14,2);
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
  r('#bd536f',0,-22,1,17);
  r('#82adb7',-7,-19,14,1);r('#82adb7',-7,-9,14,1);
  r('#82adb7',-8,-18,1,9);r('#82adb7',7,-18,1,9);
  for(const d of [-1,1]){
   const gx=d*22;r('#192c40',gx-1,-17,3,7);r('#488ea9',gx-2,-18,5,1);
   const mx=d*14,rim=d<0?'#a94c69':'#397fa4',light=d<0?'#f7a2aa':'#80dcdf';
   r(rim,mx-3,-16,7,6);r(light,mx-2,-16,5,2);r(rim,mx-1,-17,3,4);
  }
  r('#26374a',2,-15,4,3);r('#51616a',2,-15,3,1);
  for(let i=-22;i<=22;i+=8)r('#e9989d',i,-2,5,1);
  r('#281e32',-29,-37,58,9);r('#738296',-28,-36,56,1);
  pixelText(c,'AIR HOCKEY',x,y-35,1,'#e9e7a3',true);
 }else if(o.kind==='cocktail'){
  r('#181923',-17,0,34,5);for(let i=0;i<2;i++){r('#4d4358',-15+i*25,-15,4,18);r('#8e818e',-14+i*25,-14,1,15)}
  r('#181a25',-21,-28,42,22);r('#524568',-20,-29,40,21);r('#6f6083',-18,-28,36,2);
  r('#151f2b',-15,-25,30,12);r('#2b5265',-13,-24,26,10);r('#3a6378',-13,-24,26,1);
  for(let i=0;i<8;i++)r(i%3?'#68a9b4':'#f7d483',-11+(i*7)%22,-22+(i*5)%8,1,1);
  r('#282433',-20,-13,8,4);r('#e7b5b6',-16,-13,1,2);
  r('#282433',12,-13,8,4);r('#e7b5b6',15,-13,1,2);r('#331f35',-19,-8,38,2);
 }else if(o.kind==='counter'){
  r('#272230',-28,-21,56,25);r('#563e51',-26,-20,52,21);
  r('#886079',-25,-19,50,2);r('#3c354a',-22,-14,44,10);
  for(let i=0;i<4;i++){r('#715875',-21+i*12,-13,10,8);r('#bb9876',-19+i*12,-12,5,1)}
  r('#251e2e',-30,-26,60,6);r('#74536e',-29,-27,58,5);r('#b28a90',-28,-26,56,1);
  r('#242934',-20,-32,14,4);r('#6d8692',-18,-35,11,6);r('#c7d1bd',-16,-34,6,1);
  // Token trays, rolls and score tickets on the support surface.
  for(let i=0;i<7;i++)r(i%2?'#d8adb3':'#efd7a0',1+i*3,-29+i%2,2,2);
 }else if(o.kind==='vending'){
  r('#171b28',-12,-44,24,46);r('#4d687b',-11,-43,22,42);
  r('#5db3c7',-9,-42,18,1);r('#142534',-8,-36,16,25);r('#75aaa7',-7,-35,14,15);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){r(['#dbb48a','#b45e8d','#85b9ba'][i],-5+i*5,-33+j*6,3,4);r('#f5e0c6',-5+i*5,-33+j*6,1,1)}
  r('#232939',-6,-10,12,5);r('#d0ac88',8,-24,2,6);r('#27333e',-9,-2,18,3);
 }else if(o.kind==='bench'){
  r('#302833',-25,-3,50,6);r('#83707c',-23,-2,3,8);r('#675564',20,-2,3,8);
  r('#40303f',-25,-14,50,12);r('#88476d',-23,-15,46,11);r('#c47c9f',-22,-14,44,2);
  r('#6a3656',-22,-5,44,2);for(const a of [-8,8])r('#a35780',a,-12,1,7);
 }
}
export function drawArcadeCabinetMarquee(c,cabinet){
 // Above the playable cabinet, a clear custom sign; other machines do not
 // masquerade as the available arcade game. Drawn in fixture depth pass.
 const x=Math.max(43,Math.min(477,cabinet.x+(cabinet.id==='crystal-stack'?-6:cabinet.id==='ironwood-siege'?6:0))),y=cabinet.y-61,title=cabinet.title.toUpperCase();
 const half=Math.ceil((textWidth(title)+6)/2);
 px(c,'#1b1928',x-half,y-1,half*2,11);px(c,'#814165',x-half+1,y,half*2-2,9);
 px(c,'#332236',x-half+2,y+1,half*2-4,7);pixelText(c,title,x,y+2,1,cabinet.theme==='star'?'#98dff0':cabinet.theme==='circuit'?'#ffb9ec':cabinet.theme==='moss'?'#b6ecab':'#ffd891',true);
}
export function drawArcadeHearth(c,time=0,{lit=true,travel=false}={}){
 // Solid native stone footprint, fitted arcade surround, readable magical
 // hearth rather than a generic glowing square. Green only uses original
 // pixel clusters with a stronger effect during transit.
 const x=HEARTH.x,y=HEARTH.y;
 const r=(col,a,b,w,h)=>px(c,col,x+a,y+b,w,h);
 c.save();
 if(lit){c.globalAlpha=travel?.25:.12;r('#63c593',-31,-5,62,19);r('#5fdca8',-19,-8,38,18);c.globalAlpha=1;}
 r('#181622',-27,-1,54,9);r('#2c292f',-24,-43,48,45);
 const stone=['#66545d','#7e6570','#8e727b','#594956','#9b7e7d'];
 for(let row=0;row<7;row++)for(let col=-1;col<6;col++){
  const yy=-42+row*6,xx=-23+col*9+(row%2?5:0),left=Math.max(-23,xx),right=Math.min(23,xx+8);
  if(right<=left)continue;r(stone[hash(row,col)%stone.length],left,yy,right-left,5);r('#ad8a8a',left,yy,Math.max(0,right-left-2),1);
 }
 // Arch jambs and dark opening; charcoal firebox has curved stepped crown.
 r('#393137',-19,-30,38,31);r('#1b2229',-15,-24,30,25);r('#1b2229',-11,-28,22,5);r('#1b2229',-8,-30,16,3);
 r('#b18c82',-23,-30,6,30);r('#67515b',17,-30,6,30);r('#d5a58e',-22,-31,4,3);
 r('#b88e7e',-16,-30,32,2);r('#80656b',-15,-28,30,1);
 r('#332c37',-27,-44,54,7);r('#9b7c80',-25,-46,50,6);r('#bd9a91',-23,-46,46,2);
 r('#6d5266',-26,-38,52,3);
 r('#9e827a',-22,0,44,3);r('#4d3c43',-20,3,40,2);r('#3d3037',-14,-3,28,3);
 r('#b0754c',-12,-4,24,2);
 // Bright linked rune set in a small teal/brass plaque above the mantle.
 r('#362b3a',-8,-52,16,7);r('#b7a27c',-7,-51,14,5);r('#24474a',-5,-50,10,3);r('#9ee8c2',-1,-50,1,3);r('#9ee8c2',-1,-50,3,1);
 if(lit){
  const t=Math.floor(time*10);
  for(let i=0;i<5;i++){
   const a=-11+i*5,height=7+((t+i*7)%5)+(travel?8:0),lean=(t+i)%3-1;
   const cols=['#176356','#2ab587','#8ae9a8','#daffd6'];
   for(let j=0;j<height;j++){
    const width=Math.max(1,5-Math.floor(j*4/height)),bias=Math.round(lean*j/height);
    r(cols[Math.min(2,Math.floor(j*3/height))],a-width/2+bias,-4-j,width,1);
    if(j<height*.55&&width>=3)r(cols[3],a+bias,-4-j,1,1);
   }
  }
  for(let i=0;i<3;i++){const q=(t+i*7)%19;r(i%2?'#c8f8bf':'#64c9a1',-10+((i*11+t)%21),-12-q,1,1);}
 }
 c.restore();
}
export function drawArcadeMapFixtures(c){
 // Actual room and cabinet silhouettes used for radar/base capture. Never
 // depend on a stale surface map for this separately partitioned room.
 drawArcadeGround(c);drawArcadeContactShadows(c);
 const list=[...CABINETS.map(c=>({...c,depth:c.y+arcadeCabinetFootprint(c).hy})),...FURNITURE.map(f=>({...f,depth:f.y+f.hy}))].sort((a,b)=>a.depth-b.depth);
 for(const o of list)o.kind==='cabinet'?drawArcadeCabinet(c,o):drawArcadeFurniture(c,o);
 for(const cabinet of CABINETS)if(cabinet.playable)drawArcadeCabinetMarquee(c,cabinet);
 drawArcadeHearth(c,0,{lit:true});
}
