import {roomLootMatchesRealm,roomScavengerPresentation} from './room-loot-scavengers.mjs';
import {lootScavengerPickupPoint} from './loot-scavengers.mjs';
import {drawLootScavengerRat,drawLootScavengerHoles,drawScavengerLootTwinkle} from './loot-scavenger-art.mjs';
import {lootScavengerSubjects} from './loot-scavengers.mjs';
import {paintActorContact,lootHover} from './ground-contact-art.mjs';
import {playCollectFeedback} from './gameplay-fx.mjs';
import {ITEMS} from './items.mjs';
import {givePickup} from './inventory-containers.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {drawItem} from './item-art.mjs';
import {stolenHeartName} from './stolen-heart.mjs';

export function nearbyRoomLoot(items,p,reach=26,eligible=()=>true) {
  let nearest;
  let distance=reach;
  for(const item of items){
    const point=lootScavengerPickupPoint(item,p,p.roomX,p.roomY);
    const next=Math.hypot(point.x-p.roomX,point.y-p.roomY);
    if(next<distance&&roomLootMatchesRealm(item,p)&&eligible(item)){nearest=item;distance=next;}
  }
  return nearest;
}

export function collectRoomLoot(game,p,items,item) {
  const index=items.indexOf(item);
  if(index<0||p.hp<=0||!roomLootMatchesRealm(item,p))return false;
  if(!givePickup(p,item)){game.inventoryFullNotice?.(p,item.id??item.type);return true;}
  items.splice(index,1);
  p.pickupTime=.42;
  p.pickupItem=item.type;
  playCollectFeedback(game,item,p);
  game.persist?.();
  return true;
}

export function roomLootPrompt(game,p,item) {
  if(!item||p.ui||p.hp<=0)return '';
  if(game.time<(p.inventoryFullNoticeUntil||0)&&p.inventoryFullNoticeKey===(item.id??item.type))return 'Bag full · make space to collect';
  return `${actionInputLabel(game,p,'interact')} · Collect ${stolenHeartName(item)||ITEMS[item.type]?.name||item.type}`;
}

export function drawRoomLootItem(c,item,size=12,time=0,view=null) {
  if(view&&!view.loot.includes(item))return;
  const look=roomScavengerPresentation(view,item);if(look?.hidden)return;
  const x=look?.x??item.x,y=(look?.y??item.y)+(look?.sink||0);
  c.save();if(look)c.globalAlpha*=look.alpha;
  paintActorContact(c,{x,y:y+2,rx:size*.45,ry:size*.16,alpha:.33});
  if(c.drawImage)drawItem(c,item.type,x,y-3-lootHover(item,time)*size/24,size);
  else{c.fillStyle=ITEMS[item.type]?.color||'#eac093';c.fillRect(x-2,y-3,4,4);}
  if(look?.twinkle)drawScavengerLootTwinkle(c,x,y-5,view.time,item.id);
  c.restore();
}
export function drawRoomScavengers(c,view,visible=()=>true){
 if(!view)return;
 drawLootScavengerHoles(c,view,visible);
 for(const r of lootScavengerSubjects(view,visible))drawLootScavengerRat(c,r,view.time);
}
