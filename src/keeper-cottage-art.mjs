import {drawHouseFloor,drawHouseWall,drawHouseDoor} from './house-architecture-art.mjs';
import {drawHouseInteriorWalls} from './house-interior-art.mjs';
import {drawWindow,drawFurniture} from './house-render.mjs';
import {drawHouseRoof} from './house-roof.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {drawSurfaceProp} from './house-surfaces.mjs';
import {houseLightSources,drawHouseLampLight} from './house-lights.mjs';
import {chimney,roofs} from './maple-court-gardens.mjs';
import {cottageHouse,lodge,cottageLights} from './keeper-cottage.mjs';

// Use the same floor, facade and hipped roof assembly as Maple Court.
const floor={x:lodge.x-72,y:lodge.y-74,w:144,h:74,roofColors:roofs[5]};
const front={kind:'wall',x:floor.x,y:lodge.y-42,w:floor.w,h:42};
const windows=[-45,45].map(dx=>({kind:'window',x:lodge.x+dx-18,y:lodge.y-12,w:36,h:12}));
const entrance={kind:'door',x:lodge.x-19,y:lodge.y-12,w:38,h:12};
const exterior={floors:[floor],walls:[front],doors:[entrance]};
const stoop={floors:[{x:lodge.x-25,y:lodge.y-2,w:50,h:17,material:'wood'}]};
const planters=[-62,62].map(dx=>({kind:'plant',x:lodge.x+dx-9,y:lodge.y-10,w:18,h:18}));
export function drawLodge(c,time,dark){
 c.save();
 drawHouseFloor(c,exterior);
 drawHouseFloor(c,stoop);
 drawHouseWall(c,front);
 for(const window of windows)drawWindow(c,window);
 drawHouseDoor(c,entrance);
 drawHouseRoof(c,{house:exterior,players:[]},undefined,false);
 chimney(c,lodge.x+38,lodge.y-81,0);
 for(const plant of planters)drawFurniture(c,plant);
 for(const window of windows){
  const x=window.x+window.w/2,y=lodge.y-24;
  c.save();c.globalCompositeOperation='lighter';
  const glow=c.createRadialGradient(x,y,1,x,y,32);
  glow.addColorStop(0,'#ffb144ac');glow.addColorStop(1,'#ff922100');
  c.globalAlpha*=dark*(.83+.04*Math.sin(time*4));
  c.fillStyle=glow;c.fillRect(x-32,y-32,64,64);c.restore();
 }
 c.restore();
}

export function drawCottage(c,bounds){
 c.fillStyle='#11131b';c.fillRect(bounds.left-1,bounds.top-1,bounds.right-bounds.left+2,bounds.bottom-bounds.top+2);
 drawHouseFloor(c,cottageHouse);
 for(const f of cottageHouse.furniture)if(f.kind==='rug')drawFurniture(c,f,{house:cottageHouse});
 drawHouseInteriorWalls(c,cottageHouse,[],undefined,{always:true});
 for(const wall of cottageHouse.walls){
  if(wall.kind==='window')drawWindow(c,wall);
  else drawHouseWall(c,wall,{groundShadow:false});
 }
 for(const door of cottageHouse.doors)drawHouseDoor(c,door,{progress:1});
}

export function cottageSubjects(seated){
 const objects=[];
 for(const f of cottageHouse.furniture){
  if(f.kind==='rug'||f.kind==='wall_clock'||seated&&f.kind==='rocker')continue;
  objects.push({depth:f.y+f.h,cottageFixture:f});
 }
 return objects;
}

export function paintCottageFixture(c,f,g){
 if(f.kind==='floo-hearth'){
  c.save();c.translate(f.x+f.w/2,f.y+f.h);
  drawFlooHearth(c,g.trainTest.time,false,true);c.restore();
  return;
 }
 drawFurniture(c,f,{house:cottageHouse,sky:g.sky,time:g.trainTest.time});
 if(f.kind==='lamp')drawHouseLampLight(c,{sky:g.sky,players:[]},f);
 if(f.kind==='dog_basket')drawSurfaceProp(c,{kind:'plate'},f.x+f.w+8,f.y+f.h-5);
}
export function cottageLightSources(g){
 return [...cottageLights(g.trainTest.time),...houseLightSources({house:cottageHouse,sky:g.sky})];
}
