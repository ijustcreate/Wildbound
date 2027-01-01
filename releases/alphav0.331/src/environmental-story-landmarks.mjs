import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

// Low-relief archaeological traces: these are not collidable new buildings.
// Each rests on the region's existing navigable ground, below actors, shadows,
// grass and rain. Coordinates are authored against the original map.
export const STORY_LANDMARKS=Object.freeze([
 {id:'jade-court',x:3300,y:2940,rx:92,ry:62,room:null,paint:jade},
 {id:'east-lookout',x:13620,y:5284,rx:100,ry:55,room:null,paint:watch},
 {id:'cemetery-cache',x:3700,y:6412,rx:92,ry:45,room:null,paint:burial},
 {id:'driftwood',x:11295,y:8642,rx:95,ry:50,room:null,paint:wreck},
 {id:'castle-greyhaven',x:17840,y:1971,rx:77,ry:30,room:null,paint:crest},
 {id:'buried-pyramid',x:9070,y:-1617,rx:100,ry:50,room:null,paint:excavation},
 {id:'greywake-trail',x:15580,y:7132,rx:100,ry:48,room:null,paint:scree},
 {id:'grotto',x:8247,y:4455,rx:90,ry:42,room:'caverns',paint:fossil}
]);
const point=(x,y)=>({x,y});
const P=(c,p,color)=>pixelPolygon(c,p.map(v=>point(...v)),color);
const L=(c,x,y,u,v,color,w=1)=>pixelLine(c,point(x,y),point(u,v),color,w);
function R(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function stone(c,x,y,w,h,p,seed=0){
 P(c,[[x-2,y+2],[x+w-2,y],[x+w+2,y+h],[x+2,y+h+3]],p[0]);
 P(c,[[x,y],[x+w-3,y-1],[x+w,y+h-2],[x+2,y+h]],p[1]);
 L(c,x+1,y,x+w-4,y-1,p[2]); L(c,x+2,y+h,x+w-1,y+h-2,p[0]);
 if(seed%2===0)L(c,x+w*.44,y+1,x+w*.54,y+h-2,p[0]);
 for(let i=0;i<4;i++)R(c,x+3+(i*9+seed*7)%Math.max(2,w-5),y+2+(i*5+seed)%Math.max(2,h-3),2,1,p[i%2?0:2]);
}
const jadeP=['#344e41','#62756a','#8eaa82'];
const grey=['#343b40','#64686b','#a1a398'];
const sand=['#8c7254','#bba174','#dfc499'];
function patina(c,rx,ry,color,seed){
 for(let yy=-ry;yy<=ry;yy+=3)for(let xx=-rx;xx<=rx;xx+=3){
  const radius=(xx/rx)**2+(yy/ry)**2;
  const a=((Math.imul(xx+111,73856093)^Math.imul(yy+111,19349663)^Math.imul(seed,83492791))>>>0)%100;
  if(radius<1&&a<Math.round(70*(1-radius)**1.6))R(c,xx,yy,2+(a%2),2,color);
 }
}
function leaf(c,x,y,s=1){P(c,[[x,y],[x+4*s,y-5],[x+8*s,y-4],[x+7*s,y],[x+3*s,y+2]],'#537448');L(c,x+1,y,x+6*s,y-2,'#819755');}
function jade(c){
 // Fallen jade mosaic, missing tiles, a courtyard whose former symmetry is still visible.
 const colors=['#527b60','#648c66','#3b5f4a','#8b9a66'];
 patina(c,82,34,'#475e4277',1);
 for(let row=0;row<6;row++)for(let col=0;col<11;col++){
  const x=(col-5)*13+(row%2)*4,y=(row-3)*8;
  if((x*x/5900+y*y/650)>1||((col*17+row*13)%11<2))continue;
  stone(c,x-6,y-4,12,8,jadeP,col+row);
  if((col+row)%3===0)R(c,x-3,y-2,6,4,colors[(col*5+row)%4]);
 }
 // Dragon / waterway motif in weathered inset tile.
 for(let i=0;i<23;i++){const x=-40+i*3,y=Math.round(7*Math.sin(i*.37));R(c,x,y,4,3,'#b3b776');R(c,x,y+3,3,1,'#344f47');}
 P(c,[[27,-2],[35,-9],[40,-7],[44,-2],[40,2],[33,1]],'#b9b980');R(c,37,-6,2,2,'#2d574c');
 for(const [x,y] of [[-72,-8],[-55,22],[51,22],[65,-11],[-5,-33]])leaf(c,x,y);
}
function watch(c){
 // A broken watchman's map, ruined trail cairn fragments, scattered arrows.
 patina(c,86,34,'#4c503a77',2);
 for(const [x,y,w,h] of [[-72,-21,25,13],[-49,-22,16,10],[-58,-8,22,8],[59,-16,23,10],[71,-4,16,9],[-73,12,14,8]])stone(c,x,y,w,h,grey,x);
 P(c,[[-23,-13],[15,-17],[36,-5],[24,12],[-20,7]],'#574635');
 P(c,[[-21,-12],[14,-15],[32,-4],[23,9],[-19,6]],'#b19c73');
 L(c,-15,-5,-2,-8,'#786342');L(c,-2,-8,9,0,'#786342');L(c,9,0,24,-4,'#786342');
 R(c,11,-8,4,3,'#81673e');R(c,-11,3,5,2,'#74805c');
 for(const [x,y] of [[-40,15],[34,15],[41,-23]]){L(c,x,y,x+15,y-5,'#8f7350',2);P(c,[[x+15,y-7],[x+19,y-6],[x+16,y-2]],'#c5bbb0');L(c,x-3,y+2,x+2,y-2,'#e1cc8b',2);}
}
function burial(c){
 // Ancient graves: only the collapsed inlaid footstones, not extra blocking headstones.
 patina(c,73,28,'#263b3677',3);
 for(let i=0;i<3;i++){
  const x=-59+i*45,y=-15+(i%2)*8;
  stone(c,x,y,36,18,['#273b3a','#526661','#82948a'],i);
  L(c,x+18,y+2,x+18,y+11,'#9aab9b',2);L(c,x+13,y+5,x+23,y+5,'#9aab9b',2);
  L(c,x+8,y+14,x+28,y+14,'#394f49');
  for(let n=0;n<5;n++)R(c,x+3+n*5,y+17+(n%2),3,1,'#5b7955');
 }
 for(const [x,y] of [[-58,13],[-8,17],[47,13],[63,-5]]){L(c,x,y,x+2,y-5,'#73835d');R(c,x+2,y-6,2,2,'#b5bba2');}
}
function wreck(c){
 // Torn sail, ribbed driftwood planks and a line of shell-encrusted mooring iron.
 patina(c,85,26,'#9b866077',4);
 for(let i=0;i<6;i++){
  const x=-77+i*23,y=-14+Math.round(i*5.4);
  P(c,[[x,y],[x+21,y+3],[x+14,y+12],[x-7,y+9]],'#685241');
  L(c,x,y+1,x+20,y+4,'#ab9061',2);L(c,x-3,y+6,x+16,y+10,'#947955');
  R(c,x+4,y+3,2,2,'#464a42');
 }
 P(c,[[-30,-23],[-6,-33],[19,-20],[9,-5],[-9,-8],[-15,-3],[-42,-12]],'#8e846e');
 P(c,[[-28,-22],[-6,-31],[17,-19],[8,-7],[-9,-10],[-16,-5],[-40,-13]],'#c2b493');
 L(c,-27,-20,8,-9,'#8b7660');L(c,-12,-26,-15,-9,'#ead4a8');
 for(let n=0;n<7;n++){const x=40+Math.round(14*Math.cos(n*.9)),y=-12+Math.round(7*Math.sin(n*.9));R(c,x,y,3,2,'#6c5e48');R(c,x,y,2,1,'#c3b185');}
 L(c,46,-4,58,8,'#463e37',3);L(c,45,-4,57,7,'#9d9279',1);
 L(c,52,9,64,7,'#463e37',3);
}
function crest(c){
 // Worn heraldic threshold, the gold crossed emblems on the castle's red hanging blazon.
 const B=[[-69,-14],[-51,-24],[51,-24],[69,-14],[61,16],[-61,16]];
 P(c,B,'#363b3b');P(c,[[-66,-13],[-49,-22],[49,-22],[66,-13],[59,14],[-59,14]],'#646c66');
 for(let y=-20;y<14;y+=9)for(let x=-60+(y%2)*6;x<61;x+=20)L(c,x,y,x+17,y,'#454f4b');
 P(c,[[-26,-15],[26,-15],[27,2],[0,15],[-27,2]],'#704747');
 L(c,-25,-15,25,-15,'#c4a16a',2);L(c,-25,-15,-25,1,'#b69b6f');L(c,25,-15,25,1,'#b69b6f');
 for(const dir of [-1,1]){
  L(c,-dir*14,-10,dir*11,8,'#9e784e',4);L(c,-dir*14,-11,dir*11,7,'#d8b76b',2);
  L(c,-dir*15,-11,-dir*10,-11,'#e4cb82',3);L(c,-dir*14,-11,-dir*14,-6,'#e4cb82',2);
  L(c,dir*7,6,dir*14,5,'#d8b76b',2);R(c,dir*11-1,7,3,2,'#e4cb82');
 }
 for(let x=-55;x<56;x+=12){R(c,x,11,6,2,'#b2a077');R(c,x,-19,4,1,'#9f9f8a');}
}
function excavation(c){
 // Exposed ancient tile procession leading to the buried pyramid; not fresh construction.
 patina(c,85,28,'#9d845877',5);
 for(let i=0;i<9;i++){
  const x=-68+i*16,y=-9+(i%3)*2;
  if(i===2||i===7)continue;
  stone(c,x,y,15,22,sand,i);
  if(i%2===0){L(c,x+3,y+17,x+3,y+6,'#816c51',2);L(c,x+3,y+6,x+11,y+6,'#816c51',2);R(c,x+7,y+10,3,3,'#9a794d');}
  else{P(c,[[x+3,y+9],[x+7,y+5],[x+11,y+9],[x+7,y+13]],'#9b7e4f');R(c,x+6,y+8,2,2,'#e3c894');}
 }
 for(const [x,y] of [[-60,-18],[48,-19],[-75,12],[53,16]])stone(c,x,y,18,7,sand,x);
 for(let i=0;i<25;i++){const x=-82+(i*29)%165,y=-25+(i*11)%48;if((x*x/5900+y*y/600)>1)continue;R(c,x,y,2+i%3,1,'#cfb580');}
}
function scree(c){
 // An expedition's weathered waystone fragments and snagged crimson pennant.
 patina(c,84,26,'#6b655c77',6);
 for(const [x,y,w,h] of [[-73,-14,31,13],[-47,-23,22,16],[-30,-4,17,10],[48,-18,31,11],[66,-3,15,9],[-64,8,16,7]])stone(c,x,y,w,h,grey,x);
 L(c,-38,-4,29,11,'#52483a',3);L(c,-38,-5,28,10,'#a29072',1);
 P(c,[[-16,0],[16,-15],[25,-12],[22,-4],[30,1],[11,13]],'#543e40');
 P(c,[[-15,0],[16,-13],[23,-11],[20,-4],[27,1],[11,11]],'#98564c');
 L(c,-11,0,12,9,'#c28768');L(c,6,-8,15,9,'#683e3f');
}
function fossil(c){
 // A mineralized fossil in the rock, with calcite druse collecting in its cracks.
 patina(c,77,26,'#303d4577',7);
 const bone='#a7bbb2',dark='#627a7b',light='#c6d1bc';
 for(let i=0;i<18;i++){let a=i*.42,r=32-i*1.4,x=Math.round(-15+Math.cos(a)*r),y=Math.round(Math.sin(a)*r*.55);R(c,x-3,y-2,7,4,dark);R(c,x-3,y-2,6,2,bone);R(c,x-2,y-2,2,1,light);if(i<10)L(c,x,y,x+Math.cos(a)*6,y+Math.sin(a)*5,dark,2);}
 for(const [x,y,h] of [[42,-11,8],[49,-7,12],[54,0,5],[-51,11,7],[-57,8,4]]){
  P(c,[[x-3,y],[x-2,y-h+2],[x+1,y-h],[x+4,y-2],[x+2,y+2]],'#576d75');
  L(c,x-1,y-1,x+1,y-h+1,'#a2d5cf');R(c,x+1,y-h+1,1,3,'#cee2d5');
 }
}
// Rasterization at native resolution once per location. No texture load, extra
// actors, per-frame world scans, collision changes, or save data.
const stamps=new Map();
function raster(s){
 if(stamps.has(s.id))return stamps.get(s.id);
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=s.rx*2+2;c.height=s.ry*2+2;
 const p=c.getContext('2d');if(!p)return null;
 p.translate(s.rx+1,s.ry+1);s.paint(p);stamps.set(s.id,c);return c;
}
export function visibleStoryLandmarks(room,bounds){
 return STORY_LANDMARKS.filter(s=>s.room===(room||null)&&s.x+s.rx>=bounds.left&&s.x-s.rx<=bounds.right&&s.y+s.ry>=bounds.top&&s.y-s.ry<=bounds.bottom);
}
export function drawStoryLandmarks(c,room,bounds,zoom=1){
 if(zoom<.35)return;
 for(const s of visibleStoryLandmarks(room,bounds)){
  const image=raster(s);
  if(image){c.drawImage(image,s.x-s.rx-1,s.y-s.ry-1);}
  else {c.save();c.translate(s.x,s.y);s.paint(c);c.restore();}
 }
}
