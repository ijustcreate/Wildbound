import {LOBBY_FLOOR} from './lobby-geometry.mjs';
import {LOBBY_BOARD} from './lobby-board.mjs';

export const LOBBY_OUTSIDE='#101619';
export const LOBBY_ROOM_ART_BOUNDS=Object.freeze({
 left:LOBBY_FLOOR.left-14,top:LOBBY_FLOOR.top-49,right:LOBBY_FLOOR.right+14,bottom:LOBBY_FLOOR.bottom+14,
});

function block(c,color,x,y,width,height){
 c.fillStyle=color;c.fillRect(x,y,width,height);
}

function drawNorthWall(c,floor,room){
 const width=room.right-room.left;
 block(c,'#293634',room.left,room.top,width,floor.top-room.top);
 // The rear wall has a lit horizontal sill and a vertical, staggered stone face.
 block(c,'#56645a',room.left+2,room.top+2,width-4,8);
 block(c,'#808b77',room.left+3,room.top+2,width-6,2);
 block(c,'#3c4b46',room.left+2,room.top+9,width-4,4);
 for(let row=0;row<2;row++){
  const y=room.top+13+row*12;
  for(let x=floor.left-row*26,index=0;x<floor.right;x+=52,index++){
   const start=Math.max(x,floor.left),end=Math.min(x+50,floor.right);
   if(end<=start)continue;
   const stone=end-start;
   block(c,['#4d5a52','#515e55','#48574f','#4b5851'][(index+row*2)%4],start,y,stone,11);
   block(c,'#646f61',start+1,y+1,Math.max(0,stone-3),1);
   if(stone>14){
    block(c,'#404f49',end-11,y+8,8,2);
    if(index%3===0)block(c,'#5a685d',start+6,y+4,13,1);
   }
  }
 }
 block(c,'#35372e',floor.left,floor.top-11,floor.right-floor.left,11);
 block(c,'#766951',floor.left,floor.top-10,floor.right-floor.left,2);
 for(let x=floor.left;x<floor.right;x+=84){
  const board=Math.min(82,floor.right-x);
  block(c,'#55503e',x,floor.top-7,board,5);
  if(board>18)block(c,'#665c48',x+4,floor.top-6,board-10,1);
 }
 block(c,'#1c282346',floor.left,floor.top,floor.right-floor.left,3);
}

function drawCutawayWalls(c,floor,room){
 const slab=['#58645b','#616d61','#536158'];
 for(const x of [room.left,floor.right]){
  block(c,'#2c3936',x,room.top+8,14,room.bottom-room.top-8);
  for(let y=floor.top-10,index=0;y<floor.bottom;y+=38,index++){
   const h=Math.min(36,floor.bottom-y);
   block(c,slab[index%slab.length],x+2,y,10,h);
   block(c,'#7e8a78',x+2,y,1,h);
   block(c,'#374840',x+10,y+1,2,h-1);
   if(h>12)block(c,'#778373',x+4,y+3,3,1);
  }
 }
 block(c,'#293532',room.left,floor.bottom,room.right-room.left,14);
 for(let x=room.left+1,index=0;x<room.right-1;x+=37,index++){
  const width=Math.min(35,room.right-1-x);
  block(c,slab[(index+1)%slab.length],x,floor.bottom+1,width,8);
  block(c,'#83917e',x,floor.bottom+1,width,1);
  block(c,'#46534b',x,floor.bottom+7,width,2);
  if(width>12&&index%3!==1)block(c,'#687569',x+5,floor.bottom+4,8,1);
 }
 block(c,'#3c4b44',room.left+1,floor.bottom+9,room.right-room.left-2,2);
 block(c,'#25322f',room.left+1,floor.bottom+11,room.right-room.left-2,2);
 for(const x of [room.left,floor.right])for(const y of [room.top,floor.bottom]){
  block(c,'#35453f',x,y,14,14);
  block(c,'#778477',x+1,y+1,12,10);
  block(c,'#97a08c',x+2,y+2,10,2);
  block(c,'#535f56',x+2,y+8,10,2);
  block(c,'#414f47',x+1,y+11,12,2);
 }
}

