import {drawWardrobeCoatPortalInset} from './wardrobe-loot-art.mjs';
import {drawPortalFloor} from './portal-floor.mjs';
import {drawSquarePortalRim} from './square-portal-rim.mjs';
import {drawForestTree,forestSettings} from './forest.mjs';
import {drawCanopyShadow} from './forest-art.mjs';
import {WARDROBE_WILDS_SITE as S,WARDROBE_TUMNUS as T,WARDROBE_PORTAL_COLOR,wardrobeWildsSiteActive,wardrobeWildsPortalVisible} from './wardrobe-wilds-site.mjs';
const images=new Map();
function image(path){
 if(typeof Image==='undefined')return null;
 let i=images.get(path);
 if(!i){i=new Image();i.src=new URL(path,import.meta.url).href;images.set(path,i);}
 return i.complete&&i.naturalWidth>0?i:null;
}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const poly=(c,p,color)=>{c.fillStyle=color;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
function lamp(c,g){
 const {x,y}=S.lamp;
 c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
 // Powder-dusted footing and ground contact. Cast light uses the normal renderer.
 rect(c,-11,-3,22,5,'#abc3cc');rect(c,-9,-5,19,3,'#f2f9f9');
 rect(c,-7,-7,14,7,'#2e3440');rect(c,-5,-8,10,3,'#67727d');
 rect(c,-4,-15,8,8,'#38434c');rect(c,-2,-59,4,46,'#36434d');
 rect(c,-2,-57,1,43,'#778892');rect(c,1,-53,1,32,'#25303b');
 rect(c,-5,-57,10,4,'#4c5963');rect(c,-5,-24,10,3,'#566671');
 poly(c,[[-7,-63],[7,-63],[10,-58],[6,-55],[-6,-55],[-10,-58]],'#38434b');
 poly(c,[[-10,-80],[-7,-83],[7,-83],[10,-80],[8,-63],[-8,-63]],'#2a333d');
 rect(c,-7,-79,14,14,'#ac6c32');rect(c,-6,-78,12,12,'#e8a54b');
 rect(c,-4,-76,8,10,'#ffe7a0');rect(c,-2,-76,4,9,'#fff9cb');
 rect(c,1,-79,2,15,'#5f4d40');rect(c,-7,-80,2,15,'#3a3b41');
 poly(c,[[-12,-81],[-8,-85],[-3,-88],[3,-88],[9,-85],[12,-81]],'#253440');
 poly(c,[[-10,-83],[-5,-86],[4,-86],[9,-83],[6,-81],[-6,-81]],'#e9f6f6');
 rect(c,-1,-91,2,4,'#36434b');rect(c,-1,-92,2,1,'#adbfc7');
 c.restore();
}
const pineRasters=new WeakMap();
function tree(c,p,g){
 // Use the same rooted, layered snow pine renderer as native Wilds foliage.
 // Four static caches retain original world-anchor seed and size, with native
 // pixel resolution. Forest geometry setting edits replace (not grow) caches.
 const {trunkHeight,canopyWidth,branchSpread}=forestSettings;
 const key=[trunkHeight,canopyWidth,branchSpread].join(':');
 let entry=pineRasters.get(p);
 if(!entry||entry.key!==key){
  const prop={...p,rootY:p.y,y:p.y-p.size*.35,procedural:true,treeType:'pine',season:'winter'};
  const half=Math.ceil(p.size*1.5),above=Math.ceil(p.size*2.7),below=Math.ceil(p.size*.4);
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(half*2,above+below):document.createElement('canvas');
  canvas.width=half*2;canvas.height=above+below;
  const pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;
  pen.translate(half-p.x,above-p.y);
  drawForestTree(pen,prop,0,{environment:'ice',generatedEnvironment:'ice'});
  entry={key,prop,canvas,half,above};pineRasters.set(p,entry);
 }
 c.save();c.imageSmoothingEnabled=false;
 drawCanopyShadow(c,entry.prop,g.time||0,false);
 c.drawImage(entry.canvas,p.x-entry.half,p.y-entry.above);c.restore();
}
function portal(c,g){
 const {x,y}=S,t=g.time||0;
 c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
 // Use the private storage portal floor shimmer; the doorway stays square.
 c.save();c.scale(1.25,1);drawPortalFloor(c,t,WARDROBE_PORTAL_COLOR,false);c.restore();
 // Preserve the same warm scene crop, location and unobstructed center.
 rect(c,-39,-86,78,78,'#3a7068');
 const i=image('../assets/wardrobe-room/wilds-return-scene.png');
 if(i){c.drawImage(i,10,0,40,40,-37,-84,74,74);}
 else{
  rect(c,-37,-84,74,26,'#b8a173');rect(c,-37,-58,74,48,'#ad926d');
  for(let k=0;k<4;k++)rect(c,-36+k*19,-84,3,26,'#5b3d30');
  rect(c,-37,-60,74,3,'#634034');
  for(let yy=-52;yy<=-14;yy+=8)rect(c,-37,yy,74,1,'#76583c');
 }
 drawWardrobeCoatPortalInset(c,g,-37,-84,74,74);
 drawSquarePortalRim(c,t,WARDROBE_PORTAL_COLOR);
 c.save();c.scale(1.25,1);drawPortalFloor(c,t,WARDROBE_PORTAL_COLOR,true);c.restore();
 c.restore();
}
function npc(c,g){
 const p=(g.players||[]).filter(a=>a.hp>0&&!a.room&&!a.trainRide).reduce((best,a)=>!best||Math.hypot(a.x-T.x,a.y-T.y)<Math.hypot(best.x-T.x,best.y-T.y)?a:best,null);
 // Tumnus faces the nearest explorer within greeting range; otherwise looks south.
 const dir=p&&Math.hypot(p.x-T.x,p.y-T.y)<185?(Math.round(Math.atan2(T.x-p.x,p.y-T.y)*4/Math.PI)+8)%8:0;
 c.save();c.imageSmoothingEnabled=false;
 c.fillStyle='#4b69764d';c.beginPath();c.ellipse(T.x,T.y-1,10,3,0,0,Math.PI*2);c.fill();
 const i=image('../assets/wardrobe-room/wilds-tumnus.png');
 if(i)c.drawImage(i,dir*48,0,48,48,Math.round(T.x-24),Math.round(T.y-43),48,48);
 // During the first asset read use a tiny readable silhouette rather than a browser error.
 else{rect(c,T.x-5,T.y-28,10,12,'#c58a61');rect(c,T.x-5,T.y-16,10,5,'#a53b39');rect(c,T.x-5,T.y-11,4,11,'#88563c');rect(c,T.x+1,T.y-11,4,11,'#88563c');}
 c.restore();
}
function visible(p,bounds,pad=150){return !bounds||p.x>bounds.left-pad&&p.x<bounds.right+pad&&p.y>bounds.top-pad&&p.y<bounds.bottom+pad;}
export function wardrobeWildsDrawables(g,bounds){
 if(!wardrobeWildsSiteActive(g)||!visible(S,bounds,230))return [];
 const a=S.trees.filter(p=>visible(p,bounds)).map(p=>({depth:p.y,courtPaint:c=>tree(c,p,g)}));
 if(visible(S.lamp,bounds))a.push({depth:S.lamp.y,courtPaint:c=>lamp(c,g)});
 if(wardrobeWildsPortalVisible(g)&&visible(S,bounds))a.push({depth:S.y,courtPaint:c=>portal(c,g)});
 if(visible(T,bounds))a.push({depth:T.y,courtPaint:c=>npc(c,g)});
 return a;
}
export function drawWardrobeWildsSite(c,g,bounds){const entries=wardrobeWildsDrawables(g,bounds);entries.sort((a,b)=>a.depth-b.depth);for(const a of entries)a.courtPaint(c);}

export function drawWardrobeTumnusPortrait(ctx,width,height){
 const i=image('../assets/wardrobe-room/wilds-tumnus.png');
 const fit=Math.min((width-12)/48,(height-10)/48);
 if(!i||fit<=0)return false;
 const scale=fit>=1?Math.floor(fit):fit;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(i,0,0,48,48,Math.round(width/2-24*scale),Math.round(height-6-43*scale),48*scale,48*scale);
 ctx.restore();
 return true;
}

