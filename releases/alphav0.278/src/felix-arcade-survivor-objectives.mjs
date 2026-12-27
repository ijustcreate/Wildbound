// Control zones use one shared ground radius for capture and rendering.
export const HUNT_ZONE_RADIUS=48,HUNT_ZONE_DURATION=7,HUNT_ZONE_HALF=HUNT_ZONE_DURATION/2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const huntZoneContains=(o,p)=>Math.hypot(o.x-p.x,o.y-p.y)<=HUNT_ZONE_RADIUS;
export function huntZoneGuardianKind(climate,wave){
 if(climate==='snow')return wave>=7?'wolf':'ghost';
 if(climate==='desert')return wave>=8?'imp':'slime';
 if(climate==='marsh')return wave>=6?'spider':'slime';
 return wave>=9?'tree_ent':wave>=5?'spider':'slime';
}
export function drawHuntControlZone(c,x,y,o,active=false){
 const priorAlpha=c.globalAlpha,progress=clamp(o.progress/HUNT_ZONE_DURATION,0,1),color=active?'#b8e6a4':'#75c4aa';
 // The translucent floor is readable under foes, paths and grass.
 for(const [s,a] of [[1,.12],[.86,.11],[.66,.10]]){c.globalAlpha=a+(active?.03:0);c.fillStyle=color;c.beginPath();c.arc(Math.round(x),Math.round(y),HUNT_ZONE_RADIUS*s,0,Math.PI*2);c.fill();}
 c.globalAlpha=.43;c.lineWidth=1;c.strokeStyle=color;c.beginPath();c.arc(x,y,HUNT_ZONE_RADIUS-.5,0,Math.PI*2);c.stroke();
 if(progress>0){c.globalAlpha=.87;c.lineWidth=2;c.strokeStyle='#d7f1b0';c.beginPath();c.arc(x,y,HUNT_ZONE_RADIUS-1,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);c.stroke();}
 c.lineWidth=1;c.globalAlpha=priorAlpha;
}
const biomeColors={forest:'#49654b',marsh:'#345c53',snow:'#8299a3',desert:'#987f55'};
const memo=new Map();
function terrainStamp(key,w,h,worldWidth,worldHeight,climate,water){
 const name=[key,w,h,worldWidth,worldHeight].join(':');if(memo.has(name))return memo.get(name);
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?Object.assign(document.createElement('canvas'),{width:w,height:h}):null;
 const rows=[],c=canvas?.getContext('2d');
 for(let y=0;y<h;y++){let from=0,last=null;for(let x=0;x<=w;x++){
  const wx=(x+.5)/w*worldWidth,wy=(y+.5)/h*worldHeight,v=x===w?null:water(wx,wy),color=x===w?null:v==='deep'?'#305d77':v==='shallow'?'#4c8581':v==='shore'?'#a09a78':biomeColors[climate(wx,wy)]||biomeColors.forest;
  if(color===last)continue;if(last){if(c){c.fillStyle=last;c.fillRect(from,y,x-from,1);}else rows.push([from,y,x-from,last]);}from=x;last=color;
 }}
 const value={canvas,rows};if(memo.size>=4)memo.delete(memo.keys().next().value);memo.set(name,value);return value;
}
export function drawHuntZoneMarker(c,x,y,active=false){
 x=Math.round(x);y=Math.round(y);const prior=c.globalAlpha;c.globalAlpha=1;c.fillStyle='#18272d';
 for(let row=0;row<6;row++){const half=Math.min(4,row);c.fillRect(x-half,y+row-3,half*2+1,1);}
 c.fillStyle=active?'#f4fcaf':'#a9ef9a';
 for(let row=0;row<4;row++)c.fillRect(x-row,y+row-2,row*2+1,1);
 c.globalAlpha=prior;
}
export function drawHuntGoalMap(c,{x=307,y=48,w=70,h=43,worldWidth,worldHeight,seed,player,shrines=[],objectives=[],climate,water}){
 const old=c.globalAlpha; c.globalAlpha=.94;c.fillStyle='#18282e';c.fillRect(x-2,y-2,w+4,h+4);c.fillStyle='#7b9685';c.fillRect(x-1,y-1,w+2,h+2);
 const stamp=terrainStamp(seed,w,h,worldWidth,worldHeight,climate,water);
 if(stamp.canvas)c.drawImage(stamp.canvas,x,y);else for(const [xx,yy,a,color]of stamp.rows){c.fillStyle=color;c.fillRect(x+xx,y+yy,a,1);}
 const point=o=>({x:Math.round(x+clamp(o.x/worldWidth,0,1)*(w-1)),y:Math.round(y+clamp(o.y/worldHeight,0,1)*(h-1))});
 // Quiet shrine diamonds and chests; triangles exclusively identify active zones.
 for(const s of shrines){if(s.claimed)continue;const p=point(s);c.fillStyle='#183036';c.fillRect(p.x-2,p.y-1,5,3);c.fillStyle='#bfebe7';c.fillRect(p.x,p.y-2,1,5);c.fillRect(p.x-1,p.y,3,1);}
 for(const o of objectives){if(o.done||o.kind!=='chest')continue;const p=point(o);c.fillStyle='#243136';c.fillRect(p.x-2,p.y-2,5,5);c.fillStyle='#efcb7e';c.fillRect(p.x-1,p.y-1,3,3);}
 const zones=objectives.filter(o=>!o.done&&o.kind==='zone');
 for(const o of zones){const p=point(o);drawHuntZoneMarker(c,clamp(p.x,x+6,x+w-7),clamp(p.y,y+4,y+h-3),huntZoneContains(o,player));}
 // Player kept distinct white center on a teal outline even when overlapping.
 if(player){const p=point(player);c.fillStyle='#173a43';c.fillRect(p.x-2,p.y-2,5,5);c.fillStyle='#f8f4dc';c.fillRect(p.x-1,p.y-1,3,3);c.fillStyle='#c4f4da';c.fillRect(p.x,p.y,1,1);}
 c.globalAlpha=old;
}
