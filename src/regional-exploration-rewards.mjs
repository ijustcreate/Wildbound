// Optional authored discoveries, one per expedition. Coordinates have actual
// dry shovel approach clearance, away from the visible landmark and roads.
export const REGIONAL_FINDS=Object.freeze([
 {id:'regional-eastwood-waystone',x:13620,y:5339,rx:22,ry:18,item:'eastwood_waystone_pin',source:'Buried south of the Eastwood trail map',protected:true},
 {id:'regional-pyramid-sunseal',x:9115,y:-1592,rx:22,ry:18,item:'pyramid_sunseal_fragment',source:'Buried southeast of the pyramid relief',protected:true},
 {id:'regional-driftwood-tidemark',x:11250,y:8667,rx:22,ry:18,item:'driftwood_tideplate',source:'Buried southwest of the Driftwood wreck',protected:true},
].map(Object.freeze));
// Draw from native 12×12 pixel silhouettes (2× density on 24px inventory).
// Palette is weathered steel/copper, pale stone and shell, not reskinned gems.
const icon=(rows,palette)=>Array.from({length:576},(_,n)=>palette[rows[Math.floor(n/24/2)]?.[Math.floor((n%24)/2)]]||null);
const wood=['............','.....ii.....','....iggi....','...igllgi...','..iglllgii..','..iglgdggi..','...illdgi...','...iglgii...','....iggi....','.....ii.....','............','............'];
const sun=['............','....iiii....','..iioggii...','..ioglggoi..','..iglgolgi..','..iglolggi..','..ioglggoi..','...ioggii...','....iii.....','.....i......','............','............'];
const tide=['............','...iii......','..igllii....','.igllggdii..','.ilgggddddi.','..igllggddi.','..igggdddi..','...igdgdi...','....iiii....','............','............','............'];
const chain=['.....ii.....','....iggi....','...ig..gi...','...i....i...','....iiii....','...igllgi...','..iglllgdi..','..iglgdgdi..','...iglgdi...','....igdi....','.....ii.....','............'];
const palettes=[{i:'#30352e',g:'#768453',l:'#c5c78c',d:'#455648'},{i:'#3e2d31',g:'#c18543',l:'#f2ce75',d:'#784a37',o:'#a86a44'},{i:'#283944',g:'#538d92',l:'#b1ddd3',d:'#345a67'}];
const treasure=(name,base,color,artPixels,description)=>({name,base,color,artPixels,description,rarity:'rare',stack:1,material:true,supplyOnly:true,questReward:true,sellPrice:0});
const gear=(name,rarity,color,artPixels,bonus,description)=>({name,base:'charm',slot:'neck',stack:1,rarity,color,artColor:color,artPixels,...bonus,description,supplyOnly:true,questReward:true,sellPrice:0});
export const REGIONAL_ITEMS={
 eastwood_waystone_pin:treasure('Eastwood Waystone Pin','charm','#9fac72',icon(wood,palettes[0]),'A weathered green bronze trail pin. Bram Tern at Brinebell’s Harbor Forge can set it in an explorer’s pendant.'),
 pyramid_sunseal_fragment:treasure('Pyramid Sunseal Fragment','charm','#eab257',icon(sun,palettes[1]),'Part of a sun-marked seal from the sand beside the northern pyramid. Bram can restore it into a spellcaster’s focus.'),
 driftwood_tideplate:treasure('Driftwood Tideplate','charm','#82c5c6',icon(tide,palettes[2]),'A sea-worn blue-green plate from the lost wreck. Bram can rework it into a protective keepsake.'),
 eastwood_trailward:gear('Eastwood Trailward','uncommon','#9fac72',icon(chain,palettes[0]),{speedBonus:.055,maxHp:5},'A trailfinder’s pendant. +5.5% movement speed and +5 maximum health.'),
 sunseal_amulet:gear('Restored Sunseal','rare','#eab257',icon(chain,palettes[1]),{maxMana:14,manaRegen:.45},'A warm golden seal. +14 maximum mana and +0.45 mana per second.'),
 tideplate_ward:gear('Tideplate Ward','epic','#82c5c6',icon(chain,palettes[2]),{armor:3,maxHp:10},'A blue-green ward, polished from a wreck plate. Armor +3 and +10 maximum health.'),
};
export const REGIONAL_RECIPES=Object.freeze([
 {action:'forge-eastwood-trailward',material:'eastwood_waystone_pin',item:'eastwood_trailward',label:'Restore Eastwood Trailward · Waystone Pin',notice:'There. An old trail pin made useful again. May your feet find their way home.'},
 {action:'forge-pyramid-sunseal',material:'pyramid_sunseal_fragment',item:'sunseal_amulet',label:'Restore Sunseal · Sunseal Fragment',notice:'The sun marking is whole. This seal should steady your spells.'},
 {action:'forge-driftwood-tideplate',material:'driftwood_tideplate',item:'tideplate_ward',label:'Craft Tideplate Ward · Driftwood Tideplate',notice:'That sea-worn plate will make a good ward. Wear it in fair winds.'},
].map(Object.freeze));
export const REGIONAL_CLUE='Look for a map at Eastwood: try the ground just south of it. At the northern pyramid, search southeast of the old relief. And by Driftwood’s wreck, dig a little southwest. Bring what you uncover to my forge; one find is enough for each restoration.';
