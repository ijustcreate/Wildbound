// Authored at the 960x600 room grid. Palette/planes follow the native pirate ship.
import {r,poly,line,oval,contour,paintWhaleCabin} from './whale-scene-art.mjs';
import {applyWhaleBoat} from './whale-fluid.mjs';
import {WHALE_BARREL} from './whale-layout.mjs';
const C={ink:'#202c2e',hull:['#352c29','#50372b','#735036','#946b45'],deck:['#76543b','#886647','#9a7852'],rail:'#b39463',cloth:['#877f69','#aea58b','#d3c6a5','#e4d8b9']};
const curved=(c,color,p)=>poly(c,color,contour(p));
const stroke=(c,color,p,w=1)=>{const v=contour(p,false);for(let i=1;i<v.length;i++)line(c,color,...v[i-1],...v[i],w);};
const caches=new Map();
function cached(c,id,paint){let s=caches.get(id);if(!s){s=document.createElement('canvas');s.width=960;s.height=600;paint(s.getContext('2d'));caches.set(id,s);}c.drawImage(s,0,0);}
function lantern(c,x,y){line(c,'#584a35',x,y-14,x,y-7,1);r(c,x-4,y-7,9,13,'#302e28');r(c,x-2,y-5,5,9,'#cd9449');r(c,x-1,y-4,3,6,'#f5d89b');r(c,x-5,y+5,11,2,'#987b4b');r(c,x-4,y-8,9,2,'#b19663');}
function barrel(c,x,y){oval(c,x,y+9,12,4,'#26333177');r(c,x-10,y-15,21,24,'#533e2c');for(let i=0;i<5;i++)r(c,x-8+i*4,y-14,3,22,['#765337','#a17c4d','#997347','#805b3b','#65472f'][i]);oval(c,x,y-15,10,4,'#b3935e');oval(c,x,y-15,7,2,'#685438');for(const v of [y-8,y+5]){r(c,x-10,v,21,3,'#414b47');r(c,x-9,v,17,1,'#859084');}}
function chest(c,x,y){r(c,x-17,y-13,34,20,'#443727');r(c,x-15,y-12,30,17,'#7d6540');curved(c,'#ae8d55',[[x-17,y-13],[x-12,y-20],[x+12,y-20],[x+17,y-13]]);for(const u of [x-12,x+9]){r(c,u,y-18,3,24,'#46524a');r(c,u,y-18,1,24,'#a9b28b');}r(c,x-3,y-10,6,7,'#c1a26a');r(c,x-1,y-8,2,3,'#433b2d');}
function hull(c){
 const rim=[[240,190],[335,215],[452,232],[588,237],[730,262],[792,283],[779,340],[745,369],[548,359],[410,327],[300,278]];
 curved(c,'#071c23aa',rim.map(([x,y])=>[x+8,y+53]));
 // Continuous strakes wrap the keel; no outlines around each tiny board.
 for(let i=6;i>=0;i--){const d=i*8;curved(c,C.hull[Math.min(3,Math.floor((6-i)/2))],rim.map(([x,y])=>[530+(x-530)*(1-i*.012),y+d]));}
 curved(c,'#202f2b',[[304,313],[408,366],[553,398],[738,414],[782,368],[756,386],[549,387],[412,354]]);
 const deck=contour(rim);poly(c,'#6c5038',deck);c.save();c.beginPath();deck.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 for(let i=0;i<18;i++){const y=218+i*10;poly(c,C.deck[i%3],[[240,y],[810,y+83],[810,y+91],[240,y+8]]);line(c,'#54422f',240,y+9,810,y+92,1);
  for(let j=0;j<5;j++){const x=276+j*109+(i%3)*25,v=y+(x-240)*83/570;line(c,'#5b4933',x,v,x,v+7,1);if((i+j)%3===0)line(c,'#b49867',x+10,v+3,x+28,v+5,1);}}
 c.restore();stroke(c,'#302d26',rim,5);stroke(c,'#b69663',rim.map(([x,y])=>[x,y-2]),2);
 // Raised prow and bow spar give a clear vessel silhouette.
 line(c,'#392e26',256,208,186,158,9);line(c,'#9c784a',256,205,186,155,5);line(c,'#d0b37b',254,203,187,153,1);
 line(c,'#b39c70',188,159,306,241,1);lantern(c,195,190);
 for(const [x,y]of [[269,216],[338,244],[409,265],[718,285],[781,295]]){r(c,x-2,y-12,5,16,'#5a422c');r(c,x-2,y-12,2,14,'#b89968');}
 // Paired oars lashed to the side.
 for(let j=0;j<2;j++){line(c,'#3e3329',389,342+j*7,605,389+j*4,5);line(c,'#ae8952',389,340+j*7,605,387+j*4,2);poly(c,'#997343',[[587,380+j*4],[620,385+j*4],[629,394+j*4],[604,392+j*4]]);}
 chest(c,699,320);
 for(let j=0;j<4;j++)oval(c,361,270,12-j*2,5-j*.7,j%2?'#8f8056':'#bcac79');
 for(let i=0;i<5;i++){line(c,'#87917a',563+i*8,354,558+i*7,388,1);line(c,'#87917a',560,359+i*7,593,363+i*6,1);}for(const x of [562,579,596])oval(c,x,386,3,3,'#c39c58');
}
function cabin(c){
 // Full-size timber cabin anchored to the existing aft door.
 c.save();c.translate(590,316);c.scale(1.14,1.25);c.translate(-590,-316);
 poly(c,'#3c3129',[[505,242],[655,260],[714,240],[713,313],[655,335],[505,302]]);
 for(let j=0;j<8;j++){const y=247+j*7;poly(c,j%2?'#805c3c':'#745236',[[507,y],[654,y+20],[654,y+26],[507,y+6]]);line(c,'#a17d50',508,y,653,y+20,1);}
 poly(c,'#553f2d',[[655,260],[714,240],[713,313],[655,335]]);
 for(let j=0;j<8;j++)line(c,'#8c6942',658,265+j*8,710,247+j*8,1);
 // Low arched timber roof, broad light-facing plane and a shaded eave.
 curved(c,'#28312d',[[499,241],[518,221],[579,216],[678,227],[721,244],[661,267],[505,248]]);
 curved(c,'#9b7a4e',[[503,237],[525,221],[579,220],[673,231],[711,243],[657,259],[510,243]]);
 for(let i=0;i<10;i++){const x=511+i*16;line(c,i%3===0?'#c2a26a':'#5e4b33',x,239+(x-511)*.13,x+19,221+(x-511)*.11,1);}
 stroke(c,'#c6a36d',[[504,238],[547,220],[579,220],[674,231]],2);line(c,'#473a29',509,247,656,267,4);
 poly(c,'#222a28',[[578,266],[608,270],[608,316],[578,310]]);line(c,'#bf9862',577,265,577,311,3);line(c,'#6f5035',609,270,609,318,3);
 poly(c,'#8f6a40',[[581,269],[591,274],[591,312],[581,310]]);r(c,587,293,2,2,'#dbc68b');
 poly(c,'#372f27',[[620,272],[650,277],[650,303],[620,298]]);poly(c,'#ba8b44',[[623,275],[647,279],[647,300],[623,296]]);
 poly(c,'#edc878',[[624,277],[633,279],[633,294],[624,293]]);line(c,'#655035',635,277,635,299,2);line(c,'#665035',621,286,649,291,2);
 // Workbench, cup, wood chips and carving tools.
 for(const x of [512,546])r(c,x,290,3,21,'#463927');poly(c,'#be955d',[[505,282],[550,290],[555,297],[510,290]]);poly(c,'#725233',[[510,290],[555,297],[554,302],[510,295]]);
 r(c,519,277,5,8,'#697e70');r(c,520,277,3,2,'#d2c599');for(let i=0;i<3;i++)line(c,'#b6b8a4',535+i*4,287+i,538+i*4,281+i,1);
 for(let i=0;i<6;i++)line(c,'#c6a76f',519+i*4,311+i%3*2,523+i*4,313+i%3*2,1);
 lantern(c,516,273);lantern(c,612,282);
 r(c,668,221,12,22,'#414842');r(c,670,219,7,21,'#6d7567');r(c,666,216,16,5,'#343e3b');r(c,667,216,13,1,'#a1a38b');c.restore();
}
function mast(c,time){
 const sway=Math.sin(time*.6)*1.5;
 line(c,'#3b3329',453,279,460,78,9);line(c,'#8e6b42',452,278,459,79,6);line(c,'#c5a16b',451,275,458,81,2);
 line(c,'#7e7757',459,99,271,217,1);line(c,'#a79464',459,99,731,297,1);
 line(c,'#4b3d2c',335,159,607,119,6);line(c,'#b39463',335,157,607,117,2);
 // Furled sail: shaped cloth bundles, not a flat rectangle.
 for(let i=0;i<6;i++){
  const x=340+i*42,y=159-i*6;
  curved(c,C.cloth[0],[[x,y],[x+41,y-6],[x+35,y+23+sway],[x+17,y+30+sway],[x+3,y+15]]);
  curved(c,C.cloth[2],[[x+3,y],[x+37,y-5],[x+31,y+17+sway],[x+16,y+22+sway],[x+6,y+11]]);
  stroke(c,C.cloth[3],[[x+5,y+3],[x+17,y+15+sway],[x+29,y+10+sway]],1);
  line(c,'#7b6d4e',x+1,y-4,x+5,y+18+sway,2);
 }
 poly(c,'#85765b',[[405,158],[419,156],[420,170],[407,174]]);line(c,'#c7b68c',407,160,418,158,1);
 lantern(c,477,220);for(const y of [93,128,233,269]){r(c,451,y,12,3,'#b9a373');r(c,451,y+3,12,1,'#514933');}
}
export function nativeBoat(c,time,cutaway=false,searched=false){
 c.save();applyWhaleBoat(c,time);cached(c,'hull-v3',hull);if(!cutaway)cached(c,'cabin-v3',cabin);mast(c,time);
 const {x,y}=WHALE_BARREL;barrel(c,x,y);
 if(searched){oval(c,x,y-15,9,4,'#302f28');oval(c,x-12,y-21,11,4,'#8d7047');line(c,'#b69a6a',x-21,y-21,x-5,y-21,1);}
 else{for(let i=0;i<3;i++){const u=x-5+i*4;oval(c,u,y-15,3,1,'#b7c9af');line(c,'#667c77',u-2,y-16,u+2,y-16,1);}}
 c.restore();return true;
}
export function nativeBoatFront(c,time){
 c.save();applyWhaleBoat(c,time);
 for(const [x,y,u,v]of [[300,278,410,327],[410,327,548,359],[548,359,637,360],[690,365,745,369],[745,369,779,340]]){line(c,'#473727',x,y-6,u,v-6,5);line(c,'#b39360',x,y-8,u,v-8,2);}
 for(const [x,y]of [[300,278],[410,327],[548,359],[637,360],[690,365],[745,369],[779,340]]){r(c,x-2,y-17,5,20,'#4c3928');r(c,x-2,y-17,2,19,'#b89a67');}
 // Clear ladder gate; rungs are in front of the hull but behind a climber.
 c.restore();
}
export function nativeLadder(c,time){c.save();applyWhaleBoat(c,time);for(const x of [653,676]){line(c,'#3e3e2c',x,342,x-3,429,5);line(c,'#b49a65',x-1,342,x-4,428,2);}for(let y=350;y<429;y+=11){line(c,'#564931',650,y+1,678,y+1,4);line(c,y<400?'#c6ac75':'#7b9571',650,y,676,y,2);}c.restore();}
export function nativeBelly(c){cached(c,'belly',pen=>{
 r(pen,0,0,960,600,'#102d32');
 for(const [x,y,rx,ry]of [[245,315,160,90],[650,355,210,85],[485,475,300,65]])oval(pen,x,y,rx,ry,'#123238');
 const folds=[[[0,0],[960,0],[960,118],[849,73],[749,105],[628,57],[529,112],[399,68],[293,144],[198,114],[91,235],[0,300]],[[0,0],[671,0],[574,32],[453,22],[357,96],[247,68],[157,170],[78,189],[0,370]]];
 for(const [i,p]of folds.entries()){curved(pen,i?'#51313d':'#342733',p);stroke(pen,i?'#7c4d50':'#5e3a44',p.slice(2),13);stroke(pen,i?'#a06c62':'#81554f',p.slice(3),3);}
 for(const [x,y,w,h]of [[52,102,53,171],[190,21,90,113],[356,-10,127,89],[626,-17,99,93],[804,25,113,117]]){
  curved(pen,'#3a2935',[[x-w,y-h],[x+w,y-h],[x+w*.5,y],[x-w*.15,y+h],[x-w*.48,y+h*.48],[x-w*.15,y]]);
  stroke(pen,'#84504f',[[x-w*.5,y-h*.4],[x+w*.35,y-h*.35],[x-w*.05,y+h*.56],[x-w*.2,y+h*.82]],7);
  stroke(pen,'#ad7966',[[x-w*.25,y],[x-w*.11,y+h*.42],[x-w*.2,y+h*.63]],2);
 }
 curved(pen,'#0a1c25',[[946,136],[902,181],[850,244],[862,350],[834,426],[891,457],[960,365]]);
 stroke(pen,'#4f6b64',[[927,173],[889,228],[886,305],[871,377],[883,421]],7);
 for(let i=0;i<6;i++){const y=210+i*32;stroke(pen,'#2e5755',[[920,y],[899,y+10],[885,y+26]],3);}
 curved(pen,'#211e2b',[[0,344],[55,413],[172,474],[290,490],[413,527],[560,514],[714,498],[835,452],[960,381],[960,600],[0,600]]);
 stroke(pen,'#56333d',[[0,371],[63,432],[173,484],[300,509],[420,538],[561,530],[714,510],[845,466],[960,410]],24);
 stroke(pen,'#8c5957',[[0,361],[64,419],[172,472],[300,497],[419,525],[561,518],[712,498],[844,453],[960,399]],5);
 stroke(pen,'#b27d68',[[34,397],[65,418],[117,444]],2);stroke(pen,'#a87364',[[630,510],[702,499],[753,484]],2);
 });return true;}
