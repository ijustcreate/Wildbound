// Resolve saved world containers by location, never by a copied UI loot array.
export function worldChestFor(game, descriptor) {
  if (!descriptor) return null;
  const {kind,index}=descriptor;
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