function weaveDiamond(c,x,y,color,across,down){
 for(let row=-down;row<=down;row+=2){
  const edge=Math.floor(across*(1-Math.abs(row)/(down+2)));
  block(c,color,x-edge,y+row,edge*2+1,2);
 }
}

function drawBoardRug(c){
 const board=LOBBY_BOARD;
 const w=board.w+96,h=board.h+72,x=board.x-48,y=board.y-36;
 block(c,'#29353258',x+2,y+3,w,h+1);
 block(c,'#422d2d',x,y+1,w,h-2);
 block(c,'#553c38',x+2,y,w-4,h);
 block(c,'#936449',x+3,y+2,w-6,h-4);
 block(c,'#b38457',x+5,y+4,w-10,h-8);
 block(c,'#644437',x+7,y+6,w-14,h-12);
 block(c,'#715044',x+9,y+8,w-18,h-16);
 block(c,'#ac7954',x+12,y+11,w-24,h-22);
 block(c,'#573a37',x+14,y+13,w-28,h-26);
 block(c,'#75504c',x+16,y+15,w-32,h-30);
 for(let row=17;row<h-16;row+=3){
  for(let column=18+(row%4)*3;column<w-18;column+=13){
   block(c,row%2?'#a978613e':'#452e392f',x+column,y+row,4,1);
  }
 }
 for(let dx=23;dx<w-18;dx+=17)for(const edge of [y+7,y+h-7]){
  weaveDiamond(c,x+dx,edge,'#5d7265',5,2);
  block(c,'#d0a778',x+dx-1,edge,3,1);
 }
 for(let dy=23;dy<h-17;dy+=17)for(const edge of [x+7,x+w-7]){
  weaveDiamond(c,edge,y+dy,'#56685d',3,4);
  block(c,'#d0a778',edge,y+dy,1,2);
 }
 for(const atX of [x+29,x+w-29])for(const atY of [y+31,y+h-33]){
  weaveDiamond(c,atX,atY,'#9e7357',13,12);
  weaveDiamond(c,atX,atY,'#556963',10,8);
  weaveDiamond(c,atX,atY,'#c59869',4,4);
  block(c,'#714741',atX-1,atY,3,2);
 }
 for(const atY of [y+23,y+h-26]){
  weaveDiamond(c,x+w/2,atY,'#976c55',15,6);
  weaveDiamond(c,x+w/2,atY,'#ad8d64',9,4);
 }
 for(let dy=4,index=0;dy<h-3;dy+=4,index++){
  const fringe=[5,8,6,7,5][index%5];
  block(c,'#352c2e66',x-fringe,y+dy+2,fringe+2,2);
  block(c,'#352c2e66',x+w-1,y+dy+2,fringe+2,2);
  block(c,index%3?'#af8962':'#d5ad80',x-fringe,y+dy,fringe+2,1);
  block(c,index%3?'#a17f5e':'#cba77c',x+w-1,y+dy,fringe,1);
  block(c,'#7c5f50',x-2,y+dy+1,3,1);
  block(c,'#7c5f50',x+w-2,y+dy+1,3,1);
 }
}

let surface;
export function drawLobbyRoomArt(c){
 const room=LOBBY_ROOM_ART_BOUNDS;
 if(typeof OffscreenCanvas==='undefined'){
  drawNorthWall(c,LOBBY_FLOOR,room);
  drawCutawayWalls(c,LOBBY_FLOOR,room);
  drawBoardRug(c);
  return;
 }
 if(!surface){
  surface=new OffscreenCanvas(room.right-room.left,room.bottom-room.top);
  const pen=surface.getContext('2d');
  pen.translate(-room.left,-room.top);
  drawNorthWall(pen,LOBBY_FLOOR,room);
  drawCutawayWalls(pen,LOBBY_FLOOR,room);
  drawBoardRug(pen);
 }
 c.drawImage(surface,room.left,room.top);
}