export function nativeCabin(c,time,p,tint=false){
 // Curved ribs and bronze portholes preserve the boat's construction inside.
 curved(c,'#191e20',[[332,162],[352,146],[549,146],[575,164],[578,303],[557,321],[349,321],[331,301]]);
 curved(c,'#614731',[[337,164],[354,150],[547,150],[570,166],[573,299],[555,316],[350,316],[336,297]]);
 paintWhaleCabin(c,time,p,tint);
 for(const x of [343,565]){
  stroke(c,'#3c3228',[[x,161],[x-3,202],[x-2,260],[x+2,303]],5);
  stroke(c,'#b28e59',[[x-1,163],[x-4,202],[x-3,259],[x+1,301]],1);
  oval(c,x,211,6,9,'#292d29');oval(c,x,210,5,8,'#bd9d61');oval(c,x,210,3,6,'#264c52');
  line(c,'#6f9b91',x-1,207,x+1,205,1);
 }
 // A hanging fishing rod, mending spool and carved toy make this a lived-in refuge.
 line(c,'#b89c67',553,236,548,278,1);line(c,'#80918b',553,237,554,279,1);
 oval(c,551,272,3,3,'#b69c60');oval(c,551,272,1,1,'#3e4135');
 r(c,410,290,9,8,'#6c5138');r(c,409,289,11,2,'#b49160');r(c,412,285,5,4,'#c5b68d');
 poly(c,'#b89156',[[534,229],[538,223],[542,229],[540,233],[535,233]]);r(c,538,219,2,6,'#9f7846');line(c,'#c2b292',538,220,543,225,1);
 // Interior-facing open door, substantial jambs and the actual clear exit
 // landing. The opening faces the deck; no projected wall over the floor.
 poly(c,'#213838',[[438,301],[472,301],[479,313],[430,313]]);
 for(const x of [432,474]){
  r(c,x,278,5,26,'#332a23');r(c,x+1,278,2,26,'#b19060');
  r(c,x-1,277,7,3,'#9e7e52');
 }
 r(c,435,300,40,5,'#3e3227');r(c,435,300,40,1,'#d1ad73');
 poly(c,'#775637',[[474,279],[489,284],[489,306],[474,302]]);line(c,'#b99861',475,280,488,284,1);r(c,482,295,2,2,'#e2c17e');
 for(let i=0;i<3;i++)line(c,'#718887',439+i*10,308,438+i*10,311,1);
 return true;
}
