const MUSHROOM_BLADES=[[-5,-2,4],[-2,0,5],[1,1,4],[4,3,3]];
const ROCK_BLADES=[[-16,-2,4],[-12,1,6],[-9,2,4],[4,-2,4],[8,0,5],[12,-3,4],[16,2,5]];
const mushroomBrushes=new WeakMap();
const plantBrushes=new WeakMap();
const BRUSH_SECONDS=.34;

function drawBlades(c,x,y,blades,scale,bend){
 x=Math.round(x);y=Math.round(y);
 for(const [offset,lean,height]of blades){
  const base=x+Math.round(offset*scale),h=Math.max(2,Math.round(height*scale));
  const top=Math.round((lean+bend)*scale);
  c.fillStyle='#38553a';c.fillRect(base-1,y,3,1);
  for(let i=1;i<=h;i++){
   const step=Math.round(top*(i/h)**2);
   c.fillStyle=i>=h-1?'#718c4e':'#506e43';
   c.fillRect(base+step,y-i,i<h-1?2:1,1);
  }
 }
}

export function forestRockGroundStyle(p){
 const s=String(p.id??p.seed??[p.artSourceX??p.x,p.artSourceRootY??p.rootY??p.y].join(':'));
 let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 const n=h>>>0,scale=Math.max(.55,Math.min(1.5,p.size/64));
 return {scale,side:n&1?1:-1,style:n%3,seed:n};
}
export function drawRockGrass(c,p,root){
 const {scale,side,style,seed}=forestRockGroundStyle(p);
 const blades=style===0?ROCK_BLADES:style===1?ROCK_BLADES.slice(0,4):ROCK_BLADES.slice(3);
 drawBlades(c,p.x,root+2,blades,scale,0);
 // Tiny scree, moss and grass at the contact foot. Not separate colliders.
 for(let i=0;i<2+style;i++){
  const vx=side*(8+i*4)+(seed>>(i*3)&3)-1,vy=3+(seed>>(i*2)&3);
  const x=Math.round(p.x+vx*scale),y=Math.round(root+vy*scale);
  const w=Math.max(2,Math.round((3+i%2)*scale));
  c.fillStyle='#46524b';c.fillRect(x,y,w,2);
  c.fillStyle=style===1?'#768653':'#8a9586';c.fillRect(x,y-1,w-1,1);
  c.fillStyle='#b6bea3';c.fillRect(x+1,y-2,1,1);
 }
}
export function drawMushroomGrass(c,x,y,scale,bend=0){
 drawBlades(c,x+1,y+1,MUSHROOM_BLADES,scale,bend);
}

function groundExplorer(player){
 return !player.room&&!player.swimming&&!player.trainRide&&!player.trainDeck&&!player.vehicleId&&
  !player.flyingMounted&&!player.broomMount&&!player.wingHover&&!player.pirateRide&&
  !player.spectator&&!player.disconnected&&!player.lobbyDisconnected&&!player.controlledFollowerId&&
  !(player.hp<=0)&&!(player.jumpHeight>5)&&!(player.groundHeight>5)&&!(player.redwoodTier>0);
}

export function forestPlantBrush(p,g,root,radius){
 const time=g.time;
 if(!Number.isFinite(time)||p.burning||p.depleted||p.destroyed)return 0;
 const world=g.trainTest||g;
 let brush=plantBrushes.get(p);
 if(brush&&(brush.world!==world||time<brush.seenAt)){
  plantBrushes.delete(p);
  brush=undefined;
 }
 let closest=radius,walker,contacts;
 for(const player of g.players||[]){
  const dx=player.x-p.x,dy=(player.y-root)*1.25;
  if(Math.abs(dx)>=radius||Math.abs(dy)>=radius||!groundExplorer(player))continue;
  const distance=Math.hypot(dx,dy);
  if(distance>=radius)continue;
  (contacts??=[]).push(player);
  if(distance<closest&&player.moving&&player.moveSpeed!==0&&!brush?.contacts?.includes(player)){
   closest=distance;
   walker=player;
  }
 }
 if(walker){
  const direction=Math.abs(walker.faceX)>.3?Math.sign(walker.faceX):walker.x>p.x?-1:1;
  brush={world,startedAt:time,seenAt:time,direction,contacts};
  plantBrushes.set(p,brush);
 }
 if(!brush)return 0;
 brush.seenAt=time;
 brush.contacts=contacts;
 const phase=(time-brush.startedAt)/BRUSH_SECONDS;
 if(phase>=1){if(!contacts)plantBrushes.delete(p);return 0;}
 return brush.direction*Math.sin(Math.PI*(2.8*phase+.22))*(1-phase)**2;
}

export function mushroomGrassBend(p,g,root){
 const time=g.time;
 if(!Number.isFinite(time))return 0;
 let closest=24,bend=0;
 for(const player of g.players||[]){
  if(!player.moving||player.moveSpeed===0||!groundExplorer(player))continue;
  const dx=player.x-p.x,dy=player.y-root,distance=Math.hypot(dx,dy*1.25);
  if(distance>=closest)continue;
  closest=distance;
  const direction=Math.abs(player.faceX)>.3?Math.sign(player.faceX):dx>0?-1:1;
  bend=direction*5*(1-distance/24);
 }
 if(bend){mushroomBrushes.set(p,{time,bend});return bend;}
 const brush=mushroomBrushes.get(p);
 if(!brush)return 0;
 const age=time-brush.time;
 if(age<0||age>=.28){mushroomBrushes.delete(p);return 0;}
 return brush.bend*(1-age/.28)**2;
}
