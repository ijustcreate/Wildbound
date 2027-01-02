import {give,itemKind,clearSlot} from './items.mjs';
import {awakenCemeteryPumpkin} from './squashling-awakening.mjs';
export const hasCarvingKnife=p=>['hand1','hand2'].some(slot=>itemKind(p.equipment?.[slot])==='dagger');
export function carvePumpkin(g,p,index){
  const fail=notice=>{if(p.ui)p.ui.notice=notice;return false;};
  if(!p.ui||p.ui.panel!=='pack'||p.ui.shop||p.ui.carry||p.hp<=0)return false;
  if(p.inventory[index]?.type!=='pumpkin')return fail('Select a pumpkin in your backpack.');
  if(!hasCarvingKnife(p))return fail('Equip a knife in either hand to carve a pumpkin.');
  const list=structuredClone(p.inventory),item=list[index];
  if(item.qty>1)item.qty--;else clearSlot(list,index);
  if(!give(list,'jack_o_lantern',1))return fail('Make space for the carved jack-o’-lantern first.');
  p.inventory.splice(0,p.inventory.length,...list);
  p.ui.notice='Pumpkin carved! Equip your jack-o’-lantern or drop it on the ground.';
  g.uiRevision=(g.uiRevision||0)+1;g.onSound?.('harvest',p);g.persist?.();return true;
}
export const PUMPKIN_PICK_RANGE=34;
export function nearbyCemeteryPumpkins(g,p){
 const t=g?.trainTest;
 if(t?.design?.wildLands&&!t.design.activeRoom){
  const result=[],seen=new Set();
  const add=o=>{if(o?.kind==='pumpkin_crop'&&!seen.has(o.id)){seen.add(o.id);result.push(o)}};
  for(const crop of t.visibleForest||[])add(crop);
  if(p)for(let by=Math.floor((p.y-80)/256);by<=Math.floor((p.y+80)/256);by++)for(let bx=Math.floor((p.x-80)/256);bx<=Math.floor((p.x+80)/256);bx++)for(const crop of t.nativeCollision?.get(bx+':'+by)||[])add(crop);
  for(const crop of g.scenery||[])add(crop);
  return result;
 }
 return g?.scenery||[];
}
export function nearestPickablePumpkin(g,p){
 if(!p||p.room||p.ui||p.hp<=0)return null;
 const wild=g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom,foot=wild?0:14;
 let best=null,distance=PUMPKIN_PICK_RANGE;
 for(const s of nearbyCemeteryPumpkins(g,p)){if(s.kind!=='pumpkin_crop'||s.picked||s.depleted||wild&&g.trainTest.pickedPumpkins?.[s.id])continue;const d=Math.hypot(p.x-s.x,p.y+foot-(s.rootY??s.y));if(d<distance){distance=d;best=s;}}
 return best;
}
export function pickPumpkin(g,p){
  const wild=g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom;
  if((!wild&&g.generatedEnvironment!=='graveyard')||g.phase!=='play'||p.room||p.ui||p.hp<=0)return false;
  const crop=nearestPickablePumpkin(g,p);
  if(!crop)return false;
  crop.pickWiggleAt=wild?g.trainTest.time:g.time;
  // A hidden monster is an interaction outcome, not an item being added to
  // the backpack. Resolve it once before trying to award an ordinary fruit.
  const checked=crop.awakeningChecked||wild&&Object.hasOwn(g.trainTest.pickedPumpkins||{},crop.id);
  if(!checked&&awakenCemeteryPumpkin(g,crop,p)){
    if(wild)(g.trainTest.pickedPumpkins??={})[crop.id]=true;
    g.uiRevision=(g.uiRevision||0)+1;g.message?.('The pumpkin splits. A tangled squashling claws its way out!');g.persist?.();return true;
  }
  // False is a checked, ordinary crop, never treated as harvested. Keep that
  // result across streaming/reload so a full-pack player cannot spam rerolls.
  const newlyChecked=!checked&&crop.awakeningChecked;
  if(wild&&newlyChecked)(g.trainTest.pickedPumpkins??={})[crop.id]=false;
  const inventory=structuredClone(p.inventory||[]);
  if(!give(inventory,'pumpkin',1)){g.message?.('Backpack full. The pumpkin stays in its patch.');if(newlyChecked)g.persist?.();return true;}
  if(wild)(g.trainTest.pickedPumpkins??={})[crop.id]=true;
  p.inventory.splice(0,p.inventory.length,...inventory);
  crop.picked=true;g.uiRevision=(g.uiRevision||0)+1;g.message?.('Pumpkin picked. Equip a knife to carve it from your backpack.');g.onSound?.('harvest',p);g.persist?.();return true;
}
