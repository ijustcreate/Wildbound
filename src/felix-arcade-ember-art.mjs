import {drawArcadeSprite,drawArcadeTile} from './felix-arcade-sprite-art.mjs';
import {drawEmberBackdrop,drawEmberPlatform,drawEmberCorridorEnvironment,drawEmberMount} from './felix-arcade-ember-environment.mjs';
import {EMBER_WEAPONS,emberHazardState} from './felix-arcade-ember-levels.mjs';
const W=384,H=216;
const PALETTES={
 forest:['#152b39','#203f48','#305c4c','#507855','#a5c18b','#554d3e','#926b49','#e4cd92','grass'],
 stone:['#182a36','#273f49','#435866','#607478','#a8c0bd','#384c51','#847d6e','#e2bf87','paving'],
 water:['#102c42','#215571','#397e90','#518d8e','#b4dcc4','#314b52','#6e8580','#d9edd3','moss_stones'],
 cavern:['#191b36','#392e51','#504569','#575d6f','#ad9eac','#423849','#88758d','#c9c5da','crystal'],
 snow:['#243e5e','#47728c','#779cb5','#a5bdc1','#d5e5e0','#526e80','#859ba4','#e7f0e5','ice_crystal'],
 ember:['#271d2a','#4d3035','#75463e','#ae704c','#efb975','#503839','#ae795b','#ffda95','paving2'],
 hangar:['#172d3a','#30434c','#56646a','#7d8782','#b4b298','#485052','#9b826a','#f6d7a0','stone_path'],
 void:['#18172f','#33254c','#674675','#82659b','#d7a9cd','#423451','#8b6694','#e7bedc','crystal'],
};
const R=(c,x,y,w,h,col)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();};
const disk=(c,x,y,r,col)=>{for(let j=-Math.floor(r);j<=r;j++){const a=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));R(c,x-a,y+j,a*2+1,1,col);}};
const mod=(a,b)=>(a%b+b)%b;
const noise=(i,j=0)=>mod(i*73+j*37+i*i*11,101)/101;
// Compact 5x7 lettering, with crisp hand-drawn corner and stem clusters.
const chars={A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01111 10000 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',I:'111 010 010 010 010 010 111',J:'00111 00010 00010 00010 10010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 11011 10001',X:'10001 10001 01010 00100 01010 10001 10001',Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111','0':'01110 10001 10011 10101 11001 10001 01110','1':'010 110 010 010 010 010 111','2':'01110 10001 00001 00010 00100 01000 11111','3':'11110 00001 00001 01110 00001 00001 11110','4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 10000 11110 00001 00001 11110','6':'01110 10000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000','8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00001 01110','-':'000 000 000 111 000 000 000','/':'00001 00001 00010 00100 01000 10000 10000',':':'0 1 1 0 1 1 0','!':'1 1 1 1 1 0 1',' ':'000 000 000 000 000 000 000'};
const glyph=Object.fromEntries(Object.entries(chars).map(([k,v])=>[k,v.split(' ')]));
function text(c,str,x,y,col='#eadfb9',size=1,align='left'){const gs=[...String(str).toUpperCase()].map(k=>glyph[k]||glyph[' ']);const wid=gs.reduce((n,g)=>n+(g[0].length+1)*size,0)-size;if(align==='center')x-=wid/2;if(align==='right')x-=wid;for(const g of gs){for(let row=0;row<7;row++)for(let j=0;j<g[row].length;j++)if(g[row][j]==='1')R(c,x+j*size,y+row*size,size,size,col);x+=(g[0].length+1)*size}}
function logo(c,str,x,y,size){for(let j=4;j>=1;j--)text(c,str,x+j,y+j,'#301e31',size,'center');text(c,str,x,y,'#df9962',size,'center');text(c,str,x,y-1,'#fee6a4',size,'center');}
function pine(c,x,y,k,col,light){R(c,x-2*k,y-16*k,4*k,17*k,'#1d3738');for(let j=0;j<3;j++)poly(c,[[x,y-(31-j*7)*k],[x-(9+j*2)*k,y-(14-j*6)*k],[x+(9+j*2)*k,y-(14-j*6)*k]],col);poly(c,[[x,y-30*k],[x,y-13*k],[x-8*k,y-13*k]],light)}
function ruin(c,x,y,h,w,p){R(c,x,y-h,w,h,p[1]);R(c,x+2,y-h+3,w-4,h-3,p[2]);for(let j=0;j<h;j+=11){R(c,x+2,y-h+j,w-4,1,p[1]);R(c,x+((j*3)%Math.max(5,w-8)),y-h+j,1,8,p[1]);}R(c,x,y-h,w,3,p[3]);R(c,x+2,y-h+4,3,h-5,p[3]);}
function crystal(c,x,y,k,col){poly(c,[[x-5*k,y],[x-7*k,y-11*k],[x-k,y-21*k],[x+5*k,y-14*k],[x+7*k,y-4*k],[x+4*k,y]],col);c.globalAlpha=.30;poly(c,[[x-k,y-21*k],[x-k,y-3*k],[x-5*k,y-2*k],[x-7*k,y-11*k]],'#d8b5d6');c.globalAlpha=1;}
function back(c,p,theme,t,camX=0,camY=0){drawEmberBackdrop(c,theme,t,camX,camY);}
function ledge(c,p,terrain,a,cx,cy,theme='forest'){
 drawEmberPlatform(c,theme,a,cx,cy,terrain);
 if(!a.style||a.style==='ground')return;
 const x=a.x-cx,y=a.y-cy,w=a.w;if(x>W+5||x+w<-5||y>H+5||y<-40)return;
 // Foreground collision ledges only: cap the actual edge, never invent a
 // visible solid platform in the approved background.
 const trim=theme==='ember'||theme==='hangar'?'#e4b66e':theme==='snow'?'#e1eee0':theme==='void'?'#bc9ac8':theme==='water'?'#9bd7c7':'#b6c489';
 R(c,x,y-1,w,2,trim);for(const side of [0,w-5]){R(c,x+side,y-3,5,5,p[1]);R(c,x+side+1,y-2,3,2,trim);}
 if(['hangar','ember'].includes(theme))for(let j=8;j<w-6;j+=14){R(c,x+j,y+3,4,3,p[3]);R(c,x+j+1,y+3,2,1,trim);}
 if(theme==='water')for(let j=12;j<w-10;j+=26){R(c,x+j,y+8,2,5,p[1]);R(c,x+j+2,y+9,2,3,'#719e9c');}
}
function fallback(c,id,x,y,k){const hero=id==='hero';R(c,x-6*k,y-22*k,12*k,18*k,hero?'#384b43':'#7f7371');R(c,x-5*k,y-23*k,10*k,7*k,hero?'#d6b581':'#bfc5a7');R(c,x-3*k,y-21*k,2*k,2*k,'#202639');R(c,x+3*k,y-21*k,2*k,2*k,'#202639');R(c,x-7*k,y-14*k,4*k,7*k,'#293c44');R(c,x+3*k,y-14*k,4*k,7*k,'#6c8b75');R(c,x-5*k,y-6*k,4*k,6*k,'#493d39');R(c,x+2*k,y-6*k,4*k,6*k,'#493d39');}
function sprite(c,atlas,id,x,y,direction,action,frame,scale=1,flash=false){if(!drawArcadeSprite(c,atlas,{id,x,y,direction,action,frame,scale,flash}))fallback(c,id,x,y,scale);}
function aimDir(p,front=false){if(front)return 4;const x=p.aimX,y=p.aimY;if(x>0&&y<0)return 5;if(x<0&&y<0)return 3;if(x>0&&y>0)return 7;if(x<0&&y>0)return 1;if(y<0)return 4;if(y>0)return 0;return p.face>0?6:2}
function blaster(c,x,y,p,k=1){let dx=p.aimX,dy=p.aimY;if(Math.hypot(dx,dy)<.2)dx=p.face;const col=EMBER_WEAPONS[p.weapon]?.color||'#f7d394';
 // Chunked fictional rune projector, not a real firearm model. Grip behind
 // amber chamber, reinforced brass shroud and luminous crystal aperture.
 const px=-dy,py=dx,baseX=x+(Math.abs(dx)>.1?Math.sign(dx):p.face)*3*k,baseY=y-(p.crouch?5:9)*k,tx=(a,b)=>[baseX+(dx*a+px*b)*k,baseY+(dy*a+py*b)*k];
 poly(c,[tx(-2,-3),tx(8,-2),tx(11,-1),tx(11,1),tx(-3,2)],'#1a2936');
 poly(c,[tx(-1,-1),tx(5,-2),tx(10,-1),tx(10,1),tx(0,1)],'#9a7855');
 poly(c,[tx(2,-1),tx(4,-1),tx(4,1),tx(2,1)],col);poly(c,[tx(5,-2),tx(9,-1),tx(9,0),tx(5,-1)],'#dec195');
 R(c,...tx(10,0),k*1.5,k,col);
 if(p.shotFlash>0){const m=tx(12,0);disk(c,m[0],m[1],2*k,col);R(c,...tx(15,0),2*k,1*k,'#fff3ce');}
}
function hero(c,atlas,p,x,y,scale=1,front=false){const blink=p.inv>0&&p.inv<1.8&&Math.floor(p.inv*19)%2;c.save();if(blink)c.globalAlpha=.45;
 if(p.shield){c.globalAlpha=.45;disk(c,x,y-12*scale,18*scale,'#629eab');c.globalAlpha=1;}
 c.save();if(p.crouch&&!front){c.translate(x,y);c.scale(1,.58);c.translate(-x,-y);}
 const action=p.shotFlash?'attack':Math.abs(p.vx)>4?'walk':'idle';sprite(c,atlas,'hero',x,y,aimDir(p,front),action,Math.floor(p.walk||0)+(p.shotFlash?1:0),scale);c.restore();blaster(c,x,y,p,scale);c.restore();
}
function capsule(c,x,y,type,clock=0,open=false){const a=EMBER_WEAPONS[type],col=a?.color||(type==='heart'?'#f5a3a2':'#91e6db'),mark=a?.mark||(type==='heart'?'+':'B');if(!open){poly(c,[[x-14,y],[x-8,y-8],[x+8,y-8],[x+14,y],[x+8,y+8],[x-8,y+8]],'#193944');R(c,x-10,y-4,20,8,'#706f60');R(c,x-7,y-5,14,3,'#b8bc9f');R(c,x-4,y-4,8,8,col);R(c,x-16,y-1,4,3,'#b4d7d1');R(c,x+12,y-1,4,3,'#b4d7d1');}
 else{disk(c,x,y,8,'#243c43');disk(c,x,y,6,col);text(c,mark,x,y-3,'#283944',1,'center');}
 if(Math.floor(clock*4)%2)R(c,x-1,y-10,2,2,'#f7efc8');
}
// Encounter-specific depth silhouettes behind the existing native bosses.
// Their central atlas bodies, physical hitboxes, direction and animation remain
// authoritative; the extra clusters are armor, webbing, filigree and spell wisps.
function bossBackdrop(c,b,x,y,k=1){const cl=b.flash?'#fff0c0':'#a3beb1',lift=Math.sin(b.clock*2)*2;
 if(b.pattern==='roots'){
  for(let side of [-1,1]){poly(c,[[x+side*6*k,y-24*k],[x+side*18*k,y-21*k],[x+side*24*k,y-15*k],[x+side*16*k,y-10*k],[x+side*6*k,y-13*k]],'#364f44');R(c,x+side*13*k-2,y-20*k,5*k,3*k,'#81956c');poly(c,[[x+side*6*k,y-4*k],[x+side*22*k,y-3*k],[x+side*27*k,y+1*k],[x+side*16*k,y+1*k],[x+side*5*k,y]],'#364c41');}
 }else if(b.pattern==='gates'||b.pattern==='vent'){
  const hot=b.pattern==='vent';for(let side of [-1,1]){poly(c,[[x+side*7*k,y-33*k],[x+side*16*k,y-31*k],[x+side*22*k,y-19*k],[x+side*20*k,y-9*k],[x+side*11*k,y-11*k]],hot?'#69483c':'#4f6268');R(c,x+side*15*k-2,y-28*k,4*k,3*k,hot?'#c58d5a':'#a6b9ad');R(c,x+side*18*k-1,y-19*k,3*k,5*k,hot?'#f1b46c':'#829e98');}
 }else if(b.pattern==='web'){
  for(let side of [-1,1])for(let j=0;j<4;j++){let yj=y-(9+j*5)*k,xx=x+side*(19+j*2)*k;poly(c,[[x+side*4*k,yj-2*k],[xx,yj-5*k+lift],[xx+side*4*k,y-3*k],[xx+side*k,y-2*k],[xx-side*3*k,yj-2*k],[x+side*5*k,yj+2*k]],'#292e45');R(c,xx-side,yj-3*k+lift,2*k,1*k,'#927e92');}
 }else if(b.pattern==='mirror'||b.pattern==='crown'){
  const crown=b.pattern==='crown';for(let side of [-1,1]){poly(c,[[x+side*5*k,y-32*k],[x+side*18*k,y-26*k],[x+side*23*k,y-14*k],[x+side*12*k,y-5*k],[x+side*9*k,y-19*k]],crown?'#68517e':'#655979');R(c,x+side*18*k-2,y-23*k,4*k,2*k,crown?'#c392bc':'#adc7d0');R(c,x+side*18*k-1,y-22*k,2*k,5*k,crown?'#d3add0':'#91b2c6');}
 }else if(b.pattern==='charge'){
  for(let side of [-1,1]){poly(c,[[x+side*5*k,y-28*k],[x+side*11*k,y-36*k],[x+side*17*k,y-27*k],[x+side*22*k,y-16*k],[x+side*12*k,y-19*k]],'#608c9f');poly(c,[[x+side*6*k,y-28*k],[x+side*11*k,y-36*k],[x+side*12*k,y-27*k]],'#d4e4df');}
 }else if(b.pattern==='sweep'){
  for(let side of [-1,1]){poly(c,[[x+side*5*k,y-28*k],[x+side*24*k,y-22*k],[x+side*23*k,y-11*k],[x+side*7*k,y-9*k]],'#3c5967');R(c,x+side*17*k-3,y-20*k,6*k,2*k,'#b4c0b6');R(c,x+side*19*k-3,y-15*k,4*k,2*k,'#d5a773');}
 }
}
function bossWard(c,b,x,y,scale=1){const k=scale,col=b.flash?'#fff0c0':'#e9bc96';switch(b.pattern){
 case'roots':for(const s of [-1,1])poly(c,[[x+s*8*k,y-4*k],[x+s*22*k,y],[x+s*18*k,y-5*k],[x+s*27*k,y-7*k],[x+s*11*k,y-11*k]],'#6c9369');break;
 case'gates':R(c,x-8*k,y-19*k,16*k,4*k,'#a7bead');R(c,x-3*k,y-18*k,6*k,2*k,col);break;
 case'web':for(const s of [-1,1]){R(c,x+s*12*k-1,y-16*k,5*k,1,'#dac6d9');R(c,x+s*15*k,y-12*k,4*k,1,'#b7abcb');}break;
 case'mirror':disk(c,x,y-25*k,5*k,'#8ab8d4');disk(c,x,y-25*k,3*k,col);break;
 case'charge':for(const s of [-1,1])poly(c,[[x+s*7*k,y-29*k],[x+s*11*k,y-37*k],[x+s*13*k,y-29*k]],'#a9d9ec');break;
 case'vent':R(c,x-8*k,y-17*k,16*k,7*k,'#9c684c');R(c,x-5*k,y-16*k,10*k,3*k,'#fac589');R(c,x-5*k,y-12*k,10*k,1,'#d78666');break;
 case'sweep':for(const s of [-1,1]){poly(c,[[x+s*6*k,y-26*k],[x+s*25*k,y-20*k],[x+s*18*k,y-12*k],[x+s*5*k,y-15*k]],'#7f9aab');R(c,x+s*15*k-2*k,y-18*k,4*k,2*k,col);}break;
 case'crown':poly(c,[[x-12*k,y-31*k],[x-12*k,y-39*k],[x-5*k,y-34*k],[x,y-43*k],[x+5*k,y-34*k],[x+12*k,y-39*k],[x+12*k,y-31*k]],'#d9acbc');R(c,x-11*k,y-31*k,22*k,2*k,'#73557f');disk(c,x,y-36*k,3*k,'#f6d394');break;
}}
const tellColor='#f4cb89';
function attackTell(c,e,cx,cy,boss=false){
 if(e.intent!=='windup'||!e.aim)return;
 const x=e.x-cx,y=e.y-cy-(boss?22:12),tx=e.aim.x-cx,ty=e.aim.y-cy-12;
 c.save();c.globalAlpha=.8;
 // Dashed, locked aiming lane: shown only during the real attack tell.
 const distance=Math.hypot(tx-x,ty-y),limit=Math.min(distance,boss?122:70);
 for(let j=9;j<limit;j+=7){const f=j/Math.max(1,distance);R(c,x+(tx-x)*f,y+(ty-y)*f,3,1,tellColor);}
 disk(c,x,y,4,'#593b36');disk(c,x,y,2,tellColor);R(c,x-1,y-9,2,3,tellColor);R(c,x-1,y-5,2,1,tellColor);
 c.restore();
}
function warningFloor(c,h,cx,cy,stageTime,boss=false){
 const x=h.x-cx,y=h.y-cy;if(x<-36||x>W+36||y<-36||y>H+36)return;
 const state=boss?h.age<h.warning?'warning':'active':emberHazardState(h,stageTime);
 const hue=h.kind==='rift'||h.kind==='voidRift'?'#d1a5ea':h.kind==='seed'?'#bddb87':'#ffbf76';
 R(c,x-h.w,y-3,h.w*2,4,'#30323e');R(c,x-h.w+2,y-3,h.w*2-4,1,state==='idle'?'#7d746b':hue);
 if(state==='warning'){for(let j=-h.w+2;j<h.w;j+=5)R(c,x+j,y-5,2,2,hue);c.globalAlpha=.65;R(c,x-h.w,y-23,1,19,hue);R(c,x+h.w-1,y-23,1,19,hue);c.globalAlpha=1;}
 if(state==='active'){const height=boss?36:22;for(let j=-h.w+3;j<h.w;j+=7){const k=Math.abs(j)/(h.w||1);poly(c,[[x+j-4,y],[x+j,y-height+k*8],[x+j+3,y-9],[x+j+5,y]],hue);R(c,x+j,y-height*.58,1,height*.55,'#fff0bf');}}
}
function corridor(c,d,level,p,atlas){
 drawEmberCorridorEnvironment(c,d,level.theme);if(d.phase==='gate')text(c,'UP - ADVANCE',192,115,'#d9e6b8',2,'center');
 for(const e of d.enemies){const x=e.x,y=e.y;R(c,x-13,y-25,26,26,'#142c36');R(c,x-11,y-23,22,22,p[3]);R(c,x-9,y-21,18,18,p[0]);R(c,x-12,y-25,5,2,p[7]);R(c,x+7,y-25,5,2,p[7]);R(c,x-12,y-2,5,2,p[7]);R(c,x+7,y-2,5,2,p[7]);disk(c,x,y-12,5,e.flash?'#fff0ba':'#e99eb7');sprite(c,atlas,e.id,x,y+5,0,e.flash||e.intent==='windup'?'attack':'idle',Math.floor(d.time*6),.82,e.flash>0);attackTell(c,e,0,0);}
 if(d.boss){const b=d.boss;bossBackdrop(c,b,b.x,b.y+4,.85);sprite(c,atlas,b.id,b.x,b.y+4,0,'attack',Math.floor(b.clock*7),1.8,b.flash>0);bossWard(c,b,b.x,b.y+4,.85);attackTell(c,b,0,0,true);if(d.enemies.length){c.globalAlpha=.4;disk(c,b.x,b.y-25,29,'#7e9cdb');c.globalAlpha=1;}}
 text(c,'CHAMBER '+d.room+' / '+level.rooms,192,104,'#d6c39f',1,'center');
}
export function drawEmberPlay(c,d,level,atlas,terrain){
 const p=PALETTES[level.theme],corr=level.mode==='corridor',cx=d.camX,cy=d.camY;
 if(corr)corridor(c,d,level,p,atlas);else{
  back(c,p,level.theme,d.clock,cx,cy);
  for(const a of level.platforms)ledge(c,p,terrain,a,cx,cy,level.theme);
  for(const h of level.hazards)warningFloor(c,h,cx,cy,d.layoutVersion===2?d.stageTime:d.time);
  for(const h of d.warnings||[])warningFloor(c,h,cx,cy,d.stageTime,true);
  for(const e of d.enemies){const x=e.x-cx,y=e.y-cy;if(x<-35||x>419||y<-40||y>250)continue;if(e.id==='ward_mount'){drawEmberMount(c,e.intent?{...e,shot:e.intent==='windup'?0:1}:e,x,y);attackTell(c,e,cx,cy);continue;}if(!['bat','imp','ghost','beholder'].includes(e.id))R(c,x-7,y,14,2,'#22343d');sprite(c,atlas,e.id,x,y,e.dir>0?6:2,e.flash||e.intent==='windup'||e.intent==='active'?'attack':e.intent==='recover'?'idle':'walk',Math.floor(e.clock*6),e.id==='golem'?1.12:.95,e.flash>0);attackTell(c,e,cx,cy);}
  if(d.boss){const b=d.boss,x=b.x-cx,y=b.y-cy;if(x>-40&&x<424&&y>-40&&y<260){R(c,x-18,y+1,36,3,'#22313b');bossBackdrop(c,b,x,y,1);sprite(c,atlas,b.id,x,y,2,'attack',Math.floor(b.clock*5),2.18,b.flash>0);bossWard(c,b,x,y,1);attackTell(c,b,cx,cy,true);disk(c,x,y-26,3,b.flash?'#fff5c4':'#eab2a9');}}
 }
 for(const o of d.pods)if(o.x-cx>-20&&o.x-cx<404&&o.y-cy>-20&&o.y-cy<236)capsule(c,o.x-cx,o.y-cy+(o.bob||0),o.type,d.clock);
 for(const o of d.loot)capsule(c,o.x-cx,o.y-cy,o.type,d.clock,true);
 for(const o of d.shots){const x=o.x-cx,y=o.y-cy,col=EMBER_WEAPONS[o.kind]?.color||'#ffe9a6',len=Math.hypot(o.vx,o.vy)||1,ux=o.vx/len,uy=o.vy/len,tail=o.kind==='beam'?10:4,r=o.kind==='flare'?2.5:1.2;
  poly(c,[[x-ux*tail-uy*r,y-uy*tail+ux*r],[x+ux*2-uy*r,y+uy*2+ux*r],[x+ux*2+uy*r,y+uy*2-ux*r],[x-ux*tail+uy*r,y-uy*tail-ux*r]],'#342f39');
  for(let j=0;j<tail;j+=2)R(c,x-ux*j,y-uy*j,o.kind==='flare'?3:2,o.kind==='flare'?3:2,col);R(c,x,y,2,1,'#fff4ce');
 }
 for(const o of d.hostiles){const x=o.x-cx,y=o.y-cy,style=o.style,colors={web:'#d4bedf',ice:'#b1def3',mirror:'#b1c6f3',wisp:'#c4a8ee',stone:'#bca69a',thorn:'#d8ca80',seed:'#c0d684',ward:'#ffc17d',ember:'#ff9c6e'},col=colors[style]||'#d27982';disk(c,x,y,4,'#513544');disk(c,x,y,3,col);disk(c,x,y,2,'#ffd0b4');R(c,x-1,y-1,1,1,'#fff1c9');if(style==='web'||style==='mirror'){R(c,x-5,y,2,1,col);R(c,x+4,y,2,1,col);}}

 hero(c,atlas,d.player,d.player.x-cx,d.player.y-cy,1.1,corr);
 for(const f of d.effects){c.globalAlpha=Math.min(1,f.t*4);R(c,f.x-cx,f.y-cy,2,2,f.color);c.globalAlpha=1;}
 R(c,0,0,W,20,'#142634');R(c,0,18,W,1,p[3]);R(c,0,19,W,1,'#b69c6d');R(c,1,1,2,16,p[3]);R(c,W-3,1,2,16,p[3]);text(c,'LIVES '+d.lives,8,3,'#f2d4a9');for(let h=0;h<3;h++){const a=8+h*9,col=h<d.player.hp?'#e79b93':'#4b5962';R(c,a,12,3,2,col);R(c,a+4,12,3,2,col);R(c,a,14,7,1,col);R(c,a+1,15,5,1,col);R(c,a+2,16,3,1,col);R(c,a+3,17,1,1,col);R(c,a+1,12,1,1,h<d.player.hp?'#fbd0ae':col);}
 text(c,level.name,192,3,p[7],1,'center');text(c,'ZONE '+d.stage+'/8',192,12,'#abd7c3',1,'center');text(c,String(d.score).padStart(6,'0'),376,3,'#f8e1a8',1,'right');text(c,EMBER_WEAPONS[d.player.weapon]?.name||'PULSE',376,12,EMBER_WEAPONS[d.player.weapon]?.color,1,'right');
 if(d.boss){R(c,76,24,232,12,'#18263a');R(c,74,26,2,8,p[7]);R(c,308,26,2,8,p[7]);R(c,77,25,230,1,'#d3c2aa');R(c,79,28,226,5,'#4b3448');R(c,79,28,226*Math.max(0,d.boss.hp/d.boss.maxHp),5,'#e38f8b');text(c,level.boss+(d.boss.combatPhase===2?' - PHASE II':''),192,37,'#f1d4ac',1,'center');}
 if(d.phase==='clear'){R(c,68,80,248,40,'#182b37ef');text(c,'WARD SHATTERED',192,88,'#fae0a4',2,'center');text(c,'NEXT REGION',192,108,'#b7e0c8',1,'center');}
 if(d.stageTime<3&&d.phase!=='clear'&&!d.boss){c.globalAlpha=Math.min(1,(3-d.stageTime)*1.1);R(c,24,32,336,29,'#182736e8');text(c,level.name,192,36,p[7],2,'center');text(c,level.hint.slice(0,48),192,52,'#b7d4c4',1,'center');c.globalAlpha=1;}
}
export function drawEmberTitle(c,d,atlas,terrain){
 const t=d.clock,p=PALETTES.forest;back(c,p,'forest',t,t*11);
 // Animated native attract tableau: distant ridgeline, ruined gate, ember
 // projector hero, incoming monster silhouettes, firefly particles, title.
 const gateX=293;ruin(c,gateX-23,183,89,12,p);ruin(c,gateX+19,183,89,12,p);R(c,gateX-21,91,60,6,p[1]);R(c,gateX-16,84,50,8,p[3]);R(c,gateX-9,78,36,8,p[2]);R(c,gateX-6,113,28,61,'#213d49');disk(c,gateX+7,130,12,'#40636a');disk(c,gateX+7,130,8,'#b38abd');disk(c,gateX+7,130,5,'#e5aabd');
 ledge(c,p,terrain,{x:0,y:184,w:384},0,0);const b={x:62,y:184,face:1,aimX:1,aimY:0,weapon:'scatter',shotFlash:Math.floor(t*2)%2?.06:0,vx:5,walk:t*3};hero(c,atlas,b,62,184,2.35);
 sprite(c,atlas,'tree_ent',326+Math.sin(t*.7)*6,184,2,'attack',Math.floor(t*4),2.2);
 sprite(c,atlas,'wolf',274+Math.sin(t*1.3)*8,182,2,'walk',Math.floor(t*7),1.25);
 sprite(c,atlas,'bat',265+Math.sin(t*2)*17,113+Math.cos(t*3)*6,2,'walk',Math.floor(t*9),1);
 for(let i=0;i<37;i++){let x=mod(i*71-t*(7+i%5),W),y=mod(i*31+t*12,176)+17;c.globalAlpha=.45+.35*Math.sin(t*3+i);R(c,x,y,i%7===0?2:1,1,i%3?'#e3c68c':'#addeb0');c.globalAlpha=1;}
 if(b.shotFlash){R(c,100,143,21,2,'#ffe9ac');R(c,124,138,10,1,'#ffd39a');}
 R(c,7,6,370,105,'#132f3aa0');R(c,7,8,3,100,'#6d9e87');R(c,374,8,3,100,'#6d9e87');R(c,7,6,370,1,'#c09b6e');R(c,7,110,370,1,'#6d9e87');
 logo(c,'EMBER',192,15,5);logo(c,'VANGUARD',192,59,4);
 text(c,'EIGHT REALMS - ONE LAST WARD',192,99,'#e9d6a1',1,'center');
 R(c,122,145,140,59,'#152c39e8');R(c,122,145,140,1,'#c7a67b');R(c,0,213,W,3,'#b39366');R(c,0,0,W,2,'#b39366');
}
export function drawEmberResult(c,d){R(c,0,0,W,H,'#12212ec8');R(c,37,62,310,86,'#213746');R(c,39,64,306,2,'#d6bd8c');const title=d.mode==='paused'?'PAUSED':d.mode==='won'?'TWILIGHT SEALED':'VANGUARD DOWN';logo(c,title,192,75,2);text(c,'SCORE '+d.score+'  /  ZONES '+d.cleared+' OF 8',192,106,'#dedab3',1,'center');}
