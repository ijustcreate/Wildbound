/** Warm falloff from each authored watch lantern. Fixed bands, no per-frame gradients. */
export function drawHuntLanternGlow(c,x,y){
 c.save();c.fillStyle='#efbb72';
 for(const [r,a] of [[17,.025],[14,.045],[11,.065],[8,.085],[5,.10]]){c.globalAlpha=a;c.beginPath();c.ellipse(x,y,r,r*.83,0,0,Math.PI*2);c.fill();}
 c.restore();
}
