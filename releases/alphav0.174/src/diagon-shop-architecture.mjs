import {drawHouseFloor} from './house-architecture-art.mjs';
import {drawInteriorFace,drawInteriorCutawayEdge,paintInteriorMaterial} from './interior-materials.mjs';
import {drawPixelChatText, pixelChatTextWidth} from './pixel-chat-font.mjs';
import {block as b, shape as p, line as l} from './diagon-shop-brush.mjs';
import {OLLIVANDERS_LAYOUT as layout} from './diagon-wand-shop-layout.mjs';
import {drawOllivandersApron} from './diagon-wand-shop.mjs';
import {drawGringottsDragon} from './gringotts-dragon-art.mjs';
import {NIGHTGLASS_REAR_DOOR} from './diagon-nocturne-rear.mjs';
import {DIAGON_PAVER_LANE} from './alley-street-layout.mjs';
import {
  SHOP_FRONTAGES, frontageRoof, frontageBay, frontageSign, frontageLamp,
  frontageEntry, frontageSill,
} from './diagon-shop-frontages.mjs';

const {halfWidth:W,halfDepth:D,entranceHalf:E,wall:EDGE}=layout;
const shellBounds={x:-153,y:-143,w:306,h:237};
const bankBounds={x:-153,y:-195,w:306,h:289};
const groundBounds={x:-160,y:-92,w:320,h:203};
const layers=new Map();

const features=[
  ['roof','roofName',248,198,(c,f)=>{c.translate(0,-54);frontageRoof(c,f);}],
  ['window','bayName',60,44,frontageBay],
  ['door','doorName',24,62,frontageEntry],
  ['sign','signName',42,27,frontageSign],
  ['sconce','lampName',16,22,frontageLamp],
  ['threshold','floorName',36,24,frontageSill],
];
const floorPlans=new Map();
const taskLights={
  flourish:[[-82,44,23,18]],malkins:[[-63,65,22,15]],quidditch:[[-80,23,24,15]],
  apothecary:[[76,-40,29,16],[-74,-9,24,16]],eeylops:[[78,47,24,17]],
  floreans:[[-63,47,22,17]],gringotts:[[-10,-25,37,22]],
  'nocturne-curios':[[-79,44,28,19],[87,42,29,17]],nightglass:[[-72,48,30,18],[85,31,29,19]],
  'borgin-burkes':[[23,-8,31,19,true],[33,49,28,17,true],[35,-53,22,14,true]],
  bellglass:[[-42,9,27,16],[67,-22,32,24,true]],'meridian-hall':[[0,-36,30,17],[64,-5,24,14]],
  'wrong-turn':[[-58,5,28,18],[52,-40,29,19]],
};

export function shopArchitectureAssets(shop) {
  const f=SHOP_FRONTAGES[shop.id];
  return features.map(([id,key,w,h])=>({id, label:f[key], w,h}));
}

export function paintShopArchitectureAsset(c,shop,id) {
  const item=features.find(([key])=>key===id);
  if(!item)return false;
  c.save();
  item[4](c,SHOP_FRONTAGES[shop.id]);
  c.restore();
  return true;
}

function tile(c,kind,x,y,w,h,f) {
  b(c,x,y,w,h,f.wall[0]);
  b(c,x+2,y+2,w-4,h-4,f.wall[1]);
  if(kind==='timber') {
    b(c,x+2,y+2,w-4,3,f.wall[3]);b(c,x+2,y+h-6,w-4,3,f.wall[0]);
    for(let z=22;z<w-8;z+=37)b(c,x+z,y+5,2,h-11,f.wall[2]);
  } else {
    for(let row=2;row<h-4;row+=10){
      for(let col=2+(row%20===2?0:12);col<w-4;col+=26){
        const bw=Math.min(23,w-col-2);
        b(c,x+col,y+row,bw,Math.min(8,h-row-2),f.wall[(col+row)%3?2:1]);
        if((col+row)%4===0)b(c,x+col+1,y+row,bw-3,1,f.wall[3]);
      }
    }
  }
}

