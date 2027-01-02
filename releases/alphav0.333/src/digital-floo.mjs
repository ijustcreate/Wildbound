import {knowsFloo} from './floo-knowledge.mjs';
import {REAL_WORLD_PIXEL} from './wildbound-desktop-items.mjs';
import {FELIX_ARCADE_ROOM} from './felix-arcade-layout.mjs';

// The pixels are an access key, not a fare. The ordinary Floo Powder rules
// still apply; even a saved journal entry cannot replace the physical key.
// Only the explicit per-character mouse teaching action grants debug access.
export const DIGITAL_FLOO_EFFECT='digital-floo';
export const hasRealWorldPixels=p=>!!p?.inventory?.some(item=>item?.type===REAL_WORLD_PIXEL&&item.qty>0);
export const digitalFlooTrip=(from,to)=>from?.id===FELIX_ARCADE_ROOM||to?.id===FELIX_ARCADE_ROOM;
export const canTuneDigitalFloo=p=>hasRealWorldPixels(p)||(p?.field?.debugFlooAll===true&&knowsFloo(p,FELIX_ARCADE_ROOM));
export const flooDigitalAccessBlocked=(p,dest)=>dest?.id===FELIX_ARCADE_ROOM&&!canTuneDigitalFloo(p);
export const digitalFlooAccessHint='Carry Real-world pixels to tune in to the arcade.';

export function flooFireTint(g,id){
 const t=g?.trainTest;
 if(!t)return false;
 if(id==='brinebell-sedge-salve'&&t.activeTwilightReality)id='brinebell-sedge-salve-twilight';
 const trip=t.flooTransfer;
 if(trip?.from.id===id)return digitalFlooTrip(trip.from,trip.to)?'blue':true;
 if(t.flooGlow?.id===id&&t.flooGlow.until>t.time)return t.flooGlow.digital?'blue':true;
 return false;
}

// Arriving travelers own the scan, never an entire room or a camera pane.
// Transient WeakMap state deliberately stays out of saves. The simulation
// clock pauses during terrain preparation, so slow loads don't skip the scan.
const arrivals=new WeakMap();
export const DIGITAL_SCAN_TIME=.54;
export function beginDigitalFlooScan(runtime,travelers){
 if(!runtime)return;
 const pool=arrivals.get(runtime)||new Map();
 for(const [id,start] of pool)if(runtime.time-start>=DIGITAL_SCAN_TIME)pool.delete(id);
 for(const p of travelers)pool.set(p.id,runtime.time);
 arrivals.set(runtime,pool);
}
export function digitalFlooScanProgress(g,p){
 const runtime=g?.trainTest;
 if(!runtime)return 1;
 const pool=arrivals.get(runtime),start=pool?.get(p.id);
 if(start==null)return 1;
 const u=(runtime.time-start)/DIGITAL_SCAN_TIME;
 if(u>=1){pool.delete(p.id);return 1;}
 return Math.max(0,u);
}
