import {TUNNEL_LIBRARY_SHELVES,tunnelShelfFront,tunnelShelfApproach} from './tunnel-library-layout.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {castleEditorFixtures,hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsTunnelWalkable} from './hogwarts-tunnel.mjs';
import {hogwartsCastActors} from './hogwarts-cast.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {prepareLibraryVisit} from './library-loans.mjs';
import {libraryFurnitureAtWorld,nearbyLibraryFurniture,validateLibraryFurniture,interactLibrarySeat,libraryTunnelActor,tickLibraryLibrarian,librarySeatedSubject} from './hogwarts-library-life.mjs';
export {libraryLibrarianReading} from './hogwarts-library-life.mjs';
import {libraryVisitorActors,nearbyLibraryVisitor,libraryVisitorAtWorld,openLibraryVisitor} from './library-visitors.mjs';

export const LIBRARY_SHELF_KEYS=Object.freeze(['gothic','wonder','letters','poetry']);
export const LIBRARY_SHELF_LABELS=Object.freeze({gothic:'Gothic tales',wonder:'Wonder & adventure',letters:'Letters & plays',poetry:'Epic poetry'});
const plaques={gothic:{text:'GOTHIC',color:'#8c5260'},wonder:{text:'WONDER',color:'#577d77'},letters:{text:'LETTERS',color:'#ad8d58'},poetry:{text:'POETRY',color:'#796793'}};
const CASTLE_FLOORS=new Set([HOGWARTS_GROUND_FLOOR,'hogwarts-b1','hogwarts-b2']);
const CASTLE_ROOMS=new Set(['Library','Library Stacks','Lower Library Stacks']);
const siteFor=room=>room===HOGWARTS_TUNNEL_ROOM?'tunnel':CASTLE_FLOORS.has(room)?'castle':null;
const tunnelPoint=(x,y)=>({x:(x-144)*1.5,y:y*1.5});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const openBook='openBook';
const tunnelKeeper=Object.freeze({
 id:'library:quillwick',residentId:'quillwick',name:'Mara Quillwick',title:'Keeper of the Hollow Archive',
 ...tunnelPoint(1560,215),kind:'player',sprite:'player',hp:1,maxHp:1,size:43,step:0,faceX:0,faceY:1,
 appearance:{...DEFAULT_APPEARANCE,skin:'#b97850',hair:'netmaker_plait',hairColor:'#675044',face:'glasses_round',heightLevel:'2',shirt:'#456e64',pants:'#493b53',shoes:'#43352d'},
 equipment:{chest:'keeper_robes',cape:'alley_lantern_mantle'},
});
const castleKeeper=Object.freeze({
 id:'hogwarts:madam_pince',residentId:'madam_pince',name:'Madam Irma Pince',title:'Hogwarts Librarian',
 x:798*2,y:242*2,kind:'player',sprite:'player',hp:1,maxHp:1,size:43,step:0,faceX:0,faceY:1,
 appearance:{...DEFAULT_APPEARANCE,hair:'topknot',hairColor:'#5e5959',skin:'#be9a84',shirt:'#595066',pants:'#49434e',face:'classic'},
 equipment:{chest:'alley_moonstitch_robe'},
});
const identities=Object.freeze({
 tunnel:{title:'Keeper of the Hollow Archive',greeting:'Well, hello there, wayfarer. Mind your boots; the books have had quite enough of the damp! This is the Hollow Archive. Every wanderer may have a library card, free of charge. Borrow a book and take the story with you wherever your travels lead.',
  lore:Object.freeze([
   {question:'How did a library end up down here?',answer:'Long before the stairways were finished, travelers sheltering in these tunnels left books for the next wanderer. One terrible flood swept away almost every volume. I was an apprentice bookbinder then. I sealed the surviving pages against the damp, and built shelves where the water could not reach.'},
   {question:'Why do you stay in the tunnels?',answer:'I once mapped forgotten passages for a living. I found that stories were better maps than any compass. Now I keep the lamps lit for anyone who comes below. Our hearth joins the Floo network once you discover it; look for The Hidden Library. Even a creature without a home should have a story to come back to.'},
   {question:'What is the library card for?',answer:'It tells both this archive and the Hogwarts librarian which books are yours to borrow. Two at a time, dear; a third makes a pack terribly heavy. Return a volume at either library to make room for your next adventure.'},
   {question:'Where should I look for a book?',answer:'The red plaques mark Gothic tales, the teal mark wonders and adventures, the gold mark letters and plays, and the lilac mark epic poetry. Approach any marked shelf, or I can find the right volume for you.'}
  ])},
 castle:{title:'Hogwarts Librarian',greeting:'Welcome to the library. I am Madam Pince. Books are to be treated with respect, not as shields, kindling, or stepping stones. Your library card is free and valid here and in Miss Quillwick’s Hollow Archive. Provided that you take care of them, you may carry two borrowed volumes on your adventures.',
  lore:Object.freeze([
   {question:'Do you know the Hollow Archive?',answer:'Miss Quillwick used to work at my repair bench. When the tunnels flooded, she insisted on rescuing every page herself. I have rarely seen such determination in a bookbinder. Our lending records are kept together so that a wandering reader may return books at either end of the passage.'},
   {question:'How are the shelves arranged?',answer:'The shelves marked Gothic and Wonder hold stories; Letters keeps plays and essays; Poetry preserves verse and illustrated journeys. The stacks downstairs use the same markings. Click a shelf, or approach and interact.'},
   {question:'May I read a book on my travels?',answer:'Certainly, provided it is checked out on your card. Open it from your inventory. When you are ready for another, return the volume to me or Miss Quillwick. A generous library is still an orderly one.'},
   {question:'Any advice for a young reader?',answer:'Never mistake a book for a dull object. One can speak to you across centuries, even when everyone else has gone to sleep. Just turn the pages gently.'}
  ])}
});
const tunnelShelves=Object.freeze(TUNNEL_LIBRARY_SHELVES.filter(s=>s.key).map(s=>{
 const p=tunnelPoint(s.x,s.y),other=tunnelPoint(s.x+s.w,s.y+s.slope*s.w),center=tunnelShelfFront(s),mid=tunnelPoint(center.x,center.y),width=s.w*1.5;
 const approaches=[.22,.5,.78].map(t=>{const a=tunnelShelfApproach(s,t,14);return tunnelPoint(a.x,a.y);});
 return Object.freeze({kind:'shelf',site:'tunnel',room:HOGWARTS_TUNNEL_ROOM,key:s.key,id:s.id,
  label:'Browse '+LIBRARY_SHELF_LABELS[s.key],x:p.x,y:mid.y,width,depth:7*1.5,height:s.h*1.5,
  frontStart:p,frontEnd:other,approaches,body:{left:p.x-5,top:Math.min(p.y,other.y)-s.h*1.5-6,right:other.x+5,bottom:Math.max(p.y,other.y)+4}});
}));
function castleShelves(room,design) {
 if(!CASTLE_FLOORS.has(room))return [];
 const fixtures=castleEditorFixtures(room,design).filter(s=>s.kind==='shelves'&&s.shape?.x1>=600&&s.shape?.x2<=900&&s.shape?.y1<=125&&s.shape?.y2>=450);
 return fixtures.map((s,i)=>{
  const left=s.x*2,front=(s.y+s.h)*2,width=s.w*2;
  const west=s.x+s.w/2<750,north=s.y<315;
  const key=west?(north?'gothic':'letters'):(north?'wonder':'poetry');
  return {kind:'shelf',site:'castle',room,key,id:'castle-shelf-'+room+'-'+i,label:'Browse '+LIBRARY_SHELF_LABELS[key],
   x:left,y:front,width,depth:s.h*2,height:37,body:{left,top:front-35,right:left+width,bottom:front+3},west};
 });
}
export function libraryShelves(room,design){
 return room===HOGWARTS_TUNNEL_ROOM?tunnelShelves:castleShelves(room,design);
}

