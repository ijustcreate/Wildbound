import {takeTwilightFireCoverage} from './twilight-fire-coverage.mjs';
import {railwayStations,stationPoint} from './railway-station.mjs';
import {houseLightSources} from './house-lights.mjs';
import {ITEMS} from './items.mjs';
// Twilight's bright-light recovery used to screen the raw yellow/orange
// flames and bright warm wood trim straight back over the violet world grade.
// Select only warm highlights on that existing compositing pass. All actual
// flame shapes, particles, source lights, and burn simulation remain native.
// Dreamember's original scene copy is captured BEFORE this grade.
const ID='wildbound-void-warm-highlights';
const ns='http://www.w3.org/2000/svg';
export const ORIGINAL_TWILIGHT_HIGHLIGHTS='saturate(1.35) brightness(.62) contrast(5)';
const matrix=(rows)=>rows.map(r=>r.join(' ')).join(' ');
function node(doc,name,attrs){
 const item=doc.createElementNS(ns,name);
 for(const [key,value]of Object.entries(attrs))item.setAttribute(key,String(value));
 return item;
}
function install(doc){
 if(doc.getElementById(ID))return;
 const svg=node(doc,'svg',{width:0,height:0,'aria-hidden':'true',focusable:'false'});
 // A zero-sized SVG in the document's render tree is referenceable from
 // Canvas filter URLs; display:none would disable the filter in WebKit.
 svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
 const def=node(doc,'defs',{}),filter=node(doc,'filter',{id:ID,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
 const warm=matrix([[0,0,0,0,1],[0,0,0,0,1],[0,0,0,0,1],[3,0,-3,0,-.07]]);
 const notGreen=matrix([[0,0,0,0,1],[0,0,0,0,1],[0,0,0,0,1],[4,-4,0,0,1]]);
 const violet=matrix([[.43,.12,.02,0,0],[.12,.64,.02,0,0],[.49,.51,.06,0,0],[0,0,0,1,0]]);
 const color=(values,result)=>node(doc,'feColorMatrix',{in:'SourceGraphic',type:'matrix',values,result});
 const composite=(a,b,operator,result,extra={})=>node(doc,'feComposite',{in:a,in2:b,operator,result,...extra});
 filter.append(color(warm,'warm'),color(notGreen,'notGreen'),composite('warm','notGreen','in','warmMask'),color(violet,'violet'),composite('violet','warmMask','in','recolored'),composite('SourceGraphic','warmMask','out','untouched'),composite('recolored','untouched','arithmetic','merged',{k2:1,k3:1}));
 def.append(filter);svg.append(def);(doc.body||doc.documentElement).append(svg);
}
export function twilightFireHighlightFilter(doc=globalThis.document){
 if(!doc?.createElementNS||!doc?.getElementById)return ORIGINAL_TWILIGHT_HIGHLIGHTS;
 install(doc);
 return ORIGINAL_TWILIGHT_HIGHLIGHTS+' url(#'+ID+')';
}

// Use the actual particle rectangles plus persistent/manual emitters and the
// requested East Forest timber building. Most frames have one or two small
// regions; ordinary yellow objects elsewhere are not remapped at all.
export function twilightFireRegions(renderer,g,w,h,highlights,coverage){
 const c=renderer.ctx,t=c.getTransform(),camera=renderer.camera,z=camera.zoom||1,kx=highlights.width/w,ky=highlights.height/h;
 const fire=[],keep=[];
 const clip=b=>({left:Math.max(0,Math.floor(b.left)),top:Math.max(0,Math.floor(b.top)),right:Math.min(highlights.width,Math.ceil(b.right)),bottom:Math.min(highlights.height,Math.ceil(b.bottom))});
 const push=(queue,b)=>{const item=clip(b);if(item.right>item.left&&item.bottom>item.top)queue.push(item)};
 function world(queue,x,y,rx,ry=rx){
  if(!Number.isFinite(x+y+rx+ry)||rx<=0||ry<=0)return;
  const sx=(w/2+(x-camera.x)*z)*kx,sy=(h/2+(y-camera.y)*z)*ky;
  push(queue,{left:sx-rx*z*kx,top:sy-ry*z*ky,right:sx+rx*z*kx,bottom:sy+ry*z*ky});
 }
 const note=(x,y,rx,ry)=>world(fire,x,y,rx,ry);
 const protect=(x,y,rx,ry)=>world(keep,x,y,rx,ry);
 for(const [kind,list]of Object.entries(coverage||{}))for(const b of list){
  push(kind==='fire'?fire:keep,{left:b.left-Math.round(t.e),top:b.top-Math.round(t.f),right:b.right-Math.round(t.e),bottom:b.bottom-Math.round(t.f)});
 }
 for(const f of g.firePatches||[])if(f.life>0)note(f.x+16,f.y+12,24,38);
 for(const f of g.fireballs||[])if(!f.water&&!f.ice)note(f.x,f.y,16,16);
 for(const f of g.fireParticles||[])if(f.life>0&&!f.smoke)note(f.x,f.y-10,9,16);
 for(const f of g.spells||[])if(f.fire&&f.life>0)note(f.x,f.y,32,36);
 for(const f of g.effects||[])if(f.life>0&&(f.fire||/^(?:fire|flame|campfire|cinder|torch|burn)(?:-|$)/.test(f.particle||'')))note(f.x,f.y,40,45);
 for(const f of g.effects||[])if(f.life>0&&f.dragonBreath&&!['ice','water','poison'].includes(f.dragonBreath.variant)){const b=f.dragonBreath,r=b.reach||100;note(f.x+b.x*r*.5,f.y+b.y*r*.5,r*.7,r*.7);}
 for(const p of [...(g.players||[]),...(g.enemies||[]),...(g.ghosts||[])]){
  if(!p||p.hp<=0||p.room||p.nothingDesktop)continue;
  const ordinaryLight=[p.equipment?.hand1,p.equipment?.hand2].some(id=>id==='torch'||id==='lantern'||ITEMS[id]?.flamingSword);
  if(ordinaryLight||p.burning>0||/^(?:fire_elemental|flame_skull|blaze)$/.test(p.kind||'')){
   const size=p.size||48,larger=p.field?.mushroomRemaining>0?2:p.field?.shrinkingCandyRemaining>0?.5:1;
   note(p.x,p.y-(p.jumpHeight||0)-(p.groundHeight||0)-size*.55,Math.max(34,size)*larger,Math.max(43,size)*larger);
  }
 }
 for(const f of g.scenery||[]){
  if(f.depleted||f.destroyed)continue;
  if(f.torchBurn>0||f.cryptBurn>0||f.grassFire>0||f.burning||Number.isFinite(f.bushBurnAt)&&g.time-f.bushBurnAt<8||/campfire|wild_campsite|brazier|torch|candle|fireplace/.test(f.kind||'')){
   const size=f.size||40,base=f.rootY??f.y;note(f.x,base-size*.5,Math.max(24,size*.7),Math.max(36,size*1.15));
  }
 }
 for(const s of houseLightSources(g)){
  // Candle, stove and temple torch sources have explicit warm flame colors;
  // electrical lamps and special magic crystals are not changed.
  if(['#ffbf78','#ffb66b','#ffc76f'].includes(s.color))note(s.x,s.y-(s.height||0),30,45);
 }
 for(const f of g.house?.furniture||[])if(!f.destroyed&&/^(?:fireplace|floo-hearth|brazier)$/.test(f.kind||''))note(f.x+f.w/2,f.y+f.h/2-20,Math.max(25,f.w/2+10),Math.max(45,f.h/2+20));
 if(g.villageCampState?.fire){const f=g.villageCampState.fire;note(f.x,f.y-20,36,55);}
 for(const p of g.questNpcs||[])if(Number.isFinite(p.campX+p.campY))note(p.campX,p.campY-20,40,52);
 const d=g.trainTest?.design;
 if(d&&!d.activeRoom&&d.wildLands)for(const stationWorld of railwayStations(d)){
  const s=stationWorld.station;
  if(s.visualId==='east'||s.name==='East Forest'){const q=stationPoint(stationWorld,s);note(q.x,q.y-38,s.w/2+28,s.h/2+100);}
  for(const p of s.props||[])if(['brazier','lantern'].includes(p.kind)){const q=stationPoint(stationWorld,p);note(q.x,q.y-25,28,60);}
 }
 // Gold piles, rarity beams and labels are readable item information rather
 // than fire. Reserve these real world-space silhouettes even near a torch.
 for(const item of g.loot||[])if(Number.isFinite(item.x+item.y))protect(item.x,item.y-12,26,35);
 for(const actor of g.questNpcs||[])if(Number.isFinite(actor.x+actor.y))protect(actor.x,actor.y-50,22,18);
 return {fire,keep};
}
const union=boxes=>boxes.reduce((a,b)=>({left:Math.min(a.left,b.left),top:Math.min(a.top,b.top),right:Math.max(a.right,b.right),bottom:Math.max(a.bottom,b.bottom)}),{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
function buffer(renderer,key,w,h){const canvas=renderer[key]??=document.createElement('canvas');if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}return canvas;}
export function recolorTwilightFireHighlights(renderer,g,w,h,highlights,coverage=takeTwilightFireCoverage(renderer.ctx)){
 const {fire,keep}=twilightFireRegions(renderer,g,w,h,highlights,coverage);if(!fire.length)return false;
 const a=union(fire),width=a.right-a.left,height=a.bottom-a.top;
 // One local native filter pass. Two reusable backing rasters avoid
 // reallocating as the player, fire and camera move; only the union region
 // is cleared, painted, and composited. No CPU pixel readback.
 const scratch=buffer(renderer,'twilightWarmScratch',highlights.width,highlights.height),mask=buffer(renderer,'twilightWarmMask',highlights.width,highlights.height);
 const m=mask.getContext('2d'),p=scratch.getContext('2d'),out=highlights.getContext('2d');
 m.setTransform(1,0,0,1,0,0);m.globalAlpha=1;m.globalCompositeOperation='source-over';m.clearRect(0,0,width,height);m.fillStyle='#fff';
 for(const b of fire)m.fillRect(b.left-a.left,b.top-a.top,b.right-b.left,b.bottom-b.top);
 m.globalCompositeOperation='destination-out';for(const b of keep)m.fillRect(b.left-a.left,b.top-a.top,b.right-b.left,b.bottom-b.top);m.globalCompositeOperation='source-over';
 p.setTransform(1,0,0,1,0,0);p.globalAlpha=1;p.globalCompositeOperation='source-over';p.clearRect(0,0,width,height);
 install(document);p.filter='url(#'+ID+')';p.drawImage(highlights,a.left,a.top,width,height,0,0,width,height);p.filter='none';
 p.globalCompositeOperation='destination-in';p.drawImage(mask,0,0,width,height,0,0,width,height);p.globalCompositeOperation='source-over';
 out.save();out.setTransform(1,0,0,1,0,0);out.filter='none';out.globalAlpha=1;out.globalCompositeOperation='source-over';out.drawImage(scratch,0,0,width,height,a.left,a.top,width,height);out.restore();
 return true;
}
export {takeTwilightFireCoverage};
