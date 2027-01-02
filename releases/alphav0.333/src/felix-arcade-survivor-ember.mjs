// Render-only ballistic presentation for the Ember Flask. Ground X/Y, swept
// collision and blast radius are always owned by the existing projectile path.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function huntEmberHeight(b,age=b.age){
 const life=Math.max(.08,Number(b.life)||.08),flight=clamp(Number.isFinite(b.lobFlight)&&b.lobFlight>0?b.lobFlight:Math.max(.12,life-.12),.08,life),t=clamp(age/flight,0,1),peak=clamp(flight*24,5,23);
 return 3*(1-t)+4*peak*t*(1-t);
}
export function drawHuntEmber(c,b,x,y){
 const round=Math.round,h=huntEmberHeight(b),yy=round(y-h),alpha=c.globalAlpha;
 c.globalAlpha=alpha*(.22+.15*(1-clamp(h/23,0,1)));c.fillStyle='#1d2927';c.fillRect(x-3,y+1,7,2);c.fillRect(x-2,y,5,4);
 // A few receding sparks describe the actual curved path, not a straight tail.
 for(let j=3;j>=1;j--){const dt=.035*j;if(b.age<=dt)continue;const xx=round(x-b.vx*dt),sy=round(y-b.vy*dt-huntEmberHeight(b,b.age-dt));c.globalAlpha=alpha*(.18+.15*(3-j));c.fillStyle=j===1?'#fbb366':'#dc6946';c.fillRect(xx,sy,j===1?2:1,1);}
 c.globalAlpha=alpha*.18;c.fillStyle='#f89b54';c.fillRect(x-4,yy-3,9,7);c.fillRect(x-3,yy-4,7,9);
 c.globalAlpha=alpha;c.fillStyle='#944236';c.fillRect(x-2,yy-2,5,5);c.fillRect(x-3,yy-1,7,3);c.fillStyle='#e6733d';c.fillRect(x-2,yy-1,5,3);c.fillRect(x-1,yy-2,3,5);c.fillStyle='#ffc973';c.fillRect(x-1,yy-1,3,2);c.fillStyle='#fff3b5';c.fillRect(x,yy-1,1,1);c.globalAlpha=alpha;
}
export function drawHuntEmberImpact(c,x,y,progress){
 const alpha=c.globalAlpha,t=clamp(progress,0,1);for(let i=0;i<7;i++){const a=i*Math.PI*2/7+0.36,dist=2+t*(12+(i%3)*3),xx=Math.round(x+Math.cos(a)*dist),yy=Math.round(y+Math.sin(a)*dist*.7-4*Math.sin(Math.PI*t));c.globalAlpha=alpha*(1-t);c.fillStyle=i%3?'#f5a24e':'#ffe39a';c.fillRect(xx,yy,t<.42?2:1,1);if(t<.3){c.fillStyle='#c36b42';c.fillRect(xx,yy+1,1,2);}}
 c.globalAlpha=alpha;
}
