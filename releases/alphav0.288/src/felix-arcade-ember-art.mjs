import {drawArcadeSprite,drawArcadeTile} from './felix-arcade-sprite-art.mjs';
import {EMBER_WEAPONS} from './felix-arcade-ember-levels.mjs';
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
function back(c,p,theme,t,camX=0,camY=0){
 R(c,0,0,W,H,p[0]);for(let i=0;i<12;i++){c.globalAlpha=.10;R(c,0,i*15,W,14,p[1]);c.globalAlpha=1;}
 if(theme==='forest'||theme==='snow'||theme==='water'||theme==='ember'||theme==='void'){
  const sunX=theme==='void'?295:300,sunY=49;disk(c,sunX,sunY,39,p[1]);disk(c,sunX,sunY,27,p[2]);disk(c,sunX,sunY,23,theme==='void'?'#b68ec5':p[4]);
  for(let i=0;i<22;i++){const x=mod(i*83-camX*.085,416)-16,y=21+noise(i)*81;if(theme==='void'||theme==='snow'){c.globalAlpha=.45+.35*Math.sin(t*1.7+i);R(c,x,y,1+(i%6===0),1,p[7]);c.globalAlpha=1;}else{R(c,x,y,20+Math.floor(noise(i,9)*16),3,p[1]);R(c,x+7,y-3,13,3,p[1]);}}
  for(let k=0;k<2;k++){const pts=[[0,H]];for(let i=-2;i<19;i++){const x=i*31-mod(camX*(.10+k*.1),31),y=98+k*41-noise(i+Math.floor(camX*(.10+k*.1)/31),k)*40;pts.push([x,y]);}pts.push([W,H]);poly(c,pts,p[k+1]);}
  if(theme==='forest'||theme==='snow')for(let i=-1;i<15;i++){const x=i*37-mod(camX*.28,37);let k=1+noise(i,4)*.55;if(theme==='snow')pine(c,x,183,k,p[2],p[3]);else{R(c,x-3,134,7,52,p[1]);R(c,x-1,148,2,25,p[2]);poly(c,[[x-3,153],[x-16,137],[x-12,133],[x+1,146]],p[1]);for(const [dx,dy,r] of [[0,0,16],[-13,7,12],[13,9,14],[4,-9,12]]){disk(c,x+dx*k,126+dy*k,r*k,p[2]);disk(c,x+dx*k-3,123+dy*k,Math.max(5,r*k-5),p[3]);}R(c,x-7,111,10,2,p[4]+'44');}}
  else if(theme==='water'){for(let i=0;i<5;i++){let x=22+i*89-mod(camX*.2,89);ruin(c,x,189,90-noise(i)*34,40,p);R(c,x+43,0,17,H,p[2]);R(c,x+44,0,3,H,p[3]);for(let k=0;k<12;k++){let y=mod(k*20+t*38+camY*.4,216);R(c,x+46+(k%3)*3,y,2,13,p[3]);R(c,x+48+(k%3)*2,y+2,1,7,p[4]+'88');}}}
  else if(theme==='ember'){for(let i=0;i<7;i++){const x=mod(i*69-camX*.23,490)-25,h=56+noise(i,6)*38;ruin(c,x,191,h,27,p);R(c,x+6,191-h-33,10,35,p[1]);R(c,x+4,191-h-35,14,4,p[2]);for(let k=0;k<6;k++){const y=mod(k*14-t*13,70);c.globalAlpha=.18;R(c,x+4+Math.sin(t+i+k)*5,191-h-34-y,12+y*.2,7,p[4]);c.globalAlpha=1;}R(c,x+10,168,9,14,'#804840');R(c,x+12,171,5,7,'#d88d65');}}else for(let i=0;i<11;i++){const x=mod(i*41-camX*.24,440)-20,y=188;crystal(c,x,y,1+noise(i,3)*2,p[2]);}
 }else{
  for(let i=-1;i<14;i++){const x=i*37-mod(camX*.23,37);ruin(c,x,190,146+Math.floor(noise(i)*27),16,p);R(c,x+18,44,17,3,p[2]);R(c,x+18,116,17,3,p[2]);}
  for(let i=0;i<7;i++){let x=mod(i*65-camX*.15,440)-10;R(c,x,79,24,12,p[1]);R(c,x+3,81,17,3,p[3]);R(c,x+3,86,13,2,p[2]);}
 }
}
function ledge(c,p,terrain,a,cx,cy){const x=a.x-cx,y=a.y-cy;if(x>W||x+a.w<0||y<-20||y>H)return;const l=Math.max(-8,x),r=Math.min(W+8,x+a.w);
 R(c,l,y,r-l,25,p[5]);R(c,l,y,r-l,2,p[4]);R(c,l,y+2,r-l,4,p[3]);
 if(terrain){c.save();c.beginPath();c.rect(Math.max(0,l),y+5,Math.min(W,r)-Math.max(0,l),15);c.clip();for(let i=Math.floor((l-x)/16);x+i*16<r;i++)drawArcadeTile(c,terrain,{id:p[8],x:x+i*16,y:y+4,scale:1});c.restore();c.globalAlpha=.48;R(c,l,y+5,r-l,17,p[5]);c.globalAlpha=1;}
 for(let i=Math.floor((l-x)/21);x+i*21<r;i++){const b=x+i*21;R(c,b+3,y+8,7,2,p[6]);R(c,b+12,y+14,5,2,p[6]);R(c,b+4,y+20,12,1,p[0]);}
 for(let i=Math.floor((l-x)/19);x+i*19<r;i++){const b=x+i*19;if(p[8]==='grass'||p[8]==='moss_stones'){R(c,b+5,y-2,1,3,p[4]);R(c,b+6,y-4,2,4,p[3]);R(c,b+8,y-2,2,2,p[4]);}else if(p[8]==='ice_crystal'){R(c,b+7,y-2,3,2,p[4]);}}
 R(c,l,y+24,r-l,1,p[1]);}
