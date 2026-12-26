import {arcadeProfileKey} from './felix-arcade-persistence.mjs';
// Reentry grace is deliberately session-local: a reload, another profile or
// an old saved game must show New Game/Continue instead of a stale pause screen.
export const FROG_REENTRY_GRACE_MS=2500;
const exits=new Map();
const now=()=>globalThis.performance?.now?.()??Date.now();
export const frogCheckpointAvailable=s=>s?.game==='frog-crossing'&&['playing','paused'].includes(s.mode);
export function markFrogExit(player,mode,at=now()){
 const key=arcadeProfileKey(player);if(!key)return;
 for(const [k,t] of exits)if(at-t>FROG_REENTRY_GRACE_MS)exits.delete(k);
 if(['playing','paused'].includes(mode))exits.set(key,at);else exits.delete(key);
}
export function consumeFrogReentry(player,save,at=now()){
 const key=arcadeProfileKey(player);if(!key)return false;
 const time=exits.get(key);exits.delete(key);
 return frogCheckpointAvailable(save)&&Number.isFinite(time)&&at>=time&&at-time<=FROG_REENTRY_GRACE_MS;
}
