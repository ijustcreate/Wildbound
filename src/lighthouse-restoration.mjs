// Shared expedition fixture, paid once by the interacting explorer. Keep this
// module independent from item/catalog/terrain so world imports stay acyclic.
export const BEACON_COST=Object.freeze([{type:'legendary_essence',qty:1,label:'Legendary Essence'}]);
export const GENERATOR_COST=Object.freeze([{type:'web_silk',qty:3,label:'Web Silk'},{type:'golem_core',qty:1,label:'Golem Core'}]);
const costLabel=cost=>cost.map(({qty,label})=>qty+' '+label).join(' + ');
function spend(p,cost){
 const bag=p.inventory;if(!Array.isArray(bag)||cost.some(({type,qty})=>bag.reduce((n,i)=>n+(i?.type===type?Number(i.qty)||0:0),0)<qty))return false;
 // Preflight every stack first. One synchronous transaction, no partial payment.
 for(const {type,qty} of cost){let remain=qty;for(let i=bag.length-1;i>=0&&remain;i--){const item=bag[i];if(item?.type!==type)continue;const n=Math.min(item.qty,remain);item.qty-=n;remain-=n;if(!item.qty)bag[i]=null;}}
 while(bag.length&&!bag.at(-1))bag.pop();return true;
}
export const lighthouseProgress=g=>g.trainTest?.twilightLighthouse||{};
export function lighthouseGeneratorPrompt(progress){
 if(progress.powered)return 'Inspect the generator';
 if(!progress.lit)return 'Inspect generator · light beacon first';
 return 'Repair generator ('+costLabel(GENERATOR_COST)+')';
}
export function lighthouseBeaconPrompt(progress){
 return progress.lit?'Inspect the beacon':'Activate beacon ('+costLabel(BEACON_COST)+')';
}
export function lighthouseBeamTime(progress,time){
 if(progress?.lit!==true||progress?.powered!==true)return 0;
 return Math.max(0,(time||0)-(Number.isFinite(progress.rotationStartedAt)?progress.rotationStartedAt:0));
}
export function restoreLighthousePart(g,p,part){
 const progress=g.trainTest.twilightLighthouse??={powered:false,lit:false};
 const now=g.time||0;
 if(part==='beacon'){
  if(progress.lit)return {changed:false,message:progress.powered?'The beacon sweeps the twilight water.':'The golden beam shines steadily. Repair the drive generator downstairs to make it sweep.'};
  if(!spend(p,BEACON_COST))return {changed:false,message:'The beacon requires 1 Legendary Essence to light its core.'};
  progress.lit=true;progress.firstLitAt=now;
  if(progress.powered)progress.rotationStartedAt=now; // grandfather an earlier completed repair
  return {changed:true,message:progress.powered?'The essence awakens the beacon. Its beam begins to sweep.':'The essence awakens the beacon! Its steady beam lights the twilight water. The generator can be repaired downstairs.'};
 }
 if(progress.powered)return {changed:false,message:'The repaired generator runs steadily through the tower pipes.'};
 if(!progress.lit)return {changed:false,message:'The drive is damaged. Light the beacon upstairs with 1 Legendary Essence first.'};
 if(!spend(p,GENERATOR_COST))return {changed:false,message:'Repair requires 3 Web Silk for the drive belt and 1 Golem Core for the motor.'};
 progress.powered=true;progress.rotationStartedAt=now;
 return {changed:true,message:'You fit the silk drive belt and warm golem core. The flywheel turns and the beacon sweeps the sea.'};
}