function many(c,xs,y,paint) {
  for(const x of xs){
    c.save();c.translate(x,y);paint(c);c.restore();
  }
}

function upright(c,x,y,h,f,wide=false) {
  const w=wide?14:7;
  const [edge,body,light]=wide?[f.wall[0],f.wall[2],f.wall[3]]:f.trim;
  b(c,x-w/2,y,w,h,edge);b(c,x-w/2+1,y+2,w-2,h-5,body);
  b(c,x-w/2+2,y+4,wide?3:1,h-9,light);
  b(c,x-w/2-2,y,w+4,4,light);b(c,x-w/2-2,y+h-5,w+4,5,edge);
  b(c,x-w/2-1,y+h-6,w+2,1,body);
}

function doorway(c,side,f,open) {
  const x=W*side;
  // Far post and the short near jamb mark the full opening on the ground.
  c.save();c.translate(x,-E+5);c.scale(side,1);frontageEntry(c,f);c.restore();
  const rise=open?13:25;
  upright(c,x,E+1-rise,rise,f,f.profile==='pediment');
  l(c,f.trim[0],x,-62,x+side*26,-62,3);
  l(c,f.trim[2],x+side*21,-61,x+side*21,-56);
  many(c,[x+side*18],-32,pen=>frontageSign(pen,f));
}

function paintShell(c,shop,side,f,open) {
  const wide=f.profile==='pediment';
  if(open) {
    const [shade,mid,body,lit]=f.wall;
    const material=wide||f.profile==='coping'?'masonry':'plaster';
    drawInteriorFace(c,{x:-W,y:-D+3,w:W*2,height:52,material,
      palette:[shade,mid,body,lit,lit,shade],trim:f.trim});
    paintInteriorMaterial(c,{x:-W+5,y:-D-17,w:W*2-10,h:12},'panel',
      [f.trim[0],f.trim[1],f.trim[1],f.trim[1],f.trim[2],f.trim[0]]);
    b(c,-W,-D-18,W*2,2,f.trim[2]);
    b(c,-W,-D-5,W*2,2,f.trim[0]);
    for(const x of [-W+3,-30,32,W-3])upright(c,x,-D-44,44,f,wide);
    // Put high glazing nearest the entry, beyond the tall stock shelving.
    c.save();c.translate(side*85,-D-11);c.scale(.65,.9);frontageBay(c,f);c.restore();
    many(c,[-88*side],-D-31,pen=>frontageLamp(pen,f));
    const outer=side===1?-W:W-EDGE;
    const inner=side===1?W-EDGE:-W;
    const innerSide=side===1?'east':'west';
    const outerSide=side===1?'west':'east';
    if(shop.id==='nightglass'){
      const {offsetY,halfSpan}=NIGHTGLASS_REAR_DOOR;
      drawInteriorCutawayEdge(c,{x:outer,y:-D,w:EDGE,h:D+offsetY-halfSpan},{side:outerSide,trim:f.trim});
      drawInteriorCutawayEdge(c,{x:outer,y:offsetY+halfSpan,w:EDGE,h:D-offsetY-halfSpan},{side:outerSide,trim:f.trim});
    }else drawInteriorCutawayEdge(c,{x:outer,y:-D,w:EDGE,h:D*2},{side:outerSide,trim:f.trim});
    if(shop.frontEntrance){
      drawInteriorCutawayEdge(c,{x:inner,y:-D,w:EDGE,h:D*2},{side:innerSide,trim:f.trim});
      for(const x of [-W,E])drawInteriorCutawayEdge(c,{x,y:D-EDGE,w:W-E,h:EDGE},{trim:f.trim});
    }else{
      drawInteriorCutawayEdge(c,{x:inner,y:-D,w:EDGE,h:D-E},{side:innerSide,trim:f.trim});
      drawInteriorCutawayEdge(c,{x:inner,y:E,w:EDGE,h:D-E},{side:innerSide,trim:f.trim});
      drawInteriorCutawayEdge(c,{x:-W,y:D-EDGE,w:W*2,h:EDGE},{trim:f.trim});
    }
  }else {
    tile(c,wide?'stone':f.surface==='wood'?'timber':'stone',-W,25,W*2,57,f);
    b(c,-W,75,W*2,7,f.wall[0]);
    b(c,-W+3,75,W*2-6,3,f.wall[2]);
    for(const x of [-W+4,-36,36,W-4])upright(c,x,30,49,f,wide);
    many(c,[-66,66],74,pen=>frontageBay(pen,f));
    frontageRoof(c,f);
    const nameWidth=pixelChatTextWidth(f.name), y=shop.frontEntrance?20:f.profile==='awning'?52:47;
    b(c,-nameWidth/2-8,y-2,nameWidth+16,14,f.trim[0]);
    b(c,-nameWidth/2-6,y-1,nameWidth+12,11,f.trim[1]);
    b(c,-nameWidth/2-5,y,nameWidth+10,1,f.trim[2]);
    drawPixelChatText(c,f.name,-nameWidth/2,y+2,f.mark);
    if(shop.frontEntrance){
      p(c,'#31393a',[[-26,D],[-26,D-31],[-19,D-42],[-10,D-47],[10,D-47],[19,D-42],[26,D-31],[26,D]]);
      p(c,'#253033',[[-20,D],[-20,D-29],[-13,D-36],[-7,D-39],[7,D-39],[13,D-36],[20,D-29],[20,D]]);
      b(c,-29,D-35,4,35,f.wall[3]);b(c,25,D-35,4,35,f.wall[3]);
      b(c,-13,D-3,26,3,'#acaaa0');many(c,[-36,36],D-13,pen=>frontageLamp(pen,f));
      if(shop.id==='gringotts'){c.save();c.translate(0,-101);drawGringottsDragon(c);c.restore();}
    }else many(c,[0],79,pen=>frontageLamp(pen,f));
  }
  if(!shop.frontEntrance)doorway(c,side,f,open);
}

