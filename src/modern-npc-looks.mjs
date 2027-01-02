import {VILLAGERS} from './villager-data.mjs';
export const ALAN_APPEARANCE=Object.freeze({skin:'#c78956',shirt:'#b88845',pants:'#777344',shoes:'#573820',hair:'long',hairColor:'#593420',face:'classic',facialHair:'fullbeard',build:'broad',eyeColor:'#896a3d'});
export const ADA_LOOK=Object.freeze({skin:'#965f50',hair:'bob',hairColor:'#5c3942',shirt:'#c98f8d',pants:'#82684d',shoes:'#5e4839',face:'classic',eyeColor:'#705840'});
export const ADA_GEAR=Object.freeze({chest:'npc_ada_orchard_apron',feet:'npc_ada_garden_boots'});
export const ARTHUR_LOOK=Object.freeze({hair:'sidepart',hairColor:'#a95232',skin:'#d6a481',shirt:'#58674b',pants:'#75543e',face:'glasses',eyeColor:'#758c76'});
export const ARTHUR_GEAR=Object.freeze({chest:'npc_arthur_waistcoat',cape:'alley_lantern_mantle',feet:'hogwarts_shoes'});
const villageGear={
 fern:{chest:'npc_fern_seed_tunic'},bram:{chest:'npc_bram_painter_shirt'},poppy:{chest:'npc_poppy_news_jacket',head:'neff_beanie_plum'},milo:{chest:'npc_milo_clock_vest'},theo:{chest:'npc_theo_baker_apron'},wren:{chest:'npc_wren_map_jacket'},april:{chest:'npc_april_trail_coat',gloves:'npc_april_bracers',feet:'npc_april_trailboots',hand1:'april_blade'}
};
const hair={quiff:'sidepart',tuft:'spikes',sidebun:'topknot',beanie:'bob',short:'crop',long:'long'};
export const hasModernVillageResident=id=>VILLAGERS.some(v=>v.id===id);
export const modernNpcItems=Object.freeze([
 ['npc_ada_orchard_apron','Ada’s berry orchard apron','armor','chest','#a47572','tunic','ada'],
 ['npc_ada_garden_boots','Ada’s orchard boots','boots','feet','#674b35','tall'],
 ['npc_arthur_waistcoat','Arthur’s pocketed waistcoat','armor','chest','#58674b','vest','arthur'],
 ['npc_fern_seed_tunic','Fern’s seedkeeper tunic','armor','chest','#365745','tunic','fern'],
 ['npc_bram_painter_shirt','Bram’s sign painter shirt','armor','chest','#287da3','tunic','bram'],
 ['npc_poppy_news_jacket','Poppy’s newskeeper jacket','armor','chest','#744733','jacket','poppy'],
 ['npc_milo_clock_vest','Milo’s clock mender vest','armor','chest','#795332','vest','milo'],
 ['npc_theo_baker_apron','Theo’s bakery apron','armor','chest','#a33b42','tunic','theo'],
 ['npc_wren_map_jacket','Wren’s map jacket','armor','chest','#2e424d','jacket','wren'],
 ['npc_april_trail_coat','April’s teal trail coat','armor','chest','#388361','coat','april'],
 ['npc_april_bracers','April’s trail bracers','gloves','gloves','#78583d','wraps'],
 ['npc_april_trailboots','April’s high trail boots','boots','feet','#604435','tall']
]);
const alias={talk:['talk','interact','idle'],wave:['wave','salute','interact','idle'],salute:['salute','wave','interact'],shrug:['shrug','talk','interact'],cheer:['cheer','celebrate','interact'],sword_ready:['sword_ready','block','idle'],swim_idle:['swim_idle','idle'],pickup:['pickup','interact'],sit:['sit','train_sit','idle'],attack:['slash','swipe_one','punch'],guard:['block','idle']};
export function modernResidentVisualActor(a,clips){
 const spec=VILLAGERS.find(v=>v.id===a.villagerId)||VILLAGERS.find(v=>v.id==='april');
 const defaults={skin:spec.skin,shirt:spec.shirt,pants:spec.pants,shoes:'#754936',hair:hair[spec.hair]||'crop',hairColor:spec.hairColor,face:spec.glasses?'glasses':'classic',facialHair:spec.beard?'shortbeard':'none',eyeColor:spec.eyes};
 if(spec.id==='april')Object.assign(defaults,{hair:'long',shirt:'#388361',pants:'#244955',shoes:'#604435',build:'fit'});
 const visual={...a,kind:'player',sprite:'player',appearance:{...defaults,...a.appearance},equipment:{...villageGear[spec.id],...a.equipment},villagerId:spec.id};
 const old=a.animationAction,requested=a.hp<=0?'death':a.hit>0?'hurt':old||(a.swimming?(a.moving?'swim':'idle'):a.sitting?'sit':a.moving?a.walking?'walk':'run':'idle');
 const action=(alias[requested]||[requested,'idle']).find(k=>clips?.[k])||'idle';
 visual.animationAction=action;return visual;
}
export function alanNativeVisualActor(a,clips,equipment){
 const appearance={...ALAN_APPEARANCE,...a.appearance};
 if(!appearance.face||appearance.face==='alan'){appearance.face='classic';appearance.facialHair='fullbeard';}
 // Preserve player-chosen palette or equipment outside the old stock look.
 if(appearance.shirt==='#b79357')appearance.shirt=ALAN_APPEARANCE.shirt;
 if(appearance.pants==='#9c7140')appearance.pants=ALAN_APPEARANCE.pants;
 const req=a.hp<=0?'death':a.hit>0?'hurt':a.jumpHeight>0?(a.jumpVelocity>0?'jump_air':'jump_fall'):a.animationAction==='attack'||a.attack>0?'slash':a.moving?a.walking?'walk':'run':a.animationAction||'idle';
 const action=clips[req]?req:'idle';return {...a,kind:'player',sprite:'player',appearance,equipment:{...equipment,...a.equipment},animationAction:action};
}
