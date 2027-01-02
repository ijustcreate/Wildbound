import {mapLabelSpace} from './handheld-map-hud.mjs';
import {hollowdeepContourDistance} from './hollowdeep-contour.mjs';
import {HOLLOWDEEP_CHAMBERS} from './hollowdeep-gallery.mjs';
import {COTTAGE,cottageBounds,cottageBlocked,threshold} from './keeper-cottage.mjs';
import {VAULTS,stairs,vaultBlocked,vaultOrigin,vaultFloor} from './cemetery-vaults.mjs';
import {DEN,DEN_BOUNDS,denTile} from './spider-den.mjs';
import {drawMinimapPlayer,drawMinimapTurnPulse} from './minimap-player.mjs';
import {fallenBoardRoller} from './homestead-board.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {drawPlayMapLabel,MAP_LABEL_SPACE,placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {nativeWildWorld} from './wild-native-biomes.mjs';
import {WILD_LANDS_EXIT} from './wild-lands-world.mjs';
import {drawWildHudClock,FINAL_CLOCK_SPACE} from './wild-clock.mjs';
import {drawTwilightMinimapFrame,twilightMapColors} from './twilight-minimap-style.mjs';

const regionSize=1600,tileSize=32,tilesPerRegion=regionSize/tileSize;
// The same bounds as the native room collision in wildLandsBlocked.
const roomBounds={left:6530,top:3930,right:9470,bottom:5870};
function mapGeometry({left,top,right,bottom}){
 const width=right-left,height=bottom-top;
 const tileX=Math.floor(left/tileSize),tileY=Math.floor(top/tileSize);
 const bitmapWidth=Math.ceil(right/tileSize)-tileX,bitmapHeight=Math.ceil(bottom/tileSize)-tileY;
 return {left,top,right,bottom,width,height,tileX,tileY,bitmapWidth,bitmapHeight};
}
const standard=mapGeometry(roomBounds),silkfall=mapGeometry(DEN_BOUNDS);
const cottageGeometry=mapGeometry(cottageBounds);
const vaultGeometry=mapGeometry({left:vaultOrigin.x,top:vaultOrigin.y,right:vaultOrigin.x+vaultFloor.width*vaultFloor.tile,bottom:vaultOrigin.y+vaultFloor.height*vaultFloor.tile});
const palettes={
 caverns:{title:'Hollowdeep Caverns',back:'#18232c',void:'#202e38',rock:'#41515d',edge:'#76888c',floor:'#657c80',water:'#2c5363',shallow:'#4d7780',lip:'#a9abad'},
 shadow:{title:'The Shadow Realm',back:'#161c2a',void:'#232537',rock:'#37344e',edge:'#766584',floor:'#635670',water:'#2b5360',shallow:'#486f79',lip:'#b3a3c9'},
};
palettes[COTTAGE]={...palettes.caverns,title:'Keeper Cottage',floor:'#895734',edge:'#d4ad77'};
palettes[VAULTS]={...palettes.caverns,title:'Burial Vaults',floor:'#387695',edge:'#80b8c6'};
palettes[DEN]={...palettes.caverns,title:'Silkfall Cave'};
const twilightPalette={...twilightMapColors,back:twilightMapColors.panel,lip:twilightMapColors.trim};
const maps=new WeakMap();

function roomRegions(t,room){
 if(room===COTTAGE)return COTTAGE;
 if(room===VAULTS)return VAULTS;
 if(room===DEN)return null;
 const {left,top,right,bottom}=standard;
 const regions=new Map();
 for(let cy=Math.floor(top/regionSize);cy<=Math.floor(bottom/regionSize);cy++){
  for(let cx=Math.floor(left/regionSize);cx<=Math.floor(right/regionSize);cx++){
   regions.set(`${cx}:${cy}`,nativeWildWorld(t,cx*regionSize+regionSize/2,cy*regionSize+regionSize/2,room));
  }
 }
 return regions;
}

