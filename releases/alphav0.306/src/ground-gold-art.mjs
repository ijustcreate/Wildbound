import {goldPileTier} from './ground-gold.mjs';
const ink='#543724',edge='#9a5d2e',gold='#c68c37',face='#e8b84d',bright='#ffe28a',gleam='#fff4c1';
function coin(c,x,y,stack=0){
 const r=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(x+a,y+b,w,h);};
 // A three-quarter-view coin: stepped rim, face, bronze skirt, reflected light.
 for(let i=stack;i>0;i--){r(-3,1+i*2,7,2,ink);r(-2,1+i*2,5,1,edge);r(-2,i*2,4,1,gold);}
 r(-2,-2,5,1,ink);r(-4,-1,9,3,ink);r(-2,2,5,2,ink);
 r(-3,0,7,2,edge);r(-2,-1,5,3,gold);r(-3,0,3,1,face);r(-1,-1,3,1,bright);
 r(0,1,3,1,face);r(-2,2,4,1,gold);r(-2,-1,2,1,gleam);
}
const layouts=[
 [[-5,0,0],[4,-2,0],[1,4,0]],
 [[-8,-3,0],[1,-5,1],[8,-2,0],[-4,1,0],[4,2,0],[0,4,0]],
 [[-10,-3,0],[0,-10,2],[10,-4,1],[-5,-5,2],[4,-6,2],[-13,1,0],[13,2,0],[-8,3,1],[0,1,1],[7,4,0],[-3,6,0],[3,7,0]]
];
export function goldGroundRadius(q){return [8,13,19][goldPileTier(q)];}
export function drawGroundGold(c,x,y,q,time=0,id=0,{twinkle=true}={}){
 x=Math.round(x);y=Math.round(y);
 const tier=goldPileTier(q),positions=tier===0&&q===1?[[0,1,0]]:layouts[tier].slice(0,tier===0?q:undefined);
 // Draw in increasing depth so front coins partially occlude rear coins.
 c.save();
 for(const [dx,dy,stack] of [...positions].sort((a,b)=>a[1]-b[1]))coin(c,x+dx,y+dy-4,stack);
 const phase=((time+(Number(id)||0)*.713)%3.7+3.7)%3.7;
 if(twinkle&&phase<.20){
  const [dx,dy]=positions[(Math.abs(Number(id)||0)%positions.length)|0],sx=x+dx,sy=y+dy-6;
  c.fillStyle=bright;c.fillRect(sx-2,sy,5,1);c.fillRect(sx,sy-2,1,5);
  c.fillStyle=gleam;c.fillRect(sx,sy,1,1);
 }
 c.restore();
}
export function drawGoldIcon(c,x,y,size=48,qty=3){
 c.save();c.translate(Math.round(x),Math.round(y));const s=Math.max(1,Math.floor(size/24));c.scale(s,s);
 drawGroundGold(c,0,2,qty,1,0,{twinkle:false});c.restore();
}