const amberPools=[[1,'#e6b57917'],[.68,'#ffd89c15'],[.36,'#ffe1a620']];
const greenPools=[[1,'#779e6330'],[.68,'#8fc27c23'],[.36,'#b8d99736']];

function pool(c,x,y,rx,ry,green=false) {
  for(const [factor,color] of green?greenPools:amberPools){
    const w=Math.round(rx*factor),h=Math.round(ry*factor);
    p(c,color,[[x-w,y-h*.45],[x-w*.62,y-h],[x+w*.55,y-h],[x+w,y-h*.4],
      [x+w,y+h*.45],[x+w*.62,y+h],[x-w*.55,y+h],[x-w,y+h*.45]]);
  }
}

function runner(c,f) {
  const [edge,body,thread]=f.runner;
  const wide=f.profile==='pediment',w=wide?116:94;
  const x=-w/2,y=wide?19:34;
  p(c,edge,[[x,y+3],[x+4,y],[x+w-4,y],[x+w,y+3],[x+w,y+22],[x+w-4,y+25],[x+3,y+25],[x,y+22]]);
  b(c,x+3,y+3,w-6,19,body);
  b(c,x+6,y+5,w-12,1,thread);b(c,x+6,y+19,w-12,1,thread);
  for(let px=x+12;px<x+w-10;px+=16){
    if(f.profile==='awning'){
      b(c,px,y+10,4,4,thread);b(c,px+1,y+9,2,6,thread);
    }else p(c,thread,[[px-3,y+12],[px,y+10],[px+3,y+12],[px,y+14]]);
  }
}