function roomTile(regions,tx,ty){
 if(regions===COTTAGE)return cottageBlocked((tx+.5)*tileSize,(ty+.5)*tileSize,0)?'cave_void':'cave_floor';
 if(regions===VAULTS)return vaultBlocked((tx+.5)*tileSize,(ty+.5)*tileSize,0)?'cave_void':'cave_floor';
 if(!regions)return denTile(tx,ty);
 const cx=Math.floor(tx/tilesPerRegion),cy=Math.floor(ty/tilesPerRegion);
 return regions.get(`${cx}:${cy}`)?.world.terrain[(ty-cy*tilesPerRegion)*tilesPerRegion+tx-cx*tilesPerRegion];
}

const roomFloor=tile=>tile&&!tile.endsWith('_void');

function realmBitmap(t,room,palette,twilight,geometry){
 const {tileX,tileY,bitmapWidth,bitmapHeight}=geometry;
 if(!maps.has(t))maps.set(t,new Map());
 const key=twilight?`twilight:${room}`:room;
 const byRoom=maps.get(t),cached=byRoom.get(key),regions=roomRegions(t,room);
 if(cached&&(regions===COTTAGE||regions===VAULTS||!regions||[...regions].every(([key,region])=>region===cached.regions.get(key))))return cached;
 const detail=room==='caverns'?2:1;
 const bitmap=document.createElement('canvas');bitmap.width=bitmapWidth*detail;bitmap.height=bitmapHeight*detail;
 const pen=bitmap.getContext('2d'),tiles=[];
 const image=room==='caverns'?pen.createImageData(bitmap.width,bitmap.height):null,inks=new Map();
 const pixel=(x,y,color)=>{let rgb=inks.get(color);if(rgb===undefined){rgb=parseInt(color.slice(1),16);inks.set(color,rgb);}const p=(y*bitmap.width+x)*4;image.data[p]=rgb>>16;image.data[p+1]=(rgb>>8)&255;image.data[p+2]=rgb&255;image.data[p+3]=255;};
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
   else if(tile==='bridge'&&room===DEN)ink=twilight?palette.path:'#ad9063';
   else if(tile==='shallow')ink=palette.shallow;
   else ink=north?palette.floor:palette.edge;
  }else if(tile&&adjacent)ink=palette.rock;
  if(room==='caverns'){
   const open=(tx,ty)=>roomFloor(roomTile(regions,tx,ty));
   for(let j=0;j<detail;j++)for(let i=0;i<detail;i++){
    const wx=(tileX+x+(i+.5)/detail)*tileSize,wy=(tileY+y+(j+.5)/detail)*tileSize;
    const distance=hollowdeepContourDistance(wx,wy,open);
    let color=palette.void;
    if(distance<0){color=tile==='water'?palette.water:tile==='shallow'?palette.shallow:distance> -6?palette.edge:palette.floor;}
    else if(distance<10)color=palette.rock;
    pixel(x*detail+i,y*detail+j,color);
   }
  }else{pen.fillStyle=ink;pen.fillRect(x,y,1,1);}
 }
 if(image)pen.putImageData(image,0,0);
 const result={bitmap,regions};byRoom.set(key,result);return result;
}