function fallback(c,id,x,y,k){const hero=id==='hero';R(c,x-6*k,y-22*k,12*k,18*k,hero?'#384b43':'#7f7371');R(c,x-5*k,y-23*k,10*k,7*k,hero?'#d6b581':'#bfc5a7');R(c,x-3*k,y-21*k,2*k,2*k,'#202639');R(c,x+3*k,y-21*k,2*k,2*k,'#202639');R(c,x-7*k,y-14*k,4*k,7*k,'#293c44');R(c,x+3*k,y-14*k,4*k,7*k,'#6c8b75');R(c,x-5*k,y-6*k,4*k,6*k,'#493d39');R(c,x+2*k,y-6*k,4*k,6*k,'#493d39');}
function sprite(c,atlas,id,x,y,direction,action,frame,scale=1,flash=false){if(!drawArcadeSprite(c,atlas,{id,x,y,direction,action,frame,scale,flash}))fallback(c,id,x,y,scale);}
function aimDir(p,front=false){if(front)return 4;const x=p.aimX,y=p.aimY;if(x>0&&y<0)return 5;if(x<0&&y<0)return 3;if(x>0&&y>0)return 7;if(x<0&&y>0)return 1;if(y<0)return 4;if(y>0)return 0;return p.face>0?6:2}
function blaster(c,x,y,p,k=1){let dx=p.aimX,dy=p.aimY;if(Math.hypot(dx,dy)<.2)dx=p.face;const col=EMBER_WEAPONS[p.weapon]?.color||'#f7d394';
 // Chunked fictional rune projector, not a real firearm model. Grip behind
 // amber chamber, reinforced brass shroud and luminous crystal aperture.
 const px=-dy,py=dx,baseX=x+(Math.abs(dx)>.1?Math.sign(dx):p.face)*3*k,baseY=y-(p.crouch?5:9)*k,tx=(a,b)=>[baseX+(dx*a+px*b)*k,baseY+(dy*a+py*b)*k];
 poly(c,[tx(-2,-3),tx(8,-2),tx(11,-1),tx(11,1),tx(-3,2)],'#1a2936');
 poly(c,[tx(-1,-1),tx(5,-2),tx(10,-1),tx(10,1),tx(0,1)],'#9a7855');
 poly(c,[tx(2,-1),tx(4,-1),tx(4,1),tx(2,1)],col);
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
function corridor(c,d,level,p,atlas){
 R(c,0,0,W,H,p[0]);poly(c,[[0,0],[W,0],[W,210],[0,210]],p[1]);poly(c,[[0,216],[W,216],[257,85],[127,85]],p[2]);poly(c,[[0,0],[127,85],[127,131],[0,216]],p[1]);poly(c,[[384,0],[257,85],[257,131],[384,216]],p[1]);
 for(let j=0;j<7;j++){let z=j/6,a=1-z,xx=127*a,yy=85*a;R(c,xx,yy,384-xx*2,2,p[3]);R(c,xx,210-80*a,384-xx*2,2,p[1]);R(c,xx,yy,2,210-yy-80*a,p[4]);R(c,384-xx,yy,2,210-yy-80*a,p[4]);}
 for(let j=0;j<6;j++){let y=145+j*12,off=(216-y)*.55;R(c,off,y,384-2*off,1,p[1]);for(let k=1;k<8;k++){let x=192+(k-4)*(15+j*7);R(c,x,y+1,1,5,p[1]);}}for(let j=0;j<6;j++){let x=10+j*14;R(c,x,40+j*7,1,122-j*10,p[3]);R(c,383-x,40+j*7,1,122-j*10,p[3]);}R(c,85,32,214,72,p[5]);R(c,89,36,206,66,p[1]);for(let y=40;y<100;y+=12){R(c,91,y,202,1,p[5]);for(let x=100+(y%24===0?7:0);x<290;x+=26)R(c,x,y,1,9,p[5]);}R(c,93,40,198,2,p[3]);R(c,147,44,90,62,p[0]);if(d.phase==='gate'){R(c,146,44,92,78,'#1a3b42');for(let i=0;i<8;i++){R(c,154+i*10,57,2,52,'#99d9c7');}text(c,'UP - ADVANCE',192,115,'#d9e6b8',2,'center');}
 for(let i=0;i<3;i++){const x=28+i*164;R(c,x,19,9,26,p[0]);R(c,x+2,21,5,21,p[4]);}
 for(const e of d.enemies){const x=e.x,y=e.y;R(c,x-11,y-24,22,24,'#142c36');R(c,x-9,y-22,18,20,p[3]);R(c,x-7,y-19,14,15,p[2]);disk(c,x,y-12,5,e.flash?'#fff0ba':'#e99eb7');sprite(c,atlas,e.id,x,y+5,0,e.flash?'attack':'idle',Math.floor(d.time*6),.82,e.flash>0);}
 if(d.boss){const b=d.boss;sprite(c,atlas,b.id,b.x,b.y+4,0,'attack',Math.floor(b.clock*7),1.8,b.flash>0);bossWard(c,b,b.x,b.y+4,.85);if(d.enemies.length){c.globalAlpha=.4;disk(c,b.x,b.y-25,29,'#7e9cdb');c.globalAlpha=1;}}
 text(c,'CHAMBER '+d.room+' / '+level.rooms,192,104,'#d6c39f',1,'center');
}
export function drawEmberPlay(c,d,level,atlas,terrain){
 const p=PALETTES[level.theme],corr=level.mode==='corridor',cx=d.camX,cy=d.camY;
 if(corr)corridor(c,d,level,p,atlas);else{
  back(c,p,level.theme,d.clock,cx,cy);
  for(const a of level.platforms)ledge(c,p,terrain,a,cx,cy);
  for(const h of level.hazards){const x=h.x-cx,y=h.y-cy;if(x<-20||x>400)continue;R(c,x-h.w,y-2,h.w*2,3,p[0]);R(c,x-h.w+2,y-3,h.w*2-4,1,'#ce8b66');const v=Math.sin(d.time*2+h.phase);if(v>.7){poly(c,[[x-9,y],[x-7,y-12],[x-3,y-22],[x+1,y-8],[x+5,y-19],[x+10,y]],'#e5846d');poly(c,[[x-4,y],[x,y-16],[x+4,y]],'#ffe0a0');}}
  for(const e of d.enemies){const x=e.x-cx,y=e.y-cy;if(x<-35||x>419||y<-40||y>250)continue;if(!['bat','imp','ghost','beholder'].includes(e.id))R(c,x-6,y,12,2,'#23363b');sprite(c,atlas,e.id,x,y,e.dir>0?6:2,e.flash?'attack':'walk',Math.floor(e.clock*6),e.id==='golem'?1.12:.95,e.flash>0);}
  if(d.boss){const b=d.boss,x=b.x-cx,y=b.y-cy;if(x>-40&&x<424&&y>-40&&y<260){R(c,x-18,y+1,36,3,'#22313b');sprite(c,atlas,b.id,x,y,2,'attack',Math.floor(b.clock*5),2.18,b.flash>0);bossWard(c,b,x,y,1);disk(c,x,y-26,3,b.flash?'#fff5c4':'#eab2a9');}}
 }
 for(const o of d.pods)if(o.x-cx>-20&&o.x-cx<404&&o.y-cy>-20&&o.y-cy<236)capsule(c,o.x-cx,o.y-cy+(o.bob||0),o.type,d.clock);
 for(const o of d.loot)capsule(c,o.x-cx,o.y-cy,o.type,d.clock,true);
 for(const o of d.shots){const x=o.x-cx,y=o.y-cy,col=EMBER_WEAPONS[o.kind]?.color||'#ffe9a6';R(c,x-2,y-1,o.kind==='beam'?9:4,o.kind==='flare'?5:3,'#342f39');R(c,x-1,y,o.kind==='beam'?8:3,o.kind==='flare'?4:2,col);R(c,x,y,2,1,'#fff4ce');}
 for(const o of d.hostiles){const x=o.x-cx,y=o.y-cy;disk(c,x,y,3,'#4e394e');disk(c,x,y,2,'#ed96a5');R(c,x-1,y-1,1,1,'#ffe7c8');}
 hero(c,atlas,d.player,d.player.x-cx,d.player.y-cy,1.1,corr);
 for(const f of d.effects){c.globalAlpha=Math.min(1,f.t*4);R(c,f.x-cx,f.y-cy,2,2,f.color);c.globalAlpha=1;}
 R(c,0,0,W,20,'#142634f4');R(c,0,19,W,1,p[3]);text(c,'LIVES '+d.lives,8,3,'#f2d4a9');for(let h=0;h<3;h++){R(c,8+h*9,12,7,5,h<d.player.hp?'#eaa7a2':'#4b5962');R(c,9+h*9,12,3,1,h<d.player.hp?'#fbd0ae':'#4b5962');}
 text(c,level.name,192,3,p[7],1,'center');text(c,'ZONE '+d.stage+'/8',192,12,'#abd7c3',1,'center');text(c,String(d.score).padStart(6,'0'),376,3,'#f8e1a8',1,'right');text(c,EMBER_WEAPONS[d.player.weapon]?.name||'PULSE',376,12,EMBER_WEAPONS[d.player.weapon]?.color,1,'right');
 if(d.boss){R(c,76,24,232,12,'#18263a');R(c,77,25,230,1,'#d3c2aa');R(c,79,28,226,5,'#4b3448');R(c,79,28,226*Math.max(0,d.boss.hp/d.boss.maxHp),5,'#e38f8b');text(c,level.boss,192,37,'#f1d4ac',1,'center');}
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
 R(c,7,6,370,105,'#132f3a82');R(c,7,6,370,1,'#c09b6e');R(c,7,110,370,1,'#6d9e87');
 logo(c,'EMBER',192,15,5);logo(c,'VANGUARD',192,59,4);
 text(c,'EIGHT REALMS - ONE LAST WARD',192,99,'#e9d6a1',1,'center');
 R(c,122,145,140,59,'#152c39e8');R(c,122,145,140,1,'#c7a67b');R(c,0,213,W,3,'#b39366');R(c,0,0,W,2,'#b39366');
}
export function drawEmberResult(c,d){R(c,0,0,W,H,'#12212ec8');R(c,37,62,310,86,'#213746');R(c,39,64,306,2,'#d6bd8c');const title=d.mode==='paused'?'PAUSED':d.mode==='won'?'TWILIGHT SEALED':'VANGUARD DOWN';logo(c,title,192,75,2);text(c,'SCORE '+d.score+'  /  ZONES '+d.cleared+' OF 8',192,106,'#dedab3',1,'center');}
