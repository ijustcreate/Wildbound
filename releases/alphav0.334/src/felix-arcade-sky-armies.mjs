// Tiny original pixel-art ground formations; the game uses identical hit rules in each theme.
const px=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
export function armyOffsets(t){return [[-8,1],[0,-4],[8,2]];}
export function drawSkyArmy(c,t,time,theme){const dragon=theme==='dragons';for(const [ox,oy] of armyOffsets(t)){const x=t.x+ox,y=t.y+oy,ink='#3a3034',armor=dragon?'#b9aaa1':'#79866b',light=dragon?'#e4d0a5':'#b8b18a';px(c,x-3,y+3,7,2,'#304138');px(c,x-2,y-4,5,8,ink);px(c,x-1,y-2,3,4,armor);px(c,x-2,y-5,5,3,light);px(c,x-1,y-3,3,2,'#c79576');px(c,x-2,y+2,2,2,ink);px(c,x+1,y+2,2,2,ink);
 if(dragon){px(c,x+3,y-5,1,6,'#bd914c');px(c,x+4,y-4,1,4,'#f0c77f');px(c,x+2,y-2,5,1,'#d8d2ab');}else{px(c,x-1,y-6,3,1,'#8b9870');px(c,x+2,y-3,1,5,'#684c3d');px(c,x+2,y-6,1,4,'#34434a');}
 if(t.warning>0&&Math.floor(time*16)%2===0){px(c,x+3,y-7,2,2,'#f5d38c');}}}
export function drawSkyCrate(c,t,time,theme){const x=t.x,y=t.y;px(c,x-8,y+4,17,4,'#3e5140');px(c,x-7,y-6,15,12,'#4c3432');px(c,x-6,y-5,13,10,t.flash>0?'#f4d397':'#be9562');px(c,x-6,y-4,13,2,'#e0ba75');px(c,x-5,y-2,11,6,'#956c48');px(c,x-4,y-5,2,10,'#d8ab69');px(c,x+3,y-5,2,10,'#d8ab69');px(c,x-2,y-1,5,3,theme==='dragons'?'#b6d8af':'#d9e0bb');px(c,x,y-2,1,5,'#f2eaca');}
export function drawSkyArmyShot(c,b,theme){const n=Math.hypot(b.vx,b.vy)||1,dx=b.vx/n,dy=b.vy/n;const x=b.x,y=b.y;if(theme==='dragons'){for(let q=0;q<7;q++)px(c,x-dx*q,y-dy*q,1,1,q<2?'#fff0c2':'#c09567');px(c,x-dy,y+dx,1,1,'#fce5af');px(c,x-dx*5+dy,y-dy*5-dx,1,1,'#ede0aa');}else{for(let q=0;q<4;q++)px(c,x-dx*q,y-dy*q,1,1,q<2?'#fff3ad':'#d49759');}}

export const skyShieldBasePositions=Object.freeze([[112,115],[152,138],[192,115],[232,138],[272,115]].map(([x,y])=>Object.freeze({x,y})));
export function drawSkyShieldBase(c,t,time,theme){const x=t.x,y=t.y,dragon=theme==='dragons',shine=Math.floor(time*8)%3;px(c,x-10,y+5,21,4,'#384653');px(c,x-8,y-7,17,13,'#283743');px(c,x-7,y-6,15,11,dragon?'#91958a':'#657e89');px(c,x-6,y-5,13,2,dragon?'#ceccb6':'#c1d5d3');if(dragon){px(c,x-5,y-9,3,5,'#afbaa8');px(c,x+3,y-9,3,5,'#afbaa8');px(c,x-2,y-12,5,8,'#456f84');}else{px(c,x-6,y-8,13,3,'#9abfc3');px(c,x-4,y-10,9,2,'#4c6378');px(c,x-1,y-12,2,4,'#b5c9d3');}px(c,x-3,y-3,7,6,shine===0?'#c3f7ec':'#80d4d5');px(c,x-1,y-3,3,5,'#e0fcde');px(c,x-9,y+7,3,1,'#a6e8db');px(c,x+7,y+7,3,1,'#a6e8db');
 // Number the actual five authored pylons so a missing one is readable and
 // their distinct bombing objective is never confused with ordinary scenery.
 const ordinal=Number.isInteger(t.row)&&t.row>=0&&t.row<5?t.row+1:null;
 if(ordinal){px(c,x-5,y+10,11,9,'#172d38');px(c,x-5,y+10,11,1,'#a7e3dd');c.save();c.font='bold 7px monospace';c.textAlign='center';c.textBaseline='top';c.fillStyle='#d8fff3';c.fillText(String(ordinal),Math.round(x),Math.round(y+11));c.restore();}
}
export function drawSkyBombCarrier(c,e,time){const x=e.x,y=e.y;px(c,x-4,y-13,9,7,'#26323e');px(c,x-3,y-12,7,5,'#e5a76e');px(c,x-1,y-11,3,3,'#503841');px(c,x+2,y-13,2,2,'#fff3bd');}

// Five readable, front-facing pixel silhouettes. This is cosmetic arcade art,
// and the same direction enum is used by both fictional skins.
export function skyTurretBearing(t){return (Number.isInteger(t.facing)?t.facing:2)*Math.PI/4;}
export function drawSkyTurretArm(c,t,theme){const x=t.x,y=t.y-4,a=skyTurretBearing(t),dx=Math.cos(a),dy=Math.sin(a),dragon=theme==='dragons';for(let i=0;i<=8;i++){const xx=x+dx*i,yy=y+dy*i;px(c,xx-1,yy-1,3,3,'#293940');px(c,xx,yy,1,1,dragon?'#d8b783':'#bdc8ba');}if(dragon){for(const side of [-1,1])for(let j=1;j<=4;j++)px(c,x+dx*4-dy*j*side,y+dy*4+dx*j*side,1,1,'#d5ac68');}if(t.warning>0){px(c,x+dx*9-1,y+dy*9-1,3,3,'#f2c27b');px(c,x+dx*9,y+dy*9,1,1,'#fff4c1');}}
