// A confirmed migration from free-roam to a normal board start must preserve
// the old expedition independently of the shared wilds-fresh checkpoint.
import {saveSession} from './session.mjs';
const INDEX='wildbound-free-roam-archives-v1',PREFIX='wildbound-free-roam-checkpoint-v1:';
function readIndex(storage){
 const raw=storage.getItem(INDEX);if(raw==null)return [];
 const list=JSON.parse(raw);if(!Array.isArray(list)||list.some(r=>typeof r?.id!=='string'||!Number.isFinite(r.savedAt)))throw Error('Saved free roam index could not be read.');
 return list;
}
export function listFreeRoamCheckpoints(storage=globalThis.localStorage){
 return readIndex(storage).sort((a,b)=>b.savedAt-a.savedAt);
}
export function loadFreeRoamCheckpoint(id,storage=globalThis.localStorage){
 const entry=readIndex(storage).find(e=>e.id===id);if(!entry)return null;
 const body=storage.getItem(PREFIX+id);if(!body)return null;
 const record=JSON.parse(body);
 if(record.id!==id||record.session?.version!==1||!record.session.wilds||record.session.wilds.progress?.finalGame)throw Error('Saved free roam checkpoint is invalid.');
 return record.session;
}
export function archiveFreeRoamCheckpoint(game,{storage=globalThis.localStorage,now=Date.now(),newId=()=>crypto.randomUUID()}={}){
 if(!game?.trainTest?.persistent||game.trainTest.finalGame||game.phase!=='play')throw Error('No active free roam expedition to save.');
 const list=readIndex(storage),id=game.freeRoamArchiveId||newId(),key=PREFIX+id,prior=storage.getItem(key);
 game.freeRoamArchiveId=id; // stable retry identity; no gameplay state is changed
 const session=saveSession(game);session.state.freeRoamArchiveId=id;
 if(prior){const older=JSON.parse(prior);
  if(older.id!==id)throw Error('Saved free roam identity mismatch.');
  if(JSON.stringify(older.session)===JSON.stringify(session)&&list.some(r=>r.id===id)){game.freeRoamArchiveId=id;return older;}
  // A previously restored older checkpoint can never overwrite newer progress.
  if((older.session?.wilds?.progress?.time??0)>game.trainTest.time||older.savedAt>now)throw Error('A newer free roam checkpoint exists. Continue that saved game instead.');
 }
 const label=game.players.map(p=>p.name||'Explorer').join(', '),record={id,savedAt:now,label,session},encoded=JSON.stringify(record);
 // Distinct IDs retain earlier archives; same expedition advances its own
 // checkpoint only. Never delete an existing archive or touch ordinary slots.
 storage.setItem(key,encoded);if(storage.getItem(key)!==encoded)throw Error('Free roam checkpoint could not be verified.');
 const next=JSON.stringify([{id,savedAt:now,label},...list.filter(r=>r.id!==id)]);
 storage.setItem(INDEX,next);if(storage.getItem(INDEX)!==next)throw Error('Free roam checkpoint index could not be verified.');
 game.freeRoamArchiveId=id;return record;
}
