/** Constant-cost native-pixel luminous lightning. All mechanics and target positions remain in the caller. */
export function drawHuntLightning(c,x,y,x2,y2,color,opacity=1){
  const dx=x2-x,dy=y2-y,d=Math.hypot(dx,dy)||1,amp=Math.min(7,d*.16),nx=-dy/d*amp,ny=dx/d*amp;
  const phase=(Math.round(x2+y2)&1)?1:-1;
  // Four angular segments snapped to the native 384×216 pixel grid.
  // One path reused for each glow band, so no gradient allocation or shadow blur.
  c.save();c.lineJoin='bevel';c.lineCap='butt';c.beginPath();
  c.moveTo(Math.round(x),Math.round(y));
  c.lineTo(Math.round(x+dx*.29+nx*phase),Math.round(y+dy*.29+ny*phase));
  c.lineTo(Math.round(x+dx*.56-nx*phase*.7),Math.round(y+dy*.56-ny*phase*.7));
  c.lineTo(Math.round(x+dx*.76+nx*phase*.42),Math.round(y+dy*.76+ny*phase*.42));
  c.lineTo(Math.round(x2),Math.round(y2));
  const a=Math.max(0,Math.min(1,opacity));c.strokeStyle=color;
  c.globalAlpha=a*.10;c.lineWidth=8;c.stroke();
  c.globalAlpha=a*.22;c.lineWidth=5;c.stroke();
  c.globalAlpha=a*.62;c.lineWidth=2.5;c.stroke();
  c.strokeStyle='#fff9df';c.globalAlpha=a*.90;c.lineWidth=1;c.stroke();
  c.restore();
}

// Upgrade more independent bolts at the player's center without duplicate hits.
export function huntStormCounts(level){const tier=Math.max(1,Math.min(5,Math.floor(level)||1)),primary=[1,2,3,3,4][tier-1],chain=Math.min(6,tier+(tier===5?1:0));return {primary,chain,total:Math.min(16,primary*chain)};}
export function huntStormPrimaryTargets(source,first,candidates,range,count,visible){
 if(!first||first.dead)return [];const picked=[first],used=new Set([first.uid]),direction=e=>{const dx=e.x-source.x,dy=e.y-source.y,d=Math.hypot(dx,dy)||1;return {x:dx/d,y:dy/d,d};};
 const choices=candidates.filter(e=>!e.dead&&e.uid!==first.uid).map(e=>({e,...direction(e)})).filter(v=>v.d<range);
 for(let i=1;i<count;i++){const rays=picked.map(direction);let best,bestScore=-Infinity;for(const v of choices){if(used.has(v.e.uid))continue;const spread=Math.min(...rays.map(r=>1-(r.x*v.x+r.y*v.y))),value=spread*range*.58-v.d;if(value>bestScore&&visible(v.e)){best=v;bestScore=value;}}if(!best)break;picked.push(best.e);used.add(best.e.uid);}
 return picked;
}