const visitor=p=>p&&!p.fate&&!p.ui&&p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&!(p.jumpHeight>3);
const roomFor=(g,p)=>expeditionRoom(g,p);
function canSee(room,a,b,design){
 const walk=room===HOGWARTS_TUNNEL_ROOM?(x,y)=>hogwartsTunnelWalkable(x,y): (x,y)=>!hogwartsCastleBlocked(room,x,y,0,design);
 const steps=Math.ceil(distance(a,b)/3);
 for(let i=1;i<steps;i++){let t=i/steps;if(!walk(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
 return true;
}
function shelfDistance(g,p,s){
 if(!visitor(p)||roomFor(g,p)!==s.room)return Infinity;
 const at=hogwartsLocalPoint(p),design=g.trainTest?.design;
 if(s.site==='tunnel'&&s.frontStart){
  const a=s.frontStart,b=s.frontEnd,dx=b.x-a.x,dy=b.y-a.y,u=clamp(((at.x-a.x)*dx+(at.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  if(Math.hypot(at.x-a.x-u*dx,at.y-a.y-u*dy)>48)return Infinity;
  const front=s.approaches.filter(q=>hogwartsTunnelWalkable(q.x,q.y,5)&&canSee(s.room,at,q,design)).sort((a,b)=>distance(at,a)-distance(at,b))[0];
  return front?distance(at,front):Infinity;
 }
 const xx=clamp(at.x,s.x,s.x+s.width),yy=clamp(at.y,s.y-s.depth,s.y);
 if(Math.hypot(at.x-xx,at.y-yy)>46)return Infinity;
 // Find a reachable tile beside the real footprint rather than accepting clicks
 // through stone or treating the art's vertical projection as a floor position.
 const onFloor=s.site==='tunnel'?(x,y)=>hogwartsTunnelWalkable(x,y,5):
  (x,y)=>!hogwartsCastleBlocked(s.room,x,y,5,design);
 const approach=[
  {x:xx,y:s.y+9},{x:xx,y:s.y-s.depth-9},
  {x:s.x-9,y:yy},{x:s.x+s.width+9,y:yy},
  {x:s.x-10,y:s.y+10},{x:s.x+s.width+10,y:s.y+10}
 ].filter(a=>onFloor(a.x,a.y)&&canSee(s.room,at,a,design)).sort((a,b)=>distance(a,at)-distance(b,at))[0];
 return approach?distance(at,approach):Infinity;
}
function keeperFor(g,site){
 if(site==='tunnel')return libraryTunnelActor(g,tunnelKeeper);
 if(g.trainTest?.design.activeRoom===HOGWARTS_GROUND_FLOOR){
  const live=hogwartsCastActors(g).find(a=>a.residentId==='madam_pince');
  if(live)return {...live,...hogwartsLocalPoint(live)};
 }
 return castleKeeper;
}
function librarianTarget(g,p,room){
 const site=siteFor(room);
 if(!site||!visitor(p)||(site==='castle'&&room!==HOGWARTS_GROUND_FLOOR))return null;
 const at=hogwartsLocalPoint(p);
 if(site==='castle'&&hogwartsCastleRoomAt(room,at.x,at.y)!=='Library')return null;
 if(site==='tunnel'&&!libraryRoomName(room,at))return null;
 const keeper=keeperFor(g,site),gap=distance(at,keeper);
 if(gap>49||!canSee(room,at,keeper,g.trainTest?.design))return null;
 const visual=keeper.librarySeatId?librarySeatedSubject(g,{...keeper,...hogwartsWorldPoint(keeper)})?.actor:null;
 const bodyAt=visual?hogwartsLocalPoint(visual):keeper;
 return {kind:'librarian',room,site,id:keeper.id,key:null,label:'Talk to '+keeper.name,x:keeper.x,y:keeper.y,distance:gap,
  body:{left:bodyAt.x-17,top:bodyAt.y-44,right:bodyAt.x+17,bottom:bodyAt.y+4}};
}
function reachableShelves(g,p,room){
 if(!visitor(p))return [];
 const at=hogwartsLocalPoint(p),site=siteFor(room);
 if(site==='castle'&&!CASTLE_ROOMS.has(hogwartsCastleRoomAt(room,at.x,at.y)))return [];
 if(site==='tunnel'&&!libraryRoomName(room,at))return [];
 return libraryShelves(room,g.trainTest?.design).flatMap(target=>{
  const gap=shelfDistance(g,p,target);return gap<=48?[{...target,distance:gap}]:[];
 });
}
export function nearbyLibraryTarget(g,p){
 const room=roomFor(g,p);
 if(!siteFor(room)||!visitor(p))return null;
 const furnishing=nearbyLibraryFurniture(g,p);
 if(furnishing?.kind==='stand')return furnishing;
 const keeper=librarianTarget(g,p,room);
 // Standing beside a librarian takes priority over the edge of a nearby shelf.
 if(keeper&&keeper.distance<=23)return keeper;
 const choices=reachableShelves(g,p,room);
 if(keeper)choices.push(keeper);
 if(furnishing)choices.push(furnishing);
 const otherReader=nearbyLibraryVisitor(g,p);if(otherReader)choices.push(otherReader);
 return choices.sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function libraryTargetAtWorld(g,p,worldX,worldY){
 const room=roomFor(g,p);
 if(!siteFor(room)||!visitor(p)||!Number.isFinite(worldX)||!Number.isFinite(worldY))return null;
 const at=hogwartsLocalPoint({x:worldX,y:worldY}),keeper=librarianTarget(g,p,room);
 const hit=t=>at.x>=t.body.left&&at.x<=t.body.right&&at.y>=t.body.top&&at.y<=t.body.bottom;
 if(keeper&&hit(keeper))return keeper;
 const otherReader=libraryVisitorAtWorld(g,p,worldX,worldY);if(otherReader)return otherReader;
 const furnishing=libraryFurnitureAtWorld(g,p,worldX,worldY);if(furnishing)return furnishing;
 return reachableShelves(g,p,room).filter(hit).sort((a,b)=>Math.abs(at.y-a.y)-Math.abs(at.y-b.y))[0]||null;
}
export function openLibraryTarget(g,p,target){
 if(!target||!visitor(p)||roomFor(g,p)!==target.room)return false;
 if(target.kind==='visitor')return openLibraryVisitor(g,p,target);
 const room=target.room;
 const found=target.kind==='librarian'?librarianTarget(g,p,room):['chair','stand','featured'].includes(target.kind)?validateLibraryFurniture(g,p,target):reachableShelves(g,p,room).find(s=>s.id===target.id);
 if(!found||found.id!==target.id)return false;
 if(found.kind==='chair'||found.kind==='stand')return interactLibrarySeat(g,p,found);
 const site=found.site,keeper=keeperFor(g,site);
 const notice=prepareLibraryVisit(g,p,site,found.kind==='librarian');
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,librarySite:site,libraryShelf:found.key,
  node:found.kind==='librarian'?'greeting':found.kind==='featured'?'book':'shelf',librarySelected:found.bookId,libraryShelfOnly:found.kind!=='librarian',npcId:keeper.id,index:0,notice:notice||undefined};
 p.consumeInput=true;g.onSound?.('ui',p);
 return true;
}
export function libraryDialogueIdentity(g,p){
 const site=p?.ui?.librarySite;
 if(!identities[site])return null;
 const keeper=keeperFor(g,site);
 return {site,name:keeper.name,npc:{...keeper,...hogwartsWorldPoint(keeper)},...identities[site]};
}
export function tickTunnelLibrary(g,dt){
 if(g.trainTest?.design.activeRoom===HOGWARTS_TUNNEL_ROOM)tickLibraryLibrarian(g,'tunnel',libraryTunnelActor(g,tunnelKeeper),dt);
}
export function libraryWorldActors(g){
 if(g.trainTest?.design.activeRoom!==HOGWARTS_TUNNEL_ROOM)return libraryVisitorActors(g);
 const resident=libraryTunnelActor(g,tunnelKeeper),actor={...resident,...hogwartsWorldPoint(resident)};
 const visitor=g.players?.find(p=>roomFor(g,p)===HOGWARTS_TUNNEL_ROOM&&p.ui?.librarySite==='tunnel'&&distance(p,actor)<100);
 const target=visitor||g.players?.find(p=>roomFor(g,p)===HOGWARTS_TUNNEL_ROOM&&!p.room&&distance(p,actor)<78);
 if(target&&!actor.moving&&!actor.librarySeatId){const d=distance(target,actor);if(d>1){actor.faceX=(target.x-actor.x)/d;actor.faceY=(target.y-actor.y)/d;}}
 return [actor,...libraryVisitorActors(g)];
}
export function libraryRoomName(room,local){
 if(room!==HOGWARTS_TUNNEL_ROOM||!local)return null;
 const x=(local.x/1.5)+144,y=local.y/1.5;
 return ((x-1546)/131)**2+((y-193)/122)**2<1?'Hollow Archive':null;
}
function plaque(ctx,s){
 const {text,color}=plaques[s.key],small=s.site==='tunnel'&&s.width<46;
 const label=text;
 const font=small?'bold 6px monospace':'bold 8px monospace';
 const x=s.site==='castle'?(s.west?s.x+s.width-23:s.x+23):s.x+s.width/2,y=s.y-7;
 ctx.font=font;const width=Math.ceil(ctx.measureText(label).width)+6;
 ctx.fillStyle='#281d1a';ctx.fillRect(Math.round(x-width/2)-1,Math.round(y)-1,width+2,11);
 ctx.fillStyle='#ab8b5f';ctx.fillRect(Math.round(x-width/2),Math.round(y),width,9);
 ctx.fillStyle=color;ctx.fillRect(Math.round(x-width/2)+1,Math.round(y)+1,width-2,7);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff1cb';ctx.fillText(label,Math.round(x),Math.round(y)+5);
}
export function libraryShelfSubjects(room,bounds,design){
 return libraryShelves(room,design).filter(s=>!bounds||
  s.body.right>=bounds.left&&s.body.left<=bounds.right&&s.body.bottom>=bounds.top&&s.body.top<=bounds.bottom)
  .map(s=>({depth:(s.site==='tunnel'&&s.frontStart?Math.max(s.frontStart.y,s.frontEnd.y):s.y)+.1,paint(c){c.save();plaque(c,s);c.restore();}}));
}
