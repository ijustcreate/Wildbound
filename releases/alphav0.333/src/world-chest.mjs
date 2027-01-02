// Resolve saved world containers by location, never by a copied UI loot array.
export function worldChestFor(game, descriptor) {
  if (!descriptor) return null;
  const {kind,index}=descriptor;
  if(kind==='dry-supply'){
    const q=game.trainTest?.homesteadBoard?.quests?.find(q=>q.card?.id==='wild-6'&&!q.done&&q.group===descriptor.group&&q.drySupplies?.unlocked);
    return q?.drySupplies.crates?.find(c=>c.number===descriptor.number&&c.carrier==null)||null;
  }
  if(kind==='site')return game.trainTest?.wildExploration?.chests?.[index];
  if(kind==='supply')return game.supplyChests?.[index];
  if(kind==='house')return game.house?.furniture?.[index];
  if(kind==='winter')return game.scenery?.[index];
  if(kind==='maze')return (game.trainTest||game.house)?.overlookMaze;
  return null;
}
export function openWorldChest(game,player,descriptor,name) {
  const chest=worldChestFor(game,descriptor);
  if(!chest||player.fate==='ghost')return false;
  game.openInventory(player,'world-chest');
  Object.assign(player.ui,{worldChest:descriptor,chestTitle:name,loot:true,panel:'chest',index:Math.max(0,chest.loot?.findIndex(Boolean)??0)});
  return true;
}

export function mailboxLoot(box){
 return box.loot??=(box.santaLetterDropped?[]:[{type:'santa_letter',qty:1}]);
}
export function supplyLoot(box){
 return box.loot??=(box.opened?[]:[{type:'empty_jar',qty:1},{type:'potion',qty:box.potions||1},
  ...(box.reward?[{type:box.reward,qty:1}]:[])]);
}

export function siteChest(state,site){
 const boxes=state.chests??={};
 // Old saves only recorded whether the original reward had already dropped.
 const box=boxes[site.id]??={x:site.x,y:site.y,name:site.name,loot:state.opened.has(site.id)?[]:[{type:site.item,qty:site.qty||1}]};
 // Physical authoring can move a cache; its saved inventory and ID never reroll.
 box.x=site.x;box.y=site.y;return box;
}
