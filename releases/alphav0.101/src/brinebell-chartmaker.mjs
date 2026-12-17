import {facingIndex,projectPoint} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';

// Foot centers and baselines on the supplied 252 x 220 sheet, from south to north.
// The fringe, neckline, sweater bands and boot cuffs stay at their original scale.
const views=[[162,208],[94,208],[93,115],[42,114],[211,208]];
const tiles=new Map();
const source=typeof Image==='undefined'?null:new Image();
if(source)source.src=new URL('../assets/brinebell/rowan-reference.png',import.meta.url).href;
export const readyChartmaker=()=>source?.decode();

function parts(view){
 if(tiles.has(view))return tiles.get(view);
 const [cx,base]=views[view],tile=document.createElement('canvas');
 tile.width=46;tile.height=94;
 const c=tile.getContext('2d');
 c.drawImage(source,cx-23,base-93,46,93,0,1,46,93);
 const frame=c.getImageData(0,0,46,94),pixels=frame.data;
 for(let i=0;i<pixels.length;i+=4){
  const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
  if(g-r>16&&g-b>22)pixels[i+3]=0;
 }
 c.putImageData(frame,0,0);
 tiles.set(view,tile);
 return tile;
}

// Use native joint travel relative to the standing pose. Each boot swings from
// the trouser seam, so feet can separate without breaking contact with the hem.
export function drawChartmaker(c,actor,model,pose){
 if(!source?.naturalWidth)return false;
 const d=facingIndex(actor.faceX,actor.faceY),mirror=d>4,view=mirror?8-d:d;
 const tile=parts(view),joints={},layers=[];
 for(const bone of ['head','chest','footL','footR','handL','handR'])joints[bone]=projectPoint(pose[bone],d);
 const delta=bone=>{
  const p=joints[bone],rest=projectPoint(model.joints[bone].position,d);
  return {x:p.x-rest.x,y:p.y-rest.y};
 };
 const body=delta('chest'),head=delta('head');
 const bob=Math.round(body.y*2)/2,sway=Math.round(body.x)/2;
 const piece=(id,bone,depth,fn)=>layers.push({id,bone,bones:[bone],depth,fn:()=>{
  c.save();c.imageSmoothingEnabled=false;c.translate(sway,bob);c.scale(mirror?-.5:.5,.5);
  fn();c.restore();
 }});
 const split=view===2?24:23,hem=[73,73,72,70,74][view];
 const cuff=[13,13,12,12,13][view];
 for(const left of [true,false]){
  const side=left===(view<3)?'L':'R',bone='foot'+side;
  const foot=delta(bone),x=left?0:split;
  piece('Cuffed boot '+side,bone,joints[bone].depth-40,()=>{
   const pivot=left?-6:6;
   c.translate(pivot,hem-94);
   c.rotate((mirror?1:-1)*Math.atan2(foot.x*.82,11));
   c.scale(1,Math.max(.72,Math.min(1.16,1+(foot.y-bob)*.075)));
   const seam=left?Math.max(x,23-cuff):x,end=left?split:23+cuff;
   c.drawImage(tile,seam,hem-2,end-seam,96-hem,seam-23-pivot,-2,end-seam,96-hem);
  });
 }
 // The lower sleeves rotate around the shoulder. The overlapping inner
 // strip keeps the ribbed sweater continuous at the underarm.
 piece('Striped pullover','chest',0,()=>c.drawImage(tile,10,37,26,hem-37,-13,-57,26,hem-37));
 for(const left of [true,false]){
  const side=left===(view<3)?'L':'R',bone='hand'+side;
  const hand=delta(bone),pivot=left?-11:11,x=left?0:35;
  piece('Sweater sleeve '+side,bone,1,()=>{
   c.translate(pivot,-52);
   const swing=(mirror?1:-1)*hand.x*.018;
   c.rotate(Math.max(-.075,Math.min(.075,swing)));
   c.drawImage(tile,x,37,11,hem-37,x-23-pivot,-5,11,hem-37);
  });
 }
 piece('Silver fringe and face','head',2,()=>{
  const dx=Math.round((head.x-body.x)*.65)*(mirror?-1:1),dy=Math.min(0,Math.round(head.y-body.y));
  c.drawImage(tile,0,0,46,39,-23+dx,-94+dy,46,39);
 });
 paintLayers(layers,model,d,c,joints);
 return true;
}
