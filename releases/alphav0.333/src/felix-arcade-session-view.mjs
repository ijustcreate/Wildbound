import {expeditionPlayers} from './expedition-player-layers.mjs';
const sessions=new Set();
export function localArcadePair(world){const p=expeditionPlayers(world).filter(p=>p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&!p.device?.startsWith('net:'));return p.length===2?p:[];}
export const arcadeManaged=world=>localArcadePair(world).length===2;
export function registerArcadeView(entry){sessions.add(entry);return ()=>sessions.delete(entry);}
export function blockingArcadeDialog(){const defeat=document.getElementById('defeat-dialog');if(defeat?.open)return defeat;return [...document.querySelectorAll('dialog[open]:not([data-arcade-managed])')].at(-1)||null;}
export function prepareArcadeWindow(dialog,world,base,playerId){dialog.id=document.getElementById(base)?base+'-'+playerId:base;dialog.dataset.arcadeWindow='true';if(arcadeManaged(world))dialog.dataset.arcadeManaged='true';}
export function arcadeDeviceDialog(world,device){return [...sessions].find(s=>s.world===world&&s.dialog.open&&s.dialog.dataset.arcadeManaged&&s.ownsDevice(device))?.dialog||null;}
export function arcadeSplitActive(world){const pair=localArcadePair(world);if(!pair.length)return false;const active=[...sessions].filter(s=>s.world===world&&s.dialog.open);return !!active.length&&!active.some(s=>pair.every(p=>s.ownsPlayer(p.id)));}
export function arcadePlayerPane(world,id,viewport){const pair=localArcadePair(world);if(!pair.length)return null;if(!arcadeSplitActive(world))return {x:viewport.left,y:viewport.top,w:viewport.width,h:viewport.height,split:false};const i=pair.findIndex(p=>p.id===id);if(i<0)return null;return {x:viewport.left+i*viewport.width/2,y:viewport.top,w:viewport.width/2,h:viewport.height,split:true};}
