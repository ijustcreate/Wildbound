// Original Wildbound fish. Legacy IDs and their existing base prices remain
// unchanged; species, not an entirely new item metadata schema, own resale.
const entries=[
 ['silverfin','Silverfin','fresh','common',14,35,.19,6,'#a7c4bf'],
 ['amber_perch','Amber perch','fresh','common',20,43,.25,8,'#d6a14d'],
 ['blue_darter','Blue darter','fresh','uncommon',9,22,.27,10,'#66b7d0'],
 ['reed_pike','Reed pike','fresh','rare',34,88,.63,24,'#779759'],
 ['moss_carp','Moss carp','fresh','common',21,56,.29,9,'#707d48'],
 ['copper_bream','Copper bream','fresh','common',17,39,.23,8,'#bc8250'],
 ['brook_trout','Brook trout','fresh','uncommon',19,46,.40,14,'#a6ac79'],
 ['moon_tench','Moon tench','fresh','uncommon',25,52,.42,16,'#b9c5be'],
 ['lantern_catfish','Lantern catfish','fresh','rare',44,96,.70,30,'#c4a36d'],
 ['stone_loach','Stone loach','fresh','uncommon',8,19,.32,12,'#908b74'],
 ['sand_flounder','Sand flounder','coast','common',13,36,.21,9,'#bba276'],
 ['tide_mullet','Tide mullet','coast','common',20,49,.30,10,'#97a9a3'],
 ['kelp_wrasse','Kelp wrasse','coast','common',12,33,.33,11,'#6d9e7a'],
 ['coral_goby','Coral goby','coast','uncommon',6,17,.29,13,'#e0a285'],
 ['rose_snapper','Rose snapper','coast','uncommon',22,58,.46,17,'#d47a80'],
 ['glass_anchovy','Glass anchovy','coast','common',8,20,.20,7,'#bdd4cc'],
 ['pearl_herring','Pearl herring','coast','uncommon',18,41,.35,14,'#c1c6d5'],
 ['striped_bass','Striped bass','coast','rare',34,78,.61,27,'#718b81'],
 ['reef_triggerfish','Reef triggerfish','coast','rare',23,51,.58,25,'#6bb3b6'],
 ['sun_mackerel','Sun mackerel','coast','uncommon',29,66,.49,19,'#c9b36b'],
 ['indigo_tuna','Indigo tuna','ocean','rare',50,125,.70,33,'#5874a7'],
 ['emerald_mahi','Emerald mahi','ocean','uncommon',35,90,.54,23,'#6eb38e'],
 ['sailfish','Sailfish','ocean','rare',62,145,.79,43,'#6387ae'],
 ['lantern_angler','Lantern angler','ocean','legendary',29,82,.82,70,'#d6cf77'],
 ['midnight_eel','Midnight eel','ocean','rare',44,112,.69,35,'#736a9b'],
 ['opal_puffer','Opal puffer','ocean','uncommon',12,31,.48,21,'#d7c1a5'],
 ['ruby_lionfish','Ruby lionfish','ocean','rare',18,49,.63,32,'#cf705c'],
 ['ghost_ray','Ghost ray','ocean','legendary',55,148,.88,78,'#c2d7df'],
 ['star_salmon','Star salmon','ocean','uncommon',34,82,.52,24,'#da8d9a'],
 ['crown_marlin','Crown marlin','ocean','legendary',90,190,.96,95,'#d8b66a'],
];
export const FISH_HABITAT_LABEL={fresh:'Rivers & lakes',coast:'Coastal shallows',ocean:'Open sea & whale'};
export const FISH_SPECIES=Object.freeze(Object.fromEntries(entries.map(([id,name,habitat,rarity,minSize,maxSize,difficulty,sellPrice,color])=>[id,Object.freeze({id,name,habitat,rarity,minSize,maxSize,difficulty,sellPrice,color})])));
export const FISH_IDS=Object.freeze(Object.keys(FISH_SPECIES));
const pools=Object.fromEntries(['fresh','coast','ocean'].map(h=>[h,entries.filter(e=>e[2]===h).map(e=>FISH_SPECIES[e[0]])]));
const weight={common:32,uncommon:15,rare:5,legendary:.85};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=random=>clamp(Number(random())||0,0,.999999999);
export function selectFishingSpecies(habitat,random=Math.random,school=false){
 const roll=rng(random);if(roll<.04)return 'castaway_boot';
 const pool=pools[habitat]||pools.fresh;
 const weights=pool.map(s=>weight[s.rarity]*(school?({common:1,uncommon:1.3,rare:1.9,legendary:2.5}[s.rarity]):1));
 let target=(roll-.04)/.96*weights.reduce((sum,n)=>sum+n,0);
 for(let i=0;i<pool.length;i++){target-=weights[i];if(target<0)return pool[i].id;}
 return pool.at(-1).id;
}
export function fishingCatchDetails(id,random=Math.random){
 const s=FISH_SPECIES[id];if(!s)return {id,cm:null,rarity:'rare',difficulty:.32};
 const size=rng(random),cm=Math.round(s.minSize+(s.maxSize-s.minSize)*size);
 // Big specimens of the same species pull harder and narrow the green zone.
 return {id,cm,rarity:s.rarity,difficulty:clamp(s.difficulty*.80+size*.20,.08,.99)};
}
export const FISH_ITEMS=Object.fromEntries(Object.values(FISH_SPECIES).map(s=>[s.id,{
 name:s.name,stack:10,color:s.color,sellPrice:s.sellPrice,rarity:s.rarity,...(!['silverfin','amber_perch','blue_darter'].includes(s.id)?{supplyOnly:true}:{}),
 description:`A Wildbound fish from ${FISH_HABITAT_LABEL[s.habitat].toLowerCase()}. Typical size: ${s.minSize}–${s.maxSize} cm.`
}]));
// Only the existing mobile merchant (Marlow Moss) pays a fishing premium;
// SCRAP-9 and other real existing buyers retain their baseline prices/buybacks.
export function fishingVendorValue(type,vendor){
 const s=FISH_SPECIES[type];if(!s)return null;
 return vendor==='marlow'?Math.round(s.sellPrice*(s.habitat==='ocean'?1.4:s.habitat==='coast'?1.3:1.2)):s.sellPrice;
}
