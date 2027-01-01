// Authored rock footprints match the two existing mermaid shelves. Keep the
// collision/support geometry shared between movement, rendering and gaze.
export const LAGOON_SHELVES=Object.freeze([
 Object.freeze({id:'rose-shelf',x:17378,y:5388,rx:54,ry:14,height:23}),
 Object.freeze({id:'gray-shelf',x:17542,y:5425,rx:42,ry:13,height:20}),
]);
export const LAGOON_GROTTO='lagoon-waterfall-grotto';
export const LAGOON_GROTTO_GATE=Object.freeze({id:LAGOON_GROTTO,name:'Waterfall Grotto',entrance:'center-waterfall',x:17482,y:5253});
export const LAGOON_GROTTO_EXIT=Object.freeze({x:8000,y:5600});
export const LAGOON_GROTTO_ARRIVAL=Object.freeze({x:8000,y:5537});
const eligible=a=>a?.hp>0&&!a.kind&&!a.room&&!a.trainRide&&!a.pirateRide&&!a.vehicleId&&!a.broomMount&&!a.wingHover&&!a.stableHorseId&&!a.controlledFollowerId;
const exterior=t=>t?.design?.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality&&!t.wildLandsOverview;
export const shelfAt=(x,y)=>LAGOON_SHELVES.find(s=>((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2<=1);
export function lagoonShelfSupport(t,a){
 if(!exterior(t)||!eligible(a))return 0;
 const s=shelfAt(a.x,a.y);
 return s&&(a.jumpHeight>=s.height||a.groundHeight===s.height)?s.height:0;
}
export function lagoonShelfRider(t,a){
 return exterior(t)&&eligible(a)&&!a.jumpHeight&&!!a.groundHeight&&lagoonShelfSupport(t,a)===a.groundHeight;
}
export function lagoonShelfDepth(t,a,depth){
 const s=exterior(t)&&eligible(a)&&shelfAt(a.x,a.y);
 return s&&(a.jumpHeight||a.groundHeight||0)>=s.height?Math.max(depth,s.y+.1):depth;
}
// Stronger local hop permits the longer authored route, but only from these
// named shelves/logs. Direction remains player-controlled; no snap or flight.
export function lagoonHopFrom(t,a){
 return exterior(t)&&eligible(a)&&(lagoonShelfRider(t,a)||/^lagoon-log-(west|east)$/.test(a.floatingPlatformId||''));
}
export function lagoonShelfClears(rock,x,y,height,from){
 if(!eligible(from)||height<0)return false;
 const s=LAGOON_SHELVES.find(q=>q.x===rock.x&&q.y===rock.y);
 return !!s&&(height>=s.height||shelfAt(from.x,from.y)===s&&from.groundHeight===s.height);
}
export function lagoonThreshold(x,y){
 const q=LAGOON_GROTTO_GATE;
 return ((x-q.x)/40)**2+((y-q.y)/19)**2<=1;
}
export function nearLagoonGrotto(t,a){
 if(!t?.design?.wildLands||t.activeTwilightReality||!eligible(a)||a.jumpHeight>0)return false;
 if(t.design.activeRoom===LAGOON_GROTTO)return Math.hypot(a.x-LAGOON_GROTTO_EXIT.x,a.y-LAGOON_GROTTO_EXIT.y)<=45;
 return exterior(t)&&Math.hypot(a.x-LAGOON_GROTTO_GATE.x,a.y-LAGOON_GROTTO_GATE.y)<=35;
}
// One compact, dry walkable grotto, no other world geometry or hazards.
export function lagoonGrottoBlocked(x,y,radius=0){
 return ((x-8000)/Math.max(1,164-radius))**2+((y-5480)/Math.max(1,143-radius))**2>1;
}
export function drawLagoonGrotto(c,bounds,time=0){
 c.save();
 c.fillStyle='#0b2027';c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 c.translate(8000,5480);
 const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 const ledge=(rx,ry,color,grain)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<=60;i++){const a=i/60*Math.PI*2,n=1+grain*(Math.sin(i*1.7)+.65*Math.sin(i*.79));const x=Math.round(rx*Math.cos(a)*n),y=Math.round(ry*Math.sin(a)*n);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();c.fill();};
 ledge(193,173,'#142b33',.018);ledge(186,165,'#213d44',.023);ledge(180,158,'#3a5960',.021);ledge(174,152,'#58736f',.013);ledge(167,146,'#67877c',.006);
 // Layered rock shadows and soft uneven patches in the dry sandstone floor.
 for(let i=0;i<17;i++){const a=i*2.399963,r=.15+.7*((i*31%17)/17);ellipse(Math.round(Math.cos(a)*145*r),Math.round(Math.sin(a)*128*r),10+i%8*2,4+i%5*2,i%3?'#5f8075':'#719087');}
 // Stable sparse pixel floor grain and wall facets.
 for(let i=0;i<320;i++){const a=i*2.399963,r=Math.sqrt((i+.5)/320),x=Math.round(152*r*Math.cos(a)),y=Math.round(130*r*Math.sin(a));c.fillStyle=i%5?'#587970':'#8aa095';c.fillRect(x,y,2+i%4,1+i%2);}
 for(let i=0;i<37;i++){const a=i/37*Math.PI*2,x=Math.round(Math.cos(a)*173),y=Math.round(Math.sin(a)*152),w=8+i%6;c.fillStyle='#223e45';c.fillRect(x-4,y-4,w+3,9+i%3);c.fillStyle='#4b686a';c.fillRect(x-4,y-6,w,4);c.fillStyle='#77938b';c.fillRect(x,y-6,4+i%4,2);}
 for(const [x,y] of [[-93,28],[80,63],[-60,-65],[67,-39]]){c.fillStyle='#4e6f65';c.fillRect(x-4,y+2,12,4);c.fillStyle='#d0c4a4';c.fillRect(x,y,5,3);c.fillStyle='#a5bcad';c.fillRect(x+7,y-2,3,3);}
 // Bioluminescent clusters and a distant waterfall visible at the north wall.
 for(const [x,y] of [[-125,-32],[-102,-92],[101,-90],[127,28]]){ellipse(x,y,15,6,'#41696c');for(let i=0;i<5;i++){const xx=x-8+4*i,yy=y-7-(i%3)*4;c.fillStyle='#31545b';c.fillRect(xx,yy,3,9);c.fillStyle=i%2?'#9bd9c3':'#64bfb6';c.fillRect(xx,yy,3,4);}}
 ellipse(0,-111,39,14,'#235963');ellipse(0,-111,31,10,'#77b4ad');
 for(let i=0;i<10;i++){const x=-25+i*5,y=-141+Math.round((time*25+i*11)%19);c.fillStyle=i%2?'#b7e4d8':'#609eab';c.fillRect(x,y,2,15);}
 // The exit is a recognizable wet arch and threshold, not a magic portal.
 ellipse(0,120,28,9,'#39595c');ellipse(0,111,22,17,'#1c343a');ellipse(0,109,15,13,'#86b8ba');c.fillStyle='#a9d2ce';c.fillRect(-13,118,26,3);
 c.restore();
}
export function drawLagoonGrottoMouth(c,time=0){
 const {x,y}=LAGOON_GROTTO_GATE;
 c.save();c.translate(x,y);
 // Stone threshold directly below the centre fall. The curved dark opening
 // remains legible behind a few translucent threads of the waterfall.
 c.fillStyle='#23343c';c.beginPath();c.ellipse(-4,-26,25,26,0,0,Math.PI*2);c.fill();
 c.fillStyle='#607476';c.beginPath();c.ellipse(-4,-26,20,21,0,0,Math.PI*2);c.fill();
 c.fillStyle='#12232c';c.beginPath();c.ellipse(-4,-25,15,17,0,0,Math.PI*2);c.fill();
 c.fillStyle='#506c6d';c.beginPath();c.ellipse(0,0,40,19,0,0,Math.PI*2);c.fill();
 c.fillStyle='#819d94';c.beginPath();c.ellipse(0,-2,36,15,0,0,Math.PI*2);c.fill();
 for(let i=0;i<9;i++){c.fillStyle=i%2?'#a6b9a9':'#647d76';c.fillRect(-27+i*6,-6+(i%3)*4,5,2);}
 for(let i=0;i<7;i++){const y=-42+((time*56+i*13)%35);c.fillStyle=i%2?'#bcf4e99e':'#6dbbc2a0';c.fillRect(-11+i*5,Math.round(y),2,Math.min(9,-y));}
 c.fillStyle='#d0e5d7ad';c.fillRect(-12,-9,7,2);c.fillRect(9,-7,9,2);
 c.restore();
}
