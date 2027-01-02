// The forge recipes are supply-only rewards, never ordinary loot/shop rolls.
export const OLTHOI_FORGE_ITEMS={
 olthoi_severed_claw:{name:'Severed Olthoi Claw',base:'beast_fang',material:true,stack:10,rarity:'rare',supplyOnly:true,questReward:true,sellPrice:0,color:'#585561',description:'The hard cutting claw of a dark Olthoi Soldier. Take one to Bram Tern at Brinebell’s Harbor Forge.'},
 olthoi_queen_carapace:{name:'Olthoi Queen’s Carapace',base:'shell',material:true,stack:10,rarity:'legendary',supplyOnly:true,questReward:true,sellPrice:0,color:'#9c53ae',description:'A royal purple chitin plate from the Shellreef Hive queen. Bram Tern at Brinebell’s Harbor Forge can shape it into a legendary helm.'},
 olthoi_sword:{name:'Olthoi Sword',base:'sword',slot:'hand1',eitherHand:true,stack:1,damage:35,reach:84,rarity:'epic',supplyOnly:true,questReward:true,sellPrice:90,color:'#c58bfa',artColor:'#484550',description:'A long, ridged black chitin blade with an iron crossguard. Damage +35, reach 84. Forged by Bram Tern from a Severed Olthoi Claw.'},
 olthoi_helm:{name:'Olthoi Helm',base:'hat',slot:'head',style:'helmet',coversHair:true,stack:1,armor:8,maxHp:12,rarity:'legendary',supplyOnly:true,questReward:true,sellPrice:150,color:'#e8bb63',artColor:'#8546ad',trimColor:'#be7fe0',description:'Royal purple angular chitin plates, fitted around the wearer’s face. Armor +8, maximum health +12. Forged by Bram Tern from the Olthoi Queen’s Carapace.'},
};
export const OLTHOI_FORGE_RECIPES=[
 {action:'forge-olthoi-sword',material:'olthoi_severed_claw',item:'olthoi_sword',label:'Forge Olthoi Sword · 1 Severed Claw',notice:'There. The dark claw is honed into a blade that will keep its edge. Your epic Olthoi Sword is ready.'},
 {action:'forge-olthoi-helm',material:'olthoi_queen_carapace',item:'olthoi_helm',label:'Forge Olthoi Helm · 1 Queen’s Carapace',notice:'That royal shell takes a fine polish. I’ve shaped the plates around your face. Your legendary Olthoi Helm is ready.'}
];
// Resolve once per actual death, not per player, frame, or encounter entry.
// The existing defeat+partition persistence retains loot and defeated actors.
export function dropOlthoiForgeMaterial(g,e){
 if(!e||e.hp>0||!e.defeated||e.wasSnared||e.state==='snared'||e.olthoiForgeResolved)return false;
 const soldier=e.kind==='olthoi_classic_soldier',queen=e.kind==='olthoi_classic_queen'&&e.hiveRole==='queen'&&e.hiveKey==='queen'&&g.trainTest?.design?.activeRoom==='shellreef-hive';
 if(!soldier&&!queen)return false;
 e.olthoiForgeResolved=true;
 if(soldier&&g.random()>=.25)return false;
 const type=queen?'olthoi_queen_carapace':'olthoi_severed_claw';
 g.dropLoot(e.x,e.y+18,type,1,queen?'Olthoi Royal Queen remains':'Olthoi Soldier remains',true,{protected:true});
 return true;
}
