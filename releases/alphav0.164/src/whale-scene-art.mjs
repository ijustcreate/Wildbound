import {WHALE_HULL,WHALE_WATER} from './whale-layout.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {drawFlooRune,knowsFloo} from './floo-knowledge.mjs';

export const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
export const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
export const line=(c,color,x,y,u,v,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);
export function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;
 for(let row=-Math.ceil(ry);row<=ry;row++){
  const half=Math.floor(rx*Math.sqrt(Math.max(0,1-row*row/(ry*ry))));
  if(half)c.fillRect(Math.round(x-half),Math.round(y+row),half*2+1,1);
 }
}
// Smooth authored contours are rasterized once at the scene's native grid.
export function contour(points,closed=true){
 const result=[],n=points.length;
 for(let i=0;i<(closed?n:n-1);i++){
  const at=j=>points[closed?(j+n)%n:Math.max(0,Math.min(n-1,j))];
  const [a,b,d,e]=[at(i-1),at(i),at(i+1),at(i+2)];
  for(let k=0;k<8;k++){
   const t=k/8,t2=t*t,t3=t2*t;
   result.push([0,1].map(j=>Math.round(.5*(2*b[j]+(-a[j]+d[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t2+(-a[j]+3*b[j]-3*d[j]+e[j])*t3))));
  }
 }
 return result;
}
const soft=(c,color,points)=>poly(c,color,contour(points));
const curve=(c,color,points,width=1)=>{const p=contour(points,false);for(let i=1;i<p.length;i++)line(c,color,...p[i-1],...p[i],width);};
const hash=(x,y)=>{let n=Math.imul(x+193,374761393)^Math.imul(y+73,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n>>>0)/4294967295;};
const caches=new Map();
function cached(c,key,paint){
 let canvas=caches.get(key);
 if(!canvas){canvas=document.createElement('canvas');canvas.width=960;canvas.height=600;paint(canvas.getContext('2d'));caches.set(key,canvas);}
 c.drawImage(canvas,0,0);
}
export const boatBob=time=>Math.round(Math.sin(time*.62)*1.5+Math.sin(time*1.13)*.5);
const chamber=[[28,319],[49,199],[100,105],[236,56],[455,49],[684,63],[825,119],[899,213],[925,330],[891,447],[801,521],[623,557],[391,558],[195,541],[83,468]];
const water=WHALE_WATER;
export function whaleWaterClip(c,rise=0){
 c.beginPath();const points=contour(water.map(([x,y])=>[480+(x-480)*(1+rise*.025),310+(y-310)*(1+rise*.05)]));points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
}
function chamberBase(c){
 r(c,0,0,960,600,'#101821');
 soft(c,'#1e1b28',chamber);
 soft(c,'#352332',chamber.map(([x,y])=>[480+(x-480)*.98,300+(y-300)*.97]));
 soft(c,'#4b2e3e',chamber.map(([x,y])=>[480+(x-480)*.94,300+(y-300)*.91]));
 soft(c,'#663b49',chamber.map(([x,y])=>[480+(x-480)*.89,300+(y-300)*.83]));
 // Uneven muscular folds wrap into the cavity. Each has a shaded underside,
 // warm upper plane and broken wet ridge; no regularly spaced teeth.
 const folds=[[76,268,49,109,-.45],[124,163,72,91,-.3],[227,109,93,61,-.2],[372,94,89,53,.15],[510,94,88,50,-.1],[659,117,77,62,.2],[786,163,65,85,.3],[850,261,52,105,.4]];
 for(const [x,y,rx,ry,angle] of folds){
  const shape=[[x-rx*.62,y+ry*.5],[x-rx*.8,y-ry*.25],[x-rx*.3,y-ry*.72],[x+rx*.35,y-ry*.64],[x+rx*.75,y-ry*.12],[x+rx*.5,y+ry*.54],[x,y+ry*.7]];
  soft(c,'#392435',shape);
  soft(c,'#77454f',shape.map(([u,v])=>[x+(u-x)*.79-4,y+(v-y)*.83-5]));
  soft(c,'#955e61',[[x-rx*.45,y-ry*.34],[x-rx*.15,y-ry*.55],[x+rx*.27,y-ry*.48],[x+rx*.43,y-ry*.18],[x+rx*.16,y-ry*.29],[x-rx*.18,y-ry*.27],[x-rx*.27,y+ry*.25],[x-rx*.42,y+ry*.38]]);
  curve(c,'#ba7e79',[[x-rx*.42,y-ry*.2],[x-rx*.22,y-ry*.45],[x+rx*.13,y-ry*.48]],2);
  curve(c,'#593344',[[x+rx*.16,y-ry*.2],[x+rx*.29,y+ry*.1],[x+rx*.12,y+ry*.42]],3);
  for(let j=0;j<3;j++)curve(c,'#593444',[[x-rx*.45+j*12,y-ry*.5],[x-rx*.25+j*12,y-ry*.25],[x-rx*.3+j*14,y]],1);
 }
 soft(c,'#122b35',water.map(([x,y])=>[480+(x-480)*1.04,310+(y-310)*1.08]));
 soft(c,'#21454b',water);
 soft(c,'#1a3b43',water.map(([x,y])=>[480+(x-480)*.95,320+(y-320)*.85]));
 soft(c,'#183740',[[190,276],[252,207],[389,188],[642,188],[756,250],[803,353],[739,433],[545,467],[330,442],[219,381]]);
 // The lower lip overlaps the water, exposing its thickness toward the camera.
 for(const [x,y,rx] of [[112,444,64],[213,491,79],[346,511,86],[493,520,89],[639,514,83],[764,482,73],[842,414,50]]){
  soft(c,'#241f2d',[[x-rx,y],[x-rx*.65,y+29],[x,y+44],[x+rx*.7,y+27],[x+rx,y-10],[x+rx*.4,y+5],[x-rx*.3,y+8]]);
  soft(c,'#593442',[[x-rx,y-6],[x-rx*.4,y+14],[x+rx*.2,y+21],[x+rx*.8,y-2],[x+rx,y-14],[x+rx*.2,y+7],[x-rx*.45,y+1]]);
  curve(c,'#8c555b',[[x-rx*.82,y-4],[x-rx*.3,y+8],[x+rx*.13,y+13],[x+rx*.63,y-1]],3);
  curve(c,'#b37971',[[x-rx*.53,y+1],[x-rx*.18,y+7]],1);
 }
 // Rear throat is recessed behind a wet, raised rim.
 soft(c,'#080e19',[[858,178],[891,214],[915,300],[910,382],[875,450],[850,429],[864,355],[854,282],[842,218]]);
 curve(c,'#4b4651',[[857,181],[875,237],[875,311],[881,371],[864,430]],9);
 curve(c,'#71908a',[[857,199],[865,246],[864,299],[872,355],[865,400]],3);
 // Old wreckage embedded in the lining gives scale and history.
 for(const [x,y] of [[172,470],[706,154],[768,455]]){
  poly(c,'#232a2b',[[x-24,y-4],[x+27,y+3],[x+20,y+12],[x-28,y+5]]);
  line(c,'#6b6250',x-22,y-4,x+26,y+2,5);line(c,'#9a8a6a',x-20,y-5,x+18,y,1);
  line(c,'#3c4644',x+8,y-4,x+8,y+7,3);
 }
}
export function paintWhaleChamber(c){cached(c,'chamber-v2',chamberBase);}

export function drawWhaleWater(c,time,tide){
 c.save();whaleWaterClip(c,tide.strength);
 if(tide.strength>.02){c.globalAlpha=tide.strength*.4;r(c,50,100,850,440,'#3f6d67');c.globalAlpha=1;}
 // Broad banks of reflected light flex with the whale, leaving a quiet deep center.
 for(let band=0;band<4;band++){
  const y=173+band*93,shift=Math.sin(time*.7+band*.8)*(8+tide.strength*6);
  soft(c,band%2?'#294f501a':'#3d686011',[[105,y+shift],[290,y-17+shift],[502,y+13-shift],[753,y-8],[858,y+20+shift],[740,y+30],[484,y+33-shift],[231,y+8+shift]]);
 }
 // Curved broken wave crests move coherently downstream, with a lee behind the hull.
 const speed=17+86*tide.strength;
 for(let i=0;i<47;i++){
  const seed=hash(i,19),x=82+(seed*780+time*speed)%790,y=150+hash(i,37)*330+Math.sin(time*.8+seed*7)*7;
  if(x>308&&x<609&&y>135&&y<438)continue;
  const length=10+hash(i,61)*35;
  curve(c,i%6===0?'#7fa99a88':'#497b7780',[[x,y],[x+length*.4,y-2],[x+length,y+1]],i%8===0?2:1);
  if(i%5===0)r(c,x+length+4,y+1,3,1,'#638e83');
 }
 // Foam bends around the bow and curls into two downstream eddies.
 for(const [cx,cy,rx,ry] of [[325,384,33,12],[616,371,38,14],[682,416,61,18],[782,280,44,14]]){
  for(let j=0;j<3;j++){
   const points=[];for(let i=0;i<11;i++){const a=i*.14+time*.32+j*2.1;points.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}
   curve(c,j===0?'#7ea79a99':'#467671aa',points,1);
  }
 }
 if(tide.strength>.08){
  for(let i=0;i<8;i++){
   const x=95+(time*130+i*109)%786,y=198+i%3*118;
   curve(c,'#b4cbb299',[[x,y-15],[x+8,y],[x+5,y+20],[x+13,y+31]],2);
   curve(c,'#729e91',[[x-5,y-11],[x+2,y+5],[x-2,y+18]],1);
  }
 }
 c.restore();
 for(let i=0;i<17;i++){
  const y=212+i*12,phase=(time*(1.4+tide.strength*2)+i*.21)%1;
  curve(c,i%3===0?'#aac3b2':'#658e87',[[851,y],[863+phase*11,y+4],[879+phase*13,y+11]],i%4===0?2:1);
 }
}

function timber(c,x,y,w,h,variant=0){
 const shades=['#79543a','#896143','#926b48','#805b3d'];
 r(c,x,y,w,h,'#3e302b');r(c,x+1,y+1,w-2,h-2,shades[variant%4]);r(c,x+2,y+1,w-4,1,'#b48b5a');
 for(let j=0;j<3;j++){const left=x+4+hash(variant*7,j)*Math.max(1,w-18),length=5+hash(j,variant)*Math.min(22,w*.3);r(c,left,y+3+j*2,length,1,j===1?'#64462f':'#a67b50');}
}
function barrel(c,x,y){
 oval(c,x,y+11,15,6,'#152c2f99');
 soft(c,'#382e27',[[x-10,y-15],[x+9,y-15],[x+13,y-5],[x+11,y+10],[x-10,y+11],[x-13,y-5]]);
 for(let i=0;i<5;i++){const u=x-9+i*4;r(c,u,y-12,3,22,['#745137','#9d7248','#b08955','#8a603d','#61432f'][i]);}
 oval(c,x,y-13,11,5,'#ae8656');oval(c,x,y-13,8,3,'#755135');
 for(const v of [y-7,y+6]){r(c,x-12,v,24,3,'#3e4d4c');r(c,x-10,v,18,1,'#84918a');r(c,x-8,v+1,2,1,'#c8c3a0');}
 r(c,x-1,y-15,3,2,'#3c342b');
}
function lantern(c,x,y,lit=true){
 line(c,'#333d3b',x,y-20,x,y-12,2);oval(c,x,y-11,4,2,'#a28b55');
 r(c,x-5,y-10,10,13,'#263632');r(c,x-3,y-8,6,9,lit?'#d68c41':'#515e52');
 if(lit){r(c,x-2,y-7,3,6,'#f9d889');r(c,x-1,y-6,2,4,'#fff0bf');}
 for(const u of [x-5,x+4])r(c,u,y-9,1,11,'#ae955b');r(c,x-6,y+2,12,2,'#534d37');
}
function planter(c,x,y,w,variant){
 r(c,x-1,y+13,w+4,5,'#342c27');r(c,x,y,w,16,'#533d2c');r(c,x+2,y+2,w-4,9,'#252a24');
 r(c,x,y+12,w,4,'#987347');r(c,x+2,y+12,w-4,1,'#c8a676');
 for(const u of [x+3,x+w-6]){r(c,u,y+1,3,14,'#514c38');r(c,u,y+3,2,1,'#b6a779');}
 for(let i=0;i<4;i++){
  const u=x+9+i*(w-14)/4,v=y+5;
  line(c,'#70935b',u,v,u+1,v-12,2);
  soft(c,'#3b6749',[[u,v-5],[u-9,v-13],[u-8,v-18],[u-2,v-15],[u+1,v-8]]);
  soft(c,'#78a666',[[u,v-8],[u+4,v-19],[u+11,v-20],[u+9,v-13],[u+2,v-5]]);
  line(c,'#b0c589',u+2,v-9,u+7,v-16,1);
  if(variant&&i%2===0){oval(c,u-5,v-10,3,3,'#c48848');r(c,u-6,v-12,2,1,'#e3b66c');}
 }
 // Grow fixture has a suspended housing, end caps, and two fluorescent tubes.
 for(const u of [x+5,x+w-5])line(c,'#4a554b',u,y-39,u,y-29,1);
 r(c,x-3,y-30,w+6,6,'#283c38');r(c,x-1,y-30,w+2,1,'#8b9b77');
 r(c,x+2,y-28,w-4,2,'#d1f3c1');r(c,x+3,y-25,w-6,1,'#7eb196');
}
function cabinInside(c){
 // Vertical back lining and floor stay on separate material/value planes.
 r(c,350,171,208,131,'#342b29');
 for(let y=209;y<300;y+=9)for(let x=355;x<550;x+=49)timber(c,x,y,49,9,(x+y)%4);
 for(let x=354;x<554;x+=16){r(c,x,165,15,48,'#70523a');r(c,x+1,165,2,46,'#9b7851');r(c,x+13,165,2,46,'#4a392d');}
 r(c,349,162,210,5,'#342c27');r(c,351,161,205,2,'#b19060');
 for(const x of [350,550]){r(c,x,167,6,136,'#3b3029');r(c,x+1,167,2,132,'#be9b68');}
 // Bunk: shaped pillow, folded quilt, timber frame and turned feet.
 r(c,366,226,39,63,'#322b28');r(c,368,225,35,57,'#5e695a');r(c,370,231,31,46,'#4a7880');
 r(c,371,244,29,22,'#36606c');r(c,371,246,29,2,'#7ba4a0');
 r(c,373,249,2,13,'#587e7b');r(c,384,250,2,13,'#587e7b');r(c,396,249,2,13,'#587e7b');
 soft(c,'#d4caaa',[[371,228],[377,225],[396,226],[400,230],[398,237],[374,237]]);
 line(c,'#f0e2bf',374,227,396,228,1);r(c,370,275,31,4,'#709392');
 for(const y of [225,282]){r(c,364,y,43,5,'#775134');r(c,365,y,40,1,'#bb925d');}
 for(const x of [365,401])r(c,x,285,4,7,'#4a382a');
 planter(c,369,194,61,0);planter(c,481,194,61,1);
 // Floor rug gives a welcoming warm center and visible walking route.
 r(c,421,263,80,28,'#433a31');r(c,423,264,76,25,'#806147');r(c,426,266,70,21,'#4d6d68');
 for(const y of [268,282])r(c,428,y,66,2,'#bf9e68');
 for(let x=426;x<497;x+=5){r(c,x,263,2,2,'#b89a6d');r(c,x,289,2,2,'#b89a6d');}
 // Reading table, an open journal, mug and pepper jar, all above their shadows.
 oval(c,520,264,20,7,'#25302a77');
 for(const x of [510,531])r(c,x,247,3,20,'#533b29');
 soft(c,'#573d2b',[[504,238],[537,238],[541,245],[537,254],[505,254],[502,248]]);
 soft(c,'#ab7d4d',[[504,236],[537,236],[540,242],[536,250],[506,249],[502,244]]);
 line(c,'#d1a56c',506,237,535,237,1);
 poly(c,'#c4bc94',[[510,240],[519,239],[524,241],[531,240],[531,247],[523,248],[519,246],[511,247]]);
 line(c,'#716c52',521,241,521,247,1);r(c,514,242,4,1,'#8a8865');r(c,525,243,4,1,'#8a8865');
 oval(c,534,237,3,2,'#ded3a8');r(c,532,237,5,5,'#bca876');r(c,534,236,2,2,'#544a36');
 r(c,511,231,5,7,'#785438');r(c,512,231,4,2,'#c2a371');r(c,512,235,3,2,'#d5c6a1');
 // Shelf, chart, rope clock and hanging herb bundles.
 r(c,457,174,17,23,'#392e29');r(c,459,176,13,18,'#b4a578');
 line(c,'#6d876a',461,179,469,185,1);line(c,'#6d876a',469,185,464,191,1);
 for(const x of [361,546]){line(c,'#7b7755',x,168,x,183,1);soft(c,'#74835a',[[x,178],[x-4,187],[x-2,192],[x+4,189]]);}
 r(c,411,221,10,3,'#49392b');r(c,413,214,5,7,'#7c9474');r(c,414,213,3,2,'#a9b58b');
}
function cabinOutside(c){
 // Front wall with a recessed doorway, glazed windows and a small covered stoop.
 r(c,347,264,210,46,'#362b28');
 for(let y=267;y<307;y+=7){r(c,350,y,204,6,y%2?'#745137':'#815a3d');r(c,351,y,202,1,'#a57d50');}
 for(const x of [366,497]){
  r(c,x-3,273,36,27,'#3b3027');r(c,x-1,274,32,23,'#aa8652');r(c,x+2,276,26,18,'#524f38');
  r(c,x+3,277,24,16,'#c19045');r(c,x+4,278,10,14,'#ead08a');
  r(c,x+13,276,2,18,'#634b32');r(c,x+1,284,28,2,'#765336');
  line(c,'#f8dda0',x+4,279,x+11,279,1);r(c,x-3,297,37,4,'#4e3b2c');r(c,x-2,297,34,1,'#c49a62');
 }
 r(c,435,277,37,34,'#221f23');r(c,433,276,4,37,'#c39b66');r(c,470,276,4,37,'#6b4e34');r(c,434,273,40,4,'#b08451');
 poly(c,'#70523a',[[439,280],[450,283],[450,310],[439,309]]);line(c,'#af8958',440,281,449,284,1);r(c,446,297,2,2,'#dfbd77');
 for(let y=308;y<317;y+=4){r(c,430,y,49,4,'#493a2c');r(c,430,y,49,1,'#c29c65');}
 // Arched repaired sheet-metal roof. Broad lit planes, subtle seams, patched panels.
 const roof=[[335,174],[350,139],[380,120],[526,125],[553,146],[570,178],[566,274],[340,273]];
 soft(c,'#182b30',roof.map(([x,y])=>[x+4,y+5]));soft(c,'#2d4b4b',roof);
 soft(c,'#436b64',[[340,173],[356,143],[383,127],[521,131],[549,151],[564,179],[559,263],[345,264]]);
 soft(c,'#5b7e6b',[[347,165],[365,143],[387,133],[517,136],[540,151],[549,171],[548,201],[351,198]]);
 for(let x=356;x<560;x+=27){line(c,'#294a47',x,168,x-4,262,1);line(c,'#6e8e78',x+1,169,x-3,261,1);}
 for(const [x,y,w,h] of [[365,176,42,32],[476,220,50,29],[520,153,24,32]]){
  poly(c,'#294742',[[x,y],[x+w,y+2],[x+w-2,y+h],[x-2,y+h-1]]);
  poly(c,'#6c8069',[[x+2,y+1],[x+w-1,y+3],[x+w-3,y+h-2],[x,y+h-2]]);
  for(const [u,v] of [[x+3,y+4],[x+w-5,y+5],[x+2,y+h-5],[x+w-5,y+h-4]])r(c,u,v,2,2,'#b0b18a');
 }
 curve(c,'#a3aa80',[[349,165],[373,139],[389,133],[516,137],[539,150]],2);
 line(c,'#142d31',342,267,565,268,5);line(c,'#77967c',343,265,562,266,2);
 // Chimney is built on the rear roof plane, with a cap and soot down its leeward face.
 r(c,431,143,23,25,'#2c3c3b');r(c,433,138,18,26,'#64716a');r(c,434,139,5,22,'#8b9180');
 r(c,429,135,26,5,'#303e3d');r(c,431,134,22,2,'#acaa8a');r(c,436,137,13,3,'#1a2a2b');
}
function boatBase(c,inside){
 const hull=WHALE_HULL;
 soft(c,'#102932',hull.map(([x,y])=>[x+9,y+14]));
 soft(c,'#292d2c',hull);
 // Curved hull strakes wrap around a full rounded stern. Near face has 25px depth.
 for(let i=0;i<5;i++){
  const f=i/5;
  soft(c,['#332e29','#4a352b','#63432e','#805735','#946b42'][i],hull.map(([x,y])=>[453+(x-453)*(1-f*.025),y+24-i*5]));
 }
 const deck=contour([[331,188],[345,155],[381,121],[452,105],[519,122],[555,158],[578,199],[578,354],[561,382],[527,400],[454,411],[383,398],[350,380],[332,349]]);
 poly(c,'#9b744a',deck);
 c.save();c.beginPath();deck.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 for(let y=114,row=0;y<416;y+=9,row++)for(let x=300+(row%3)*21;x<600;x+=66)timber(c,x,y,66,9,(row+Math.floor(x/66))%4);
 // Wear follows the walking route from the ladder to the doorway.
 for(let j=0;j<12;j++){const x=444+hash(j,7)*99,y=320+hash(j,11)*44;r(c,x,y,5+hash(j,2)*11,1,'#c0965c');}
 c.restore();
 const rim=contour([[329,188],[344,154],[380,119],[452,103],[520,120],[558,158],[581,199],[581,355],[562,386],[530,404],[454,415],[382,402],[347,383],[329,350]]);
 for(let i=1;i<rim.length;i++)line(c,'#3d332a',...rim[i-1],...rim[i],5);
 for(let i=1;i<rim.length;i++)line(c,'#bd9561',rim[i-1][0]-1,rim[i-1][1]-2,rim[i][0]-1,rim[i][1]-2,2);
 for(const [x,y] of [[334,312],[335,365],[373,398],[530,400],[576,370],[581,311]]){
  r(c,x-2,y-19,5,21,'#483b2d');r(c,x-2,y-19,2,18,'#bb9561');r(c,x-3,y-21,7,3,'#d1ad73');
 }
 for(const [x,y,u,v] of [[334,348,335,365],[335,365,373,398],[373,398,425,412],[481,412,530,400],[530,400,576,370],[581,311,581,331]]){
  line(c,'#4c3c2b',x,y-14,u,v-14,4);line(c,'#c9a16b',x,y-16,u,v-16,1);
 }
 // Rope fenders, mooring cleats and tide-stained lower strakes.
 for(const [x,y] of [[328,274],[585,267],[348,390]]){
  oval(c,x,y,5,12,'#342f28');oval(c,x-1,y-1,3,10,'#9b8f65');
  for(let v=y-8;v<y+9;v+=4)r(c,x-3,v,6,1,'#5b6049');line(c,'#ac9f72',x,y-13,x-1,y-22,1);
 }
 for(let i=0;i<7;i++){const x=377+i*24,y=423+Math.sin(i*.5)*5;r(c,x,y,14,2,'#35504a');r(c,x+4,y+2,7,2,'#3b6356');}
 // Hull nameboard sits on the transom, not the water.
 poly(c,'#322e28',[[416,420],[487,420],[484,430],[420,429]]);r(c,420,421,62,1,'#bd9a60');
 c.font='7px monospace';c.textAlign='center';c.fillStyle='#d4c090';c.fillText('WAYFARER',452,428);
 if(inside)cabinInside(c);else cabinOutside(c);
 // Salvage chest and barrel frame a clear route across the aft deck.
 oval(c,389,354,27,7,'#29352b77');
 r(c,367,335,44,20,'#533b2a');soft(c,'#9d7345',[[367,335],[371,326],[405,326],[411,335]]);
 r(c,369,337,40,1,'#bc975e');for(const x of [372,400]){r(c,x,328,4,26,'#45534b');r(c,x,329,1,24,'#9eaa8a');}
 r(c,386,337,7,8,'#382f27');r(c,387,337,5,6,'#b59555');r(c,389,339,1,3,'#4a422b');
 barrel(c,542,341);
 // Neatly coiled rope and a slung fishing net with repaired knots.
 for(let i=0;i<4;i++)oval(c,381,378,12-i*2,5-i*.7,i%2?'#847951':'#b5a775');
 for(let i=0;i<6;i++)curve(c,'#9f9972',[[465+i*9,363],[464+i*9,377],[469+i*8,390]],1);
 for(let j=0;j<4;j++)curve(c,'#7d815f',[[464,364+j*7],[486,368+j*7],[514,364+j*8]],1);
 line(c,'#b69d68',502,355,521,317,2);line(c,'#476358',521,317,524,369,1);
 // Ladder has thickness, rope bindings, uneven water marks and a visible deck gate.
 for(const x of [573,593]){line(c,'#3b3a2d',x+2,326,x+5,390,5);line(c,'#b79b61',x,326,x+3,389,3);line(c,'#e0c184',x-1,326,x+2,370,1);}
 for(let y=332;y<387;y+=9){line(c,'#473e2c',574,y+2,596,y+2,4);line(c,y>370?'#6f8b6c':'#d6ba7d',574,y,595,y,2);}
 for(const [x,y] of [[574,333],[594,333],[575,359],[595,359]]){r(c,x-2,y,5,1,'#7c7753');r(c,x-2,y+3,5,1,'#7c7753');}
 lantern(c,341,308);lantern(c,566,308);
}
export function paintWayfarer(c,time,inside,p){
 cached(c,inside?'boat-in-v2':'boat-out-v2',pen=>boatBase(pen,inside));
 if(inside){
  c.save();c.translate(440,245);drawFlooHearth(c,time,false,true,!!p.field?.whaleFire,p.whalePoke==null?0:Math.max(0,1.4-time+p.whalePoke));drawFlooRune(c,17,-38,knowsFloo(p,'whale-boat'));c.restore();
 }
}
export function wayfarerLights(c,time,inside,fire){
 for(const [x,y,rx,ry,color] of [[342,314,56,28,'#d1a5550b'],[567,313,54,29,'#d1a5550b'],...(inside?[[397,203,39,31,'#a6d6a30c'],[511,203,39,31,'#a6d6a30c']]:[[381,298,36,30,'#d8a24e08'],[513,298,36,30,'#d8a24e08']])]){
  for(let i=3;i>0;i--)oval(c,x,y,rx*i/3,ry*i/3,color);
 }
 if(inside&&fire)for(let i=3;i>0;i--)oval(c,441,249,30*i/3,18*i/3,'#f6af540c');
}
export function whaleAtmosphere(c,time,tide,inside,fire){
 // Condensation falls from folds and makes expanding rings in the water.
 for(const [i,x,y] of [[0,187,174],[1,730,177],[2,107,328],[3,802,413]]){
  const phase=(time*.31+i*.29)%1;
  if(phase<.72){r(c,x,y-28+phase*38,1,3,'#8daba488');r(c,x,y-29+phase*38,1,1,'#b5c6ad');}
  else{const radius=(phase-.72)*35;curve(c,'#7fa79a88',[[x-radius,y],[x,y+radius*.32],[x+radius,y]],1);}
 }
 if(!inside&&fire)for(let i=0;i<5;i++){
  const phase=(time*.18+i*.2)%1,x=443+Math.sin(phase*5+i)*4+phase*13,y=132-phase*43;
  oval(c,x,y,3+phase*7,2+phase*4,'#99aaa520');
 }
 // Subtle, moving reflection under the ladder makes the safe route legible.
 for(let j=0;j<6;j++){const y=397+j*4;line(c,'#c8aa6c22',564+Math.sin(time+j)*3,y,590-j*2,y,1);}
}

export function paintWhaleCabin(c,time,p){
 r(c,340,158,225,160,"#261e1b");cabinInside(c);c.save();c.translate(440,245);drawFlooHearth(c,time,false,true,!!p.field?.whaleFire,p.whalePoke==null?0:Math.max(0,1.4-time+p.whalePoke));drawFlooRune(c,17,-38,knowsFloo(p,"whale-boat"));c.restore();
}
