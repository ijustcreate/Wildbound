export const BACKPACK_SLOTS=32;
import {REEDWATCH_GEAR} from './reedwatch-gear.mjs';
import {moonsteelItems} from './atelier-sets.mjs';
import {BRINEBELL_ITEMS} from './brinebell-data.mjs';
import {BONE_CARVER_ITEMS} from './bone-carver-items.mjs';
import {SKILLS,skillScrollId} from './field-skills.mjs';
import {CHRISTMAS_ITEMS,SANTA_EQUIPMENT} from './christmas-items.mjs';
import {REDWOOD_ITEMS} from './redwood-items.mjs';
import {HOLIDAY_ITEMS} from './holiday-items.mjs';
import {NOTHING_ITEMS} from './wildbound-desktop-items.mjs';
import {MUSEUM_RELIC_ITEMS} from './museum-relic-items.mjs';
import {MYSTERY_MACHINE_ITEMS} from './mystery-machine-items.mjs';
import {SKELETON_ARMOR_ITEMS} from './skeleton-equipment.mjs';
import {critterContainer} from './critter-containers.mjs';
import {WIZARDING_SHOP_GOODS} from './wizarding-shop-goods.mjs';
import {DEATH_EATER_MASKS} from './death-eater-masks.mjs';
import {PIRATE_CAPTAIN_GEAR} from './pirate-captain-gear.mjs';
import {DIAGON_CRITTER_ITEMS} from './diagon-critter-species.mjs';
import {ARENA_COSTUMES} from './diagon-arena-wardrobe.mjs';
import {EMPORIUM_OWL_ITEMS} from './owl-emporium.mjs';
import {GARDEN_MANA_BONUS,gardenManaWardRemaining} from './garden-mana-state.mjs';
import {ARENA_DRINK_ITEMS} from './arena-drink-state.mjs';
import {WRONG_TURN_KEY,WRONG_TURN_KEY_ITEM} from './wrong-turn-key.mjs';
import {QUIDDITCH_TEAMS} from './quidditch-layout.mjs';
import {QUIDDITCH_CUP_TIERS} from './quidditch-records.mjs';
import {BROOM_SPEED_POTION,BROOM_SPEED_POTION_ITEM} from './broom-speed-potion.mjs';
import {fortescueIceCreamBonus} from './fortescue-ice-cream.mjs';
import {STOLEN_HEART,storedHeartMetadata} from './stolen-heart.mjs';
import {WIZARD_CARD_COLLECTION,WIZARD_CARD_COLLECTION_ITEM,mergeWizardCardCollection,mergeWizardCardCollectionSlots} from './wizard-card-collection.mjs';
import {GREYHAVEN_GEAR} from './wild-castle-gear.mjs';
import {NEFF_BEANIE_ITEMS} from './neff-beanie-items.mjs';
export const SLOTS = [
  "head",
  "neck",
  "cape",
  "back",
  "shoulders",
  "chest",
  "gloves",
  "pants",
  "feet",
  "hand1",
  "hand2",
];
import {albumItems} from './album-gear.mjs';
import {BURIED_TREASURE_ITEMS} from './buried-treasure-items.mjs';
import {WARDROBE_ITEMS} from './wardrobe-items.mjs';
import {HOCKEY_ITEMS} from './hockey-items.mjs';
import {BABBLEFISH_ITEMS} from './babblefish-items.mjs';
import {LIBRARY_ITEMS} from './library-items.mjs';
export const ITEMS = {
  ...Object.fromEntries(Object.entries(NEFF_BEANIE_ITEMS).map(([id,item])=>[id,{...item}])),
  ...LIBRARY_ITEMS,
  ...BABBLEFISH_ITEMS,
  ...BURIED_TREASURE_ITEMS,
  ...WARDROBE_ITEMS,
  ...HOCKEY_ITEMS,
  shadow_kyber_core:{name:'Shadow Kyber Core',base:'dark_essence',stack:999,material:true,supplyOnly:true,questReward:true,sellPrice:0,color:'#b98bf2',description:'The silent heart of your mirror-self’s saber. Combine with 1 Legendary Essence at Old Daka’s temple forge.'},
  whale_fishing_pole:{name:'Marlow fishing pole',slot:'hand1',eitherHand:true,stack:1,supplyOnly:true,color:'#b99a69',sellPrice:7,description:'Equip in either hand. Face water and interact to cast. Press jump or interact when the float dips.'},
  silverfin:{name:'Silverfin',stack:10,color:'#a7c4bf',sellPrice:6,description:'A slender silver fish with a forked tail.'},
  amber_perch:{name:'Amber perch',stack:10,color:'#d6a14d',sellPrice:8,description:'A golden fish with dark bars and a spiny dorsal fin.'},
  blue_darter:{name:'Blue darter',stack:10,color:'#66b7d0',sellPrice:10,description:'A small blue fish with a bright lateral stripe.'},
  white_figure_skates:{name:'White Figure Skates',base:'boots',slot:'feet',stack:1,supplyOnly:true,rarity:'rare',color:'#e5f1f1',artColor:'#e5f1f1',sellPrice:30,description:'White leather figure skates with steel blades. Gain speed, smooth turns and longer glides on intact ice; leave twin blade trails. Found in the Overlook Maze chest.'},
  castaway_boot:{name:'Castaway boot',base:'boots',slot:'feet',singleBoot:true,shallowSpeed:true,stack:1,rarity:'rare',color:'#997047',artColor:'#997047',sellPrice:12,description:'One enchanted boot. Walk at normal speed in shallow water.'},
  ...albumItems,
  ...BRINEBELL_ITEMS,
  vixen_hide:{name:'Vixen Hide',base:'cloth',material:true,stack:10,rarity:'rare',supplyOnly:true,questReward:true,sellPrice:0,color:'#c66e35',description:'Hide from The Vixen’s Presto in the woodland near Castle Greyhaven. Nella Kett at Brinebell’s Net Loft can turn one hide into Vixen’s Cowl.'},
  vixen_cowl:{name:'Vixen’s Cowl',base:'hat',slot:'head',style:'hood',stack:1,rarity:'unique',supplyOnly:true,questReward:true,color:'#c66e35',artColor:'#c66e35',trimColor:'#ecdfc2',speedBonus:.2,dashRechargeBonus:1,description:'A fox-head hood with a short fur cape. Master Movement: +20% running speed and twice-as-fast dash recharge while equipped. Crafted by Nella Kett in Brinebell from Vixen Hide.'},
  phoenix_down_potion:{name:'Phoenix Down Potion',devOnly:true,stack:1,rarity:'unique',supplyOnly:true,questReward:true,color:'#ffa35e',description:'Revives a departed explorer. Available through developer tools.'},
  fallen_star_chunk:{name:'Fallen Star Chunk',stack:1,rarity:'unique',color:'#ffdb8d',questReward:true,supplyOnly:true,sellPrice:0,description:'A warm sliver of the star that fell on the north beach of Hogwarts.'},
  void_moonshard:{name:'Cinder Shard',stack:1,rarity:'unique',color:'#80dedb',artColor:'#75cfd0',questReward:true,supplyOnly:true,sellPrice:0,description:'A bright shard left when the Cinder Wraith fell inside the giant fossil. Return it to the living Moonveil Familiar in the Void.'},
  void_crystal:{name:'Moonveil Familiar Crystal',stack:1,rarity:'unique',color:'#9d79d1',artColor:'#9d79d1',supplyOnly:true,sellPrice:0,description:'Use to summon your Moonveil Kit. Use again to call it back into the crystal.'},
  ...GREYHAVEN_GEAR,
  ...ARENA_DRINK_ITEMS,
  ...ARENA_COSTUMES,
  ...EMPORIUM_OWL_ITEMS,
  ...DIAGON_CRITTER_ITEMS,
  [BROOM_SPEED_POTION]:BROOM_SPEED_POTION_ITEM,
  [WIZARD_CARD_COLLECTION]:WIZARD_CARD_COLLECTION_ITEM,
  ...Object.fromEntries(Object.entries(QUIDDITCH_TEAMS).flatMap(([id,team])=>[
    [`quidditch_${id}_robe`,{name:`${team.name} Quidditch Robe`,base:'armor',slot:'chest',style:'robe',tailoredRobe:true,
      stack:1,supplyOnly:true,rarity:'uncommon',color:team.color,artColor:team.dark,trimColor:team.color,
      description:`A split-hem flying robe in ${team.name} team colors.`}],
    [`quidditch_${id}_scarf`,{name:`${team.name} Quidditch Scarf`,base:'scarf',slot:'back',scarf:[team.color,team.dark],
      stack:1,supplyOnly:true,rarity:'uncommon',color:team.color,artColor:team.color,
      description:`A ${team.name} team scarf with striped tails that move in flight. Worn in the back slot.`}],
  ])),
  ...Object.fromEntries(QUIDDITCH_CUP_TIERS.map((cup,index)=>[cup.id,{
    name:cup.name,base:'trophy',slot:'hand1',stack:1,rarity:index<2?'rare':'unique',supplyOnly:true,questReward:true,
    color:cup.ink,artColor:cup.ink,quidditchCup:true,unarmedHeld:true,broomSpeedBonus:cup.speed,broomDashCooldownReduction:cup.dash,
    description:`${cup.line} Carry it for +${Math.round(cup.speed*100)}% broom speed and ${cup.dash.toFixed(2)} seconds less broom dash cooldown. Trophy bonuses add together. Hold it to sparkle; attacks stay unarmed.`,
  }])),
  golden_train_ticket:{name:'Golden Train Ticket',base:'treasure',stack:1,rarity:'rare',sellPrice:0,supplyOnly:true,description:'A gift from the train conductor. Gain 10% more experience while this ticket is in your backpack. Extra tickets do not stack.'},
  horned_king_crown:{name:'Horned King’s Crown',base:'hat',slot:'head',style:'crown',coversHair:false,stack:1,rarity:'legendary',supplyOnly:true,color:'#302c37',artColor:'#302c37',trimColor:'#c33748',curseEyeColor:'#f64256',description:'Blackened royal iron set with blood-red gems. Wear it to turn your eyes red. Each enemy you defeat has a 25% chance to raise a red-eyed skeleton companion, if your summoned companion slot is free. It stays until slain.'},
  cursed_axe:{name:'Cursed Axe',base:'sword',slot:'hand1',stack:1,damage:29,reach:84,rarity:'unique',supplyOnly:true,color:'#a64655',artColor:'#68767e',curseEyeColor:'#f64256',description:'An iron axe from the heart of the Overlook Maze. Its crimson inlay turns your eyes red while you hold it.'},
  energy_blade_red:{name:'Red energy blade',base:'sword',slot:'hand1',stack:1,damage:34,reach:90,rarity:'unique',color:'#ff3949',artColor:'#ff263f',fire:true,energyBlade:true,supplyOnly:true,bladeColor:'#ff263f',lightSource:{radius:140,intensity:.72,color:'#ff263f'},description:'A humming red energy sword. Burns targets and casts a red glow; the blade powers down after ten seconds without an attack.'},
  energy_blade_blue:{name:'Blue energy blade',base:'sword',slot:'hand1',stack:1,damage:34,reach:90,rarity:'unique',color:'#43bfff',artColor:'#238dff',fire:true,energyBlade:true,supplyOnly:true,bladeColor:'#238dff',lightSource:{radius:140,intensity:.72,color:'#238dff'},description:'A humming blue energy sword. Burns targets and casts a blue glow; the blade powers down after ten seconds without an attack.'},
  energy_blade_green:{name:'Green energy blade',base:'sword',slot:'hand1',stack:1,damage:34,reach:90,rarity:'unique',color:'#69f26c',artColor:'#31dc58',fire:true,energyBlade:true,supplyOnly:true,bladeColor:'#31dc58',lightSource:{radius:140,intensity:.72,color:'#31dc58'},description:'A humming green energy sword. Burns targets and casts a green glow; the blade powers down after ten seconds without an attack.'},
  blank_explorer_costume:{name:'Blank explorer costume',base:'armor',slot:'chest',stack:1,armor:0,sockets:0,rarity:'common',artColor:'#858f90',color:'#858f90',blankExplorer:true,supplyOnly:true,devOnly:true,sellPrice:0,description:'A quiet grey explorer disguise with a subtle question mark. Used by unclaimed explorers. Developer-only costume; never found in normal loot.'},
  ...BONE_CARVER_ITEMS,
  car_key:{name:'Car key',stack:1,rarity:'common',color:'#e6c66f',description:'A keepsake brass car key. Vehicles can be driven without a key.'},
  gringotts_lockbox_key:{name:'Gringotts lockbox key',stack:1,rarity:'unique',sellPrice:0,color:'#ddbc79',
    description:'A brass key cut for the owner’s lockbox. The rear minecart takes you to it.'},
  [WRONG_TURN_KEY]:WRONG_TURN_KEY_ITEM,
  car_engine_part:{name:'Replacement engine part',stack:1,rarity:'common',color:'#84939a',description:'An optional engine spare. Vehicles are ready to drive without repairs.'},
  hook_shriveled_hand:{name:'Hook’s Shriveled Hand',stack:1,rarity:'rare',color:'#af8d61',description:'A withered keepsake recovered from Tick-Tock.'},
  tick_tock_clock:{name:'Tick-Tock Clock',stack:1,rarity:'rare',color:'#d6ac55',description:'Wind this alarm clock for one minute of ticking and a bell at the end.'},
  christmas_train_ticket:{name:'Christmas Train Ticket',stack:1,rarity:'rare',color:'#daac67',description:'Use near a railway to call an empty train in five seconds.'},
  rose:{name:'Rose',stack:30,color:'#d83c55',material:true,sellPrice:1,description:'A fragrant red rose from the cemetery garden.'},
  foraged_mushroom:{name:'Woodland Mushroom',stack:24,color:'#b79265',material:true,sellPrice:1,description:'A Wildbound forest forage. A trade and material item.'},
  red_mushroom:{name:'Redcap Mushroom',stack:24,color:'#bc593d',material:true,sellPrice:1,description:'A bright red Wildbound mushroom. A trade and material item.'},
  cave_fungus:{name:'Cave Fungus',stack:24,color:'#a68dcc',material:true,sellPrice:2,description:'A luminous Wildbound cave forage. A trade and material item.'},
  pumpkin:{name:'Pumpkin',stack:12,color:'#ed962f',material:true,sellPrice:1,description:'Picked from a cemetery pumpkin patch. Equip a knife in either hand to reveal Carve in your backpack.'},
  jack_o_lantern:{name:'Jack-o’-lantern',base:'hat',slot:'head',stack:1,armor:2,sockets:0,supplyOnly:true,color:'#ed962f',artColor:'#ed962f',style:'pumpkin',description:'A carved pumpkin helmet with flickering fiery eyes. Armor +2. Drop it to decorate the ground.'},
  unknown_mushroom:{name:'Strange mushroom',stack:999,rarity:'unique',color:'#c58bfa',sellPrice:0,description:'Grow to double size, attack damage and reach, and 4x destructible scenery impact at full growth for 15 seconds. Use portals for small doorways. Does not stack.'},
  dark_essence:{name:'Dark Essence',stack:999,color:'#a269cb',material:true,trinket:true,maxMana:0,weaponOnly:true,description:'Socket in a weapon: heal 20% of damage dealt, up to 8 health per hit. Each healing hit consumes one essence; your backpack refills the socket when stocked. Extracted from captured creatures.'},
  [STOLEN_HEART]:{name:'Stolen Heart',stack:1,color:'#b94e64',rarity:'unique',questReward:true,supplyOnly:true,
    description:'A heart stolen by Borgin’s mirror. Mr. Borgin will only buy it from the explorer it belongs to.'},
  trial_letter:{name:'A letter from the living board',stack:1,color:'#eddbad',sellPrice:0,description:'The dice may hurry, feet may flee;\nNo borrowed courage pays the tree.\nThe trials you leave, the gifts forego—\nBrave roots alone make treasure grow.'},
  mosquito_charm:{supplyOnly:true,name:'Oversized mosquito charm',base:'charm',slot:'neck',stack:1,rarity:'unique',color:'#d7a963',artColor:'#b8ce86',maxHp:8,description:'“They used to be smaller.” A tiny brass mosquito with an absurdly large proboscis. +8 maximum health. A playful living-jungle movie nod.'},
 starter_boomerang:{name:'Starter boomerang',base:'boomerang',slot:'hand1',boomerang:true,ranged:true,damage:12,range:210,speed:330,stack:1,supplyOnly:true,color:'#bf9658',artColor:'#bf9658',description:'Move after throwing to guide it back to your hand. No ammunition needed. One throw at a time.'},
 boomerang:{name:'Trail boomerang',base:'boomerang',slot:'hand1',boomerang:true,ranged:true,damage:20,range:260,speed:380,stack:1,rarity:'common',color:'#be9251',artColor:'#be9251',description:'Move after throwing to sweep a different line on the return. No ammunition needed.'},
  moon_boomerang:{name:'Moonsteel boomerang',base:'boomerang',slot:'hand1',boomerang:true,ranged:true,damage:30,range:310,speed:430,stack:1,rarity:'rare',color:'#8cd6e8',artColor:'#8cd6e8',description:'A swift moonsteel returning weapon. One throw at a time; no ammunition needed.'},
  sun_boomerang:{name:'Sunfire boomerang',base:'boomerang',slot:'hand1',boomerang:true,ranged:true,damage:42,range:360,speed:480,stack:1,rarity:'unique',color:'#f4b75d',artColor:'#f4b75d',description:'A powerful golden returning weapon. One throw at a time; no ammunition needed.'},
  glaive:{name:'Glaive',base:'boomerang',slot:'hand1',eitherHand:true,boomerang:true,glaive:true,ranged:true,damage:28,range:280,speed:395,stack:1,supplyOnly:true,rarity:'unique',color:'#ebc37a',artColor:'#d6ab64',description:'A five-bladed thrower that seeks nearby enemies before returning. Hold Attack to build speed, range and sparks. Attack with your other weapon while the Glaive is in flight.'},
  critter_net:{name:'Trail catcher net',slot:'hand1',eitherHand:true,utility:true,damage:0,stack:1,color:'#b8c9a6',description:'Equip in either hand and press Attack near a critter. Automatically uses an empty bottle/jar or travel cage from your backpack.'},
  empty_jar:{name:'Empty critter bottle',stack:12,color:'#abdcd9',sellPrice:2,description:'An empty bottle/jar for catching critters, including fish. Use a catcher net nearby.'},
  critter_cage:{name:'Empty travel cage',stack:999,color:'#b69b67',sellPrice:4,description:'An empty cage for catching critters. The net automatically uses an available empty container.'},
  caught_frog:{name:'Frog in a jar',stack:1,color:'#85aa62',sellPrice:7,description:'A damp passenger with strong opinions about dinner.'},
  caught_marsh_firefly:{name:'Marsh firefly',stack:1,captureContainer:'empty_jar',color:'#d8e993',sellPrice:7,description:'A tiny nocturnal marsh light. Release beside a swamp bank at night.'},
  caught_dragonfly:{name:'Dragonfly in a jar',stack:1,color:'#85c6cd',sellPrice:6},
  caught_fairy:{name:'Fairy in a jar',stack:1,color:'#c7a1dd',sellPrice:12},
  caught_bird:{name:'Bird in a cage',stack:1,color:'#bca477',sellPrice:9},
  caught_white_mouse:{name:'Snow mouse in a cage',stack:1,color:'#e5e7dc',sellPrice:7},
  caught_scavenger:{name:'Critter in a cage',stack:1,color:'#9b886f',sellPrice:7},
  caught_crab:{name:'Captured shore crab',stack:1,color:'#e69b65',sellPrice:8,description:'A tiny sideways-scuttling beach passenger.'},
  caught_fish:{name:'Captured reef fish',stack:1,color:'#76d9df',sellPrice:8,description:'A bright reef fish. Release near deep water.'},
  gravemysts_idol:{name:"Gravemyst's Idol",base:'trinket',trinket:true,stack:1,rarity:'rare',color:'#bbb5d3',artColor:'#82719d',sellPrice:0,description:'A little cat idol. Use it to call your peaceful graveyard companion.'},
  caught_grave_moth:{name:'Grave moth',stack:1,captureContainer:'empty_jar',color:'#c6b3a1',sellPrice:7,description:'A soft-winged crypt visitor, carried in a critter bottle.'},
  caught_crypt_beetle:{name:'Crypt beetle',stack:1,captureContainer:'empty_jar',color:'#877b9b',sellPrice:8,description:'An iron-dark beetle from the crypt, carried in a critter bottle.'},
  cave_crystal_shard:{name:'Cave crystal',stack:99,color:'#8ed9d1',material:true,sellPrice:7,description:'A luminous mineral mined from Hollowdeep geodes.'},
  veil_shard:{name:'Veil shard',stack:99,color:'#b18ac8',material:true,sellPrice:9,description:'A dark crystal with a cold inner glow.'},
  raw_ice:{name:'Raw ice',stack:99,color:'#b4efff',material:true,description:'A piece of frozen ice. Melts after five minutes outside the ice level.'},
  armor_bag: { name: 'Armorer Bag', stack: 1, color: '#bb995e', bag: { slots: 10, category: 'armor' }, description: 'Ten armor slots. Open to store or retrieve equipment.' },
  flying_broom:{name:'Witch’s flying broom',stack:1,color:'#bd984f',rarity:'unique',mount:true,sellPrice:90,description:'Use outdoors to mount and fly. B / loot button: dismount and return the broom. A released captured pet can ride behind you.'},
  nimbus_2000:{name:'Repaired Nimbus 2000',base:'flying_broom',stack:1,color:'#c69a4d',rarity:'unique',mount:true,broomDashCooldownMultiplier:.9,sellPrice:120,questReward:true,description:'Harry Potter’s old Nimbus 2000, carefully repaired with two brass bindings. Dash cooldown is 10% shorter while riding. Use outdoors to mount.'},
  standard_book_of_spells:{name:'Standard Book of Spells',base:'trinket',trinket:true,spellDamage:3,stack:1,rarity:'unique',color:'#9c5345',artColor:'#9c5345',questReward:true,description:'Hermione Granger’s spare textbook. Socket into compatible gear: +3 spell damage. No bonus while loose in your backpack.'},
  ...Object.fromEntries(Object.entries(WIZARDING_SHOP_GOODS).map(([id,item])=>[id,{...item}])),
  chocolate_frog:{name:'Chocolate Frog',base:'potion',food:true,stack:10,color:'#70462f',artColor:'#70462f',rarity:'uncommon',questReward:true,description:'Adds an unowned wizard card until your collection is complete. Grants 5 minutes of sparkles. 50%: refill health. 50%: it hops away and can be caught with a net and a bottle.'},
  scooby_snack:{name:'Scooby Snack',stack:20,color:'#bd813c',rarity:'unique',bossOnly:true,questReward:true,
    description:'Offer one to Scooby-Doo outside Smugglers’ Hollow to befriend him. Feed your Scooby a snack for +10% damage for 60 seconds, up to three stacks.'},
  scooby_whistle:{name:'Scooby Whistle',stack:1,color:'#3faaa0',rarity:'unique',questReward:true,
    description:'Use in your backpack to call or dismiss Scooby-Doo.'},
  caught_snowy_owl:{name:'Snowy Owl Â· travel cage',stack:1,captureContainer:'critter_cage',color:'#e9eadc',sellPrice:18,description:'Your snowy owl companion. Use outdoors to release it and recover the empty cage.'},
  caught_chocolate_frog:{name:'Bottled Chocolate Frog',stack:1,captureContainer:'empty_jar',food:true,color:'#8a5a37',sellPrice:8,description:'Adds an unowned wizard card until your collection is complete and returns the empty bottle. Always grants sparkles. 50%: refill health. 50%: it hops away.'},
  hogwarts_student_robes:{name:'Hogwarts school robes',base:'armor',slot:'chest',style:'robe',stack:1,supplyOnly:true,rarity:'rare',armor:4,color:'#34323d',artColor:'#34323d',description:'Hogwarts uniform set: dark school robes over a grey student uniform.'},
  hogwarts_trousers:{name:'Hogwarts uniform trousers',base:'pants',slot:'pants',stack:1,supplyOnly:true,rarity:'rare',armor:2,color:'#4b4650',artColor:'#4b4650',description:'Hogwarts uniform set: neatly fitted charcoal trousers.'},
  hogwarts_shoes:{name:'Hogwarts school shoes',base:'boots',slot:'feet',stack:1,supplyOnly:true,rarity:'rare',armor:2,color:'#49372e',artColor:'#49372e',description:'Hogwarts uniform set: polished brown school shoes.'},
  hogwarts_cuffs:{name:'Hogwarts uniform cuffs',base:'gloves',slot:'gloves',stack:1,supplyOnly:true,rarity:'rare',armor:1,color:'#87828a',artColor:'#87828a',description:'Hogwarts uniform set: grey cuffs beneath the robe sleeves.'},
  alley_inkcap:{name:'Inkcap hat',base:'hat',slot:'head',style:'inkcap',stack:1,supplyOnly:true,rarity:'uncommon',armor:2,color:'#65466b',artColor:'#65466b',trimColor:'#cca46b',description:'A plum felt hat with a crooked peak and a brass nib pin. Armor +2.'},
  alley_moonstitch_robe:{name:'Moonstitch robe',base:'armor',slot:'chest',style:'robe',stack:1,supplyOnly:true,rarity:'rare',armor:4,maxMana:8,color:'#47597b',artColor:'#47597b',trimColor:'#b6c9d0',description:'A navy walking robe with a silver crescent and stitched split hems. Armor +4, maximum mana +8.'},
  alley_lantern_mantle:{name:'Lanternkeeper mantle',base:'cape',slot:'cape',stack:1,supplyOnly:true,rarity:'uncommon',armor:2,color:'#8d5140',artColor:'#8d5140',trimColor:'#d6a154',description:'A short russet shoulder cape with amber edging. Armor +2.'},
  power_glove:{name:'Power Glove',base:'gloves',slot:'gloves',stack:1,supplyOnly:true,rarity:'rare',armor:2,color:'#a6bdd3',artColor:'#a6bdd3',trimColor:'#e54346',description:'A programmable arcade gauntlet with a pulse sensor. Armor +2.'},
  alley_copperweave_gloves:{name:'Copperweave gloves',base:'gloves',slot:'gloves',stack:1,supplyOnly:true,rarity:'uncommon',armor:1,color:'#607153',artColor:'#607153',trimColor:'#b77b55',description:'Moss-dyed work gloves with copper cuffs. Armor +1.'},
  alley_ashwood_wand:{name:'Silver-vein ash wand',base:'wand',slot:'hand1',eitherHand:true,magic:true,damage:23,manaCost:11,stack:1,supplyOnly:true,rarity:'rare',color:'#afd392',artColor:'#796050',description:'A dark ash shaft with a silver band and a pale green focus. Casts 23 damage for 11 mana.'},
  rasputin_telequary:{name:'Rasputin’s Evil Telequary',base:'wand',slot:'hand1',eitherHand:true,magic:true,damage:21,manaCost:9,stack:1,supplyOnly:true,rarity:'unique',color:'#7cf04a',artColor:'#544b38',spellColor:'#55ef35',telequaryBatWand:true,description:'A green-glass reliquary bound in dark bronze and a coiled serpent. Cast once to loose a seeking green bat. Hold Attack to summon a circling swarm of up to 15 for a short area assault.'},
  alley_lodestone_brooch:{name:'Lodestone brooch',base:'trinket',trinket:true,manaRegen:1,stack:1,supplyOnly:true,rarity:'rare',color:'#75aba3',artColor:'#75aba3',description:'A sea-green stone held by four brass claws. Socket into compatible gear for +1 mana regenerated per second.'},
  alley_moonmint_tonic:{name:'Moonmint tonic',base:'potion',food:true,heal:45,stack:10,supplyOnly:true,rarity:'uncommon',color:'#7bbfaf',artColor:'#7bbfaf',description:'A cool mint tonic that restores up to 45 health when used from your backpack.'},
  floo_powder:{name:'Floo Powder',stack:20,supplyOnly:true,rarity:'uncommon',color:'#71bc83',description:'Use beside a linked fireplace to choose a destination. Each journey uses one pinch.'},
  mounted_broom:{name:'Broom · in flight',stack:1,color:'#78977a',mountReservation:true,supplyOnly:true,npcOnly:true,description:'Your broom is in flight. B / loot button returns it to this reserved slot.'},
  witch_hat:{name:'Crooked witch hat',slot:'head',stack:1,armor:2,color:'#5c734b',rarity:'rare',style:'witch',description:'Moss-green cloth with a curled point, a stitched brim and a brass buckle. Armor +2.'},
  witch_hat_plum:{name:'Crooked witch hat (Ink Plum)',base:'hat',slot:'head',stack:1,armor:2,color:'#725783',rarity:'rare',style:'witch',supplyOnly:true,description:'Ink-plum cloth with a curled point, a stitched brim and a brass buckle. Armor +2.'},
  witch_hat_slate:{name:'Crooked witch hat (Midnight Slate)',base:'hat',slot:'head',stack:1,armor:2,color:'#526d85',rarity:'rare',style:'witch',supplyOnly:true,description:'Midnight-slate cloth with a curled point, a stitched brim and a brass buckle. Armor +2.'},
  witch_hat_russet:{name:'Crooked witch hat (Ember Russet)',base:'hat',slot:'head',stack:1,armor:2,color:'#975f44',rarity:'rare',style:'witch',supplyOnly:true,description:'Ember-russet cloth with a curled point, a stitched brim and a brass buckle. Armor +2.'},
  witch_hat_parchment:{name:'Crooked witch hat (Parchment)',base:'hat',slot:'head',stack:1,armor:2,color:'#e3cfad',rarity:'rare',style:'witch',supplyOnly:true,description:'Pale cream cloth with a curled point, a swept brim and a brass buckle. Armor +2.'},
  relic_bag: { name: 'Reliquary Bag', stack: 1, color: '#b89bd9', bag: { slots: 10, category: 'relics' }, description: 'Ten relic slots. Picked-up relics go here first. Relics inside grant their passive bonuses while you carry this bag.' },
  crafting_bag: { name: 'Crafting Pouch', stack: 1, color: '#83bb92', bag: { slots: 1, category: 'crafting' }, description: 'One crafting supply slot. Holds one stack.' },
  relic_dust:{name:'Relic Dust',stack:999,color:'#c6b38d',material:true,sellPrice:1,description:'Temper equipment or craft arrows at the garage workbench.'},
  magic_essence:{name:'Magic Essence',stack:999,color:'#77d9ec',material:true,sellPrice:2,description:'Reroll one equipment bonus at the garage workbench.'},
  legendary_essence:{name:'Legendary Essence',stack:999,color:'#f4bd62',material:true,sellPrice:10,description:'Awaken fully tempered ancient gear at the garage workbench.'},
  reedwatch_ward_lantern:{
    name:'Reedwatch ward lantern',base:'lantern',slot:'hand1',eitherHand:true,stack:1,supplyOnly:true,
    color:'#98dca0',lightSource:{radius:120,intensity:.85,color:'#a4e99d'},
    description:'A green hand lantern from the flooded shrine.',
  },
  lantern: {
    reach:42,
      name: "Trail lantern", slot: "hand1", eitherHand: true, damage: 3,
      stack: 1, color: "#edc776",
    lightSource: { radius: 150, intensity: 1, color: "#ffdf91" },
      fire: { duration: 2, damage: 1, meltRadius: 24 },
      meleeBurn: { duration: 2, damage: 1 },
      description: "Either hand · a weak, flaming strike that can ignite enemies and trees.",
  },
  dreamember_lantern: {
    name:'Dreamember Lantern',base:'lantern',slot:'hand1',eitherHand:true,damage:3,reach:42,stack:1,supplyOnly:true,color:'#edc776',artColor:'#edc776',
    lightSource:{radius:150,intensity:1,color:'#ffdf91'},fire:{duration:2,damage:1,meltRadius:24},meleeBurn:{duration:2,damage:1},
    description:'Iri relit your trail lantern with Dreamember. Held in either hand, its light recalls ordinary Wildbound colours within the Void. It provides no protection from its dangers.',
  },
  torch: {
    reach:52,
    name: "Trail torch", slot: "hand1", eitherHand: true, damage: 5,
    stack: 1, color: "#ed954d",
    lightSource: { radius: 100, intensity: 0.8, color: "#ffb35e" },
    fire: { duration: 3, damage: 2, meltRadius: 48 },
    description: "Either hand · low melee damage; ignites enemies and trees, melts ice.",
  },
  rifle: {
    name: "Safari rifle", slot: "hand1", twoHanded: true, damage: 36,
    stack: 1, color: "#96714e", ranged: true, rarity:"rare",bossOnly:true,
    shot: { range: 720, cooldown: 1.2, aimTime: 0.6, radius: 2, speed: 900 },
    ammo: "cartridge",
    description: "Both hands · hold aim for 0.6 seconds, release to consume one cartridge; reload takes 1.2 seconds.",
  },
  cartridge: {
    name: "Rifle cartridge", stack: 99, color: "#d5ad61",
    description: "One cartridge per rifle shot.",
  },
  rainwheel_eye:{name:'Rainwheel Eye',base:'charm',slot:'neck',stack:1,rarity:'unique',supplyOnly:true,maxMana:12,manaRegen:1,artColor:'#64d8bb',color:'#d8b56f',description:'The bronze eye from the Rainwright’s mask. Wear it for +12 maximum mana and +1 mana per second.'},
  ritual_dagger:{name:'Ritual Dagger',base:'dagger',slot:'hand1',damage:28,stack:1,rarity:'legendary',color:'#efb94e',artColor:'#73e5cc',description:'While equipped, a ghost tiger can fill your shared charm or ritual companion slot. A dagger kill can raise a temporary spirit if that slot is free. Unequipping dismisses the tiger. Strike the Rainwright during a marked surge to jam the rainwheel.'},
  barricade: {
    name: "Trail barricade",
    stack: 5,
    color: "#a78b62",
    description:
      "Deploy from Field Kit: a temporary obstacle that blocks walkers and shots.",
  },
  stick: {
    name: "Stick",
    base: "sword",
    slot: "hand1",
    damage: 8,
    artColor: "#a78652",
    stack: 99,
    color: "#a78652",
    description: "Crafting material or improvised sword. Equip one from a stack. Small chance to break on a hit (1 in 20 / 5%); equip another stick if it breaks.",
  },
  april_blade: {
    name: "April's Trail Blade",
    base: "sword",
    slot: "hand1",
    damage: 18,
    stack: 1,
    rarity: "unique",
    color: "#d9dce8",
    artColor: "#e7c66e",
    description: "April's personal sword. A normal unique weapon that can be replaced or returned to her backpack.",
  },
  log: {
    name: "Log",
    stack: 30,
    color: "#bd945b",
    description: "Harvested from a felled tree. Timber material.",
  },
  stone: {
    name: "Stone chunk",
    stack: 99,
    color: "#a5b1a1",
    description: "Mined from rocks. Building material.",
  },
  bone_shard: {
    name: "Bone shard",
    stack: 99,
    color: "#d8d0ae",
    description: "A sharp fragment from a defeated skeleton. Useful for fletching.",
  },
  golem_core: {
    name: "Golem core",
    stack: 20,
    color: "#8fc7b5",
    description: "A warm stone core. Reinforces field defenses.",
  },
  web_silk: {
    name: "Web silk",
    stack: 99,
    color: "#d8c9e7",
    description: "Strong spider silk. Ideal for binding traps.",
  },
  beast_fang: {
    name: "Beast fang",
    stack: 99,
    color: "#e7d9b5",
    description: "A sharp fang from a predator. Adds scent to bait.",
  },
  anaconda_fang: {
    name: "Anaconda Fang",
    stack: 99,
    color: "#e6d5a5",
    sellPrice: 3,
    description: "A long, curved ivory fang shed by a giant anaconda. A rare crafting material.",
  },
  frost_berry: {
    name: "Frost berry",
    stack: 20,
    color: "#d879a4",
    description: "An ice-level berry used in restorative tonics.",
  },
  jade_scarab: {
    name: "Jade scarab",
    base: "relic",
    relic: true,
    relicStyle: "scarab",
    rarity: "rare",
    color: "#70c49a",
    artColor: "#55bd89",
    stack: 1,
    armor: 1,
    rootResist: true,
    description: "Carried relic · Armor +1 · resist roots.",
  },
  lions_eye: {
    name: "Lion's eye",
    base: "relic",
    relic: true,
    relicStyle: "eye",
    rarity: "rare",
    color: "#70c49a",
    artColor: "#d89443",
    stack: 1,
    punch: 2,
    description: "Carried relic · Fists +2.",
  },
  river_stone: {
    name: "River stone",
    base: "relic",
    relic: true,
    relicStyle: "stone",
    rarity: "rare",
    color: "#70c49a",
    artColor: "#73b6c0",
    stack: 1,
    magnet: 12,
    description: "Carried relic · Loot reach +12.",
  },
  ash_reliquary: {
    name: "Ash reliquary",
    base: "relic",
    relic: true,
    relicStyle: "reliquary",
    rarity: "rare",
    color: "#70c49a",
    artColor: "#bf8467",
    stack: 1,
    poisonResist: 1,
    description: "Carried relic · Resist poison.",
  },
  warden_totem: {
    name: "Warden totem",
    base: "relic",
    relic: true,
    relicStyle: "totem",
    rarity: "unique",
    color: "#c58bfa",
    artColor: "#8c9f63",
    stack: 1,
    armor: 2,
    description: "Carried relic · Armor +2.",
  },
  sun_dial: {
    name: "Sun dial",
    base: "relic",
    relic: true,
    relicStyle: "sun",
    rarity: "unique",
    color: "#c58bfa",
    artColor: "#e8b84e",
    stack: 1,
    punch: 3,
    description: "Carried relic · Fists +3.",
  },
  moon_reliquary: {
    name: "Moon reliquary",
    base: "relic",
    relic: true,
    relicStyle: "moon",
    rarity: "unique",
    color: "#c58bfa",
    artColor: "#a49bd9",
    stack: 1,
    armor: 1,
    magnet: 8,
    description: "Carried relic · Armor +1 · loot reach +8.",
  },
  amber_reliquary: {
    name: "Amber reliquary",
    base: "relic",
    relic: true,
    relicStyle: "amber",
    rarity: "unique",
    color: "#c58bfa",
    artColor: "#d99a3f",
    stack: 1,
    magnet: 16,
    poisonResist: 1,
    description: "Carried relic · Loot reach +16 · resist poison.",
  },
  trap: {
    name: "Snare trap",
    stack: 20,
    color: "#c7ab66",
    description: "Q / X: place directly from your pack.",
  },
  stamina_potion: {
    name: "Stamina potion",
    stack: 20,
    color: "#7fdb87",
    description: "Halves dash cooldown for 30 seconds. Use from backpack.",
  },
  butterbeer:{name:'Butterbeer',food:true,heal:20,stack:10,color:'#d79b4e',rarity:'common',supplyOnly:true,
    description:'A warm, frothy drink from the Three Broomsticks. Drink from your backpack to restore up to 20 health.'},
  shrinking_candy:{name:'Shrinking Candy',food:true,stack:10,color:'#a99ada',rarity:'uncommon',supplyOnly:true,
    description:'Zonko’s sweet halves your visible size and physical attack damage for 60 seconds. Spells keep their usual damage.'},
  potion: {
    name: "Health potion",
    stack: 20,
    color: "#ef698b",
    description: "H / RB: restore 45 health.",
  },
  honeycomb: {
    name: "Honeycomb",
    stack: 20,
    color: "#e9b957",
    description: "Sweet wax comb from a broken beehive. Use from your backpack to restore 25 health.",
  },
  arrow: {
    name: "Arrow",
    stack: 99,
    color: "#ddd5ae",
    description: "Consumed when fired; recover from ground or enemy loot.",
  },
  discarded_golden_ring:{name:'Discarded golden ring',stack:1,rarity:'rare',color:'#efbf50',sellPrice:0,description:'A thin gold band, polished by the tide. Its inscription has worn away.'},
  shovel:{name:'Garden shovel',slot:'hand1',twoHanded:true,utility:true,stack:1,supplyOnly:true,color:'#b5c7c2',description:'Equip and press Attack on grass, earth or sand to dig in front of you.'},
  sapphire:{name:'Sapphire',base:'trinket',trinket:true,maxMana:25,manaRegen:2,sellPrice:60,stack:1,supplyOnly:true,rarity:'rare',color:'#589cfc',description:'Socket into gear for +25 mana and +2 mana per second.'},
  cup_of_tea: {name:'Cup of tea',stack:1,supplyOnly:true,color:'#dbb77c',description:'Freshly brewed in the Villa kitchen.'},
  fruit: {
    name: "Sweet fruit",
    stack: 20,
    color: "#cbbc68",
    description: "Use from the backpack or press T to toss as plant bait.",
  },
  maple_lemonade:{name:'Lemonade',base:'potion',food:true,heal:20,stack:10,color:'#efcd60',artColor:'#efcd60',supplyOnly:true,description:'Restores up to 20 health when used.'},
  maple_hamburger:{name:'Hamburger',base:'potion',food:true,heal:25,stack:10,color:'#bb7136',artColor:'#bb7136',supplyOnly:true,description:'Restores up to 25 health when used.'},
  maple_ice_cream_vanilla:{name:'Vanilla Ice Cream',base:'potion',food:true,heal:30,stack:10,color:'#f4e5bd',artColor:'#f4e5bd',supplyOnly:true,iceCream:true,description:'Restores up to 30 health when used.'},
  maple_ice_cream_chocolate:{name:'Chocolate Ice Cream',base:'potion',food:true,heal:30,stack:10,color:'#976950',artColor:'#976950',supplyOnly:true,iceCream:true,description:'Restores up to 30 health when used.'},
  maple_ice_cream_strawberry:{name:'Strawberry Ice Cream',base:'potion',food:true,heal:30,stack:10,color:'#ce9da3',artColor:'#ce9da3',supplyOnly:true,iceCream:true,description:'Restores up to 30 health when used.'},
  apple: {name:'Apple',food:true,stack:20,color:'#bc4e3c',description:'Eat from your backpack to restore 12 health. Fresh apples can be caught, carried and thrown.'},
  coconut: {
    name: "Coconut",
    stack: 20,
    color: "#c6a36a",
    description: "Eat from the backpack to restore 18 HP.",
  },
  meat: {
    name: "Raw meat",
    stack: 20,
    color: "#d98d73",
    description: "Use from the backpack to toss as plant bait.",
  },
  sword: {
    name: "Keeper sword",
    slot: "hand1",
    damage: 24,
    reach: 76,
    color: "#c9d5d7",
    description: "A balanced blade. Charge to interrupt and shove.",
  },
  starter_sword: {
    base: "sword",
    name: "Starter sword",
    slot: "hand1",
    damage: 18,
    color: "#aebfc0",
    description: "A dependable starter blade.",
  },
  dagger: {
    name: "Jungle knife",
    slot: "hand1",
    damage: 15,
    reach: 54,
    light: true,
    color: "#b7d9ca",
    description: "Light weapon; equip a second in hand 2.",
  },
  starter_dagger: {
    base: "dagger",
    name: "Starter dagger",
    slot: "hand1",
    damage: 12,
    light: true,
    color: "#9fc6b5",
    description: "A light starter blade.",
  },
  shield: {
    name: "Carved shield",
    slot: "hand2",
    armor: 2,
    color: "#9fba85",
    description: "Hold LT / C for better frontal protection. Blocked arrows are recovered.",
  },
  coffin_lid_shield: {
    name: "Coffin-lid shield", base: "shield", slot: "hand2", stack: 1,
    rarity: "unique", bossOnly: true, armor: 8, maxHp: 10, style: "tower",
    color: "#896143", artColor: "#896143",
    description: "Unique crypt boss gear. An iron-bound wooden coffin lid; hold Block for better frontal protection. Pair with the Crypt flame sword to burn enemies and trees.",
  },
  crypt_flame_sword: {
    name: "Crypt flame sword", base: "sword", slot: "hand1", stack: 1,
    rarity: "unique", bossOnly: true, damage: 32, reach: 76,
    color: "#d4bea0", artColor: "#d4bea0", flamingSword: true,
    meleeBurn: { duration: 2, damage: 3 },
    description: "Unique crypt boss gear. Warm steel and restless embers. Landed melee hits burn enemies for 2 seconds (3 damage every half-second); struck trees burn down into normal timber. Misses leave no fire.",
  },
  starter_shield: {
    base: "shield",
    name: "Starter shield",
    slot: "hand2",
    armor: 1,
    color: "#849e7e",
    description: "A simple starter shield.",
  },
  bow: {
    name: "Reed bow",
    slot: "hand1",
    twoHanded: true,
    damage: 18,
    color: "#d9b77c",
    description: "Uses both hands. Hold attack to draw, release to shoot.",
  },
  umbral_bow: {
    base: "bow",
    name: "Violet Wisp Bow",
    slot: "hand1",
    twoHanded: true,
    damage: 29,
    rarity: "rare",
    artColor: "#d744d2",
    color: "#a77ac4",
    style: "umbra",
    description: "A dark recurved bow bound with vivid violet-magenta limbs. Hold to draw; release to fire an arrow.",
  },
  starter_bow: {
    base: "bow",
    name: "Starter bow",
    slot: "hand1",
    twoHanded: true,
    damage: 14,
    color: "#c6a46c",
    description: "A simple bow with starter arrows in the lobby chest.",
  },
  hat: { name: "Scout hat", slot: "head", armor: 2, color: "#ceb379" },
  santa_hat: { name: "Santa hat", slot: "head", armor: 2, color: "#e45b5b", style: "santa", description: "A bright winter cap with a snowy pom-pom." },
  krampus_whip: { name: "Krampus's whip", base: "sword", slot: "hand1", damage: 29, reach: 112, color: "#d35b54", style: "whip", description: "A braided lash that coils, unfurls and cracks through a wide arc." },
  shoulder_armor: {
    name: "Leather shoulder guards",
    slot: "shoulders",
    armor: 2,
    color: "#997044",
    description: "A pair of fitted leather pauldrons.",
  },
  armor: { name: "Bark vest", slot: "chest", armor: 4, color: "#997d50" },
  gloves: {
    name: "Thorned gloves",
    slot: "gloves",
    armor: 1,
    punch: 8,
    color: "#9fc27b",
    description: "+8 unarmed damage.",
  },
  pants: { name: "Trail trousers", slot: "pants", armor: 2, color: "#809e94" },
  boots: {
    name: "Vine boots",
    slot: "feet",
    armor: 2,
    rootResist: true,
    color: "#7fac69",
    description: "Resist the biting plant’s root slow.",
  },
  cape: { name: "Traveller cape", slot: "cape", armor: 2, color: "#985bad" },
  // Keeper reference rewards. keeper_band retains its save ID but is an amulet.
  keeper_crown: {name:'Crown of Second Growth',base:'hat',slot:'head',style:'horned',armor:4,magnet:8,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#493e49',description:'A crown of dead branching wood, hung with cyan beads and amber keepsakes.'},
  keeper_robes: {name:'Cloak of Many Paths',base:'armor',slot:'chest',style:'robe',armor:6,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#087b79',description:'Layered teal robes with red binding, a high wrapped collar and hanging parchment story charms.'},
  keeper_sash: {name:'Sash of Remnants',base:'pants',slot:'pants',style:'plain',armor:4,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#163f43',description:'A dark leather belt of pockets, with a warm gold buckle and teal, red-bound parchment panels.'},
  keeper_staff: {name:'Staff of Returning',base:'staff',slot:'hand1',eitherHand:true,magic:true,damage:20,manaCost:10,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#493e49',description:'A one-handed dark branch staff with an amber tip and dangling bells. Uses the normal staff healing and melee abilities.'},
  keeper_blade: {name:'Blade of Quiet Futures',base:'sword',slot:'hand1',damage:28,reach:76,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#a5e4ed',description:'A cyan-silver longsword with a dark branching guard and amber pommel. Can be equipped in either hand.'},
  keeper_band: {name:'Amulet of Open Doors',base:'charm',slot:'neck',armor:2,magnet:12,stack:1,rarity:'rare',questReward:true,color:'#68aaff',artColor:'#40cbe6',description:'A bright cyan gemstone pendant in a dark engraved setting, suspended from a gold chain.'},
  wand: {
    name: "Glimmer wand",
    slot: "hand1",
    magic: true,
    damage: 22,
    manaCost: 12,
    color: "#90baff",
    description:
      "Release attack to cast 7 squares. Hold for a larger, harder-hitting bolt; range and speed stay fixed.",
  },
  staff: {
    name: "Ashen staff", slot: "hand1", magic: true, damage: 18, manaCost: 10,
    color: "#9d7cc8", description: "Heals allies at range; strikes enemies up close or when mana is empty.",
  },
  starter_wand: {
    base: "wand",
    name: "Starter wand",
    slot: "hand1",
    magic: true,
    damage: 16,
    manaCost: 10,
    color: "#86b5df",
    description: "A simple wand for learning to cast.",
  },
  necromancer_wand: {
    base: "wand",
    name: "Necromancer wand",
    slot: "hand1",
    magic: true,
    damage: 24,
    manaCost: 12,
    color: "#9b7bd4",
    artColor: "#cf8cff",
    rarity: "unique",
    description: "Set piece · channels the bond with a summoned skeleton.",
  },
  necromancer_dagger: {
    base: "dagger",
    name: "Necromancer dagger",
    slot: "hand1",
    damage: 22,
    light: true,
    color: "#8fd3bd",
    artColor: "#b36de0",
    rarity: "unique",
    description: "Set piece · its edge carries a whisper from beyond the veil.",
  },
  friendship_wand: { name: "Friendship wand", slot: "hand1", magic: true, friendship: true, damage: 1, manaCost: 0, rarity: "gm", gmOnly: true, color: "#ff8fc8", artColor: "#ffb4df", description: "GM item · charm up to six living enemies as companions." },
  sword_of_a_thousand_truths: { name: "Sword of a Thousand Truths", slot: "hand1", damage: 1000, rarity: "gm", gmOnly: true, color: "#ff8fc8", artColor: "#fff0ff", truthSword: true, description: "GM item · enormous, glowing, and leaves a truth trail on every swing." },
  fire_wand: {
    base: "wand",
    name: "Cinder wand",
    slot: "hand1",
    magic: true,
    spellType: "fire",
    damage: 28,
    manaCost: 14,
    color: "#f18b45",
    artColor: "#ff7938",
    rarity: "unique",
    style: "flame",
    variant: 1,
    description:
      "Fireballs ignite enemies for 2 seconds, dealing damage over time.",
  },
  ice_wand: {
    base: "wand", name: "Frost wand", slot: "hand1", magic: true,
    spellType: "ice", damage: 24, manaCost: 14, color: "#9beaff",
    artColor: "#7edcff", rarity: "unique", variant: 2,
    description: "Ice bolts have a chance to freeze enemies on hit.",
  },
  dark_lord_wand: {
    base: 'wand', name: 'He Who Shall Not Be Named’s Wand', slot: 'hand1',
    magic: true, damage: 40, manaCost: 18, stack: 1, sockets: 2, rarity: 'unique', bossOnly: true,
    color: '#74ec3b', spellColor: '#74ec3b', artColor: '#eee8ce', curseEyeColor: '#f64256',
    description: 'A pale wand with a carved grip. Its green curses turn your eyes red while you hold it.',
  },
  nocturne_lord_robe: {
    base: 'armor', name: 'Dark Lord’s robes', slot: 'chest', style: 'robe', stack: 1,
    npcOnly: true, bossOnly: true, rarity: 'unique', artColor: '#222e30', color: '#222e30', trimColor: '#637770',
    description: 'Weathered dark robes edged in moss-gray binding.',
  },
  charm: {
    name: "Amber charm",
    slot: "neck",
    magnet: 30,
    color: "#ffcc6c",
    description:
      "An amber pendant; attracts supplies from farther away. Worn around the neck.",
  },
};
export const RARITIES = {
  common: "#d2d8d2",
  uncommon: "#79d88b",
  rare: "#68aaff",
  unique: "#c58bfa",
  legendary: "#ffad4f",
  mythical: "#ff6474",
  gm: "#ff8fc8",
};
ITEMS.mystery_score={name:'Stolen organ score',stack:1,color:'#e9d8aa',description:'A mystery clue. Return to the phantom organ beside the board.'};
for(const [id,name,bonus]of [['gallery_medallion','Gallery detective medallion',{armor:3}],['phantom_charm','Phantom melody charm',{maxMana:25}],['miners_keepsake','Miner’s lucky keepsake',{damageBonus:4}]])ITEMS[id]={name,base:'charm',slot:'neck',stack:1,rarity:'unique',color:'#c58bfa',artColor:({gallery_medallion:'#d1b16c',phantom_charm:'#72c9c0',miners_keepsake:'#db9662'})[id],...bonus,description:'Special reward for solving a two-part mystery.'};
const gearVariants = [
  ['tattered_cape','Wayfarer’s tattered cape','cape','rare','#aa6855',{armor:4},'tattered'],
  ['short_cape','Scout’s half cape','cape','common','#579f91',{armor:2},'short'],
  ['pointed_cape','Swiftwing pointed cape','cape','rare','#597fac',{armor:4},'pointed'],
  [
    "cinder_wand",
    "Cinder wand",
    "wand",
    "unique",
    "#ff7938",
    { damage: 28, manaCost: 14, spellType: "fire" },
    "flame",
  ],
  [
    "storm_wand",
    "Stormglass wand",
    "wand",
    "rare",
    "#80dfea",
    { damage: 32, manaCost: 15, stormglass:true, spellColor:'#80dfea', description:'Charged bolts may arc to two nearby enemies. Hold aim to mark a circle, then hold cast to call repeated lightning down on enemies inside.' },
    "crystal",
  ],
  [
    "violet_wand",
    "Violet star wand",
    "wand",
    "unique",
    "#d08af4",
    { damage: 40, manaCost: 18 },
    "star",
  ],
  [
    "sun_wand",
    "Sunheart wand",
    "wand",
    "legendary",
    "#ffc164",
    { damage: 52, manaCost: 20 },
    "sun",
  ],
  [
    "moss_cape",
    "Mossweave cape",
    "cape",
    "rare",
    "#579f7e",
    { armor: 4 },
    "leaf",
  ],
  [
    "night_cape",
    "Nightfall cape",
    "cape",
    "unique",
    "#7869bd",
    { armor: 6 },
    "night",
  ],
  [
    "dawn_cape",
    "Dawnkeeper cape",
    "cape",
    "legendary",
    "#d3a46a",
    { armor: 8 },
    "gold",
  ],
  ["linen_cap", "Linen cap", "hat", "common", "#baa988", { armor: 1 }, "cap"],
  [
    "leather_hood",
    "Tracker hood",
    "hat",
    "rare",
    "#4d8e7c",
    { armor: 4, magnet: 8 },
    "hood",
  ],
  [
    "moon_circlet",
    "Moon circlet",
    "hat",
    "unique",
    "#ad86d0",
    { armor: 5, magnet: 18 },
    "circlet",
  ],
  [
    "horned_helm",
    "Horned crown",
    "hat",
    "legendary",
    "#a5a6bc",
    { armor: 8, punch: 5 },
    "horned",
  ],
  [
    "iron_coif",
    "Iron coif",
    "hat",
    "common",
    "#9ca9a5",
    { armor: 3 },
    "helmet",
  ],
  [
    "jungle_mask",
    "Jungle mask",
    "hat",
    "rare",
    "#628554",
    { armor: 4, poisonResist: 1 },
    "mask",
  ],
  [
    "moon_helm",
    "Moonsteel helm",
    "hat",
    "unique",
    "#9baacb",
    { armor: 6 },
    "fullhelm",
  ],
  [
    "sun_crown",
    "Sun crown",
    "hat",
    "legendary",
    "#e8b84e",
    { armor: 8, punch: 3 },
    "crown",
  ],
  [
    "fern_pauldron",
    "Fern pauldrons",
    "shoulder_armor",
    "rare",
    "#5d9365",
    { armor: 4, rootResist: true },
    "leaf",
  ],
  [
    "moon_shoulders",
    "Moonsteel pauldrons",
    "shoulder_armor",
    "unique",
    "#9294c9",
    { armor: 6 },
    "moon",
  ],
  [
    "sun_shoulders",
    "Sunforged pauldrons",
    "shoulder_armor",
    "legendary",
    "#d6a346",
    { armor: 8, poisonResist: 1 },
    "sun",
  ],
  [
    "linen_shirt",
    "Linen shirt",
    "armor",
    "common",
    "#bfb292",
    { armor: 2 },
    "shirt",
  ],
  [
    "hunter_coat",
    "Hunter coat",
    "armor",
    "rare",
    "#54846e",
    { armor: 6 },
    "coat",
  ],
  [
    "sun_plate",
    "Sunforged plate",
    "armor",
    "unique",
    "#c9a159",
    { armor: 8, punch: 3 },
    "plate",
  ],
  [
    "ember_robe",
    "Ember robe",
    "armor",
    "legendary",
    "#b9584f",
    { armor: 10, poisonResist: 1 },
    "robe",
  ],
  [
    "cloth_wraps",
    "Hand wraps",
    "gloves",
    "common",
    "#c6b89b",
    { armor: 1, punch: 2 },
    "wraps",
  ],
  [
    "iron_gauntlets",
    "Iron gauntlets",
    "gloves",
    "rare",
    "#7da6b3",
    { armor: 3, punch: 7 },
    "gauntlets",
  ],
  [
    "thorn_fists",
    "Briar fists",
    "gloves",
    "unique",
    "#658d47",
    { armor: 3, punch: 12 },
    "spiked",
  ],
  [
    "sun_grips",
    "Sun grips",
    "gloves",
    "legendary",
    "#dc9d45",
    { armor: 5, punch: 18 },
    "sun",
  ],
  [
    "linen_pants",
    "Linen trousers",
    "pants",
    "common",
    "#ab9c8a",
    { armor: 1 },
    "plain",
  ],
  [
    "ranger_pants",
    "Ranger leggings",
    "pants",
    "rare",
    "#648173",
    { armor: 4 },
    "striped",
  ],
  [
    "scale_pants",
    "Scale leggings",
    "pants",
    "unique",
    "#6d91ad",
    { armor: 6, rootResist: true },
    "scales",
  ],
  [
    "ash_greaves",
    "Ash greaves",
    "pants",
    "legendary",
    "#a36976",
    { armor: 8, poisonResist: 1 },
    "plated",
  ],
  [
    "sandals",
    "Trail sandals",
    "boots",
    "common",
    "#b09165",
    { armor: 1 },
    "sandals",
  ],
  [
    "ranger_boots",
    "Ranger boots",
    "boots",
    "rare",
    "#487764",
    { armor: 3, rootResist: true },
    "tall",
  ],
  [
    "moon_steps",
    "Moon steps",
    "boots",
    "unique",
    "#9577b5",
    { armor: 4, magnet: 12 },
    "moon",
  ],
  [
    "volcano_boots",
    "Volcano boots",
    "boots",
    "legendary",
    "#c17745",
    { armor: 6, rootResist: true, poisonResist: 1 },
    "flame",
  ],
  [
    "iron_sword",
    "Iron longsword",
    "sword",
    "rare",
    "#a5bccb",
    { damage: 30 },
    "long",
  ],
  [
    "moon_blade",
    "Moon blade",
    "sword",
    "unique",
    "#b399e0",
    { damage: 37 },
    "crescent",
  ],
  [
    "sun_blade",
    "Sunbreaker",
    "sword",
    "legendary",
    "#f2bd61",
    { damage: 46 },
    "broad",
  ],
  [
    "bone_dagger",
    "Bone knife",
    "dagger",
    "rare",
    "#d1c6a5",
    { damage: 21 },
    "bone",
  ],
  [
    "thorn_dagger",
    "Thorn fang",
    "dagger",
    "unique",
    "#7fab64",
    { damage: 28 },
    "hook",
  ],
  [
    "star_dagger",
    "Star fang",
    "dagger",
    "legendary",
    "#83c9d4",
    { damage: 35 },
    "star",
  ],
  [
    "iron_shield",
    "Iron kite shield",
    "shield",
    "rare",
    "#91a8b4",
    { armor: 5 },
    "kite",
  ],
  [
    "moon_shield",
    "Moonward",
    "shield",
    "unique",
    "#9872b3",
    { armor: 7 },
    "round",
  ],
  [
    "sun_shield",
    "Sunwall",
    "shield",
    "legendary",
    "#e4b665",
    { armor: 10 },
    "tower",
  ],
  [
    "hunter_bow",
    "Hunter longbow",
    "bow",
    "rare",
    "#72957a",
    { damage: 25 },
    "longbow",
  ],
  [
    "moon_bow",
    "Moonstring",
    "bow",
    "unique",
    "#ac8bd3",
    { damage: 32 },
    "recurve",
  ],
  [
    "sun_bow",
    "Dawnbreak bow",
    "bow",
    "legendary",
    "#e8b75b",
    { damage: 40 },
    "winged",
  ],
];
for (const [id, name, base, rarity, artColor, stats, style] of gearVariants)
  ITEMS[id] = {
    ...ITEMS[base],
    ...stats,
    name,
    base,
    rarity,
    artColor,
    color: RARITIES[rarity],
    style,
    description: "",
    variant: gearVariants.findIndex((v) => v[0] === id) + 1,
  };
ITEMS.storm_wand.description='Charged bolts may arc to two nearby enemies. Aim to mark a circle, then hold cast to call lightning down on enemies inside.';
export const SAFARI_HUNTER_SET = Object.freeze({
  head: "safari_hat", shoulders: "safari_shoulders", chest: "safari_vest", cape: "safari_cape",
  gloves: "safari_gloves", pants: "safari_pants", feet: "safari_boots",
});
for (const [slot, id] of Object.entries(SAFARI_HUNTER_SET)) {
  const base = { head: "hat", shoulders: "shoulder_armor", chest: "armor", cape:"cape",
    gloves: "gloves", pants: "pants", feet: "boots" }[slot];
  ITEMS[id] = {
    name: { head: "Safari pith helmet", shoulders: "Safari epaulettes", cape:"Safari hunter's red-lined cape",
      chest: "Safari pocket vest", gloves: "Safari leather gloves",
      pants: "Safari cargo trousers", feet: "Safari field boots" }[slot],
    base, slot, stack: 1, armor: slot === "chest" ? 3 : 1,
    set: "safari_hunter", style: "safari", rarity: "rare", bossOnly:true,
    color: {head:'#b67b43',shoulders:'#b67b43',chest:'#b67b43',cape:'#303438',gloves:'#543b30',pants:'#71604a',feet:'#49372d'}[slot],
    artColor: {head:'#b67b43',shoulders:'#b67b43',chest:'#b67b43',cape:'#303438',gloves:'#543b30',pants:'#71604a',feet:'#49372d'}[slot],
    description: "Safari hunter set · individually equippable field gear.",
  };
}
ITEMS.safari_cape={...ITEMS.safari_cape,style:'safari',lining:'#893f39',description:'Red-lined field cape · Safari hunter set.'};
export const SAFARI_HUNTER_EQUIPMENT=SAFARI_HUNTER_SET;
export const ALAN_EQUIPMENT=Object.freeze({head:'alan_turtle_helmet',shoulders:'alan_leaf_mantle',chest:'alan_tunic',cape:'alan_leaf_cape',gloves:'alan_wrappings',pants:'alan_trousers',feet:'alan_boots',neck:'alan_medallion',hand1:'alan_jungle_knife'});
export const MARLOW_EQUIPMENT=Object.freeze({head:'marlow_hat',shoulders:'marlow_shoulders',chest:'marlow_vest',cape:'marlow_cape',gloves:'marlow_gloves',pants:'marlow_trousers',feet:'marlow_boots'});
for(const [slot,id,name,base,color,style] of [
 ['head','marlow_hat','Marlow’s broad-brim hat','hat','#b79b63','brim'],
 ['shoulders','marlow_shoulders','Marlow’s leather shoulder straps','shoulder_armor','#755d3e','plain'],
 ['chest','marlow_vest','Marlow’s moss-green trade vest','armor','#657c51','plain'],
 ['cape','marlow_cape','Marlow’s weathered half-cloak','cape','#425b43','short'],
 ['gloves','marlow_gloves','Marlow’s work gloves','gloves','#806947','plain'],
 ['pants','marlow_trousers','Marlow’s trail trousers','pants','#5a5142','plain'],
 ['feet','marlow_boots','Marlow’s road boots','boots','#554535','tall'],
])ITEMS[id]={name,base,slot,style,color,artColor:color,stack:1,npcOnly:true,armor:1,description:'Marlow Moss’s fitted traveling gear.'};
for(const [slot,id,name,base,color,style,armor] of [
 ['head','alan_turtle_helmet','Alan’s turtle-shell helmet','hat','#56763d','turtle',2],
 ['shoulders','alan_leaf_mantle','Wilderness leaf mantle','shoulder_armor','#436b39','wilderness',2],
 ['chest','alan_tunic','Alan’s ragged tunic','armor','#b79357','wilderness',3],
 ['cape','alan_leaf_cape','Wilderness leaf cloak','cape','#3e6035','wilderness',1],
 ['gloves','alan_wrappings','Wilderness wrist wraps','gloves','#655039','wilderness',1],
 ['pants','alan_trousers','Alan’s trail trousers','pants','#9c7140','wilderness',2],
 ['feet','alan_boots','Alan’s trail boots','boots','#654527','wilderness',1],
 ['neck','alan_medallion','Jumanji relic medallion','charm','#a37b48','wilderness',0],
 ['hand1','alan_jungle_knife','Jumanji jungle knife','dagger','#d8d1a0','wilderness',0],
])ITEMS[id]={name,base,slot,stack:1,armor,damage:id==='alan_jungle_knife'?24:undefined,
  rarity:'rare',color,artColor:color,style,alanGear:true,
  description:'Alan’s wilderness gear, fitted to the Oathless Captain humanoid rig.'};
export const RANGER_SET=['ranger_hood','ranger_jacket','ranger_bracers','ranger_trailboots','ranger_quiver'];
for(const [id,name,base,slot,stats] of [
 ['ranger_hood','Ranger hood','hat','head',{bowDamage:.10}],
 ['ranger_jacket','Ranger jacket','armor','chest',{armor:3,bowDamage:.10}],
 ['ranger_bracers','Ranger bracers','gloves','gloves',{bowDrawSpeed:.25}],
 ['ranger_trailboots','Ranger trail boots','boots','feet',{speedBonus:.08,arrowSpeed:.15}],
 ['ranger_quiver','Ranger quiver','quiver','back',{bowDrawSpeed:.2,arrowSpeed:.1}],
])ITEMS[id]={name,base,slot,stack:1,rarity:'rare',color:'#79a56b',artColor:'#789253',set:'ranger',...stats,description:`${base==='quiver'?'Back-slot quiver · arrows travel 10% faster · bow charges 20% faster. Ranger set · 3 pieces: three-arrow spread for one arrow. 5 pieces: Tame companion (R / RB).':'Ranger set · 3 pieces: three-arrow spread for one arrow. 5 pieces: Tame companion (R / RB).'}`};
ITEMS.leather_quiver={name:'Leather quiver',base:'quiver',slot:'back',stack:1,rarity:'common',color:'#b68a5d',artColor:'#9d724d',bowDrawSpeed:.2,arrowSpeed:.1,description:'Back-slot archery gear · arrows travel 10% faster · bow charges 20% faster.'};
ITEMS.starter_quiver={name:'Starter quiver',base:'quiver',slot:'back',stack:1,rarity:'common',color:'#b68a5d',artColor:'#9d724d',bowDrawSpeed:.2,arrowSpeed:.1,description:'Back-slot archery gear · arrows travel 10% faster · bow charges 20% faster. Uses ordinary arrows automatically.'};
// Enemy costume pieces use the same fitted humanoid equipment system. They are
// deliberately outside random loot pools; the warlock's existing rewards stay intact.
export const REAPER_EQUIPMENT=Object.freeze({head:'reaper_hood',chest:'reaper_chest',gloves:'reaper_gloves',pants:'reaper_skirt',cape:'deaths_shroud',hand1:'reaper_scythe',hand2:'occupied'});
ITEMS.scythe={name:'Harvest scythe',base:'scythe',slot:'hand1',twoHanded:true,damage:26,reach:76,stack:1,rarity:'rare',color:'#bdc8c4',artColor:'#bdc8c4',description:'A two-handed curved blade with sweeping scythe attacks.'};
ITEMS.skeleton_long_axe={name:'Skeleton long axe',base:'sword',slot:'hand1',twoHanded:true,damage:24,reach:84,stack:1,npcOnly:true,style:'long_axe',color:'#c5c5b8',artColor:'#c5c5b8',description:'A long two-handed bone axe for skeletons.'};
ITEMS.reaper_scythe={...ITEMS.scythe,name:"Reaper's scythe",damage:34,rarity:'unique',reaperGear:true,description:'The long crescent blade of the Grim Reaper. Sweep, return, and reap.'};
for(const [id,name,base,slot,armor]of [['reaper_hood','Skullface cowl','hat','head',4],['reaper_chest','Reaper ribcage vestment','armor','chest',7],['reaper_gloves','Skeletal gloves','gloves','gloves',3],['reaper_skirt','Reaper robe skirt','pants','pants',5]])ITEMS[id]={name,base,slot,armor,stack:1,rarity:'unique',reaperGear:true,color:'#81858f',artColor:'#30323b',description:'Dark cloth and old ivory, fitted to the humanoid rig.'};
export const REAPER_SET=Object.freeze(['reaper_hood','reaper_chest','reaper_gloves','reaper_skirt','deaths_shroud','reaper_scythe']);
ITEMS.deaths_shroud={name:"Death's Shroud",base:'cape',slot:'cape',style:'tattered',armor:3,stack:1,rarity:'unique',reaperGear:true,color:'#81858f',artColor:'#30323b',description:'A dark flowing cape from the Grim Reaper set.'};
export const RAINWRIGHT_EQUIPMENT=Object.freeze({head:'rainwright_mask',shoulders:'rainwright_plumage',chest:'rainwright_vestment',gloves:'rainwright_bindings',pants:'rainwright_wrap',feet:'rainwright_sandals',cape:'rainwright_cape',hand1:'rainwright_staff'});
for(const [slot,id]of Object.entries(RAINWRIGHT_EQUIPMENT)){
 const base={head:'hat',shoulders:'shoulder_armor',chest:'armor',gloves:'gloves',pants:'pants',feet:'boots',cape:'cape',hand1:'staff'}[slot];
 ITEMS[id]={name:{head:'Rainwright bronze mask',shoulders:'Rainkeeper feather mantle',chest:'Rainwright woven vestment',gloves:'Rainwright brass bindings',pants:'Rainwright split wrap',feet:'Rainkeeper sandals',cape:'Rainkeeper teal cloak',hand1:'Rainwheel crozier'}[slot],base,slot,stack:1,npcOnly:true,rainwrightGear:true,rarity:'unique',color:'#d2a65e',trimColor:'#c49a56',artColor:{head:'#bc8a48',shoulders:'#377f7d',chest:'#356d73',gloves:'#b58a54',pants:'#294552',feet:'#826346',cape:'#285561',hand1:'#bd914e'}[slot],style:{head:'rainwright',chest:'robe',gloves:'wraps',feet:'sandals',cape:'tattered'}[slot],description:'Custom equipment fitted to the Rainwright humanoid rig. Not part of random loot.',...(slot==='hand1'?{magic:true,damage:20,manaCost:10}:{})};
}
export const WARLOCK_EQUIPMENT=Object.freeze({head:'warlock_hood',neck:'warlock_sigil',shoulders:'warlock_mantle',chest:'warlock_robe',gloves:'warlock_gloves',pants:'warlock_trousers',feet:'warlock_boots',cape:'warlock_cape',hand1:'warlock_staff'});
for(const [slot,id]of Object.entries(WARLOCK_EQUIPMENT)){
 const base={head:'hat',neck:'charm',shoulders:'shoulder_armor',chest:'armor',gloves:'gloves',pants:'pants',feet:'boots',cape:'cape',hand1:'staff'}[slot];
 ITEMS[id]={name:{head:'Warlock cowl',neck:'Gravebound sigil',shoulders:'Bone mantle',chest:'Warlock ritual robe',gloves:'Ritual gloves',pants:'Warlock trousers',feet:'Gravewalker boots',cape:'Warlock vestment',hand1:'Warlock skull staff'}[slot],base,slot,stack:1,npcOnly:true,warlockGear:true,rarity:'unique',color:'#a176c1',artColor:{head:'#593568',neck:'#81ceb1',shoulders:'#bdb394',chest:'#5d396f',gloves:'#393047',pants:'#35293f',feet:'#382d39',cape:'#432952',hand1:'#ac9270'}[slot],style:{head:'hood',chest:'robe',gloves:'wraps',feet:'tall',cape:'tattered'}[slot],description:'Custom equipment worn by the purple warlock. Not part of random loot.',...(slot==='hand1'?{magic:true,damage:18,manaCost:10}:{})};
}
export const RASPUTIN_EQUIPMENT=Object.freeze({head:'rasputin_hood',neck:'rasputin_sigil',shoulders:'rasputin_mantle',chest:'rasputin_robe',gloves:'rasputin_gloves',pants:'rasputin_trousers',feet:'rasputin_boots',cape:'rasputin_cape',hand1:'rasputin_telequary'});
for(const [slot,id]of Object.entries(RASPUTIN_EQUIPMENT)){
 if(slot==='hand1')continue;
 const base={head:'hat',neck:'charm',shoulders:'shoulder_armor',chest:'armor',gloves:'gloves',pants:'pants',feet:'boots',cape:'cape'}[slot];
 const color={head:'#31412c',neck:'#6fbd45',shoulders:'#46553a',chest:'#425637',gloves:'#38382f',pants:'#34382f',feet:'#403a31',cape:'#303c2c'}[slot];
 ITEMS[id]={name:{head:'Rasputin’s deepwood hood',neck:'Green reliquary clasp',shoulders:'Serpent mantle',chest:'Deepwood ritual robe',gloves:'Ritual hand wraps',pants:'Robe leggings',feet:'Gravewalker boots',cape:'Green-lined shroud'}[slot],base,slot,stack:1,npcOnly:true,warlockGear:true,rasputinGear:true,rarity:'unique',color,artColor:color,style:{head:'hood',chest:'robe',gloves:'wraps',feet:'tall',cape:'tattered'}[slot],description:'Custom moss-and-emerald gear fitted for Rasputin.'};
}
// Rare discoveries unique to supply chests in each environment.
for(const [id,name,color,bonus,description] of [
 ['fern_pendant','Fern pendant','#8fb779',{armor:2},'Woodland charm · +2 armor.'],
 ['sunstone_pendant','Sunstone pendant','#d7b568',{bowDamage:.08},'Desert charm · +8% bow damage.'],
 ['snowflake_pendant','Snowflake pendant','#b5e5ef',{armor:3},'Winter charm · +3 armor.'],
 ['hearth_pendant','Hearth pendant','#c99777',{bowDrawSpeed:.12},'Homestead charm · 12% faster bow draw.'],
 ['jade_pendant','Jade pendant','#83d4b9',{arrowSpeed:.12},'Temple charm · 12% faster arrows.'],
])ITEMS[id]={name,base:'charm',slot:'neck',stack:1,rarity:'uncommon',color,artColor:color,...bonus,description,supplyOnly:true};
// Five distinct Queen drops. The remaining outfit pieces are enemy costume only.
export const BANSHEE_SET=Object.freeze(['banshee_bow','banshee_quiver','banshee_hood','banshee_cape','banshee_shoulders']);
export const SUCCUBUS_DROPS=Object.freeze(['succubus_horns','succubus_whip','succubus_wings']);
export const GHOST_EQUIPMENT=Object.freeze({head:'ghost_hood',chest:'ghost_robe',gloves:'ghost_gloves',pants:'ghost_mist',cape:'ghost_cape'});
export const GHOST_DROPS=Object.freeze(Object.values(GHOST_EQUIPMENT));
for(const [id,name,base,slot,flags,description]of [
 ['ghost_hood','Ghost hood','hat','head',{spectralHood:true,spectralEyes:true},'A pale hood with glowing spectral eyes and a small eye trail.'],
 ['ghost_robe','Ghost robe','armor','chest',{spectralRobe:true},'Pale torn cloth from a restless cemetery ghost.'],
 ['ghost_claws','Ghost claws','gloves','gloves',{spectralClaws:true,damage:2},'Long, curved spectral fingers.'],
 ['ghost_gloves','Ghost gloves','gloves','gloves',{spectralHands:true},'Pale spectral gloves form luminous, tapered ghost hands.'],
 ['ghost_mist','Ghost mist wraps','pants','pants',{spectralLegs:true},'Your legs dissolve into drifting wisps. A visual effect; your footing and collision stay the same.'],
 ['ghost_cape','Spectral cape','cape','cape',{},'A ragged pale cape that trails like haunted mist.'],
])ITEMS[id]={name,base,slot,style:id==='ghost_cape'?'spectral':'ghost',color:'#b8d9c4',artColor:'#b8d9c4',rarity:'rare',stack:1,armor:1,...flags,bossOnly:true,description};
ITEMS.imp_horns={name:'Imp bone horns',base:'hat',slot:'head',color:'#d6bd87',artColor:'#d6bd87',style:'succubus_horns',coversHair:false,hornsPalette:{ink:'#382325',base:'#b39164',light:'#e9d3a1',trim:'#8c493b'},stack:1,rarity:'unique',npcOnly:true};
ITEMS.fairy_wings={name:'Dewglass wings',base:'shoulder_armor',slot:'shoulders',style:'fairy_wings',humanoidWings:true,wingShape:'dragonfly',wingFlight:true,color:'#89eee3',artColor:'#89eee3',stack:1,rarity:'unique',npcOnly:true,description:'Four transparent wings with luminous veins that shimmer as they turn.'};
ITEMS.imp_wings={name:'Imp ember wings',base:'shoulder_armor',slot:'shoulders',color:'#c54e3a',artColor:'#c54e3a',style:'bat_wings',humanoidWings:true,wingShape:'upright',wingPalette:{ink:'#401c29',base:'#b63d38',dark:'#702939',light:'#ef8251',bone:'#dba475'},stack:1,rarity:'unique',npcOnly:true};
export const SUCCUBUS_EQUIPMENT=Object.freeze({head:'succubus_horns',hand1:'succubus_whip',shoulders:'succubus_wings',chest:'succubus_cuirass',gloves:'succubus_bracers',pants:'succubus_legguards',feet:'succubus_boots'});
for(const [id,name,base,slot,color,style,stats]of [
 ['succubus_horns','Succubus horns','hat','head','#873f54','succubus_horns',{armor:3,coversHair:false,description:'Curved crimson horns that leave your hair uncovered. Dropped by succubi.'}],
 ['succubus_whip','Succubus thorn whip','sword','hand1','#974863','whip',{damage:25,reach:112,description:'A rose-braided lash with a long, snapping reach. Does not charm players.'}],
 ['succubus_wings','Succubus wings','shoulder_armor','shoulders','#564065','bat_wings',{armor:2,humanoidWings:true,wingShape:'upright',wingFlight:true,description:'Hold Jump to rise and hover on articulated bat wings. Release to descend. Worn in the shoulder slot; no tail.'}],
 ['succubus_cuirass','Velvet cuirass','armor','chest','#443343','plate',{armor:2,npcOnly:true}],
 ['succubus_bracers','Gilded bracers','gloves','gloves','#b79562','gauntlets',{npcOnly:true}],
 ['succubus_legguards','Velvet legguards','pants','pants','#3a2939','plated',{npcOnly:true}],
 ['succubus_boots','Velvet boots','boots','feet','#312535','tall',{npcOnly:true}],
])ITEMS[id]={name,base,slot,color,artColor:color,style,stack:1,rarity:'unique',...stats,...(SUCCUBUS_DROPS.includes(id)?{bossOnly:true}:{})};
export const BANSHEE_EQUIPMENT=Object.freeze({hand1:'banshee_bow',hand2:'occupied',back:'banshee_quiver',head:'banshee_hood',cape:'banshee_cape',shoulders:'banshee_shoulders',chest:'banshee_cuirass',gloves:'banshee_bracers',pants:'banshee_legguards',feet:'banshee_boots'});
for(const [id,name,base,slot,color,style,stats] of [
 ['banshee_bow','Banshee frost bow','bow','hand1','#8dafbf','recurve',{damage:30,ranged:true,twoHanded:true}],
 ['banshee_quiver','Banshee quiver','quiver','back','#453349','bone',{bowDrawSpeed:.2,arrowSpeed:.1}],
 ['banshee_hood','Banshee hood','hat','head','#5c3046','banshee',{armor:3}],
 ['banshee_cape','Banshee torn cape','cape','cape','#382534','tattered',{armor:2}],
 ['banshee_shoulders','Banshee skull shoulders','shoulder_armor','shoulders','#7a8d99','skulls',{armor:3}],
 ['banshee_cuirass','Queen\u2019s cuirass','armor','chest','#453445','banshee',{armor:4}],
 ['banshee_bracers','Queen\u2019s bracers','gloves','gloves','#403344','gauntlets',{}],
 ['banshee_legguards','Queen\u2019s legguards','pants','pants','#352c39','plated',{}],
 ['banshee_boots','Queen\u2019s armored boots','boots','feet','#352c39','tall',{}],
])ITEMS[id]={name,base,slot,artColor:color,color,style,stack:1,rarity:'unique',bansheeGear:true,...stats,...(BANSHEE_SET.includes(id)?{bossOnly:true,description:'Banshee set \u00b7 dropped by the Banshee Queen. 2 pieces: arrows have a 20% freeze chance (1.5s). 5 pieces: cosmetic icy footsteps.'}:{npcOnly:true,description:'Custom fitted armor worn by the Banshee Queen.'})};
// Regional gear added by the loot-progression expansion. Each piece has a
// distinct native-pixel silhouette and a narrow role so upgrades are legible.
ITEMS.waykeeper_shield={name:'Waykeeper Buckler',base:'shield',slot:'hand2',stack:1,rarity:'rare',armor:4,speedBonus:.04,style:'waykeeper',color:'#638776',artColor:'#527b68',description:'A light shield with a little extra travel speed. +4% move speed; Hold Block for better frontal protection.'};
ITEMS.bastion_shield={name:'Bastion Ward',base:'shield',slot:'hand2',stack:1,rarity:'unique',armor:7,maxHp:8,guardBreakResist:.3,style:'bastion',color:'#627e91',artColor:'#718f9a',description:'A layered stone-and-steel guard. +8 maximum health. A successful block braces you for 0.75 sec; the next hit that gets through deals 30% less damage.'};
ITEMS.arcanist_circlet={name:'Arcanist Circlet',base:'hat',slot:'head',stack:1,rarity:'rare',armor:2,maxMana:10,style:'circlet',color:'#453c69',artColor:'#7361a6',set:'arcanist',description:'A deep-violet circlet set with a small moonstone. +10 maximum mana.'};
ITEMS.arcanist_robe={name:'Arcanist Robe',base:'armor',slot:'chest',stack:1,rarity:'rare',armor:3,manaRegen:.4,style:'arcanist',color:'#38334f',artColor:'#554c78',set:'arcanist',description:'A dark blue-violet robe with a teal clasp. +0.4 mana/sec.'};
ITEMS.arcanist_gloves={name:'Arcanist Gloves',base:'gloves',slot:'gloves',stack:1,rarity:'rare',armor:1,spellDamage:2,style:'arcanist',color:'#655779',artColor:'#74628f',set:'arcanist',description:'Soft gloves with a bright blue stitch at the knuckles. +2 spell damage.'};
ITEMS.mender_focus={name:'Mender Focus',base:'wand',slot:'hand1',stack:1,rarity:'rare',magic:true,healing:true,healingAmount:30,healingHot:true,healingHotAmount:4,damage:0,manaCost:14,sockets:1,maxHp:0,style:'mender',color:'#66c9af',artColor:'#67bca4',description:'A focused healing bolt restores 30 health (45 fully charged) to an ally and leaves 4 healing/sec for 3 seconds.'};
ITEMS.groveheart_focus={name:'Groveheart Focus',base:'wand',slot:'hand1',stack:1,rarity:'unique',magic:true,healing:true,healingAmount:30,healingHot:true,healingHotAmount:5,healingSplashRadius:42,healingSplashAmount:16,damage:0,manaCost:18,sockets:1,maxHp:0,style:'groveheart',color:'#5aa783',artColor:'#61bd8a',description:'A charged leaf-crystal focus. Heals the struck ally for 30 (45 fully charged), allies within 42 units for 16, and grants each 5 healing/sec for 3 seconds.'};
ITEMS.bogglass_charm={name:'Bogglass Charm',base:'charm',slot:'neck',stack:1,rarity:'rare',maxMana:10,manaRegen:.4,poisonResist:.25,style:'bogglass',color:'#4c9589',artColor:'#4d9c8d',description:'A green glass drop set in a reed-wrapped frame. +10 maximum mana, +0.4 mana/sec, and 25% poison resistance.'};
ITEMS.wayfinder_quiver={name:'Wayfinder Quiver',base:'quiver',slot:'back',stack:1,rarity:'rare',bowDrawSpeed:.1,arrowSpeed:.2,style:'dunewind',color:'#b98b53',artColor:'#ae7946',description:'A narrow desert quiver for long shots. Arrows travel 20% faster; bows draw 10% faster.'};
export const ARCANIST_SET=Object.freeze(['arcanist_circlet','arcanist_robe','arcanist_gloves']);
Object.assign(ITEMS,CHRISTMAS_ITEMS,SKELETON_ARMOR_ITEMS,DEATH_EATER_MASKS,PIRATE_CAPTAIN_GEAR,REDWOOD_ITEMS,HOLIDAY_ITEMS,NOTHING_ITEMS,MUSEUM_RELIC_ITEMS,MYSTERY_MACHINE_ITEMS,REEDWATCH_GEAR);
Object.assign(ITEMS,moonsteelItems);
for(const item of Object.values(ITEMS))if(item.reaperGear||item.warlockGear)item.bossOnly=true;
for(const id of ['pirate_captain_hat','pirate_captain_coat','pirate_hand_hook','fancy_rapier','necromancer_dagger','necromancer_wand','krampus_whip'])ITEMS[id].bossOnly=true;
for(const [color,base,trim] of [['yellow','#c69e3c','#423c35'],['green','#347256','#b9c4b1'],['red','#943e39','#d1a65d'],['blue','#3e618f','#b59b6e']])ITEMS['hogwarts_scarf_'+color]={name:'Hogwarts scarf · '+color,base:'scarf',slot:'back',scarf:[base,trim],stack:1,supplyOnly:true,rarity:'uncommon',color:base,artColor:base,description:'A '+color+' house scarf worn in the back slot. Two cloth tails sway and flap as you move.'};
export const GEAR_SETS={
 hogwarts:{name:'Hogwarts Uniform',groups:[['hogwarts_student_robes'],['hogwarts_trousers'],['hogwarts_shoes'],['hogwarts_cuffs']],three:{maxMana:10},full:{manaRegen:1},threeText:'+10 maximum mana',fullText:'Regenerate 1 mana/sec'},
 santa:{name:'Christmas Spirit',groups:Object.values(SANTA_EQUIPMENT).map(id=>[id]),full:{icySteps:1,christmasSpirit:1},fullText:'Christmas Spirit: icy footprints and an occasional festive sparkle.'},
 alan:{name:'Jumanji Wilderness',groups:Object.values(ALAN_EQUIPMENT).map(id=>[id]),full:{jumanjiVines:1},
   fullText:'Jungle’s call: Jumanji jungle knife hits summon grasping vines every 12 seconds, holding a monster for 2 seconds and healing you for 8.'},
 reaper:{name:'Death',groups:REAPER_SET.map(id=>[id]),three:{deathSteps:1},full:{reaperDamage:20,reaperLifeSteal:.05},threeText:'Black soul particles follow your footsteps',fullText:"Reaper's Scythe: glowing blade, +20 damage and 5% life steal"},
 banshee:{name:'Banshee',groups:BANSHEE_SET.map(id=>[id]),two:{arrowFreezeChance:.2},three:{},full:{icySteps:1},twoText:'Your arrows have a 20% chance to freeze enemies for 1.5 seconds',fullText:'Icy footprints follow your steps (cosmetic only)'},
 ranger:{name:'Ranger',groups:RANGER_SET.map(id=>[id]),three:{arrowVolley:2},full:{},skills:['tame_pet'],threeText:'Fire three arrows in a spread for one arrow',fullText:'Tame a lion, wolf, bat, panther, or tiger with R / RB. Your companion stays when gear is removed.'},
 moon:{name:'Moonbound',groups:[['moon_circlet','moon_helm'],['moon_shoulders'],['moon_steps'],['moon_blade','moon_bow','moon_shield']],three:{maxMana:30},full:{manaRegen:4,manaDiscount:.25,castHeal:3},threeText:'+30 maximum mana',fullText:'Lunar grace: 25% cheaper spells, +4 mana/sec, heal 3 on each cast'},
 safari_hunter:{name:'Safari hunter',groups:Object.values(SAFARI_HUNTER_SET).map(id=>[id]),three:{maxHp:25},full:{hpRegen:1,speedBonus:.12},threeText:'+25 maximum health',fullText:'Trail vitality: regenerate 1 health/sec and move 12% faster'},
 ghost:{name:'Restless Ghost',groups:GHOST_DROPS.map(id=>[id]),two:{speedBonus:.04},full:{manaRegen:.6},twoText:'+4% movement speed',fullText:'Regenerate 0.6 mana/sec'},
 hook:{name:'Captain Hook',groups:[['pirate_captain_hat'],['pirate_captain_coat'],['pirate_hand_hook'],['fancy_rapier']],two:{maxHp:10},full:{damageBonus:4},twoText:'+10 maximum health',fullText:'+4 attack damage'},
 sun:{name:'Sunforged',groups:[['sun_crown'],['sun_shoulders'],['sun_plate'],['sun_grips'],['sun_blade','sun_bow','sun_wand','sun_shield']],three:{maxHp:30},full:{damageBonus:8,hpRegen:2},threeText:'+30 maximum health',fullText:'Solar might: +8 attack damage and regenerate 2 health/sec'},
 necromancer:{name:'Necromancer',groups:[['necromancer_dagger'],['necromancer_wand']],skills:['necromancer_pet'],full:{},fullText:'Complete set: your kills raise one skeleton companion. While it lives, no additional skeletons summon. If it dies, your next kill raises another.'},
 arcanist:{name:'Arcanist',groups:ARCANIST_SET.map(id=>[id]),two:{manaDiscount:.08},full:{manaRegen:1},twoText:'Spells cost 8% less mana',fullText:'Arcane circulation: regenerate 1 mana/sec'},
};
for(const [set,def] of Object.entries(GEAR_SETS))for(const group of def.groups)for(const id of group)ITEMS[id].set=set;
ITEMS.broken_phylactery={name:'Broken Phylactery',base:'charm',slot:'hand2',stack:1,rarity:'unique',
 color:'#70d95b',artColor:'#70d95b',supplyOnly:true,
 description:'A cracked vessel for a lich’s soul. Hold in your offhand to increase spell damage and spell effects by 20%.'};
for(const [id,item] of Object.entries(ITEMS))if(item.slot){
 item.maxHp??=Math.max(0,Number(item.armor)||0)*2;
 if(id.startsWith('moon_'))item.maxMana=id.includes('blade')||id.includes('bow')?20:15;
 // Stackable slotted supplies (especially sticks) are still materials; only
 // singleton equipment gets socket capacity. Otherwise give() treats the
 // whole stack as one socketed instance and refuses to combine pickups.
 if((item.stack??1)===1&&['sword','dagger','bow','wand','staff','rifle','boomerang','scythe','shield','armor','hat','charm'].includes(item.base||id)&&!item.utility)item.sockets??=item.twoHanded?2:1;
}
for(const [id,name,mana,regen,rarity,color] of [['azure_bead','Azure bead',15,0,'common','#70c9ec'],['moon_prism','Moon prism',25,0,'rare','#b49cfa'],['starheart','Starheart',40,0,'unique','#80f4d5'],['mana_rune','Mana rune',0,1,'common','#78d6e8'],['void_sigil','Void sigil',0,2,'rare','#9f82e8'],['astral_heart','Astral heart',0,3,'unique','#e48cff']])ITEMS[id]={name,base:'trinket',trinket:true,maxMana:mana,manaRegen:regen,stack:1,rarity,color,artColor:color,description:`Socket into compatible gear: +${regen?regen+' mana/sec':mana+' maximum mana'}. No bonus while loose in your bag.`};
ITEMS.tideglass_lens={name:'Tideglass Lens',base:'trinket',trinket:true,maxMana:12,manaRegen:2,stack:1,
 rarity:'unique',supplyOnly:true,color:'#6dcccb',artColor:'#6dcccb',
 description:'The first lens from Stormwatch Beacon. Socket into compatible gear for +12 maximum mana and +2 mana/sec.'};
export const socketCount=type=>ITEMS[type]?.slot&&!ITEMS[type]?.trinket?Math.max(0,Math.min(3,Math.floor(Number(ITEMS[type].sockets)||0))):0;
export function setProgress(p,id){const def=GEAR_SETS[id];if(!def)return null;const worn=new Set(Object.values(p.equipment||{}));const checks=def.groups.map(group=>({ids:group,equipped:group.some(type=>worn.has(type))}));const count=checks.filter(g=>g.equipped).length;return {...def,id,checks,count,complete:count===checks.length};}
// Index the static rules once. A stat query needs neither the inventory UI's
// progress objects nor the sets that cannot grant that stat. Read live equipment
// each time so in-place swaps, removals and shared loadouts take effect immediately.
const tiersByStat=new Map();
for(const {groups,two,three,full} of Object.values(GEAR_SETS)){
 for(const [needed,bonuses] of [[2,two],[3,three],[groups.length,full]]){
  for(const [key,value] of Object.entries(bonuses||{})){
   if(!tiersByStat.has(key))tiersByStat.set(key,[]);
   tiersByStat.get(key).push({groups,needed,value});
  }
 }
}
export function setStat(p,key){
 const tiers=tiersByStat.get(key);
 if(!tiers||!p.equipment)return 0;
 const worn=Object.values(p.equipment);
 let bonus=0;
 for(const {groups,needed,value} of tiers){
  let remaining=needed;
  for(let i=0;i<=groups.length-remaining;i++){
   // Multiple weapons in the same group still count as one piece.
   for(const type of groups[i])if(worn.includes(type)){
    remaining--;
    break;
   }
   if(!remaining){bonus+=value;break;}
  }
 }
 return bonus;
}
export function hasSetSkill(p,skill){return Object.entries(GEAR_SETS).some(([id,def])=>def.skills?.includes(skill)&&setProgress(p,id).complete);}
export function gearStat(type,sockets,key){return (Number(ITEMS[type]?.[key])||0)+(sockets||[]).reduce((n,id)=>n+(ITEMS[id]?.trinket?Number(ITEMS[id][key])||0:0),0);}
export function refreshVitals(p){
 const level=Math.max(1,Number(p.level)||1);p.maxHp=100+(level-1)*8+stat(p,'maxHp');p.maxMana=100+(level-1)*6+stat(p,'maxMana')+(gardenManaWardRemaining(p)>0?GARDEN_MANA_BONUS:0);
 p.hp=Math.min(p.hp??p.maxHp,p.maxHp);p.mana=Math.min(p.mana??p.maxMana,p.maxMana);
}
export function socketTrinket(p,target,index){
 const gear=target.mode==='gear'?{type:p.equipment[target.slot],sockets:p.equipmentSockets?.[target.slot]||[]}:p.inventory[target.index];
 const gem=p.inventory[index];if(!gear||(gear.qty||1)!==1||!ITEMS[gem?.type]?.trinket||(gear.sockets||[]).length>=socketCount(gear.type))return false;
 if(ITEMS[gem.type].weaponOnly&&!['sword','dagger','bow','wand','staff','boomerang','rifle','scythe'].includes(ITEMS[gear.type]?.base||gear.type))return false;
 const gems=[...(gear.sockets||[]),gem.type];
 if(target.mode==='gear'){p.equipmentSockets||={};p.equipmentSockets[target.slot]=gems;}else gear.sockets=gems;
 if(--gem.qty===0)clearSlot(p.inventory,index);refreshVitals(p);return true;
}
export function removeTrinket(p,target,index){
 const type=target.mode==='gear'?p.equipment[target.slot]:p.inventory[target.index]?.type;
 const gems=target.mode==='gear'?p.equipmentSockets?.[target.slot]:p.inventory[target.index]?.sockets;
 if(!type||!gems?.[index]||!give(p.inventory,gems[index]))return false;gems.splice(index,1);refreshVitals(p);return true;
}
for (const skill of SKILLS) ITEMS[skillScrollId(skill.id)] = {
  name:skill.name+' skill scroll',skillScroll:skill.id,stack:1,color:'#edce82',
  description:'Unlocks '+skill.name+' training in the Field Guild when collected. '+skill.detail,
};
// Explicit visual families keep exceptional named items on the shared fitted
// renderer instead of silently drawing an empty hand or generic headpiece.
ITEMS.santa_hat.base='hat';
ITEMS.ranger_hood.style='hood';
ITEMS.friendship_wand.base='wand';
ITEMS.sword_of_a_thousand_truths.base='sword';
for (const [id, item] of Object.entries(ITEMS)) {
  item.base ??= id;
  item.rarity ??= "common";
  item.artColor ??= item.color;
  if (item.slot) item.color = RARITIES[item.rarity];
  if (item.relic) item.color = RARITIES[item.rarity];
}
export const itemKind = (id) => ITEMS[id]?.base || id;
// Preserve non-stackable gear, socketed items and container instances.
for(const [id,item]of Object.entries(ITEMS)){
 if(item.stack>1||id.startsWith('caught_'))item.stack=999;
 if(id.startsWith('caught_'))item.description=(item.description||'A captured critter.')+(item.diagonCritter?
  ' Use: release into its Diagon Alley habitat and recover its container.':
  ' Use: release as a follower for this level. Recapture before quitting or it is lost.')+
  ' Salvage: consumes the creature, returns its jar/cage and produces Dark Essence.';
}
// Passive chance, facing guard chance and reduction after armor, in percent.
for(const [id,[passive,guard,reduction]] of Object.entries({
  starter_shield:[8,50,5], shield:[10,52,7], waykeeper_shield:[14,54,8],
  iron_shield:[12,55,11], moon_shield:[16,57,12], coffin_lid_shield:[15,56,15],
  bastion_shield:[17,59,16], sun_shield:[18,60,18],
}))Object.assign(ITEMS[id],{eitherHand:true,blockChance:passive/100,guardChance:guard/100,shieldReduction:reduction/100});

export function itemStats(id) {
  const i = ITEMS[id];
  if (!i) return "";
  return [
    i.slot&&i.rarity ? i.rarity[0].toUpperCase()+i.rarity.slice(1) : '',
    i.damage !== undefined ? `Damage ${i.damage}` : "",
    i.damageBonus ? `Attack damage +${i.damageBonus}` : '',
    i.reach ? `Melee reach ${i.reach}` : "",
    i.meleeRecovery ? `Normal melee attack cycle -${Math.round(i.meleeRecovery*100)}% (does not stack)` : "",
    i.lightSource ? `Light radius ${i.lightSource.radius}` : "",
    i.fire ? "Ignites enemies and trees · melts ice" : "",
    i.meleeBurn ? `Burn ${i.meleeBurn.damage} / 0.5 sec for ${i.meleeBurn.duration} sec · ignites struck trees` : "",
    i.shot ? `Aimed shot · range ${i.shot.range}` : "",
    i.magic ? `Mana ${i.manaCost} per cast` : "",
    i.manaDiscount ? `Spell mana cost −${Math.round(i.manaDiscount*100)}%` : '',
    i.healingAmount ? `Spell healing ${i.healingAmount}–${i.healingAmount*1.5}` : '',
    i.outgoingSpellHealing ? `Outgoing spell healing +${Math.round(i.outgoingSpellHealing*100)}%` : '',
    i.incomingSpellHealing ? `Incoming spell healing +${Math.round(i.incomingSpellHealing*100)}%` : '',
    i.bowDamage ? `Bow damage +${Math.round(i.bowDamage*100)}%` : '',
    i.bowDrawSpeed ? `Bow draw speed +${Math.round(i.bowDrawSpeed*100)}%` : '',
    i.arrowSpeed ? `Arrow speed +${Math.round(i.arrowSpeed*100)}%` : '',
    i.armor ? `Armor +${i.armor}` : "",
    i.blockChance ? `Block chance ${Math.round(i.blockChance*100)}% · Facing guard ${Math.round(i.guardChance*100)}%` : '',
    i.shieldReduction ? `Hit damage −${Math.round(i.shieldReduction*100)}%` : '',
    i.spellDamage ? `Spell damage +${i.spellDamage}` : '',
    id==='broken_phylactery' ? 'Offhand · spell damage and effect size +20%' : '',
    i.spellHealingFlat ? `Spell healing +${i.spellHealingFlat}` : '',
    i.maxHp ? `Health +${i.maxHp}` : '',
    i.maxMana ? `Mana +${i.maxMana}` : '',
    i.manaRegen ? `Mana regen +${i.manaRegen}/sec` : '',
    i.hpRegen ? `Health regen +${i.hpRegen}/sec` : '',
    i.speedBonus ? `Move speed +${Math.round(i.speedBonus*100)}%` : '',
    i.dashRechargeBonus ? `Dash recharge ${1+i.dashRechargeBonus}×` : '',
    socketCount(id) ? `${socketCount(id)} trinket socket${socketCount(id)>1?'s':''}` : '',
    i.punch ? `Fists +${i.punch}` : "",
    i.magnet ? `Loot reach +${i.magnet}` : "",
    i.rootResist ? "Root resist" : "",
    i.poisonResist ? (i.poisonResist<1?`Poison resistance +${Math.round(i.poisonResist*100)}%`:'Poison resist') : "",
    i.guardBreakResist ? `Guard brace: next hit within 0.75 sec −${Math.round(i.guardBreakResist*100)}% damage after a block` : "",
    i.healingSplashRadius ? `Healing splash ${i.healingSplashRadius} · ${i.healingSplashAmount} health` : "",
    i.relic ? "Passive in your backpack or carried Reliquary Bag" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function rollGear(random = Math.random, minTier = null) {
  const r = random(),
    tier = minTier || (r < 0.62 ? "common" : r < 0.9 ? "rare" : "unique");
  const pool = Object.keys(ITEMS).filter(
    (id) => ITEMS[id].slot && !ITEMS[id].devOnly && !ITEMS[id].supplyOnly && !ITEMS[id].npcOnly && !ITEMS[id].bossOnly && !ITEMS[id].questReward && ITEMS[id].rarity === tier,
  );
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
export function rollRelic(random = Math.random) {
  const tier = random() < 0.68 ? "rare" : "unique";
  const pool = Object.keys(ITEMS).filter(
    (id) => ITEMS[id].relic && ITEMS[id].rarity === tier,
  );
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
export const count = (p, id) =>
  p.inventory.filter((i) => i?.type === id).reduce((n, i) => n + i.qty, 0);
const LEGACY_SUPPLIES=Object.freeze({starter_arrow:'arrow',ice_arrow:'arrow',ice_arrow_recipe:'arrow',empty_bottle:'empty_jar',bottle_empty:'empty_jar',empty_cage:'critter_cage'});
export const canonicalItemType=type=>Object.hasOwn(LEGACY_SUPPLIES,type)?LEGACY_SUPPLIES[type]:type;
const canonicalQuantity=(type,qty)=>type==='ice_arrow_recipe'?qty*20:qty;
export function migrateLegacySupplies(list){
  if(!Array.isArray(list))return;
  for(const item of list){
    if(!item)continue;
    item.qty=canonicalQuantity(item.type,item.qty);
    item.type=canonicalItemType(item.type);
    if(item.contents)migrateLegacySupplies(item.contents);
  }
  // Preserve every unrelated saved slot and never discard oversized legacy stacks.
  let target;
  for(let i=0;i<list.length;i++){
    const item=list[i];if(item?.type!=='arrow')continue;
    if(target&&!!target.starterStock===!!item.starterStock&&target.qty<ITEMS.arrow.stack){const n=Math.min(item.qty,ITEMS.arrow.stack-target.qty);target.qty+=n;item.qty-=n;if(!item.qty){clearSlot(list,i);continue;}}
    target=item;
  }
  for(const type of ['critter_cage']){
    let stack;
    for(let i=0;i<list.length;i++){
      const item=list[i];if(item?.type!==type)continue;
      if(stack&&stack.qty<ITEMS[type].stack){const n=Math.min(item.qty,ITEMS[type].stack-stack.qty);stack.qty+=n;item.qty-=n;if(!item.qty){clearSlot(list,i);continue;}}
      stack=item;
    }
  }
}
const itemCaptureContainer=(type,item={})=>critterContainer(type,{captureContainer:item.captureContainer??ITEMS[type]?.captureContainer});
const matchingStack=(item,type,metadata)=>item?.type===type&&!!item.starterStock===!!metadata.starterStock&&(!type.startsWith('caught_')||itemCaptureContainer(type,item)===itemCaptureContainer(type,metadata));
export function canGive(list, type, qty = 1, slots = BACKPACK_SLOTS, metadata = {}) {
  qty=canonicalQuantity(type,qty);type=canonicalItemType(type);
  if (!ITEMS[type] || qty <= 0) return false;
  if(type===STOLEN_HEART&&(qty!==1||!storedHeartMetadata(type,metadata).stolenHeart))return false;
  if(type===WIZARD_CARD_COLLECTION)return qty===1&&(list.some(item=>item?.type===type)||list.filter(Boolean).length<slots);
  const max = socketCount(type)?1:ITEMS[type].stack || 1;
  const capacity =
    list.reduce((n, i) => n + (matchingStack(i,type,metadata) ? Math.max(0,max - i.qty) : 0), 0) +
    Math.max(0, slots - list.filter(Boolean).length) * max;
  return capacity >= qty;
}
export function give(list, type, qty = 1, slots = BACKPACK_SLOTS, metadata = {}) {
  if (!canGive(list, type, qty, slots,metadata)) return false;
  qty=canonicalQuantity(type,qty);type=canonicalItemType(type);
  if(type===WIZARD_CARD_COLLECTION){
    const album=mergeWizardCardCollectionSlots(list);
    if(album){mergeWizardCardCollection(album,metadata);return true;}
  }
  const max = socketCount(type)?1:ITEMS[type].stack || 1;
  for (const i of list)
    if (matchingStack(i,type,metadata) && i.qty < max) {
      const n = Math.min(qty, max - i.qty);
      i.qty += n;
      if(type==='raw_ice'&&n>0)i.meltRemaining=Math.min(i.meltRemaining??300,metadata.meltRemaining??300);
      qty -= n;
    }
  while (qty > 0) {
    const n = Math.min(qty, max);
    const hole = list.findIndex((i) => !i);
    const item={type,qty:n,...storedHeartMetadata(type,metadata),...(metadata.starterStock?{starterStock:true}:{}),...(type.startsWith('caught_')?{captureContainer:itemCaptureContainer(type,metadata)}:{}),...(type==='raw_ice'?{meltRemaining:metadata.meltRemaining??300}:{}),...(metadata.sockets?.length?{sockets:[...metadata.sockets]}:{}),...(ITEMS[type].bag?{contents:structuredClone(metadata.contents||[])}:{})};
    if(metadata.roll&&ITEMS[type].slot)item.roll=structuredClone(metadata.roll);
    if(type==='gringotts_lockbox_key'&&typeof metadata.bankOwner==='string')item.bankOwner=metadata.bankOwner;
    if (hole >= 0) list[hole] = item;
    else list.push(item);
    qty -= n;
  }
  return true;
}
export function take(list, type, qty = 1) {
  if (list.filter((i) => i?.type === type).reduce((n, i) => n + i.qty, 0) < qty)
    return false;
  for (let j = list.length - 1; j >= 0 && qty; j--) {
    const i = list[j];
    if (!i || i.type !== type) continue;
    const n = Math.min(qty, i.qty);
    i.qty -= n;
    qty -= n;
    if (!i.qty) clearSlot(list, j);
  }
  return true;
}
export function equippedShield(p){
  const gear=p.equipment;
  return [ITEMS[gear?.hand2],ITEMS[gear?.hand1]].find(item=>item?.blockChance);
}
ITEMS.reedwatch_duel_offhand.eitherHand=true;
export function fitsSlot(type, slot) {
  const def = ITEMS[type];
  if (!def?.slot || !SLOTS.includes(slot)) return false;
  return (
    slot === def.slot ||
    (def.eitherHand && !def.twoHanded && ["hand1", "hand2"].includes(slot)) ||
    (slot === "hand2" &&
      ((["sword", "dagger"].includes(itemKind(type)) && !def.twoHanded) ||
        itemKind(type) === "wand"))
  );
}
export function equip(p, index, preferred) {
  if(p.fate==='zombie'&&['gloves','feet'].includes(ITEMS[p.inventory[index]?.type]?.slot))return false;
  const item = p.inventory[index],
    def = ITEMS[item?.type];
  if (!def?.slot) return false;
  let slot = preferred || def.slot;
  if (!fitsSlot(item.type, slot)) return false;
  const pack = structuredClone(p.inventory),
    gear = { ...p.equipment },socketGear=structuredClone(p.equipmentSockets||{}),rolls={...p.equipmentRolls};
  if (--pack[index].qty === 0) clearSlot(pack, index);
  const clear = new Set([slot]);
  if (
    def.twoHanded ||
    (slot.startsWith("hand") && ITEMS[gear.hand1]?.twoHanded)
  ) {
    clear.add("hand1");
    clear.add("hand2");
  }
  for (const s of clear) {
    if (gear[s] && gear[s] !== "occupied" && !give(pack, gear[s],1,BACKPACK_SLOTS,{sockets:socketGear[s],roll:rolls[s]})) return false;
    gear[s] = null;
    delete socketGear[s];delete rolls[s];
  }
  gear[slot] = item.type;
  if(item.roll)rolls[slot]=structuredClone(item.roll);
  p.equipmentRolls=rolls;
  socketGear[slot]=[...(item.sockets||[])];
  if (def.twoHanded) gear.hand2 = "occupied";
  p.inventory = pack;
  p.equipment = gear;
  p.equipmentSockets=socketGear;refreshVitals(p);
  return true;
}
export function unequip(p, slot) {
  const type = p.equipment[slot];
  if (!type) return false;
  if (type === "occupied") slot = "hand1";
  const id = p.equipment[slot];
  if (!give(p.inventory, id,1,BACKPACK_SLOTS,{sockets:p.equipmentSockets?.[slot],roll:p.equipmentRolls?.[slot]})) return false;
  if(p.equipmentRolls)delete p.equipmentRolls[slot];
  if(p.equipmentSockets)delete p.equipmentSockets[slot];
  p.equipment[slot] = null;
  if (ITEMS[id].twoHanded) p.equipment.hand2 = null;
  refreshVitals(p);
  return true;
}
export function transfer(from, to, index, slots = BACKPACK_SLOTS) {
  if(ITEMS[from[index]?.type]?.mountReservation)return false;
  const i = from[index];
  if (!i) return false;
  const {starterStock, ...metadata} = i;
  if (!give(to, i.type, i.qty, slots,metadata)) return false;
  clearSlot(from, index);
  return true;
}
export function carriedRelicStat(item,key){const def=ITEMS[item?.type];if(def?.relic)return (Number(def[key])||0)*(item.qty||1);if(item?.type==='relic_bag')return (item.contents||[]).reduce((n,relic)=>n+(ITEMS[relic?.type]?.relic?(Number(ITEMS[relic.type][key])||0)*(relic.qty||1):0),0);return 0;}
export function relicBagBonuses(bag){if(bag?.type!=='relic_bag')return {};const totals={};for(const relic of bag.contents||[]){const def=ITEMS[relic?.type];if(!def?.relic)continue;for(const [key,value]of Object.entries(def))if((typeof value==='number'||typeof value==='boolean')&&!['relic','stack','tier','variant','sockets','sellPrice','price','value','artRevision'].includes(key)&&Number.isFinite(Number(value))&&value)totals[key]=(totals[key]||0)+Number(value)*(relic.qty||1);}return totals;}
export function stat(p, key) {
  const equipped = Object.entries(p.equipment || {}).reduce(
    (n, [slot,t]) => n + gearStat(t,p.equipmentSockets?.[slot],key)+rollStat(t,p.equipmentRolls?.[slot],key),
    0,
  );
  const carriedRelics = (p.inventory || []).reduce((n,item)=>n+carriedRelicStat(item,key),0);
  return equipped + carriedRelics + setStat(p,key) + fortescueIceCreamBonus(p,key);
}
export function freshCharacter(id, name) {
  return {
    id,
    name,
    inventory: [{ type: "trap", qty: 3 }],
    equipment: Object.fromEntries(SLOTS.map((s) => [s, null])),
    chests: [[], [], []],
    robotRepaired: false,
    robotIntroduced: false,
    field: {
      favorites: [],
      loadouts: [],
      access: "shared",
      trap: "snare",
      overflow: [],
      cosmetics: {},
      totals: {},
    },
    chestNames: ["Chest 1", "Chest 2", "Chest 3"],
    level: 1,
    xp: 0,
    coins: 0,
  };
}

export function migrateEquipment(p) {
  if(!p.broomMount)for(const item of p.inventory||[])if(item?.type==='mounted_broom')item.type=ITEMS[item.broomType]?.mount?item.broomType:'flying_broom';
  for(const list of [p.inventory,...(p.chests||[]),p.starterChest,p.robotStock,p.field?.overflow])migrateLegacySupplies(list);
  if(p.field){delete p.field.quiver;if(p.field.recipes)delete p.field.recipes.ice_arrow;}
  p.equipment ||= {};
  for (const slot of SLOTS) p.equipment[slot] ??= null;
  if (itemKind(p.equipment.cape) === "quiver") {
    if (!p.equipment.back) { p.equipment.back = p.equipment.cape; p.equipment.cape = null; }
    else if (give(p.inventory ||= [], p.equipment.cape, 1, BACKPACK_SLOTS)) p.equipment.cape = null;
  }
  if (itemKind(p.equipment.head) === "charm" && !p.equipment.neck) {
    p.equipment.neck = p.equipment.head;
    p.equipment.head = null;
  }
  p.coins = Math.max(0, Math.floor(Number(p.coins) || 0));
}
export const sellValue = (type) =>
  (type?.startsWith('starter_')&&ITEMS[type]?.slot?3:ITEMS[type]?.sellPrice) ?? (ITEMS[type]?.slot || ITEMS[type]?.relic
    ? { common: 8, uncommon: 14, rare: 24, unique: 60, legendary: 150 }[ITEMS[type].rarity] ||
      8
    : { stamina_potion: 5, potion: 3, trap: 2, arrow: 1, fruit: 1, meat: 1 }[
        type
      ] || 1);
export function splitStack(list, index, amount, slots = BACKPACK_SLOTS) {
  const item = list[index];
  if (!item || list.filter(Boolean).length >= slots || item.qty < 2)
    return false;
  amount = amount === undefined ? Math.floor(item.qty / 2) : Number(amount);
  if (!Number.isInteger(amount) || amount < 1 || amount >= item.qty)
    return false;
  item.qty -= amount;
  const hole = list.findIndex((i) => !i);
  const split={...structuredClone(item),qty:amount};
  if (hole >= 0) list[hole] = split;
  else list.push(split);
  return true;
}
export function sellStack(p, index, stock = (p.robotStock ||= [])) {
  if(ITEMS[p.inventory[index]?.type]?.mountReservation||ITEMS[p.inventory[index]?.type]?.libraryBook||ITEMS[p.inventory[index]?.type]?.libraryCard)return false;
  const item = p.inventory[index];
  if (!item || item.type===STOLEN_HEART || p.field?.favorites?.includes(item.type)) return false;
  if (!give(stock, item.type, item.qty, 120,item)) return false;
  p.coins = (p.coins || 0) + sellValue(item.type) * item.qty;
  clearSlot(p.inventory, index);
  return true;
}

export function clearSlot(list, index) {
  list[index] = null;
  while (list.length && !list.at(-1)) list.pop();
}
function placeAt(list, index, item) {
  while (list.length <= index) list.push(null);
  list[index] = item;
}
// Work on copies: rejected drops never lose, duplicate or partly move equipment.
export function moveInventoryItem(p, storage, from, to, capacity = 24) {
  const actor = {
      inventory: structuredClone(p.inventory),
      equipment: { ...p.equipment },
      equipmentSockets:structuredClone(p.equipmentSockets||{}),
      equipmentRolls:structuredClone(p.equipmentRolls||{}),
    },
    chest = storage ? structuredClone(storage) : null;
  const list = (mode) =>
    mode === "pack" ? actor.inventory : mode === "chest" ? chest : null;
  const source = list(from.mode),
    dest = list(to.mode);
  if (
    !["pack", "gear", "chest"].includes(from.mode) ||
    !["pack", "gear", "chest"].includes(to.mode)
  )
    return false;
  if (from.mode === "gear") {
    let slot = from.slot;
    if (actor.equipment[slot] === "occupied") slot = "hand1";
    const type = actor.equipment[slot];
    const sockets=actor.equipmentSockets[slot]||[],roll=actor.equipmentRolls[slot];
    if (!ITEMS[type]) return false;
    if (to.mode === "gear") {
      if (!fitsSlot(type, to.slot)) return false;
      if (slot === to.slot) return true;
      const other = actor.equipment[to.slot];
      if (
        other &&
        other !== "occupied" &&
        fitsSlot(other, slot) &&
        !ITEMS[type].twoHanded &&
        !ITEMS[other].twoHanded
      ) {
        actor.equipmentRolls[slot]=actor.equipmentRolls[to.slot];actor.equipmentRolls[to.slot]=roll;
        actor.equipment[slot] = other;
        actor.equipment[to.slot] = type;
        actor.equipmentSockets[slot]=actor.equipmentSockets[to.slot]||[];actor.equipmentSockets[to.slot]=sockets;
      } else {
        actor.equipment[slot] = null;
        delete actor.equipmentSockets[slot];delete actor.equipmentRolls[slot];
        if (ITEMS[type].twoHanded) actor.equipment.hand2 = null;
        actor.inventory.push({ type, qty: 1,sockets,roll });
        if (!equip(actor, actor.inventory.length - 1, to.slot)) return false;
      }
    } else {
      if (
        !dest ||
        !Number.isInteger(to.index) ||
        to.index < 0 ||
        to.index >= (to.mode === "chest" ? capacity : BACKPACK_SLOTS)
      )
        return false;
      const target = dest[to.index];
      if (target) return false;
      placeAt(dest, to.index, { type, qty: 1,...(roll?{roll}:{}),...(sockets.length?{sockets}: {}) });
      actor.equipment[slot] = null;
      delete actor.equipmentSockets[slot];delete actor.equipmentRolls[slot];
      if (ITEMS[type].twoHanded) actor.equipment.hand2 = null;
    }
  } else {
    const item = source?.[from.index];
    if (!item) return false;
    if (to.mode === "gear") {
      if (!fitsSlot(item.type, to.slot)) return false;
      if (from.mode === "pack") {
        if (!equip(actor, from.index, to.slot)) return false;
      } else {
        item.qty--;
        const type = item.type;
        if (!item.qty) clearSlot(source, from.index);
        actor.inventory.push({ type, qty: 1,...(item.roll?{roll:item.roll}:{}),...(item.sockets?.length?{sockets:[...item.sockets]}:{}) });
        if (!equip(actor, actor.inventory.length - 1, to.slot)) return false;
      }
    } else if (!dest) return false;
    else {
      if (
        !Number.isInteger(to.index) ||
        to.index < 0 ||
        to.index >= (to.mode === "chest" ? capacity : BACKPACK_SLOTS)
      )
        return false;
      if (source === dest && from.index === to.index) return true;
      const target = dest[to.index];
      if (to.mode !== "chest") delete item.starterStock;
      if (target && from.mode !== "chest") delete target.starterStock;
      if (matchingStack(target,item.type,item) && ITEMS[item.type].stack>1&&!socketCount(item.type)&&!item.sockets?.length&&!target.sockets?.length) {
        const qty = Math.min(item.qty, ITEMS[item.type].stack - target.qty);
        if (!qty) return false;
        target.qty += qty;
        item.qty -= qty;
        if (!item.qty) clearSlot(source, from.index);
      } else {
        placeAt(dest, to.index, item);
        if (target) placeAt(source, from.index, target);
        else clearSlot(source, from.index);
      }
    }
  }
  if (actor.inventory.length > BACKPACK_SLOTS) return false;
  mergeWizardCardCollectionSlots(actor.inventory);
  mergeWizardCardCollectionSlots(chest);
  p.inventory = actor.inventory;
  p.equipment = actor.equipment;
  p.equipmentRolls=actor.equipmentRolls;p.equipmentSockets=actor.equipmentSockets;refreshVitals(p);
  if (storage) storage.splice(0, storage.length, ...chest);
  return true;
}

export const chestName = (owner, index) =>
  owner?.chestNames?.[index] || `Chest ${index + 1}`;

// Append support gear: existing catalog/event indices and authored IDs stay put.
ITEMS.healing_wand={name:'Healing wand',base:'wand',slot:'hand1',magic:true,healing:true,
  healingAmount:24,damage:0,manaCost:12,stack:1,sockets:1,maxHp:0,rarity:'common',
  color:RARITIES.common,artColor:'#9cddff',style:'crystal',
  description:'Light-blue bolts heal living allied heroes and companions for 24 health (36 fully charged); never harm enemies. With a halo, each hit adds 4 healing/sec for 3 seconds, up to 3 independent stacks. Full stacks do not refresh.'};
ITEMS.halo={name:'Halo',base:'hat',slot:'head',healingHalo:true,
  coversHair:false,
  outgoingSpellHealing:.25,incomingSpellHealing:.25,stack:1,sockets:1,maxHp:0,rarity:'rare',
  color:RARITIES.rare,artColor:'#ffe8a0',style:'halo',
  description:'A floating ring of warm light: +25% outgoing and +25% incoming spell healing (multiplicative). Combine with a healing wand for three one-second healing ticks per hit, up to 3 stacks.'};


ITEMS.hot_chocolate={name:'Hot chocolate',base:'potion',stack:10,rarity:'uncommon',color:'#b77a50',artColor:'#e7cba1',food:true,description:'Restore 35 health. Happy for 5 minutes: occasional golden sparkles and +10% damage. A warm treat from the train.'};
ITEMS.zonko_firework={name:'Zonko’s Whizz-Bang Firework',base:'potion',stack:10,rarity:'uncommon',color:'#da764d',artColor:'#f1a361',supplyOnly:true,description:'Use from firm footing to send up a rocket that bursts in glittering stars.'};
ITEMS.flaming_footprints={name:'Flaming Footprints',base:'potion',stack:10,rarity:'uncommon',color:'#d8804e',artColor:'#f7b064',food:true,supplyOnly:true,description:'Candy that leaves fading flames as you walk or run for 60 seconds. Grass retains a temporary scorch.'};

ITEMS.caught_snowy_owl.description='Your snowy owl companion in a travel cage. Use outdoors to release it and recover the empty cage. Your released owl follows across visits and saves.';


// Stable item IDs keep existing equipment artwork and saves intact.
for(const [id,base,name,bonus] of [
 ['trail_sword','iron_sword','Trail sword',{damage:17}],
 ['trail_hood','linen_cap','Trail hood',{armor:2}],
 ['trail_coat','linen_shirt','Trail coat',{armor:3}],
 ['trail_boots','sandals','Trail boots',{armor:1}],
 ['trail_bow','hunter_bow','Trail bow',{damage:16}],
 ['trail_gloves','iron_gauntlets','Trail gloves',{armor:1}],
])ITEMS[id]={...ITEMS[base],...bonus,base:itemKind(base),name,rarity:'uncommon',color:RARITIES.uncommon,artColor:'#759c6c',variant:53,stack:1,supplyOnly:undefined};

const traits={
 stout:['maxHp',4,'+4 health'],keen:['damageBonus',1,'+1 damage'],
 warded:['armor',1,'+1 armor'],swift:['speedBonus',.015,'+1.5% speed'],
 lucid:['maxMana',5,'+5 mana'],seeking:['magnet',6,'+6 pickup reach']
};
export const traitNames=Object.keys(traits);
export function forgeRoll(type,random=Math.random,origin=''){
 const d=ITEMS[type],n=({uncommon:1,rare:2,unique:3})[d?.rarity]||0;
 if(!d?.slot||(d.questReward&&!d.regional)||d.devOnly||d.gmOnly||!n&&!origin)return {};
 const pool=[...traitNames],affixes=[];
 for(let i=0;i<n;i++)affixes.push(pool.splice(Math.min(pool.length-1,Math.floor(random()*pool.length)),1)[0]);
 return {roll:{type,affixes,rank:0,origin}};
}
export function rollStat(type,roll,key){
 if(!roll||roll.type!==type||!ITEMS[type]?.slot)return 0;
 let value=0;
 for(const name of roll.affixes||[])if(traits[name]?.[0]===key)value+=traits[name][1];
 if(key===(ITEMS[type].damage?'damageBonus':'armor'))value+=Math.min(3,roll.rank||0);
 return value;
}
export function rollText(item){
 const r=item?.roll;
 if(!r)return '';
 return [r.origin,...(r.affixes||[]).map(k=>traits[k]?.[2]),r.rank&&('Tempered +'+r.rank+(ITEMS[item.type].damage?' damage':' armor'))].filter(Boolean).join(' · ');
}
export const tierName=t=>t==='unique'?'Epic':(t||'common')[0].toUpperCase()+(t||'common').slice(1);

const foundGear=[
 ['maple_pin','hearth_pendant','Enamel roadster pin','uncommon','#d5624b',{maxHp:4}],
 ['eastwood_boots','sandals','Pathfinder boots','uncommon','#d2a766',{speedBonus:.025}],
 ['fern_mantle','moss_cape','Fern Glade mantle','rare','#76aa63',{hpRegen:.15}],
 ['reedwatch_gloves','iron_gauntlets','Reedwatch grips','rare','#5baf9c',{maxMana:8}],
 ['sailor_pin','hearth_pendant','Old salt’s compass rose','uncommon','#e2b57e',{magnet:10}],
 ['burial_hood','ghost_hood','Vesper hood','unique','#a491d3',{maxMana:10}],
 ['jade_wraps','iron_gauntlets','Jade serpent wraps','unique','#52ba82',{damageBonus:2}],
 ['frost_treads','sandals','Hoarfrost boots','rare','#addcf2',{armor:3}],
 ['crystal_pendant','hearth_pendant','Echo crystal','unique','#b988ed',{maxMana:14}],
 ['veil_mantle','moss_cape','Veilwalker cloak','unique','#80619e',{speedBonus:.04}],
 ['summit_crown','iron_coif','Greywake circlet','unique','#c5dce6',{maxHp:14}],
 ['smuggler_coat','linen_shirt','Smuggler’s oilskin','unique','#98674e',{armor:6,magnet:12}],
 ['stormcaller_blade','sun_blade','Stormcaller','legendary','#8bc9fb',{damage:34,description:'Every fifth melee hit strikes for 18 extra lightning damage, doubled in rain.'}],
 ['living_longbow','hunter_bow','The Living Bow','legendary','#89cf74',{damage:32,description:'Grow one arrow every 15 seconds near trees while carrying fewer than 12.'}],
 ['wanderer_steps','moon_steps','Boots of the Wanderer','legendary','#f0ae56',{speedBonus:.06,description:'An extra burst of speed on discovering a landmark.'}],
 ['gravekeeper_light','hearth_pendant','Gravekeeper’s Lantern','legendary','#9be1ce',{maxMana:15,description:'Reveals the direction of unopened caches within 900 steps, even in darkness.'}],
 ['wildbound_compass','hearth_pendant','The Wildbound Compass','mythical','#ff6474',{magnet:22,description:'Points to unopened treasure anywhere in your current realm. Find six regional treasures and win a game to restore it at home.'}],
];
for(const [id,base,name,rarity,artColor,bonus] of foundGear){
 ITEMS[id]={...ITEMS[base],base:itemKind(base),set:undefined,variant:foundGear.findIndex(row=>row[0]===id)+21,name,artColor,rarity,color:RARITIES[rarity],stack:1,regional:rarity!=='legendary'&&rarity!=='mythical',questReward:true,
  description:'Regional treasure. Collect six different caches to help restore the Wildbound Compass.',...bonus};
}
