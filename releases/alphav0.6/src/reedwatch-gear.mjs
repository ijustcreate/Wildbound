const gear=(name,base,slot,color,style,art={})=>({
 name,base,slot,color,artColor:color,style,stack:1,rarity:'rare',supplyOnly:true,
 description:'Fitted gear made at the Reedwatch shrine.',...art,
});

export const REEDWATCH_GEAR={
 reedwatch_sentry_coat:gear('Reedwatch sentry coat','armor','chest','#8c3e49','coat',{reedwatchBodice:'wrap',armor:3}),
 reedwatch_archer_hood:gear('Reedbank lookout hood','hat','head','#97424e','hood'),
 reedwatch_archer_coat:gear('Reedbank lookout coat','armor','chest','#633842','coat',{reedwatchBodice:'strap',armor:3}),
 reedwatch_spirit_hood:gear('Spirit lantern hood','hat','head','#643948','hood'),
 reedwatch_spirit_robe:gear('Spirit lantern robe','armor','chest','#5b8c79','robe',{reedwatchBodice:'spiral'}),
 reedwatch_duel_coat:gear('Ventress’s dueling jacket','armor','chest','#51263b','coat',{reedwatchBodice:'guard',armor:4}),
 reedwatch_duel_sash:gear('Ventress’s split sash','pants','pants','#aa3867','cloth',{reedwatchSkirt:'split'}),
 reedwatch_duel_blade:gear('Reedwatch dueling blade','sword','hand1','#f24b7d','dueling_blade',{damage:21,reach:66,energyBlade:true,bladeColor:'#f24b7d'}),
 reedwatch_duel_offhand:gear('Reedwatch companion blade','sword','hand2','#e86094','dueling_blade',{damage:18,reach:58,energyBlade:true,bladeColor:'#e86094'}),
 reedwatch_daka_crown:gear('Old Daka’s bone fan','hat','head','#c5a486','crown',{coversHair:false,tallHeadwear:true}),
 reedwatch_daka_robe:gear('Old Daka’s reliquary robe','armor','chest','#78404d','robe',{reedwatchBodice:'relics'}),
 reedwatch_talzin_hood:gear('Talzin’s thorn hood','hat','head','#97313f','hood'),
 reedwatch_talzin_mantle:gear('Talzin’s thorn mantle','shoulder_armor','shoulders','#a0444a','thorn',{armor:2}),
 reedwatch_talzin_robe:gear('Talzin’s ritual robe','armor','chest','#8a3442','robe',{reedwatchBodice:'spiral',armor:3}),
 reedwatch_merrin_jacket:gear('Merrin’s ward jacket','armor','chest','#554256','coat',{reedwatchBodice:'wrap'}),
 reedwatch_aktropaw_hood:gear('Aktropaw’s forked hood','hat','head','#743047','hood'),
 reedwatch_aktropaw_robe:gear('Aktropaw’s layered robe','armor','chest','#753949','robe',{reedwatchBodice:'relics'}),
 reedwatch_klothow_hood:gear('Klothow’s spire hood','hat','head','#8f3e38','hood',{tallHeadwear:true}),
 reedwatch_klothow_robe:gear('Klothow’s crossing robe','armor','chest','#9d5342','robe',{reedwatchBodice:'strap'}),
 reedwatch_lakesis_hood:gear('Lakesis’s canopy hood','hat','head','#782b41','hood'),
 reedwatch_lakesis_robe:gear('Lakesis’s cinched robe','armor','chest','#683447','robe',{reedwatchBodice:'wrap'}),
 reedwatch_ritual_skirt:gear('Reedwatch ritual skirts','pants','pants','#74303e','cloth',{reedwatchSkirt:'long'}),
 reedwatch_sentry_boots:gear('Reedwatch sentry boots','boots','feet','#462d38','tall',{armor:1}),
 reedwatch_trooper_helmet:gear('Night Trooper helmet','hat','head','#c9ba98','fullhelm',{armor:2}),
 reedwatch_trooper_plate:gear('Night Trooper plate','armor','chest','#b0a17f','plate',{reedwatchBodice:'cracked',armor:4}),
 reedwatch_trooper_guards:gear('Night Trooper greaves','pants','pants','#968669','plated',{armor:2}),
 reedwatch_trooper_pauldrons:gear('Night Trooper pauldrons','shoulder_armor','shoulders','#c1b391','sun',{armor:2}),
};

const boots='reedwatch_sentry_boots',skirt='reedwatch_ritual_skirt';
export const REEDWATCH_OUTFITS={
 talia:{chest:'reedwatch_sentry_coat',feet:boots,hand1:'iron_sword'},
 archer:{head:'reedwatch_archer_hood',chest:'reedwatch_archer_coat',feet:boots,hand1:'bow',back:'starter_quiver'},
 spirit:{head:'reedwatch_spirit_hood',chest:'reedwatch_spirit_robe',pants:'ghost_mist',hand1:'reedwatch_ward_lantern'},
 ventress:{chest:'reedwatch_duel_coat',pants:'reedwatch_duel_sash',feet:boots,hand1:'reedwatch_duel_blade',hand2:'reedwatch_duel_offhand'},
 daka:{head:'reedwatch_daka_crown',chest:'reedwatch_daka_robe',pants:skirt,feet:boots,hand1:'starter_wand'},
 talzin:{head:'reedwatch_talzin_hood',chest:'reedwatch_talzin_robe',shoulders:'reedwatch_talzin_mantle',pants:skirt,feet:boots,hand1:'reedwatch_ward_lantern'},
 merrin:{chest:'reedwatch_merrin_jacket',feet:boots,hand1:'starter_wand'},
 aktropaw:{head:'reedwatch_aktropaw_hood',chest:'reedwatch_aktropaw_robe',pants:skirt,feet:boots},
 klothow:{head:'reedwatch_klothow_hood',chest:'reedwatch_klothow_robe',pants:skirt,feet:boots},
 lakesis:{head:'reedwatch_lakesis_hood',chest:'reedwatch_lakesis_robe',pants:skirt,feet:boots},
 trooper:{head:'reedwatch_trooper_helmet',chest:'reedwatch_trooper_plate',pants:'reedwatch_trooper_guards',shoulders:'reedwatch_trooper_pauldrons',feet:boots,hand1:'iron_sword'},
};
