import {raisedSurfaceBlocked,VICTORY_CHEST} from './terrain-support.mjs';
export {VICTORY_CHEST} from './terrain-support.mjs';
import {wildHomesteadBoardTable} from './wild-homestead-layout.mjs';
import {forgeRoll} from './items.mjs';
import {lootStageForParty,rollProgressionGear} from './loot-progression.mjs';
import {paintVictoryChest} from './victory-chest-art.mjs';
export function victoryRewards(party,random=Math.random){

 // One guaranteed prize, one supporting piece. Use the same party median
 // and level bands as field drops, with a chance to beat the current tier.
 const stage=lootStageForParty(party),roll=random();
 const prize=stage==='legendary'?(roll<.20?'legendary':'unique'):
  stage==='unique'?(roll<.05?'legendary':'unique'):
  stage==='rare'?(roll<.25?'unique':'rare'):'rare';
 const rewards=[];
 for(const minRarity of [prize,['unique','legendary'].includes(stage)?'rare':'common']){
  const type=rollProgressionGear(random,{party,minRarity,exclude:rewards.map(r=>r.type)});
  if(type)rewards.push({type,qty:1,...forgeRoll(type,random,'Victory')});
 }
 return rewards;
}

export function homeChestAt(t){
 const chest=t?.homeChest;
 if(!chest||!chest.victoryRewards.some(Boolean)&&!chest.offers?.length&&!chest.bonus||t.design.activeRoom)return null;
 const board=wildHomesteadBoardTable(t.design);
 return board&&{x:board.x-50,y:board.y+24};
}

export function victoryChestBlocked(g,x,y,radius,elevation,from){return !!g.victoryChest&&elevation<20&&raisedSurfaceBlocked(VICTORY_CHEST,x,y,radius,from,0);}
export function drawVictoryChest(c,g){
 if(!g.victoryChest)return;
 const open=g.players.some(p=>p.ui?.mode==='prizes'||['victory','tv-victory','home-victory'].includes(p.ui?.storage)),s=g.victoryChestArt||={lid:0,last:g.time};
 s.lid+=(Number(open)-s.lid)*Math.min(1,Math.max(0,(g.time-s.last))*10);s.last=g.time;
 const loot=g.offers?.length||g.bonus||(g.victoryRewards||[]).some(Boolean),x=800,y=919,t=g.time||0;
 c.save();c.translate(x,y);
 paintVictoryChest(c,s.lid,loot,t,!g.victoryChestOpened);
 if(g.homePrompt){c.restore();return;}
 c.font='9px sans-serif';c.textAlign='center';c.fillStyle='#ffedba';c.fillText(loot?'Victory spoils · '+(g.controlLabels?.interact||'E / Y'):'Chest emptied',0,28);c.restore();
}
