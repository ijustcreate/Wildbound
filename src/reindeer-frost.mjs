const CELL = 8;
const RADIUS = 38;
const ICE_LIFE = 15;
const PRINT_LIFE = 2.2;
const fields = new WeakMap();
const hoofPositions = new WeakMap();

function cellKey(x,y){
  return x+','+y;
}

export function reindeerFrostAt(world,x,y){
  if(world.design?.activeRoom)return false;
  const tile=fields.get(world)?.ice.get(cellKey(Math.floor(x/CELL),Math.floor(y/CELL)));
  return !!tile&&tile.until>world.time;
}

export function recordReindeerFrost(game,deer,waterAt){
  const world=game.trainTest||game;
  if(deer.room||world.design?.activeRoom||deer.jumpHeight>0||deer.trainRide||deer.pirateRide)return;
  const now=world.time;
  let field=fields.get(world);
  if(!field){
    field={ice:new Map(),prints:[]};
    fields.set(world,field);
  }
  let track=hoofPositions.get(deer);
  if(!track||track.world!==world){
    track={world,x:deer.x,y:deer.y,side:1,nextIce:-Infinity};
    hoofPositions.set(deer,track);
  }
  const stride=Math.hypot(deer.x-track.x,deer.y-track.y);
  if(stride>=10){
    const acrossX=-deer.faceY*track.side*4,acrossY=deer.faceX*track.side*4;
    field.prints.push({x:deer.x+acrossX,y:deer.y+acrossY,until:now+PRINT_LIFE});
    Object.assign(track,{x:deer.x,y:deer.y,side:-track.side});
    if(field.prints.length>120)field.prints.shift();
  }
  if(now<track.nextIce)return;
  track.nextIce=now+.12;
  const surface=waterAt(game,deer.x,deer.y);
  if(surface!=='water'&&surface!=='shallow')return;
  for(let y=Math.floor((deer.y-RADIUS)/CELL);y<=Math.floor((deer.y+RADIUS)/CELL);y++){
    for(let x=Math.floor((deer.x-RADIUS)/CELL);x<=Math.floor((deer.x+RADIUS)/CELL);x++){
      const px=(x+.5)*CELL,py=(y+.5)*CELL;
      if(Math.hypot(px-deer.x,py-deer.y)>RADIUS)continue;
      const kind=waterAt(game,px,py);
      if(kind!=='water'&&kind!=='shallow')continue;
      const key=cellKey(x,y),tile=field.ice.get(key);
      if(tile&&tile.until>now)tile.until=now+ICE_LIFE;
      else field.ice.set(key,{x,y,born:now,until:now+ICE_LIFE});
    }
  }
}

export function pruneReindeerFrost(world){
  const field=fields.get(world);
  if(!field)return;
  for(const [key,tile] of field.ice)if(tile.until<=world.time)field.ice.delete(key);
  while(field.prints.length&&field.prints[0].until<=world.time)field.prints.shift();
}

export function clearReindeerFrost(world){
  fields.delete(world);
}

export function drawReindeerFrost(context,world,bounds){
  const field=fields.get(world);
  if(!field||world.design?.activeRoom)return;
  const now=world.time;
  const visible=(x,y)=>!bounds||x>=bounds.left-CELL&&x<=bounds.right+CELL&&
    y>=bounds.top-CELL&&y<=bounds.bottom+CELL;
  context.save();
  const alpha=context.globalAlpha;
  for(const tile of field.ice.values()){
    const x=tile.x*CELL,y=tile.y*CELL,life=tile.until-now;
    if(life<=0||!visible(x,y))continue;
    const color=Math.abs(Math.imul(tile.x,17)^Math.imul(tile.y,67))%4;
    context.globalAlpha=alpha*Math.min(1,.56+(now-tile.born)*2,.35+life*.32);
    const north=!reindeerFrostAt(world,x+4,y-4),south=!reindeerFrostAt(world,x+4,y+12);
    const west=!reindeerFrostAt(world,x-4,y+4),east=!reindeerFrostAt(world,x+12,y+4);
    const cut=1+color%2;
    context.fillStyle='#8ec8d6';
    context.fillRect(x+(west?cut:0),y+(north?1:0),CELL-(west?cut:0)-(east?cut:0),CELL-(north?1:0)-(south?2:0));
    if(west||east)context.fillRect(west?x:x+CELL-cut,y+2,cut,4);
    context.fillStyle='#c6e5e0';
    if(north)context.fillRect(x+cut,y+1,CELL-cut*2,1);
    if(color===3){
      context.fillStyle='#aadbe4';
      context.fillRect(x+2,y+3,3,1);
      context.fillRect(x+5,y+4,2,1);
    }
    if(life<3&&color%2===0){
      context.fillStyle='#528b9c';
      context.fillRect(x+1,y+1,3,1);
      context.fillRect(x+4,y+2,1,2);
      context.fillRect(x+5,y+4,3,1);
    }
  }
  for(const mark of field.prints){
    const life=mark.until-now;
    if(life<=0||!visible(mark.x,mark.y))continue;
    const x=Math.round(mark.x),y=Math.round(mark.y);
    context.globalAlpha=alpha*Math.min(.85,life*.5);
    context.fillStyle='#6d9eba';
    context.fillRect(x-2,y,4,2);
    context.fillStyle='#eeffe8';
    context.fillRect(x-2,y-1,1,2);
    context.fillRect(x+1,y-1,1,2);
    if(Math.sin(now*12+x*.19)>.4)context.fillRect(x,y-4,1,1);
  }
  context.restore();
}
