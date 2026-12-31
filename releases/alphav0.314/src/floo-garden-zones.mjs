import {MOONBLOSSOM_ROOM,MOONBLOSSOM_NAME,MOONBLOSSOM_BOUNDS,MOONBLOSSOM_HEARTH,MOONBLOSSOM_SPAWNS,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
import {VERDANT_ROOM,VERDANT_NAME,VERDANT_BOUNDS,VERDANT_HEARTH,VERDANT_SPAWNS,verdantBlocked} from './verdant-glasshouse-layout.mjs';
const MOONBLOSSOM_ZONE={room:MOONBLOSSOM_ROOM,name:MOONBLOSSOM_NAME,bounds:MOONBLOSSOM_BOUNDS,hearth:MOONBLOSSOM_HEARTH,blocked:moonblossomBlocked,spawns:MOONBLOSSOM_SPAWNS};
const VERDANT_ZONE={room:VERDANT_ROOM,name:VERDANT_NAME,bounds:VERDANT_BOUNDS,hearth:VERDANT_HEARTH,blocked:verdantBlocked,spawns:VERDANT_SPAWNS};
// Access lazily: renderer and combat modules may import this module through
// the ordinary world graph during initialization.
export const FLOO_ZONES=()=>[MOONBLOSSOM_ZONE,VERDANT_ZONE];
export const flooZone=room=>room==='moonblossom-sanctum'?MOONBLOSSOM_ZONE:room==='verdant-glasshouse'?VERDANT_ZONE:null;
const who=p=>p.profileId?'hero:'+p.profileId:'player:'+p.id;
export const gardenReturn=(t,p)=>t.gardenFlooReturns?.[who(p)];
export function rememberGardenReturn(t,p,from,twilight){
 if(flooZone(from.room)&&gardenReturn(t,p))return;
 (t.gardenFlooReturns??={})[who(p)]={id:from.id,twilight:!!twilight};
}
export function forgetGardenReturn(t,p){if(t.gardenFlooReturns)delete t.gardenFlooReturns[who(p)];}