function paintGround(c,shop,side,f,open,props) {
  p(c,'#26312f52',[[-113,-77],[109,-79],[122,-62],[125,90],[115,103],[-111,103],[-122,91]]);
  if(shop.district==='nocturne'){
    p(c,'#292933',[[-116,-82],[112,-82],[123,-64],[130,78],[119,98],[-115,98],[-128,76]]);
    b(c,-119,D-1,238,12,'#343541');
    for(let x=-115;x<106;x+=28){
      p(c,'#4b4b56',[[x,D+1],[x+24,D+1],[x+26,D+4],[x+23,D+8],[x+2,D+8]]);
      b(c,x+4,D+1,13,1,'#65616d');
    }
  }
  if(open){
    if(!floorPlans.has(f.surface))floorPlans.set(f.surface,{floors:[{x:0,y:0,w:W*2,h:D*2,material:f.surface}]});
    c.save();c.translate(-W,-D);drawHouseFloor(c,floorPlans.get(f.surface));c.restore();
    b(c,-W+3,-D+2,W*2-6,D*2-4,f.floorWash||(f.surface==='wood'?'#46332829':'#8d775a35'));
    b(c,-W+5,-D+4,W*2-10,9,'#2632354a');
    runner(c,f);
    pool(c,side*84,-54,35,24);pool(c,-side*80,-50,27,24);pool(c,side*88,7,25,27);
    for(const [x,y,rx,ry,green] of taskLights[shop.id])pool(c,x*side,y,rx,ry,green);
    for(const {x,y,solid} of props){
      if(!solid)continue;
      const mid=x*side,hw=solid.width/2;
      p(c,'#302a2935',[[mid-hw,y-solid.depth+4],[mid+hw,y-solid.depth+4],
        [mid+hw+4,y+2],[mid+hw+2,y+5],[mid-hw+2,y+5],[mid-hw-1,y+2]]);
      b(c,mid-hw+2,y-1,solid.width-3,3,'#3326224a');
    }
  }
  if(shop.frontEntrance){
    for(let step=0;step<4;step++){
      const width=(shop.district==='garden'?58:126)+step*10,y=D+step*6;
      b(c,-width/2,y,width,6,step%2?'#a0a294':'#afb1a1');
      b(c,-width/2,y+4,width,2,'#777d73');
      b(c,-width/2+2,y,width-4,1,'#d4d0b8');
    }
  }else{
    many(c,[side*(W+6)],0,pen=>frontageSill(pen,f));
    many(c,[side*(W+6)],E-1,pen=>frontageSill(pen,f));
  }
  if(!open){pool(c,-63,D+5,29,11);pool(c,63,D+5,29,11);pool(c,side*(W+17),4,23,21);}
}

function cached(c,shop,key,bounds,paint) {
  const cacheKey=shop.id+':'+key;
  let sprite=layers.get(cacheKey);
  if(!sprite&&typeof document!=='undefined'){
    sprite=document.createElement('canvas');sprite.width=bounds.w;sprite.height=bounds.h;
    const pen=sprite.getContext('2d');pen.translate(-bounds.x,-bounds.y);paint(pen);
    layers.set(cacheKey,sprite);
  }
  c.save();c.translate(Math.round(shop.x),Math.round(shop.y));c.imageSmoothingEnabled=false;
  if(sprite)c.drawImage(sprite,bounds.x,bounds.y);
  else paint(c);
  c.restore();
}

export function groundShop(c,shop,side,open,props) {
  // The approved broken stone approach is reused. Reflect only its plan so
  // every threshold opens toward the avenue.
  if(shop.district!=='nocturne'&&!shop.frontEntrance){
    const edge=side>0?DIAGON_PAVER_LANE.x:DIAGON_PAVER_LANE.x+DIAGON_PAVER_LANE.w;
    c.save();c.translate(shop.x,shop.y);c.scale(side,1);
    drawOllivandersApron(c,{x:0,y:0},Math.abs(shop.x-edge));c.restore();
  }
  const f=SHOP_FRONTAGES[shop.id];
  cached(c,shop,open?'floor':'foundation',groundBounds,pen=>paintGround(pen,shop,side,f,open,props));
}

export function drawShopShell(c,shop,side,open) {
  cached(c,shop,open?'cutaway':'exterior',shop.frontEntrance?bankBounds:shellBounds,pen=>paintShell(pen,shop,side,shop.frontage??SHOP_FRONTAGES[shop.id],open));
}

export function shopArchitectureRasterCount() {return layers.size;}
