import {adultDragonScale} from './dragon-adult-variants.mjs';
// Surface enemies and their player-controlled presentations must use the same
// authored scale. Keep the original expedition-specific art sizing rules.
import {tarantulaScale} from './tarantula-variants.mjs';
import {crabScale} from './crab-variants.mjs';
import {shoreGoblinRenderScale} from './shore-goblin-scale.mjs';
import {creatureRenderSize,PLAYER_RENDER_SIZE,REINDEER_RENDER_SCALE} from './render-settings.mjs';
import {BELLKEEPER_SIZE} from './zombie-roles.mjs';
import {WILD_SLIME_BOSS_SCALE,MIREHEART_SCALE} from './wild-slime-boss-combat.mjs';
import {reedShark,FIELD_SHARK_SIZE_MULTIPLIER} from './reed-shark-data.mjs';
import {reedSharkScale} from './reed-shark-encounters.mjs';

export function expeditionCreatureRenderSize(actor){
 if(actor.kind==='tiki_crab_witch_doctor'||actor.kind==='drowned_reef')return creatureRenderSize(actor.kind);
 if(actor.zombieVariant==='gravebell')return BELLKEEPER_SIZE;
 if(actor.denQueen||actor.forestGiant)return 156;
 if(actor.spiderling)return 15;
 if(reedShark(actor.kind))return reedSharkScale(actor);
 if(actor.kind==='carnivorous_flower'&&(actor.plantScale||actor.boardPlantScale))return PLAYER_RENDER_SIZE*(actor.plantScale||actor.boardPlantScale);
 const base=actor.kind==='fox'&&actor.sprite==='forest_fox'?creatureRenderSize('forest_fox'):['elephant','zebra','forest_fox'].includes(actor.kind)?creatureRenderSize(actor.kind):PLAYER_RENDER_SIZE;
 return base*(actor.kind==='reed_shark_field'?FIELD_SHARK_SIZE_MULTIPLIER:1)*(actor.vixenPresto?1.65:actor.voidFamiliar?.72:actor.wildSlimeRole==='boss'?(actor.group==='mossbell-hollow'?MIREHEART_SCALE:WILD_SLIME_BOSS_SCALE):actor.holidayReindeer?REINDEER_RENDER_SCALE:1)*tarantulaScale(actor)*shoreGoblinRenderScale(actor)*crabScale(actor)*adultDragonScale(actor);
}

export const expeditionPartyRenderSize=(actor,fallback=PLAYER_RENDER_SIZE)=>
 actor?.controlledBy!=null&&actor.kind?expeditionCreatureRenderSize(actor):fallback;
