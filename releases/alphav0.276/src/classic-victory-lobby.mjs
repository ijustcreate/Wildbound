// Classic expeditions end at the real playable lobby, not a stripped battle map.
// Rewards travel with the player profile store so a stale won checkpoint cannot
// refill a chest after its original items have already been claimed.
export function isClassicExpedition(game){
 return !game.houseWorldsEnabled&&!game.trainTest&&!game.localWorld;
}
export function isClassicVictory(game){
 return game.phase==='won'&&game.victoryChest===true&&isClassicExpedition(game);
}
export function startClassicVictoryRecord(game){
 if(isClassicExpedition(game))game.classicVictoryId=globalThis.crypto.randomUUID();
}
function legacyVictoryId(game){
 return 'legacy:'+JSON.stringify([game.seed,game.generatedEnvironment,game.round,game.players.map(p=>[p.profileId||p.name,p.rolls||0]),game.debrief||[]]);
}
export function captureClassicVictory(data,game){
 if(isClassicVictory(game)){
  const id=game.classicVictoryId||=legacyVictoryId(game);
  const ledger=data.classicVictoryLobby??={ids:[],rewards:[]};
  if(!ledger.ids.includes(id)){
   ledger.ids.push(id);
   ledger.rewards.push(...structuredClone((game.victoryRewards||[]).filter(Boolean)));
  }
 }else if(game.phase==='lobby'&&Array.isArray(game.lobbyVictoryRewards)){
  const ledger=data.classicVictoryLobby??={ids:[],rewards:[]};
  ledger.rewards=structuredClone(game.lobbyVictoryRewards.filter(Boolean));
 }
}
export function restoreClassicLobbyChest(data,game){
 const rewards=structuredClone(data.classicVictoryLobby?.rewards||[]);
 game.lobbyVictoryRewards=rewards;
 game.lobbyVictoryChest=rewards.some(Boolean);
}
export const LOBBY_VICTORY_CHEST=Object.freeze({id:'victory-chest',name:'Victory chest',x:420,y:401,depth:414,reach:94});
export const LOBBY_VICTORY_FOOTPRINT=Object.freeze({id:'victory-chest',x:390,y:384,w:60,h:26});
export function placeClassicVictoryParty(lobby,players){
 for(const [i,p] of players.entries()){
  const s=lobby.state.members.get(p.id);if(!s?.spawned)continue;
  // Keep the entire party on the open floor and each member within chest reach.
  const angle=Math.PI/2+(i-(players.length-1)/2)*Math.PI/5;
  Object.assign(s,{x:LOBBY_VICTORY_CHEST.x+76*Math.cos(angle),y:LOBBY_VICTORY_CHEST.y+76*Math.sin(angle),faceX:-Math.cos(angle),faceY:-Math.sin(angle),step:0});
 }
}