export function drawWildLandsRealmMap(renderer,g,w,h){
 const t=g.trainTest,room=t.design.activeRoom,normal=palettes[room],twilight=t.activeTwilightReality===true;
 if(!normal)return false;
 const geometry=room===COTTAGE?cottageGeometry:room===VAULTS?vaultGeometry:room===DEN?silkfall:standard;
 const {left,top,width,height,tileX,tileY,bitmapWidth,bitmapHeight}=geometry;
 const palette=twilight?twilightPalette:normal;
 const showClock=g.phase==='play',finalClock=showClock&&t.finalGame;
 const mw=renderer.webPopupMap?Math.min(w*.8,(h-62)*width/height):Math.min(renderer.splitChild?74:116,Math.round(w*.26),room===DEN||room==='caverns'?h*.24*width/height:Infinity),mh=mw*height/width;
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17,below:finalClock?FINAL_CLOCK_SPACE+mapLabelSpace(renderer,MAP_LABEL_SPACE):23});
 const ctx=renderer.ctx,{bitmap,regions}=realmBitmap(t,room,palette,twilight,geometry);
 const scale=mw/width,mapX=wx=>x+(wx-left)*scale,mapY=wy=>y+(wy-top)*scale;
 registerPlayMap(renderer,{x,y,w:mw,h:mh},{left,top,width,height},
  {room,contains:(wx,wy)=>room==='caverns'?hollowdeepContourDistance(wx,wy,(a,b)=>roomFloor(roomTile(regions,a,b)))<0:!!roomFloor(roomTile(regions,Math.floor(wx/tileSize),Math.floor(wy/tileSize)))});
 ctx.save();ctx.fillStyle=palette.back;ctx.fillRect(x-3,y-16,mw+6,mh+19);
 ctx.fillStyle=palette.lip;ctx.fillRect(x-2,y-16,mw+4,1);
 ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.fillStyle=twilight?palette.title:'#e4dac6';
 ctx.fillText(normal.title,x+mw/2,y-5,mw);
 ctx.beginPath();ctx.rect(x,y,mw,mh);ctx.clip();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(bitmap,mapX(tileX*tileSize),mapY(tileY*tileSize),bitmapWidth*tileSize*scale,bitmapHeight*tileSize*scale);
 // Larger player-open map can name the newly hand-carved destinations; the
 // standard compact corner map stays uncluttered and shows geometry only.
 if(room==='caverns'&&renderer.webPopupMap){
  ctx.font='500 9px system-ui';ctx.textAlign='center';ctx.fillStyle='#c5ccc4';
  for(const chamber of HOLLOWDEEP_CHAMBERS){const tx=mapX(chamber.x),ty=mapY(chamber.y);ctx.fillText(chamber.name,tx,ty,Math.max(30,chamber.rx*scale*1.8));}
 }
 const party=g.players.filter(p=>!p.room).map(p=>({p,x:mapX(p.x),y:mapY(p.y)}));
 for(const exit of room===COTTAGE?[threshold]:room===VAULTS?stairs:[WILD_LANDS_EXIT]){
 const exitX=mapX(exit.x),exitY=mapY(exit.y);
 const offset=party.some(p=>Math.hypot(p.x-exitX,p.y-exitY)<9)?9:0;
 if(offset){ctx.fillStyle=palette.lip;ctx.fillRect(exitX-offset,Math.round(exitY),offset+1,1);}
 drawMinimapTransitionIcon(ctx,exitX-offset,exitY,room===VAULTS||room===COTTAGE?'door':'portal',room===VAULTS||room===COTTAGE?.65:1,twilight);
 }
 for(const marker of party.reverse())drawMinimapPlayer(ctx,marker.x,marker.y,marker.p,renderer.splitChild?.8:1);
 const fallen=fallenBoardRoller(g),marker=party.find(marker=>marker.p===fallen);
 if(marker)drawMinimapTurnPulse(ctx,marker.x,marker.y,fallen,t.time);
 ctx.restore();
 if(twilight)drawTwilightMinimapFrame(ctx,x-3,y-16,mw+6,mh+19,t.time);
 if(finalClock&&mapLabelSpace(renderer,MAP_LABEL_SPACE))drawPlayMapLabel(ctx,x,y+mh,mw);
 if(showClock)drawWildHudClock(renderer,g,x+mw+3,finalClock?y+mh+mapLabelSpace(renderer,MAP_LABEL_SPACE)+FINAL_CLOCK_SPACE:y-18,mw+6,!!finalClock);
 return true;
}
