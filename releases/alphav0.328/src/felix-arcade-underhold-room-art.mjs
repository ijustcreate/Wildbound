// Native 18x18 room tiles, no off-screen surfaces or allocating caches per frame.
// Outer borders follow same-type neighbors; continuous floors use world grid,
// not individual tile boxes. Furniture is placed by room edge/center role.
const palettes={
 lair:{base:['#574059','#61466a','#73537b'],dark:'#33283e',edge:'#b68ab2',light:'#8b658e',shadow:'#281f32',metal:'#d6b792'},
 food:{base:['#4d563d','#596344','#64714e'],dark:'#343e31',edge:'#a3ad6f',light:'#778b58',shadow:'#29312b',metal:'#d9b477'},
 train:{base:['#674c3f','#745443','#80604b'],dark:'#45342e',edge:'#c49a6e',light:'#997451',shadow:'#362933',metal:'#e7c68a'},
 gold:{base:['#665439','#766142','#866f45'],dark:'#46382b',edge:'#d2af66',light:'#9a7a4a',shadow:'#352d30',metal:'#efd38b'},
 trap:{base:['#593e49','#694a52','#765660'],dark:'#382c36',edge:'#b57e76',light:'#83606a',shadow:'#302631',metal:'#d9bf99'},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const seed=(x,y)=>((Math.imul(x+41,73856093)^Math.imul(y+17,19349663))>>>0);
function brush(fill,x,y){return (a,b,w,h,c)=>{if(w>0&&h>0)fill(x+a,y+b,w,h,c);};}
function coin(f,x,y,c='#f5cc70'){f(x,y+1,5,2,'#9f6838');f(x,y,4,2,c);f(x+1,y,2,1,'#fff0b0');f(x,y+3,4,1,'#c88f42');}
function gem(f,x,y,c='#b3e6b0'){f(x+1,y,3,1,c);f(x,y+1,5,2,c);f(x+1,y+3,3,1,'#63836d');f(x+1,y+1,2,1,'#e8ffdc');}
function bed(f,x,y,level,mirror=false){const w=12;f(x,y+3,w,9,'#292334');f(x+1,y+1,w-2,10,level===1?'#83637d':level===2?'#996ea0':'#b482ad');f(x+1,y+1,w-2,1,level===1?'#bb9f92':'#dcb8bb');const pillow=mirror?x+7:x+2;f(pillow,y+2,4,4,'#e0ccbc');f(pillow+1,y+2,3,1,'#fff0d5');const blanket=mirror?x+2:x+6;f(blanket,y+2,4,8,level===1?'#795b83':level===2?'#af83ba':'#c89fc7');f(blanket,y+7,4,1,'#5d436d');f(x+1,y+10,w-2,1,'#4e3856');f(x,y+11,2,1,'#ac8275');f(x+10,y+11,2,1,'#ac8275');if(level>=2){f(x,y,2,4,'#c79e73');f(x+10,y,2,4,'#c79e73');f(x+2,y,w-4,1,'#f3d3a3');}if(level===3){f(x+1,y-1,10,1,'#f4dea0');f(x+1,y,10,1,'#d2b276');f(x+5,y+3,2,5,'#e9c988');}}
function mushroom(f,x,y,size,level,variant){const stem=level===3?'#f2dfa3':'#ddc09a',dark=level===1?'#74374e':level===2?'#9c4f65':'#9b733e',cap=level===1?'#b84f6a':level===2?'#db7181':'#e5bc5d',shine=level===3?'#fff0aa':'#f3a78c';f(x+Math.floor(size/2),y+2,2,4,stem);f(x,y+1,size,2,dark);f(x+1,y,size-2,2,cap);f(x+1,y+1,1,1,shine);if(size>4)f(x+size-2,y+1,1,1,shine);if(variant)f(x+Math.floor(size/2),y+5,2,1,'#786b53');}
function training(f,x,y,level,type){if(type===0){f(x+1,y+9,11,2,'#49342e');f(x+5,y+2,3,9,'#ae865f');f(x+2,y+1,9,5,level===1?'#b98a59':level===2?'#9b7560':'#b7bdba');f(x+3,y+1,7,1,'#e7c995');f(x,y+2,3,3,'#b28a5a');f(x+10,y+2,3,3,'#a57b50');f(x+5,y+3,3,2,'#664b3e');if(level>=2){f(x+3,y+5,7,2,'#889294');f(x+4,y+5,5,1,'#cbd2c8');}if(level===3)f(x+4,y-1,5,2,'#f5cc78');}
 else if(type===1){f(x,y+2,13,8,'#412e26');f(x,y,13,2,'#a98154');f(x,y+9,13,2,'#b08559');for(let i=0;i<3;i++){const px=x+2+i*4;f(px,y+2,1,6,level===1?'#d5bd9a':'#c1d1d2');f(px-1,y+7,3,1,'#e2b876');f(px,y+8,1,2,'#71513c');}if(level===3){f(x+5,y+1,3,1,'#f7d98a');f(x+5,y+7,3,1,'#f7d98a');}}
 else{f(x+1,y+2,11,9,'#47322d');f(x+2,y+1,9,9,level===1?'#a97a51':level===2?'#c38b59':'#d4ac70');f(x+3,y+3,7,6,'#6d4b3d');f(x+4,y+4,5,4,'#c69863');f(x+5,y+5,3,2,'#e3c28b');if(level===3)f(x+6,y+5,1,2,'#f8e2aa');}}
function chest(f,x,y,level){f(x,y+4,13,8,'#3d2d2b');f(x+1,y+2,11,8,level===1?'#a06d3d':level===2?'#b78845':'#c59a59');f(x+1,y+1,11,2,'#e1b874');f(x+1,y+5,11,1,'#784d35');f(x+2,y+2,1,8,'#d0a56c');f(x+10,y+2,1,8,'#d0a56c');f(x+6,y+5,2,3,'#ffe197');if(level>1){f(x+3,y+2,7,1,'#f2d691');f(x+5,y+7,3,1,'#f2d691');}if(level===3){gem(f,x+4,y-1,'#9ae1c5');f(x+2,y+9,9,1,'#f4d392');}}
export function underholdRoomTopology(tiles,i,cols,rows){const cx=i%cols,cy=Math.floor(i/cols),kind=tiles[i]?.kind;const same=(dx,dy)=>cx+dx>=0&&cx+dx<cols&&cy+dy>=0&&cy+dy<rows&&tiles[(cy+dy)*cols+cx+dx]?.kind===kind;
 // Connected horizontal runs resolve one paired furnishing consistently on both
 // cells. We only sample same-kind tiles, so no art appears across walkways.
 let left=cx,right=cx;while(left>0&&tiles[cy*cols+left-1]?.kind===kind)left--;while(right+1<cols&&tiles[cy*cols+right+1]?.kind===kind)right++;
 const paired=((cx-left)&1)===0?cx<right?1:0:-1;const mate=paired?tiles[i+paired]:null,pairLevel=mate&&(tiles[i].level||1)===(mate.level||1)?tiles[i].level||1:0;
 return {cx,cy,n:same(0,-1),e:same(1,0),s:same(0,1),w:same(-1,0),nw:same(-1,-1),ne:same(1,-1),sw:same(-1,1),se:same(1,1),paired,pairLevel};}
function clipPair(fill,x,y,half){const f=(a,b,w,h,c)=>{const left=Math.max(half*18,a),right=Math.min(half*18+18,a+w),top=Math.max(0,b),bottom=Math.min(18,b+h);if(right>left&&bottom>top)fill(x+left-half*18,y+top,right-left,bottom-top,c);};return f;}
function pairedLair(f,p,level,upper){
 // One long silk runner with two sleeping alcoves and an accessible aisle.
 f(2,4,32,10,'#47334f');f(3,5,30,8,level===1?'#6d4c73':level===2?'#8b6190':'#9d729d');
 f(3,5,30,1,'#c59cb4');f(3,12,30,1,'#b687aa');for(let i=8;i<=28;i+=5){f(i,8,3,1,'#bf94b4');f(i+1,7,1,3,'#dab4ba');}
 if(upper){bed(f,3,3,level,false);bed(f,21,3,level,true);}else{f(4,6,10,5,'#76557d');f(5,6,8,1,'#c5a2bd');f(22,6,10,5,'#76557d');f(23,6,8,1,'#c5a2bd');f(15,4,6,10,'#5f4165');f(17,7,2,4,p.metal);}
}
function pairedFood(f,p,level,upper){
 // Raised common planter: continuous irrigation and irregular mushroom clusters,
 // with a broad central access aisle rather than repeated single planters.
 f(2,3,32,12,'#333d31');f(3,4,30,10,'#626849');f(3,4,30,1,p.edge);f(3,13,30,1,'#2a392d');
 f(3,8,30,2,'#405b4c');f(3,8,30,1,'#7e9c77');for(const [x,y,size]of [[4,4,4],[10,10,5],[14,3,5],[22,10,4],[27,4,5]])mushroom(f,x,y,size,level,(x%2)===0);
 if(level>=2){f(17,4,2,10,'#354a40');f(17,5,1,8,'#a1b49a');}if(level===3)gem(f,16,6,'#a8dab0');
}
function pairedTrain(f,p,level,upper){
 // A genuine practice lane, broad sparring target and weapon station.
 f(2,3,32,12,'#624638');f(3,4,30,10,level===1?'#9a7350':level===2?'#af8057':'#c08e62');f(3,4,30,1,'#d6af78');f(3,13,30,1,'#4b382f');
 f(14,5,8,8,'#82583e');f(15,6,6,6,'#b99462');f(17,6,2,6,p.edge);f(15,8,6,2,p.edge);
 training(f,3,3,level,upper?0:1);training(f,22,3,level,upper?1:2);
 if(level===3){f(16,7,4,1,'#ffe2a2');f(17,6,2,4,'#ffe2a2');}
}
function pairedGold(f,p,level,upper){
 // The two squares form one treasury alcove: twin vault chests or a counting
 // table and stacks; the visual joins survive upgrades to either square.
 f(2,3,32,12,'#42332c');f(3,4,30,10,'#75593c');f(3,4,30,1,p.edge);f(3,13,30,1,'#352830');
 if(upper){chest(f,3,3,level);chest(f,21,3,level);}else{f(5,5,26,7,'#a47848');f(5,5,26,1,'#dab677');f(6,11,24,1,'#75513a');for(const [a,b]of [[7,6],[12,7],[17,6],[23,7]])coin(f,a,b);if(level===3)gem(f,16,5,'#a6dec1');}
}

export function drawUnderholdRoomCell(fill,x,y,t,top,time=0){
 const p=palettes[t.kind];if(!p)return false;const f=brush(fill,x,y),level=clamp(t.level||1,1,3),v=t.variant||0,{cx,cy,n,e,s,w,nw,ne,sw,se}=top;
 const base=p.base[level-1];f(0,0,18,18,base);
 // Continuous modular floor: only the exterior has a raised rail, never a box
 // around every room cell. Slab and pattern offsets evolve in world space.
 if(t.kind==='food'){
  // Soil rows connect across E/W cells, while N/S connections share irrigated center strips.
  f(0,3,18,2,p.dark);f(0,10,18,2,p.dark);f(0,5,18,1,p.light);f(0,12,18,1,p.light);
  if(n||s){f(8,0,2,18,'#394d48');f(9,0,1,18,'#80927a');}
 }else if(t.kind==='lair'){
  const band=(cy%2===0)?5:11;f(0,band,18,1,p.dark);f(0,band+1,18,1,p.light);if(n&&s||e&&w){f(0,8,18,2,'#785575');f(0,10,18,1,'#ba91ab');}
 }else{
  const band=cy%2===0?8:12;f(0,band,18,1,p.dark);const seam=(cx+cy)%2?5:12;f(seam,0,1,band,p.dark);f(17-seam,band+1,1,17-band,p.dark);f(1,band+1,3,1,p.light);
 }
 const noise=seed(cx,cy);for(let j=0;j<3;j++){const u=3+((noise>>>(j*4))&7),v=3+((noise>>>(j*5+2))&7);f(u,v,1,1,p.light);}
 // Direction-aware exterior beveled walls and inward corner keystones.
 if(!n){f(0,0,18,2,p.dark);f(0,2,18,1,p.edge);}
 if(!w){f(0,0,2,18,p.dark);f(2,2,1,13,p.edge);}
 if(!e){f(16,0,2,18,p.dark);f(15,2,1,13,p.light);}
 if(!s){f(0,15,18,3,p.shadow);f(0,15,18,1,p.edge);}
 if(n&&w&&!nw){f(0,0,3,2,p.dark);f(2,2,1,1,p.edge);}
 if(n&&e&&!ne){f(15,0,3,2,p.dark);f(15,2,1,1,p.edge);}
 if(s&&w&&!sw){f(0,15,3,3,p.dark);f(2,15,1,1,p.edge);}
 if(s&&e&&!se){f(15,15,3,3,p.dark);f(15,15,1,1,p.edge);}
 const degree=Number(n)+Number(e)+Number(s)+Number(w),interior=degree>=3;
 const pairedDraw={lair:pairedLair,food:pairedFood,train:pairedTrain,gold:pairedGold}[t.kind];
 // In mixed-level rooms retain furniture native to each upgraded tile. Same
 // level connected cells share long furnishings that genuinely cross a seam.
 if(pairedDraw&&top.paired&&top.pairLevel===level){const pair=clipPair(fill,x,y,top.paired>0?0:1);pairedDraw(pair,p,level,!n);}
 else switch(t.kind){
  case 'lair':
   if(!n||!s||degree<2){bed(f,3,3,level,!!(cx%2));}
   else if(!w||!e){f(4,5,10,7,'#44334e');f(5,6,8,5,'#8d648c');f(5,6,8,1,'#cea4c4');f(8,7,2,3,'#e0b594');if(level>1)f(5,11,8,1,p.metal);}
   else {f(2,2,14,14,'#624465');f(3,3,12,12,'#997192');f(5,5,8,8,'#805a86');f(7,7,4,4,p.metal);}
   break;
  case 'food':
   if(interior&&(cx+cy)%3===0){f(4,4,10,10,'#354a42');f(5,5,8,8,'#5d8a81');f(6,5,6,1,'#9fbbb0');f(6,11,6,1,'#365c55');if(level>1){f(8,6,2,4,'#d9c98b');f(7,5,4,1,'#f3dea0');}}
   else{mushroom(f,3+(noise&1),4,4,level,false);mushroom(f,10,6,5,level,true);if(level>1)mushroom(f,4,11,4,level,true);}
   break;
  case 'train':
   if(interior&&(cx+cy)%2===0){f(3,3,12,12,'#a78358');f(4,4,10,10,'#725446');f(4,4,3,1,p.metal);f(11,4,3,1,p.metal);f(4,13,3,1,p.metal);f(11,13,3,1,p.metal);f(8,6,2,6,p.edge);f(6,8,6,2,p.edge);if(level===3)gem(f,7,7,'#efc480');}
   else training(f,3,3,level,(v+cx+cy)%3);
   break;
  case 'gold':
   if(!n||!s||degree<2){chest(f,3,3,level);if(level>1)coin(f,2,11);}
   else {for(const [a,b] of [[3,4],[8,6],[5,10],[11,10]])coin(f,a,b,level===3?'#ffe29c':'#e9bd63');if(level===3)gem(f,10,4,'#b5e4cb');}
   break;
  case 'trap':
   f(2,3,14,12,'#352a37');f(3,4,12,10,'#805662');f(3,4,12,1,p.edge);for(let a=4;a<=12;a+=4){if(t.charges>0){f(a,7,2,6,'#929aa4');f(a,6,1,4,'#e8d8bc');f(a+1,11,1,2,'#5b6478');}else f(a,10,2,3,'#5f4653');}for(let j=0;j<3;j++)f(5+j*3,14,2,1,j<t.charges?'#efc18a':'#483845');break;
 }
 // Every upgraded tile has visible trim in its own level color, even within
 // the shared connected room. No unbounded particles, no per-actor shadows.
 if(level>=2){const c=level===3?'#f5d997':p.edge;f(12,2,3,1,c);f(15,3,1,3,c);if(level===3){f(13,3,2,2,'#ffeab5');f(14,3,1,1,'#f9fcdf');}}
 return true;
}
export function drawUnderholdHeartBase(fill,x,y,time=0){const f=brush(fill,x,y);f(1,2,16,16,'#3a283e');f(2,3,14,13,'#5b3b57');f(3,4,12,11,'#35283e');f(4,9,10,5,'#2d2334');f(3,12,12,4,'#654461');f(4,10,10,3,'#937185');f(4,10,10,1,'#c89aa3');f(5,14,8,1,'#dfadb1');f(5,15,8,1,'#62445b');f(3,3,2,2,'#bb7f91');f(13,3,2,2,'#bb7f91');f(3,14,1,2,'#be8997');f(14,14,1,2,'#be8997');}
export function drawUnderholdHeartCrystal(fill,x,y,time=0,hp=100){const phase=Math.floor(time*8)%8,bob=phase===1||phase===2||phase===5?-1:0,half=[6,5,3,5,6,5,3,5][phase];const f=brush(fill,x+9,y-2+bob),front=phase<4,health=hp<40;
 // Seven rotating silhouette widths and shifting reflective highlights suggest a
 // solid enchanted stone turning in place, rather than spinning a flat icon.
 const outer=health?'#9a3e4e':'#b75a85',mid=health?'#cf5d62':'#e480a3',light=health?'#f7a18b':'#ffd0d6',shade=health?'#6e3047':'#82405e';
 f(-half+1,4,half*2-2,6,shade);f(-half,3,half*2,4,outer);f(-half+1,1,Math.max(2,half-1),3,mid);f(1,1,Math.max(2,half-1),3,mid);
 f(-half+1,4,2*half-2,4,mid);f(-half+2,8,2*half-4,2,outer);f(-half+3,10,Math.max(1,2*half-6),2,shade);f(-1,12,2,1,outer);
 const hx=front?-half+2:Math.max(0,half-3);f(hx,3,2,2,light);f(hx+1,5,1,2,light);f(-1,2,2,2,'#f6a6b9');
 if(phase%3===0){f(-7,3,1,1,'#e5a3b7');f(6,8,1,1,'#dc91a8');}
}
export function drawUnderholdSelection(fill,x,y,{carry=false,valid=true,unit=false,time=0}={}){
 const f=brush(fill,x,y),c=carry?(valid?'#bde5b1':'#f19a87'):unit?'#f3c77d':'#f5e1b5';for(const [a,b] of [[0,0],[13,0],[0,16],[13,16]])f(a,b,5,2,c);for(const [a,b] of [[0,0],[16,0],[0,13],[16,13]])f(a,b,2,5,c);
 if(carry){f(7,13,4,2,c);f(8,15,2,1,c);}else if(unit){const bob=Math.floor(time*4)%2;f(7,1+bob,4,1,c);f(8,2+bob,2,1,c);}
}
