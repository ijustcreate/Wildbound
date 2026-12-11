import {drawMinimapPlayer,drawMinimapTurnPulse} from './minimap-player.mjs';
import {fallenBoardRoller} from './homestead-board.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {drawPlayMapLabel,MAP_LABEL_SPACE,placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {nativeWildWorld} from './wild-native-biomes.mjs';
import {WILD_LANDS_EXIT} from './wild-lands-world.mjs';
import {drawFinalWildClock,drawWildClock,FINAL_CLOCK_SPACE} from './wild-clock.mjs';
import {touchHudClearance} from './play-hud-bounds.mjs';
import {drawTwilightMinimapFrame,twilightMapColors} from './twilight-minimap-style.mjs';

const regionSize=1600,tileSize=32,tilesPerRegion=regionSize/tileSize;
// The same bounds as the native room collision in wildLandsBlocked.
const roomBounds={left:6530,top:3930,right:9470,bottom:5870};
const {left,top,right,bottom}=roomBounds,width=right-left,height=bottom-top;
const tileX=Math.floor(left/tileSize),tileY=Math.floor(top/tileSize);
const bitmapWidth=Math.ceil(right/tileSize)-tileX,bitmapHeight=Math.ceil(bottom/tileSize)-tileY;
const palettes={
 caverns:{title:'Hollowdeep Caverns',back:'#18232c',void:'#202e38',rock:'#41515d',edge:'#76888c',floor:'#657c80',water:'#2c5363',shallow:'#4d7780',lip:'#a9abad'},
 shadow:{title:'The Shadow Realm',back:'#161c2a',void:'#232537',rock:'#37344e',edge:'#766584',floor:'#635670',water:'#2b5360',shallow:'#486f79',lip:'#b3a3c9'},
};
const twilightPalette={...twilightMapColors,back:twilightMapColors.panel,lip:twilightMapColors.trim};
const maps=new WeakMap();

function roomRegions(t,room){
 const regions=new Map();
 for(let cy=Math.floor(top/regionSize);cy<=Math.floor(bottom/regionSize);cy++){
  for(let cx=Math.floor(left/regionSize);cx<=Math.floor(right/regionSize);cx++){
   regions.set(`${cx}:${cy}`,nativeWildWorld(t,cx*regionSize+regionSize/2,cy*regionSize+regionSize/2,room));
  }
 }
 return regions;
}

function roomTile(regions,tx,ty){
 const cx=Math.floor(tx/tilesPerRegion),cy=Math.floor(ty/tilesPerRegion);
 return regions.get(`${cx}:${cy}`)?.world.terrain[(ty-cy*tilesPerRegion)*tilesPerRegion+tx-cx*tilesPerRegion];
}

const roomFloor=tile=>tile&&!tile.endsWith('_void');

function realmBitmap(t,room,palette,twilight){
 if(!maps.has(t))maps.set(t,new Map());
 const key=twilight?`twilight:${room}`:room;
 const byRoom=maps.get(t),cached=byRoom.get(key),regions=roomRegions(t,room);
 if(cached&&[...regions].every(([key,region])=>region===cached.regions.get(key)))return cached;
 const bitmap=document.createElement('canvas');bitmap.width=bitmapWidth;bitmap.height=bitmapHeight;
 const pen=bitmap.getContext('2d'),tiles=[];
 for(let y=0;y<bitmapHeight;y++){
  const row=[];
  for(let x=0;x<bitmapWidth;x++)row.push(roomTile(regions,tileX+x,tileY+y));
  tiles.push(row);
 }
 for(let y=0;y<bitmapHeight;y++)for(let x=0;x<bitmapWidth;x++){
  const tile=tiles[y][x],floor=roomFloor(tile),north=roomFloor(tiles[y-1]?.[x]);
  const adjacent=north||roomFloor(tiles[y+1]?.[x])||roomFloor(tiles[y][x-1])||roomFloor(tiles[y][x+1]);
  let ink=tile?palette.void:palette.back;
  if(floor){
   if(tile==='water')ink=palette.water;
   else if(tile==='shallow')ink=palette.shallow;
   else ink=north?palette.floor:palette.edge;
  }else if(tile&&adjacent)ink=palette.rock;
  pen.fillStyle=ink;pen.fillRect(x,y,1,1);
 }
 const result={bitmap,regions};byRoom.set(key,result);return result;
}

export function drawWildLandsRealmMap(renderer,g,w,h){
 const t=g.trainTest,room=t.design.activeRoom,normal=palettes[room],twilight=t.activeTwilightReality===true;
 if(!normal)return false;
 const palette=twilight?twilightPalette:normal;
 const showClock=g.phase==='play',finalClock=showClock&&t.finalGame;
 const mw=Math.min(renderer.splitChild?74:116,Math.round(w*.26)),mh=mw*height/width;
 const touchSpace=finalClock?touchHudClearance(renderer,h):0;
 const {x,y}=placePlayMap(renderer,w,h-touchSpace,mw,mh,{above:17,below:finalClock?FINAL_CLOCK_SPACE+MAP_LABEL_SPACE:23});
 const ctx=renderer.ctx,{bitmap,regions}=realmBitmap(t,room,palette,twilight);
 const scale=mw/width,mapX=wx=>x+(wx-left)*scale,mapY=wy=>y+(wy-top)*scale;
 registerPlayMap(renderer,{x,y,w:mw,h:mh},{left,top,width,height},
  {room,contains:(wx,wy)=>!!roomFloor(roomTile(regions,Math.floor(wx/tileSize),Math.floor(wy/tileSize)))});
 ctx.save();ctx.fillStyle=palette.back;ctx.fillRect(x-3,y-16,mw+6,mh+19);
 ctx.fillStyle=palette.lip;ctx.fillRect(x-2,y-16,mw+4,1);
 ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.fillStyle=twilight?palette.title:'#e4dac6';
 ctx.fillText(normal.title,x+mw/2,y-5,mw);
 ctx.beginPath();ctx.rect(x,y,mw,mh);ctx.clip();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(bitmap,mapX(tileX*tileSize),mapY(tileY*tileSize),bitmapWidth*tileSize*scale,bitmapHeight*tileSize*scale);
 const party=g.players.filter(p=>!p.room).map(p=>({p,x:mapX(p.x),y:mapY(p.y)}));
 const exitX=mapX(WILD_LANDS_EXIT.x),exitY=mapY(WILD_LANDS_EXIT.y);
 const offset=party.some(p=>Math.hypot(p.x-exitX,p.y-exitY)<9)?9:0;
 if(offset){ctx.fillStyle=palette.lip;ctx.fillRect(exitX-offset,Math.round(exitY),offset+1,1);}
 drawMinimapTransitionIcon(ctx,exitX-offset,exitY,'portal',1,twilight);
 for(const marker of party.reverse())drawMinimapPlayer(ctx,marker.x,marker.y,marker.p,renderer.splitChild?.8:1);
 const fallen=fallenBoardRoller(g),marker=party.find(marker=>marker.p===fallen);
 if(marker)drawMinimapTurnPulse(ctx,marker.x,marker.y,fallen,t.time);
 ctx.restore();
 if(twilight)drawTwilightMinimapFrame(ctx,x-3,y-16,mw+6,mh+19,t.time);
 if(finalClock){
  drawPlayMapLabel(ctx,x,y+mh,mw);
  drawFinalWildClock(renderer,g,x+mw+3,y+mh+MAP_LABEL_SPACE+FINAL_CLOCK_SPACE,mw+6);
 }
 else if(showClock)drawWildClock(ctx,g,x+mw+3,y-18,mw+6);
 return true;
}
