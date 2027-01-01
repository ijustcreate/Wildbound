import {shopCutawayOpen} from './diagon-shop-rooms.mjs';
import {ollivandersRoomOpen,OLLIVANDERS_LAYOUT} from './diagon-wand-shop-layout.mjs';
import {SHOP_FRONTAGES} from './diagon-shop-frontages.mjs';
import {block as b} from './diagon-shop-brush.mjs';

// Stable decorative rooftop residents, not world enemies or adoptable pets.
// All perches are well inside a closed roof's broad eaves and do not become
// available while the matching cutaway is open.
const CAT_PERCHES=Object.freeze({
 flourish:{x:-76,y:-38,coat:'silver-tabby',phase:4},
 malkins:{x:77,y:-14,coat:'ginger-tabby',phase:10},
 'nocturne-curios':{x:74,y:-45,coat:'black',phase:17},
 ollivanders:{x:82,y:-9,coat:'tuxedo',phase:25}
});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function roofCatPose(shop,time){
 const perch=CAT_PERCHES[shop.id];if(!perch)return null;
 const phase=((time+perch.phase)%26+26)%26,walk=phase<3||phase>=13&&phase<16;
 const t=phase<3?phase/3:phase<13?1:phase<16?1-(phase-13)/3:0;
 const faceX=phase<13?1:-1;
 return {id:'alley-roof-cat-'+shop.id,kind:'graveyard_cat',catCoat:perch.coat,hp:20,x:shop.x+perch.x+12*t,y:shop.y+perch.y+3*t,faceX,faceY:walk?faceX*.25:0,moving:walk,idle:walk?'walk':'sleep',...(walk?{}:{restBlend:clamp(Math.min(phase<13?(phase-3)/.6:(phase-16)/.6,phase<13?(13-phase)/.6:(26-phase)/.6),0,1),playerFrame:time*8%24})};
}
function chimneyPoints(shop){
 if(shop.id==='ollivanders')return [[-55,-115]];
 const f=shop.frontage??SHOP_FRONTAGES[shop.id];if(!f)return [];
 if(f.profile==='library')return [[-45,-99]];
 if(f.profile==='coping')return [[57,-99]];
 if(f.profile==='borgin')return [[58,-126],[82,-117]];
 if(['greenhouse','pediment','meridian','awning'].includes(f.profile))return [];
 // Matches the native roof geometry and chosen stack side.
 const left=['mansard','coping'].includes(f.profile);return [[left?-75:67,-96]];
}
function smoke(c,x,y,time,phase){
 for(let i=0;i<4;i++){
  const t=((time*.31+i/4+phase)%1+1)%1,alpha=(1-t)*.27;
  if(alpha<.025)continue;
  const dx=Math.round(t*9+Math.sin(t*4+phase)*2),dy=Math.round(t*24),w=2+Math.floor(t*4);
  c.save();c.globalAlpha*=alpha;b(c,x+dx-w/2,y-dy,w,Math.max(2,w-1),'#d6d1bd');b(c,x+dx-w/2-1,y-dy+1,w+2,1,'#bcc5bd');c.restore();
 }
}
export function queueAlleyRoofLife(c,g,visible,objects,shops,animator,staffed=true){
 if(!staffed)return;
 const party=g.players.filter(p=>!p.room);
 for(const shop of shops){
  const open=shop.id==='ollivanders'?ollivandersRoomOpen(shop,g.players):shopCutawayOpen(shop,party)||shop.id==='floreans'&&shopCutawayOpen(shop,g.trainTest?.alleyVisitors||[]);
  if(open)continue;
  const depth=shop.y+(shop.id==='ollivanders'?OLLIVANDERS_LAYOUT.halfDepth:82)+.15;
  const cat=roofCatPose(shop,g.time),flues=chimneyPoints(shop).filter(([x,y])=>visible(shop.x+x,shop.y+y,34,50));
  if(!flues.length&&(!cat||!visible(cat.x,cat.y,22,28)))continue;
  objects.push({depth,paint:()=>{
   for(const [x,y] of flues)smoke(c,shop.x+x,shop.y+y,g.time,(x+y)*.017);
   if(cat&&visible(cat.x,cat.y,22,28)){const x=Math.round(cat.x),y=Math.round(cat.y);b(c,x-7,y-1,14,3,'#30333555');animator?.draw(c,cat,g.time,27);}
  }});
 }
}
