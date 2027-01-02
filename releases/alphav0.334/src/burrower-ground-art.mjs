// Small standalone terrain mark painter; no rig or core dependencies.
export const burrowerSoil={deep:'#372d26',shadow:'#503c2c',soil:'#79573e',lip:'#9a7551',light:'#b18a60'};
export const burrowerNoise=(i,seed)=>{const n=Math.sin(i*127.1+seed*311.7)*43758.5453;return n-Math.floor(n);};
const ground=burrowerSoil,noise=burrowerNoise,clamp=x=>Math.max(0,Math.min(1,x));
export function drawBurrowerDirtTrail(c,t,index=0){
 const fade=clamp(t.life/1.3),seed=(Math.round(t.x)*31+Math.round(t.y)*17+index*13);c.save();c.globalAlpha=fade*.83;
 for(let i=0;i<4;i++){const dx=Math.round((noise(i,seed)-.5)*11),dy=Math.round((noise(i+7,seed)-.5)*5),w=1+Math.floor(noise(i+13,seed)*3);c.fillStyle=i%2?ground.soil:ground.shadow;c.fillRect(Math.round(t.x)+dx,Math.round(t.y)+dy,w,2);c.fillStyle=ground.lip;c.fillRect(Math.round(t.x)+dx,Math.round(t.y)+dy-1,Math.max(1,w-1),1);}
 c.restore();
}
