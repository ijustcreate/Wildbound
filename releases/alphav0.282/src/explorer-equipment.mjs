import {lookFor,material} from './explorer-kit-art.mjs';
import {hasHeadwear,fitHood} from './explorer-headwear.mjs';

const sets=[
 [
  "Explorer"
 ],
 [
  "Iron guard",
  "armor",
  "pants",
  "boots",
  "shoulder_armor"
 ],
 [
  "Sun knight",
  "sun_plate",
  "scale_pants",
  "volcano_boots",
  "sun_shoulders"
 ],
 [
  "Ranger",
  "ranger_jacket",
  "ranger_pants",
  "ranger_trailboots"
 ],
 [
  "Safari",
  "safari_vest",
  "safari_pants",
  "safari_boots",
  "safari_shoulders"
 ],
 [
  "Ember mage",
  "ember_robe",
  "ash_greaves",
  "volcano_boots"
 ],
 [
  "Marlow",
  "marlow_vest",
  "marlow_trousers",
  "marlow_boots"
 ],
 [
  "Warlock",
  "warlock_robe",
  "warlock_trousers",
  "warlock_boots",
  "warlock_mantle"
 ],
 [
  "Bone carver",
  "bone_carver_coat",
  "bone_carver_skirt",
  "bone_carver_boots"
 ],
 [
  "Moonsteel",
  "moonsteel_plate",
  "moonsteel_greaves",
  "moon_steps"
 ],
 [
  "Winter",
  "santa_coat",
  "santa_trousers",
  "santa_boots"
 ],
 [
  "Reedwatch",
  "reedwatch_trooper_plate",
  "reedwatch_trooper_guards",
  "reedwatch_sentry_boots",
  "reedwatch_trooper_pauldrons"
 ],
 [
  "Duelist",
  "reedwatch_duel_coat",
  "reedwatch_duel_sash",
  "reedwatch_duel_boots"
 ],
 [
  "Hunter",
  "hunter_coat",
  "linen_pants",
  "ranger_boots"
 ],
 [
  "Hogwarts",
  "hogwarts_student_robes",
  "hogwarts_trousers",
  "hogwarts_shoes"
 ]
];
const school={red:'ruby',blue:'lake',yellow:'honey',green:'forest'};
const ids=['chest','pants','feet','shoulders'].map((_,i)=>new Map(sets.flatMap((row,n)=>row[i+1]?[[row[i+1],n]]:[])));
export function fittedEquipment(actor,model,items){
 const equipment={...actor.equipment},appearance={...actor.appearance};
 const native=id=>id&&id!=='white_figure_skates'&&!items[id]?.hockeySkates&&!items[id]?.singleBoot&&!model.wearables?.[id]&&!actor.itemArtItems?.[id]&&!items[id]?.wornArt&&!actor.field?.cosmetics?.dye;
 const resolve=(slot,i)=>{
  const id=equipment[slot],item=items[id];
  if(!item||!native(id)||item.blankExplorer||item.humanoidWings||id.startsWith('skeleton_')||item.spectralLegs)return 0;
  const found=ids[i]?.get(id);
  if(found)return found;
  const style=id==='alley_moonstitch_robe'?15:id==='keeper_robes'?16:
   /robe|skirt/.test(id)?(/spirit|ghost|moon|arcanist/.test(id)?15:/green|keeper|talzin|forest/.test(id)?16:17):
   /plate|cuirass|guard|gauntlet|armor|iron|pauldron/.test(id)?1:
   /coat|duel|jacket/.test(id)?12:/tunic|linen|shirt|tracksuit/.test(id)?4:/vest|waistcoat/.test(id)?6:3;
  return material(id,style,item.artColor||item.color,item.trimColor);
 };
 const coat=resolve('chest',0),pants=resolve('pants',1),boots=resolve('feet',2);
 for(const [slot,color,n] of [['chest','shirt',coat],['pants','pants',pants],['feet','shoes',boots]]){
  if(!n)continue;
  appearance[color]=lookFor(n)[color];
  equipment[slot]=null;
 }
 const gloves=resolve('gloves',4),shoulders=resolve('shoulders',3);
 // Preserve finger silhouettes, claws and animated glove overlays.
 if(shoulders&&coat===shoulders)equipment.shoulders=null;
 if(native(equipment.head)&&equipment.head.endsWith('_hood'))fitHood(equipment.head,items[equipment.head]);
 const head=native(equipment.head)&&hasHeadwear(equipment.head)?equipment.head:null;
 if(head)equipment.head=null;
 const stripe=items[equipment.back]?.scarf;
 const scarf=native(equipment.back)&&stripe&&(school[equipment.back.slice(15)]||
   ['Team',stripe[0],stripe[1],'#302333',stripe[0]]);
 if(scarf)equipment.back=null;
 return {actor:{...actor,equipment,appearance,previewHat:head},coat,pants,boots,scarf,gloves,shoulders};
}
