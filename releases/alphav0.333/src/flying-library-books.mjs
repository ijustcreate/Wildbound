// Neutral magical library volumes; one actual book item per authored resident.
// Ambient population independent of the hostile enchanted_book encounter.
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {SPELLBOOK_BINDINGS} from './book-bindings.mjs';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {libraryFurnitureBlocked} from './hogwarts-library-life.mjs';
import {expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {meleeCanHit} from './melee-geometry.mjs';
import {clearShot} from './navigation.mjs';
import {collectOwnedLibraryBook,libraryState} from './library-loans.mjs';
import {ITEMS,give} from './items.mjs';
const F1='hogwarts-floor-1',B1='hogwarts-b1',B2='hogwarts-b2';
const names={[F1]:'Library',[B1]:'Library Stacks',[B2]:'Lower Library Stacks'};
const raw=[
 [F1,'standard_book_of_spells',650,190],[F1,'alley_battle_charms',700,185],[F1,'alley_efficient_casting',745,175],[F1,'alley_healing_charms',795,185],[F1,'alley_mana_runes',850,190],
 [F1,'library-book-peter-pan',675,260],[F1,'library-book-secret-garden',830,260],
 [B1,'library-book-dracula',650,225],[B1,'library-book-frankenstein',700,275],[B1,'library-book-dorian-gray',805,230],[B1,'library-book-time-machine',850,285],
 [B2,'library-book-common-sense',650,200],[B2,'library-book-romeo-juliet',700,265],[B2,'library-book-divine-comedy',805,280],[B2,'library-book-inferno-dore',850,330]
];
export const FLYING_LIBRARY_BOOKS=Object.freeze(raw.map(([room,itemType,x,y],i)=>Object.freeze({key:'library-flight:'+itemType,room,itemType,x:x*2,y:y*2,index:i})));
const known=new Map(FLYING_LIBRARY_BOOKS.map(s=>[s.key,s])),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clock=g=>g.trainTest.time;
export function libraryBookSkin(type){return portableLibraryBook(type)||SPELLBOOK_BINDINGS[type]||null;}
function active(g,room){return !!(g.trainTest?.design?.activeRoom===room&&names[room]&&!g.trainTest.activeTwilightReality);}
function allowed(g,room,p,r=7){return Number.isFinite(p.x+p.y)&&hogwartsCastleRoomAt(room,p.x,p.y)===names[room]&&!hogwartsCastleBlocked(room,p.x,p.y,r,g.trainTest.design)&&!libraryFurnitureBlocked(room,p.x,p.y,r);}
function home(g,s,records){
 const used=Object.values(records).filter(v=>v.room===s.room&&v.key!==s.key&&v.home);
 for(let r=0;r<=80;r+=10){const n=r?12:1;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,p={x:Math.round(s.x+Math.cos(a)*r),y:Math.round(s.y+Math.sin(a)*r)};
  if(allowed(g,s.room,p)&&used.every(v=>dist(v.home,p)>35))return p;
 }}return null;
}
export function flyingLibraryState(g){return g.trainTest.libraryFlyingBooks??={version:1,books:{}};}
function populate(g,room){
 if(!active(g,room))return [];
 const records=flyingLibraryState(g).books;
 for(const s of FLYING_LIBRARY_BOOKS)if(s.room===room&&!records[s.key]){
  const h=home(g,s,records);if(h)records[s.key]={key:s.key,room,itemType:s.itemType,home:h,x:h.x,y:h.y,faceX:0,faceY:1,index:s.index,cycle:0,wait:.4+(s.index%4)*.4};
 }
 return FLYING_LIBRARY_BOOKS.filter(s=>s.room===room).map(s=>records[s.key]).filter(x=>x&&!x.collected);
}
export function tickFlyingLibraryBooks(g,dt){
 const room=g.trainTest?.design?.activeRoom;if(!active(g,room))return;
 for(const b of populate(g,room)){
  if(b.downUntil>clock(g)){b.moving=false;continue;}
  if(b.downUntil){delete b.downUntil;delete b.downAt;b.wait=.35;b.goal=null;}
  b.wait=Math.max(0,(b.wait||0)-dt);
  if(!b.goal&&!b.wait){
   b.cycle=(b.cycle||0)+1;const phase=(b.index*2.399+b.cycle*2.399963)%6.283,rad=22+(b.cycle%3)*6;
   for(let i=0;i<6;i++){const a=phase+i*Math.PI/3,p={x:b.home.x+Math.cos(a)*rad,y:b.home.y+Math.sin(a)*rad};if(!allowed(g,room,p)||!allowed(g,room,{x:(b.x+p.x)/2,y:(b.y+p.y)/2}))continue;b.goal=p;break;}
   if(!b.goal)b.wait=1.4;
  }
  b.moving=false;if(!b.goal)continue;
  const len=dist(b,b.goal);if(len<2){delete b.goal;b.wait=.8+(b.cycle%5)*.3;continue;}
  const step=Math.min(len,dt*(19+b.index%5*2)),dx=(b.goal.x-b.x)/len,dy=(b.goal.y-b.y)/len,p={x:b.x+dx*step,y:b.y+dy*step};
  if(!allowed(g,room,p)){delete b.goal;b.wait=1.3;continue;}
  b.x=p.x;b.y=p.y;b.faceX=dx;b.faceY=dy;b.moving=true;
 }
}
export function flyingLibraryActors(g){
 const room=g.trainTest?.design?.activeRoom;if(!active(g,room))return [];
 return populate(g,room).map(b=>{const down=b.downUntil>clock(g),p=hogwartsWorldPoint(b);
  return {id:b.key,kind:'enchanted_book',sprite:'enchanted_book',name:ITEMS[b.itemType]?.name||b.itemType,...p,faceX:b.faceX,faceY:b.faceY,hp:1,maxHp:1,faction:'neutral',libraryFlyingBook:true,bookSkin:b.itemType,libraryBookDown:down,bookFlightLift:room===F1&&b.index<5?5:0,room:null,size:32,moving:!down&&b.moving,animationAction:down?'idle':'walk',state:'idle',hitRadius:10};});
}
export function hitFlyingLibraryBooksMelee(g,p,profile,canSee=point=>clearShot(g,p,point,.5)){
 const room=expeditionRoom(g,p);if(!active(g,room)||expeditionReality(g,p)||p.room)return false;
 let hit=false;const records=flyingLibraryState(g).books;
 for(const a of flyingLibraryActors(g)){
  const b=records[a.id];if(a.libraryBookDown||!meleeCanHit(p,a,profile,canSee))continue;
  b.downAt=clock(g);b.downUntil=clock(g)+20;b.moving=false;b.goal=null;
  g.effects?.push({x:a.x,y:a.y-8,text:'Flutter!',color:'#f3daa0',life:.6});g.onSound?.('hogwartsPage',a);hit=true;
 }
 if(hit)g.persist?.();return hit;
}
function reachable(g,p,key){
 if(!active(g,expeditionRoom(g,p))||expeditionReality(g,p))return null;
 const b=flyingLibraryState(g).books[key],s=known.get(key);
 if(!b||!s||b.collected||b.room!==expeditionRoom(g,p)||b.downUntil<=clock(g)||dist(p,hogwartsWorldPoint(b))>42||!clearShot(g,p,hogwartsWorldPoint(b),.5))return null;
 return b;
}
export function nearbyFlyingLibraryBook(g,p){
 if(p.ui||p.room||p.hp<=0)return null;const actors=flyingLibraryActors(g).filter(a=>a.libraryBookDown&&dist(a,p)<=35&&reachable(g,p,a.id)).sort((a,b)=>dist(a,p)-dist(b,p));
 const a=actors[0];return a?{key:a.id,label:'Inspect '+a.name,distance:dist(a,p)}:null;
}
export function openFlyingLibraryBook(g,p,target){
 if(!target||!reachable(g,p,target.key))return false;
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,librarySite:'castle',libraryFlyingBook:target.key,node:'book',index:0};p.consumeInput=true;return true;
}
export function flyingLibraryDialogueView(g,p){
 const u=p.ui,b=reachable(g,p,u.libraryFlyingBook),s=known.get(u.libraryFlyingBook),title=s?ITEMS[s.itemType]?.name||s.itemType:'Enchanted book';
 if(!b)return {npc:null,title,text:'The pages are fluttering again, or another explorer has picked it up.',choices:[{label:'Close',action:'close'}]};
 const meta=portableLibraryBook(s.itemType),loan=meta?libraryState(p):null;
 const detail=meta?(loan.loans.includes(meta.id)||loan.ownedBooks.includes(meta.id)?'You already have this title':'Keep this copy · read directly from your backpack'):'Take the volume into your backpack';
 return {npc:null,title,text:(meta?meta.author+' · '+meta.description:ITEMS[s.itemType]?.description||'A magical volume.')+' · '+Math.ceil(b.downUntil-clock(g))+' seconds before it takes flight.',notice:u.notice,choices:[{label:'Collect '+title,action:'library-flight:collect',detail,itemType:s.itemType},{label:'Leave it',action:'close'}]};
}
export function flyingLibraryDialogueAction(g,p,action){
 const u=p.ui;if(u.ownerDevice!==p.device)return false;const view=flyingLibraryDialogueView(g,p);
 if(['next','down','prev','up'].includes(action)){u.index=((u.index||0)+(['next','down'].includes(action)?1:-1)+view.choices.length)%view.choices.length;return true;}
 if(action==='use')action=view.choices[u.index||0]?.action;if(typeof action==='string'&&action.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;return true;}if(action!=='library-flight:collect')return true;
 const b=reachable(g,p,u.libraryFlyingBook),s=known.get(u.libraryFlyingBook);if(!b){u.notice='The book is no longer within reach.';return true;}
 const meta=portableLibraryBook(s.itemType);let ok=false;
 if(meta){
  // Collected enchanted volumes are owned, not checked out. The
  // ordinary library card/loan cap applies only to librarian borrowing.
  const result=collectOwnedLibraryBook(p,meta.id);ok=result.ok;u.notice=result.notice;
 }else if(p.inventory.some(i=>i?.type===s.itemType&&i.qty>0)){u.notice='You already have this volume.';}
 else{ok=!!give(p.inventory,s.itemType);u.notice=ok?'Collected.':'Make a space in your backpack first.';}
 if(ok){b.collected=true;delete b.goal;p.ui=null;g.persist?.();g.onSound?.('loot',p);}return true;
}
