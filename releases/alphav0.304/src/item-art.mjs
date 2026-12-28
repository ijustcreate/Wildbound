import {isNeffBeanie} from './neff-beanie-items.mjs';
import {paintNeffBeanieIcon} from './neff-beanie-art.mjs';
import {railwayRaster,railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
import {drawGoldIcon} from './ground-gold-art.mjs';
import {paintGreyAlienItem} from './grey-alien-art.mjs';
import {paintAnacondaFang} from './anaconda-fang-art.mjs';
import {paintBuriedTreasure,BURIED_TREASURE_ITEMS} from './buried-treasure-items.mjs';
import {paintWardrobeItem,WARDROBE_ITEMS} from './wardrobe-items.mjs';
import {swordIds,swordIcon} from './sword-art.mjs';
import {shieldIds} from './shield-art.mjs';
import {outlineIcon,outlineWidth} from './item-outline.mjs';
import {drawGoldenTicketIcon} from './train-conductor-art.mjs';
import {drawCarvedBoneIcon,drawCarverCrown} from './bone-carver-art.mjs';
import {drawChocolateFrogIcon} from './frog-art.mjs';
import {paintSchoolUniformIcon} from './train-students-art.mjs';
import {drawBroomIcon,drawBroom} from './broom-art.mjs';
import {drawWitchHatIcon} from './witch-hat-art.mjs';
import {drawMerlinHatIcon} from './merlin-hat-art.mjs';
import {drawMerlinRobeIcon,drawMerlinWand} from './merlin-outfit-art.mjs';
import {paintSkeletonItem} from './skeleton-item-art.mjs';
import {paintReaperItem} from './reaper-art.mjs';
import {paintHockeyItem} from './hockey-gear-art.mjs';
import {HOCKEY_ITEMS} from './hockey-items.mjs';
import {paintChristmasItem} from './christmas-art.mjs';
import {paintHolidayItem} from './holiday-items.mjs';
import {paintGhostItem} from './ghost-art.mjs';
import { ITEMS, itemKind } from "./items.mjs";
import { gearPalette, mixGearColor, paintGearIcon } from './gear-art.mjs';
import { drawHeadwearIcon } from './headwear-art.mjs';
import {paintAlbumGear} from './album-gear-art.mjs';
import {paintSuccubusItem} from './succubus-attachments.mjs';
import {atelierIcon} from './atelier-art.mjs';
import {pieces as atelierPieces} from './atelier-sets.mjs';
import {detailRaster} from './humanoid-hd.mjs';
import {paintKeeperItem} from './keeper-gear-art.mjs';
import {paintRoseItem} from './cemetery-briar.mjs';
import {paintPumpkinItem} from './pumpkin-art.mjs';
import {paintFigureSkates} from './figure-skate-art.mjs';
import {paintCursedAxeIcon} from './cursed-axe-art.mjs';
import {paintDarkLordWand} from './dark-lord-wand-art.mjs';
import {drawRedwoodItem} from './redwood-items.mjs';
import {paintMuseumRelic} from './museum-relic-items.mjs';
import {paintPirateCaptainItem} from './pirate-captain-gear.mjs';
import {paintGlaiveIcon} from './glaive-art.mjs';
import {overlookNorth} from './overlook-maze-layout.mjs';
import {paintWizardingItem} from './wizarding-item-art.mjs';
import {paintWizardingShopIcon} from './wizarding-shop-art.mjs';
import {paintDeathEaterMaskIcon} from './death-eater-masks.mjs';
import {paintDiagonCritterIcon} from './diagon-critter-art.mjs';
import {BIRD_CAGES} from './owl-emporium.mjs';
import {WRONG_TURN_KEY,drawWrongTurnKeyIcon} from './wrong-turn-key.mjs';
import {MYSTERY_MACHINE_KEY,drawMysteryMachineKey} from './mystery-machine-items.mjs';
import {paintZonkoConsumableIcon} from './zonko-item-art.mjs';
import scoobySnack from '../assets/pixel-recipes/scooby-snack.pixel.json' with {type:'json'};
import scoobyWhistle from '../assets/pixel-recipes/scooby-whistle.pixel.json' with {type:'json'};
import voidMoonshard from '../assets/pixel-recipes/void-moonshard.pixel.json' with {type:'json'};
import voidCrystal from '../assets/pixel-recipes/void-crystal.pixel.json' with {type:'json'};
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {HAND_GEAR_ICON_SIZE,hasHandGearIcon,paintHandGearIcon} from './hand-gear-icon-art.mjs';
// Small, exact-pixel item silhouettes shared by ground loot and inventory.
export const ITEM_ART_TYPES = [
  "trap",
  "potion",
  "arrow",
  "cup_of_tea",
  "fruit",
  "coconut",
  "apple",
  "meat",
  "sword",
  "dagger",
  "shield",
  "bow",
  "hat",
  "armor",
  "gloves",
  "pants",
  "boots",
  "charm",
];
const cache = new Map();
const recipeIcons = {
  scooby_snack: compilePixelRecipe(scoobySnack).sprite,
  scooby_whistle: compilePixelRecipe(scoobyWhistle).sprite,
  void_moonshard: compilePixelRecipe(voidMoonshard).sprite,
  void_crystal: compilePixelRecipe(voidCrystal).sprite,
};
export function clearItemArtCache() { cache.clear(); }
for (const id of Object.keys(ITEMS))
  if (!ITEM_ART_TYPES.includes(id)) ITEM_ART_TYPES.push(id);
import {drawCountIcon} from './dracula-art.mjs';
export function paintItem(c, type) {
  if(type==='anaconda_fang')return paintAnacondaFang(c,24);
  if(paintGreyAlienItem(c,type,24))return;
  if(paintBuriedTreasure(c,type,24)||paintWardrobeItem(c,type,24))return;
  const custom=ITEMS[type]?.artPixels;if(Array.isArray(custom)&&custom.length===576){custom.forEach((color,i)=>{if(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)){c.fillStyle=color;c.fillRect(i%24,Math.floor(i/24),1,1);}});return;}
  if(atelierIcon(c,type,24))return;
  if(type==='wildbound_compass'||type==='gravekeeper_light'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const ink='#252334',brass='#bd7740',gold='#f1bf60',pale='#ffefab';
    r(9,1,6,6,ink);r(10,2,4,4,gold);r(11,3,2,2,ink);
    if(type==='wildbound_compass'){
      for(const [x,y,w,h,color] of [[6,5,12,18,ink],[3,8,18,12,ink],[5,6,14,16,brass],[4,9,16,10,gold],[6,7,12,13,gold],[7,8,10,11,ink],[6,10,12,7,ink],[8,9,8,9,'#355968']])r(x,y,w,h,color);
      r(6,7,8,1,pale);r(11,8,2,2,pale);r(6,13,2,1,pale);r(16,13,2,1,pale);
      for(let i=0;i<5;i++){r(11+i,13-i,2,2,'#fb6852');r(11-i,13+i,2,2,'#a8dbe0');}
      r(11,13,2,2,pale);
    }else{
      r(7,6,10,16,ink);r(5,8,14,3,ink);r(5,19,14,3,ink);r(8,6,8,2,brass);
      r(6,9,12,1,gold);r(8,11,8,7,'#31736e');r(9,13,6,5,'#64cfb4');
      r(11,11,2,6,'#d6ffbb');r(10,15,4,3,pale);r(6,20,12,1,brass);
      r(3,13,3,1,'#9bfce0');r(18,14,3,1,'#9bfce0');
    }
    return;
  }
  if(type==='fallen_star_chunk'){
    const rows=['     a    ','    ab    ','    ab  a ','   abb aa ',' aabbbba  ','  bbcbba  ','   bccbb  ','  abccca  ','   acca   '];
    for(const [y,row] of rows.entries())for(const [x,p] of [...row].entries())if(p!==' '){c.fillStyle={a:'#ffefb4',b:'#e9ad69',c:'#976075'}[p];c.fillRect(2+x*2,2+y*2,2,2);}
    return;
  }
  if(['nightcourt_cloak','dracula_waistcoat','pip_the_bat'].includes(type))return drawCountIcon(c,type);
  if(type==='greyhaven_starwatch_hat')return drawMerlinHatIcon(c);
  if(type==='greyhaven_merlin_robe')return drawMerlinRobeIcon(c);
  if(type==='greyhaven_rowan_wand')return drawMerlinWand(c,{x:5,y:19},{x:19,y:4});
  if(drawRedwoodItem(c,type))return;
  if(paintMuseumRelic(c,type))return;
  if(type==='gringotts_lockbox_key'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(4,4,8,9,'#3d3030');r(5,3,6,1,'#6c5139');r(5,5,6,7,'#ba8952');
    r(6,6,4,4,'#6e4b38');r(6,5,4,1,'#ebc66e');r(10,8,5,4,'#7d593d');
    r(12,10,3,4,'#d1a85e');r(14,12,3,4,'#bd9052');r(16,14,5,3,'#996e48');
    r(16,16,3,3,'#e0b561');r(19,16,2,4,'#59473c');r(13,10,2,1,'#f0cf80');
    return;
  }
  if(hasHandGearIcon(type))return paintHandGearIcon(c,type,24);
  if(Object.hasOwn(recipeIcons,type)){
    const {palette,pixels,width,x=0,y=0}=recipeIcons[type];
    if(type==='void_crystal'){
      // Stack translucent native-pixel discs so the gem glows against each slot's own background.
      for(const [radius,color] of [[11,'#9560fa2e'],[9,'#bb79ff56'],[7,'#e4adff8a']]){
        c.fillStyle=color;
        for(let row=-radius;row<radius;row++){
          const halfWidth=Math.round(Math.sqrt(radius*radius-(row+.5)**2));
          c.fillRect(12-halfWidth,12+row,halfWidth*2,1);
        }
      }
    }
    pixels.forEach((color,index)=>{
      if(!color)return;
      c.fillStyle=palette[color];
      c.fillRect(x+index%width,y+Math.floor(index/width),1,1);
    });
    return;
  }
  if(paintZonkoConsumableIcon(c,type))return;
  if(paintHolidayItem(c,type))return;
  if(paintPirateCaptainItem(c,type))return;
  if(type==='glaive')return paintGlaiveIcon(c);
  if(ITEMS[type]?.style==='witch')return drawWitchHatIcon(c,type);
  if(ITEMS[type]?.slot==='head'&&drawHeadwearIcon(c,type,gearPalette(type)))return;
  if(ITEMS[type]?.blankExplorer){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(8,2,8,7,'#414b4d');r(9,3,6,5,'#8b9596');r(5,9,14,8,'#414b4d');r(6,10,12,6,'#858f90');r(7,16,4,6,'#697476');r(13,16,4,6,'#697476');r(11,4,2,1,'#b7c0bf');r(12,5,1,1,'#b7c0bf');r(11,7,1,1,'#b7c0bf');return;
  }
  if(paintHockeyItem(c,type,24))return;
  if(type==='white_figure_skates')return paintFigureSkates(c,24);
  if(type==='cursed_axe')return paintCursedAxeIcon(c);
  if(type==='dark_lord_wand')return paintDarkLordWand(c,{x:8,y:17},{x:19,y:3});
  if(paintSkeletonItem(c,type))return;
  if (type === 'skeleton_long_axe') {
    c.fillStyle = '#342d2d'; c.fillRect(9, 1, 6, 13);
    c.fillStyle = '#c5c5b8'; c.fillRect(10, 2, 4, 20); c.fillRect(9, 11, 6, 2);
    c.fillStyle = '#777d7b'; c.fillRect(11, 4, 1, 14); c.fillRect(7, 3, 4, 2);
    c.fillRect(4, 2, 4, 3); c.fillRect(2, 4, 4, 6); c.fillRect(4, 10, 4, 3);
    c.fillStyle = '#e2dfca'; c.fillRect(4, 3, 2, 2); c.fillRect(3, 5, 2, 4); c.fillRect(5, 10, 2, 2);
    c.fillStyle = '#59433a'; c.fillRect(10, 20, 4, 2); c.fillRect(9, 22, 6, 1);
    return;
  }
  if (type === 'umbral_bow') {
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    // Compact 24px inventory sprite based on the supplied dark, magenta bow.
    // The asymmetric recurves stay legible without smoothing or glow blur.
    const outline='#211d2a',shadow='#462442',magenta='#d93bcf',pink='#f06be4',lilac='#bd74d1';
    r(7,1,3,2,outline);r(8,3,2,4,outline);r(9,7,2,4,outline);
    r(10,11,3,3,outline);r(9,14,2,4,outline);r(8,18,2,4,outline);r(7,22,4,1,outline);
    r(8,3,1,5,shadow);r(9,8,1,4,shadow);r(10,12,2,2,shadow);r(9,15,1,4,shadow);r(8,19,1,4,shadow);
    for(const [x,y,w,h] of [[10,4,3,3],[11,8,3,3],[8,15,3,3],[7,19,3,3]])r(x,y,w,h,magenta);
    r(11,4,1,2,pink);r(12,8,1,2,pink);r(9,15,1,2,pink);r(8,19,1,2,pink);
    r(8,2,1,1,lilac);r(12,11,1,2,lilac);r(7,22,1,1,lilac);
    r(9,3,1,18,outline);r(10,11,2,1,'#6a3b6d');
    return;
  }
  if(['cave_crystal_shard','veil_shard'].includes(type)){const veil=type==='veil_shard';c.fillStyle=veil?'#34273f':'#244b50';c.fillRect(7,5,10,15);c.fillRect(10,2,5,20);c.fillStyle=veil?'#9f78b8':'#73bdb9';c.fillRect(8,7,5,12);c.fillRect(11,3,3,16);c.fillStyle=veil?'#d4b5e2':'#caeade';c.fillRect(9,8,2,8);c.fillRect(12,4,1,5);if(veil){c.fillStyle='#211e34';c.fillRect(12,12,4,2);c.fillRect(10,14,3,2);}else{c.fillStyle='#4f949e';c.fillRect(3,13,4,8);c.fillStyle='#a6e5d9';c.fillRect(4,12,2,7);}return;}

  if(type===WRONG_TURN_KEY)return drawWrongTurnKeyIcon(c);
  if(type===MYSTERY_MACHINE_KEY)return drawMysteryMachineKey(c);
  if(type==='tick_tock_clock'||type==='hook_shriveled_hand'||type==='christmas_train_ticket'){
    const r=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const dark='#372e26',gold='#b88d4e',shine='#f3d497';
    if(type==='tick_tock_clock'){
      r(dark,5,6,14,14);r(gold,6,8,12,11);r(shine,8,9,8,8);r(shine,9,8,6,10);
      r(dark,11,11,1,4);r(dark,11,14,4,1);r(dark,4,5,6,4);r(dark,14,5,6,4);
      r(gold,5,5,4,2);r(gold,15,5,4,2);r(dark,6,19,3,3);r(dark,15,19,3,3);
    }else if(type==='hook_shriveled_hand'){
      r(dark,9,7,9,15);r(dark,5,10,4,7);r(dark,9,4,3,8);r(dark,12,3,3,8);r(dark,15,5,3,6);
      r('#a48b63',10,9,7,9);r('#89704d',7,12,3,3);r('#ae9568',10,5,1,6);
      r('#ae9568',13,4,1,7);r('#ae9568',16,6,1,5);r('#7d6548',11,17,5,4);r('#c4ac7b',11,11,2,3);
    }else{
      r(dark,2,6,20,12);r('#ae4b3f',3,7,18,10);r(shine,4,8,16,8);r(dark,2,10,2,4);r(dark,20,10,2,4);
      r('#496955',7,12,8,3);r('#496955',9,10,4,3);r(dark,8,14,2,2);r(dark,13,14,2,2);
      r('#ae4b3f',17,9,1,5);
    }
    return;
  }
  if(type==='car_key'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(4,4,9,9,'#59452c');r(5,5,7,7,'#e6c66f');r(7,7,3,3,'#59452c');
    r(11,10,3,10,'#e6c66f');r(12,16,5,2,'#e6c66f');r(12,20,5,2,'#e6c66f');r(5,5,5,1,'#ffedb2');return;
  }
  if(type==='car_engine_part'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(5,6,14,14,'#30383c');r(6,7,12,12,'#84939a');r(8,4,3,3,'#b9c4bf');r(14,3,3,4,'#b9c4bf');
    r(8,10,8,6,'#485861');r(10,11,4,4,'#a9b8b9');r(6,8,1,10,'#d7dfd0');r(17,11,4,3,'#84939a');return;
  }
  if(type==='april_blade'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(11,2,3,12,'#413a47');r(11,3,2,10,'#eeecef');r(13,5,1,8,'#a2a3b8');
    r(7,13,11,3,'#76512f');r(8,13,9,1,'#e7c66e');r(11,16,3,5,'#754936');
    r(10,20,5,2,'#e7c66e');r(11,14,3,2,'#659d82');return;
  }
  if(type==='alan_medallion'){const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};r(5,3,2,8,'#815a38');r(17,3,2,8,'#815a38');r(7,11,10,9,'#6b482b');r(8,12,8,7,'#c79a50');r(10,13,4,5,'#edc977');r(11,14,2,3,'#607452');return;}
  if(type==='alan_jungle_knife'){
    const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    r(7,16,4,6,'#2f3325');r(8,17,2,4,'#795634');
    for(const y of [17,19,21])r(8,y,2,1,'#6f994b');
    r(5,15,8,2,'#293a2a');r(6,15,6,1,'#a37b44');
    r(9,11,3,5,'#344639');r(10,8,3,7,'#9aa99a');r(11,5,3,8,'#dbe0bd');
    r(13,3,3,8,'#e8e9c9');r(15,2,4,3,'#a8baa3');r(18,1,3,2,'#e8e9c9');
    r(11,8,1,3,'#709451');r(13,5,1,3,'#709451');return;
  }
  if(type==='trial_letter'){const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};r(5,2,14,20,'#493f31');r(6,3,12,18,'#eddbad');r(9,6,6,1,'#786a53');r(8,9,8,1,'#786a53');r(8,12,7,1,'#786a53');r(10,16,4,3,'#a55742');return;}
  if(type==='mosquito_charm'){const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};r(10,2,4,3,'#d7a963');r(9,5,6,2,'#473a28');r(6,7,4,5,'#b8ce86');r(14,7,4,5,'#b8ce86');r(11,7,2,12,'#8b6336');r(10,9,4,3,'#e4bf75');r(7,13,3,1,'#473a28');r(14,13,3,1,'#473a28');r(12,18,1,4,'#e4bf75');return;}
  if(type==='dark_essence'){const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};r(8,5,8,14,'#372241');r(5,10,14,7,'#372241');r(9,6,6,13,'#795195');r(7,11,10,5,'#a269cb');r(10,8,3,5,'#d2adeb');r(11,2,2,3,'#a269cb');return;}
  if(paintChristmasItem(c,type))return;
  if(paintReaperItem(c,type))return;
  if(paintGhostItem(c,type))return;
  if(type==='rose')return paintRoseItem(c);
  if(paintPumpkinItem(c,type))return;
  if(paintKeeperItem(c,type))return;
  if(paintSuccubusItem(c,type))return;
  if(['foraged_mushroom','red_mushroom','cave_fungus'].includes(type)){const cap=type==='red_mushroom'?'#c75b43':type==='cave_fungus'?'#aa86c7':'#a27c4e';c.fillStyle='#332d32';c.fillRect(7,13,10,9);c.fillRect(2,8,20,8);c.fillRect(5,4,14,6);c.fillStyle='#d9c7a0';c.fillRect(9,14,6,6);c.fillStyle=cap;c.fillRect(3,9,18,5);c.fillRect(6,5,12,6);c.fillStyle='#eedcc0';c.fillRect(7,6,3,2);if(type!=='foraged_mushroom')c.fillRect(15,9,3,2);return;}
  if(type==='unknown_mushroom'){c.fillStyle='#30253e';c.fillRect(7,13,11,9);c.fillRect(2,7,20,9);c.fillRect(6,3,12,7);c.fillStyle='#d9c5a0';c.fillRect(9,14,7,6);c.fillStyle='#9653bc';c.fillRect(3,8,18,6);c.fillRect(7,4,10,6);c.fillStyle='#e5c9ff';c.fillRect(7,6,3,3);c.fillRect(15,9,3,3);c.fillRect(3,10,2,2);return;}
  if(type==='dark_essence'){c.fillStyle='#2d173e';c.fillRect(8,5,8,15);c.fillRect(5,9,14,7);c.fillStyle='#8c4dcc';c.fillRect(9,6,5,12);c.fillRect(6,10,11,4);c.fillStyle='#e1b4ff';c.fillRect(10,7,2,5);c.fillRect(7,10,2,2);return;}
  if(ITEMS[type]?.boomerang){c.fillStyle='#352b21';for(let i=0;i<9;i++){c.fillRect(3+i,15-i,4,5);c.fillRect(12+i,7+i,4,5);}c.fillStyle=ITEMS[type].artColor;for(let i=0;i<9;i++){c.fillRect(4+i,15-i,2,3);c.fillRect(13+i,7+i,2,3);}return;}
  if(['gallery_medallion','phantom_charm','miners_keepsake'].includes(type)){
    c.fillStyle='#c5a35e';for(const [x,y,w,h]of [[5,2,2,7],[17,2,2,7],[7,8,2,3],[15,8,2,3],[9,10,6,2]])c.fillRect(x,y,w,h);
    c.fillStyle='#302b29';c.fillRect(7,12,10,10);c.fillStyle=ITEMS[type].artColor;c.fillRect(8,13,8,8);c.fillStyle='#f4e3b4';
    if(type==='gallery_medallion'){c.fillRect(10,14,4,5);c.fillStyle='#554b36';c.fillRect(11,15,3,1);}
    else if(type==='phantom_charm'){c.fillRect(12,14,1,5);c.fillRect(10,18,3,2);c.fillRect(13,14,2,1);}
    else{c.fillRect(10,15,5,1);c.fillRect(12,16,1,4);c.fillRect(9,16,2,1);}
    return;
  }
  if(type==='mystery_score'){c.fillStyle='#655039';c.fillRect(4,2,16,20);c.fillStyle='#e9d8aa';c.fillRect(5,3,14,18);c.fillStyle='#645942';for(let y=7;y<17;y+=3)c.fillRect(7,y,10,1);c.fillRect(10,8,2,6);c.fillRect(8,13,3,2);return;}
  if(type==='stick')return paintItemBase(c,type);
  if (!ITEMS[type]?.slot && !ITEMS[type]?.relic) return paintItemBase(c,type);
  const pixels = Array(576).fill(null);
  const raster = {fillStyle:'#302b2b',fillRect(x,y,w,h) {
    for(let yy=Math.max(0,y);yy<Math.min(24,y+h);yy++)
      for(let xx=Math.max(0,x);xx<Math.min(24,x+w);xx++) pixels[yy*24+xx]=this.fillStyle;
  }};
  paintItemBase(raster,type);
  const at=(x,y)=>x>=0&&x<24&&y>=0&&y<24?pixels[y*24+x]:null;
  const dense=pixels.filter(Boolean).length>300;
  const colors=new Map();
  const tint=(color,light)=>{
    const key=color+light;
    if(!colors.has(key)) colors.set(key,mixGearColor(color,light?'#f7e7c0':'#302b2b',.3));
    return colors.get(key);
  };
  for(let y=0;y<24;y++)for(let x=0;x<24;x++) {
    let color=at(x,y);
    if(!color) {
      if(dense)continue;
      if(![at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)].some(Boolean)) continue;
      color='#302b2b';
    } else if(!at(x,y-1)) color=tint(color,true);
    else if(!at(x+1,y)||!at(x,y+1)) color=tint(color,false);
    c.fillStyle=color;c.fillRect(x,y,1,1);
  }
}
function iconPart(c,paint,sx,sy,ox,oy){const pen={fillStyle:'',fillRect(x,y,w,h){const left=Math.max(0,Math.round(ox+x*sx)),top=Math.max(0,Math.round(oy+y*sy)),right=Math.min(24,Math.max(left+1,Math.round(ox+(x+w)*sx))),bottom=Math.min(24,Math.max(top+1,Math.round(oy+(y+h)*sy)));if(right>left&&bottom>top){c.fillStyle=this.fillStyle;c.fillRect(left,top,right-left,bottom-top);}}};paint(pen);}
function paintItemBase(c, type) {
  if(ITEMS[type]?.albumKit)return paintAlbumGear(c,ITEMS[type]);
  if(type==='stolen_heart'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(5,5,6,2,'#462b3d');r(13,5,6,2,'#462b3d');r(3,7,18,7,'#462b3d');
    r(5,14,14,2,'#462b3d');r(7,16,10,2,'#462b3d');r(9,18,6,2,'#462b3d');r(11,20,2,2,'#462b3d');
    r(5,7,5,2,'#dc936f');r(14,7,4,2,'#b87563');r(4,9,16,4,'#bd5260');
    r(6,13,12,2,'#a34456');r(8,15,8,2,'#a34456');r(10,17,4,2,'#85394e');r(11,19,2,1,'#85394e');
    r(5,9,3,2,'#f4a78a');r(5,11,2,2,'#e57c79');r(17,11,2,3,'#8e3d51');
    r(11,9,2,1,'#f4d697');r(11,10,1,3,'#f4d697');r(10,13,2,1,'#e5a978');r(11,14,1,2,'#e5a978');
    return;
  }
  if(type==='vault_smoke_cider'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(9,2,6,3,'#453833');r(10,2,4,2,'#b48759');
    r(9,5,6,4,'#3f3237');r(7,8,10,3,'#3f3237');r(6,10,12,11,'#3f3237');r(7,21,10,1,'#3f3237');
    r(10,6,3,3,'#9f8c82');r(8,9,8,2,'#a4776b');r(7,11,10,9,'#9b5635');
    r(8,11,2,8,'#d59761');r(9,11,7,1,'#d1a17e');r(15,12,2,8,'#6f3b37');r(8,20,8,1,'#673c39');
    r(9,14,6,4,'#e5bd8d');r(11,14,2,3,'#ac4d4b');r(10,15,4,2,'#ac4d4b');r(12,13,2,1,'#667b59');
    return;
  }
  if(type==='vault_ember_mead'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(5,4,14,3,'#4b3338');r(6,7,12,6,'#4b3338');r(7,13,10,2,'#4b3338');r(9,15,6,2,'#4b3338');
    r(11,17,2,3,'#4b3338');r(8,20,8,2,'#4b3338');r(6,22,12,1,'#4b3338');
    r(6,5,12,2,'#f2d08e');r(7,7,10,4,'#d89847');r(8,11,8,2,'#ae6139');r(9,13,6,1,'#d38a49');
    r(7,6,8,1,'#fff1be');r(8,7,2,3,'#f9ce73');r(14,8,2,4,'#b36d43');
    r(10,15,4,1,'#ce9b63');r(11,17,1,4,'#c09264');r(9,20,6,1,'#b48056');r(7,22,9,1,'#916041');
    return;
  }
  if(type==='vault_champion_draught'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(9,1,6,5,'#41342c');r(10,2,4,3,'#b68554');r(9,6,6,2,'#b5a283');
    r(6,9,12,12,'#372e32');r(8,7,8,15,'#372e32');r(5,12,14,6,'#372e32');
    r(7,10,10,10,'#9b5136');r(8,9,8,9,'#e3a252');r(10,9,2,10,'#f6d98c');r(16,12,2,7,'#773e38');
    r(9,13,6,4,'#735068');r(11,12,2,6,'#f4cf77');r(10,14,4,2,'#f4cf77');
    r(8,21,8,1,'#cf9855');r(18,5,2,4,'#f1c874');r(17,6,4,2,'#f1c874');return;
  }
  if(paintWizardingItem(c,type)||paintWizardingShopIcon(c,type))return;
  if(paintDeathEaterMaskIcon(c,type))return;
  if(paintDiagonCritterIcon(c,type))return;
  if(type==='golden_train_ticket'){drawGoldenTicketIcon(c);return;}
  if(ITEMS[type]?.quidditchCup){
    const ink=ITEMS[type].artColor||'#d8b354';
    c.fillStyle='#463326';c.fillRect(7,3,10,2);c.fillRect(5,5,3,6);c.fillRect(16,5,3,6);c.fillRect(8,11,8,2);
    c.fillStyle=ink;c.fillRect(8,5,8,6);c.fillRect(6,6,2,4);c.fillRect(16,6,2,4);
    c.fillStyle='#fff0b6';c.fillRect(9,5,5,2);c.fillStyle='#9a6f36';c.fillRect(11,12,2,7);
    c.fillStyle='#493429';c.fillRect(7,19,10,2);c.fillStyle=ink;c.fillRect(8,17,8,2);c.fillRect(5,21,14,2);return;
  }
  if(paintSchoolUniformIcon(c,type))return;
  if(ITEMS[type]?.scarf){const [base,trim]=ITEMS[type].scarf;c.fillStyle='#302b31';c.fillRect(5,3,14,6);c.fillRect(6,7,5,15);c.fillRect(14,7,5,12);c.fillStyle=base;c.fillRect(6,4,12,4);c.fillRect(7,8,3,13);c.fillRect(15,8,3,10);c.fillStyle=trim;for(const y of [5,11,17]){c.fillRect(7,y,3,2);if(y<17)c.fillRect(15,y,3,2);}return;}
  if(type==='chocolate_frog'){drawChocolateFrogIcon(c);return;}
  if(type==='caught_snowy_owl'||ITEMS[type]?.owlCage){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const owl=BIRD_CAGES[type],small=owl?.variant==='pigwidgeon',horned=owl?.variant==='archimedes';
    const feather=owl?.color||'#e3e7d9',mask=small?'#d6b68b':horned?'#cda16a':'#f5eed9';
    r(4,8,18,14,'#343b33');r(5,4,15,5,'#343b33');r(8,2,9,3,'#343b33');r(10,0,5,2,'#af935f');
    r(5,8,15,12,'#29403d');
    if(owl?.variant==='parrot'){
      r(7,15,4,4,'#398778');r(8,14,7,3,'#426b7e');r(10,9,7,6,feather);
      r(12,7,5,4,'#dc6452');r(15,9,4,3,'#f4d4a3');r(15,9,1,1,'#412b36');r(18,11,1,2,'#ae834d');
    }else{
      r(small?9:8,small?13:10,small?8:10,small?6:9,feather);
      if(horned){r(7,6,2,4,feather);r(17,6,2,4,feather);}
      r(small?8:7,small?12:8,small?10:12,small?5:6,mask);
      const eyes=small?13:10;
      r(9,eyes,2,2,'#e8b558');r(15,eyes,2,2,'#e8b558');r(10,eyes,1,2,'#2a3435');r(15,eyes,1,2,'#2a3435');
    }
    for(const x of [4,11,20]){r(x,8,2,13,'#9a7a4b');r(x,9,1,11,'#dcc185');}r(5,5,3,4,'#ba9b65');r(8,3,9,2,'#d5ba82');r(18,5,3,4,'#9a7a4b');
    r(2,20,21,4,'#413c2d');r(3,20,19,1,'#dcc185');r(3,21,18,2,'#88603c');r(14,14,4,4,'#d3ad61');r(15,15,1,2,'#675038');return;
  }
  if(type==='diagon_ice_cream'||ITEMS[type]?.iceCream){
    const scoop=ITEMS[type];
    c.fillStyle='#584331';c.fillRect(8,12,9,3);c.fillRect(10,15,5,5);c.fillRect(11,20,3,3);
    c.fillStyle='#bc8e60';c.fillRect(9,13,7,2);c.fillRect(11,16,3,4);
    c.fillStyle=scoop?.artColor||'#ce9da3';c.fillRect(5,6,15,7);c.fillRect(7,3,11,4);
    c.fillStyle=scoop?.highlightColor||'#f3d4bc';c.fillRect(7,5,8,3);
    if(scoop?.iceCreamTopping){
      c.fillStyle=scoop.iceCreamTopping;c.fillRect(8,6,2,1);c.fillRect(15,5,2,2);c.fillRect(12,10,2,1);
    }
    return;
  }
  if(type==='caught_chocolate_frog'){c.fillStyle='#253c3b';c.fillRect(3,3,18,20);c.fillStyle='#84aaa1';c.fillRect(4,6,16,15);c.fillStyle='#b4d5c0';c.fillRect(5,7,2,12);c.fillStyle='#98723f';c.fillRect(6,2,12,4);iconPart(c,pen=>drawChocolateFrogIcon(pen),.7,.7,4,7);return;}
  if(ITEMS[type]?.wizardCardCollection){
    c.fillStyle='#372639';c.fillRect(4,3,17,20);
    c.fillStyle='#b69a65';c.fillRect(6,4,14,17);
    c.fillStyle='#59405f';c.fillRect(7,5,12,15);
    c.fillStyle='#ebd6a3';c.fillRect(10,7,6,8);
    c.fillStyle='#79647e';c.fillRect(11,8,4,6);
    c.fillStyle='#e1cc9c';c.fillRect(12,9,2,2);c.fillRect(11,12,4,2);
    c.fillRect(9,17,8,1);c.fillRect(8,21,11,1);
    return;
  }
  if(type==='nimbus_2000'){iconPart(c,p=>drawBroom(p,{pelvis:{x:0,y:0}},6,type),.32,.9,14,10);return;}
  if(type==='standard_book_of_spells'){c.fillStyle='#352e37';c.fillRect(4,3,16,19);c.fillStyle='#9c5345';c.fillRect(5,3,14,17);c.fillStyle='#633b39';c.fillRect(5,3,3,17);c.fillStyle='#e9d6ac';c.fillRect(8,20,11,2);c.fillStyle='#d9b66b';c.fillRect(10,6,6,1);c.fillRect(11,10,1,6);c.fillRect(9,12,5,1);c.fillRect(14,14,2,1);return;}
  if(type==='gravemysts_idol'){
    c.fillStyle='#342b3c';c.fillRect(6,7,12,13);c.fillRect(5,4,5,6);c.fillRect(14,4,5,6);c.fillStyle='#837496';c.fillRect(7,8,10,10);c.fillStyle='#c7bad2';c.fillRect(7,5,2,3);c.fillRect(15,5,2,3);c.fillRect(9,11,2,2);c.fillRect(14,11,2,2);c.fillStyle='#e5c4bc';c.fillRect(11,14,2,1);c.fillRect(9,17,6,2);c.fillStyle='#cba766';c.fillRect(3,20,18,2);c.fillRect(5,22,14,1);return;
  }
  if(ITEMS[type]?.carvedAnimal){drawCarvedBoneIcon(c,ITEMS[type].carvedAnimal);return;}
  if(type==='bone_carver_crown'){iconPart(c,p=>drawCarverCrown(p,{x:0,y:0},0),.8,.6,12,10);return;}
  if(type==='flying_broom'||type==='mounted_broom'){iconPart(c,p=>drawBroom(p,{pelvis:{x:0,y:0}},6),.34,.9,14,10);if(type==='mounted_broom'){c.fillStyle='#6aa27f';c.fillRect(17,3,5,4);c.fillStyle='#dcebc9';c.fillRect(18,4,2,1);}return;}

  if(type==='crypt_flame_sword') {
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(11,2,2,1,'#f0dfbd');r(10,3,4,12,'#5e5b50');r(11,3,2,12,'#d4bea0');
    r(11,3,1,11,'#f0dfbd');r(7,14,10,3,'#4d3e32');r(8,14,8,1,'#c8a060');
    r(11,17,3,5,'#4d3428');r(11,17,1,4,'#986a46');r(10,21,5,2,'#bd8e54');
    // Detached square embers leave the warm steel silhouette readable.
    for(const [x,y] of [[7,3],[15,6],[8,10],[16,11]]) {r(x,y,2,2,'#e67538');r(x,y,1,1,'#ffd17b');}
    r(14,2,1,2,'#f8ad50');r(6,8,1,1,'#ffd17b');return;
  }
  if(type==='caught_grave_moth'||type==='caught_crypt_beetle') {
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(7,3,10,3,'#a78a56');r(5,7,14,15,'#4b827d');r(6,8,12,13,'#739d96');
    r(7,8,1,11,'#d0efdf');r(5,21,14,2,'#b1d8c8');
    if(type==='caught_grave_moth') {
      r(9,11,3,5,'#b8a38d');r(13,11,3,5,'#b8a38d');r(10,16,5,2,'#8d7a70');
      r(12,11,1,7,'#4e414e');r(10,12,1,1,'#e2cfb3');r(14,12,1,1,'#e2cfb3');
    } else {
      r(10,13,6,5,'#3c3549');r(11,12,4,6,'#877b9b');r(12,13,1,5,'#4e414e');
      r(9,14,1,1,'#3c3549');r(16,14,1,1,'#3c3549');r(11,11,3,2,'#514357');r(11,13,1,2,'#bcadc3');
    }
    return;
  }
  if(type==='hot_chocolate'){const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};r(5,9,13,12,'#513b30');r(6,9,11,10,'#e8d8b6');r(7,9,9,3,'#70422e');r(8,10,7,1,'#b98053');r(17,10,5,8,'#d3bb91');r(18,12,2,4,'#513b30');r(6,20,13,2,'#9a7758');r(9,3,2,4,'#d4e4dc');r(12,1,2,5,'#fff0d0');r(8,12,2,5,'#fff1cd');return;}
  if(type==='honeycomb'){
    const rows=['0011100','0111110','1111111','1111111','0111110','0011100'];
    for(const [cx,cy]of [[3,3],[10,3],[17,3],[3,10],[10,10],[17,10]])
      rows.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='1'){
        const edge=y===0||y===5||row[x-1]!=='1'||row[x+1]!=='1';
        c.fillStyle=edge?'#f9e6ac':y<3?'#efb840':'#be7925';c.fillRect(cx+x-3,cy+y,1,1);
      }});
    c.fillStyle='#f3bf45';c.fillRect(16,15,2,5);c.fillRect(15,19,4,2);
    c.fillStyle='#ffe39a';c.fillRect(16,17,1,3);return;
  }
  if(ITEMS[type]?.bansheeGear&&paintGearIcon(c,type))return;
  if(type==='raw_ice'){
    c.fillStyle='#559bb9';c.fillRect(5,9,14,12);c.fillRect(8,5,9,4);c.fillStyle='#91d5e9';c.fillRect(6,10,11,9);c.fillRect(9,6,7,4);c.fillStyle='#defbff';c.fillRect(7,10,3,7);c.fillRect(10,6,2,4);return;
  }
  if(type==='butterbeer'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(14,8,6,10,'#554137');r(17,10,2,5,'#c0b094');r(16,11,2,4,'#b8966e');r(17,10,2,2,'#e5cfaa');
    r(5,7,11,12,'#543a2d');r(6,19,9,2,'#543a2d');r(7,20,7,1,'#7e5738');
    r(6,8,8,11,'#be762d');r(7,10,5,8,'#d69948');r(7,11,2,6,'#f2bc6a');r(13,11,2,7,'#925220');
    r(6,17,9,2,'#9f713a');r(7,17,6,1,'#e5b471');
    r(5,6,12,4,'#e0c390');r(6,5,4,4,'#fff1c9');r(9,3,5,6,'#f8e5b7');r(13,5,3,4,'#fff1ca');
    r(5,7,10,1,'#fff4d6');r(10,9,2,3,'#edd4a1');r(7,10,1,2,'#f3e2b6');return;
  }
  if(type==='shrinking_candy'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(3,6,3,12,'#4b3b67');r(6,8,2,8,'#4b3b67');r(2,7,2,3,'#7c629d');r(3,9,3,6,'#c8aadd');r(3,15,2,2,'#9274b2');
    r(17,8,2,8,'#4b3b67');r(19,6,3,12,'#4b3b67');r(20,7,2,3,'#9b80b7');r(19,10,3,5,'#c8aadd');r(20,15,2,2,'#9274b2');
    r(8,6,8,12,'#413652');r(7,8,10,8,'#413652');r(8,8,8,8,'#769783');r(9,7,6,3,'#cce6ac');r(9,10,6,5,'#aed092');
    r(10,10,4,1,'#f5f3c8');r(11,12,2,2,'#f5f3c8');r(8,16,8,1,'#577962');return;
  }
  if(['fern_pendant','snowflake_pendant','sunstone_pendant','hearth_pendant','jade_pendant'].includes(type)){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);},color=ITEMS[type].artColor;
    r(6,2,2,8,'#c7a46a');r(16,2,2,8,'#c7a46a');r(8,9,8,2,'#c7a46a');
    r(8,12,8,8,'#283e37');r(9,13,6,6,color);
    if(type==='fern_pendant'){r(11,11,2,10,color);r(7,13,10,2,color);r(8,16,8,2,color);}
    if(type==='snowflake_pendant'){r(11,11,2,11,color);r(6,15,12,2,color);r(8,12,2,2,'#f0ffff');r(14,18,2,2,'#f0ffff');}
    if(type==='sunstone_pendant'){r(11,10,2,12,color);r(6,15,12,2,color);r(10,14,4,4,'#fff0b8');}
    if(type==='hearth_pendant'){r(7,12,10,2,color);r(10,10,4,2,color);r(11,16,2,4,'#f9deaa');}
    if(type==='jade_pendant'){r(10,10,4,12,color);r(6,14,12,4,color);r(10,14,4,4,'#efffc3');}
    return;
  }
  if(ITEMS[type]?.base==='quiver'){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    for(const x of [10,12,14]){r(x,1,1,12,'#d9bd81');r(x-1,0,2,2,'#f2edcc');}
    r(8,6,8,18,'#3e3027');r(9,7,6,16,ITEMS[type].artColor);r(8,6,8,2,'#ddc18d');r(10,10,1,11,'#c6a779');if(type==='starter_quiver')r(12,13,2,3,'#e6d79a');return;
  }
  if (ITEMS[type]?.skillScroll) {
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    r(5,3,14,18,'#826039');r(6,4,12,16,'#edce82');r(3,2,17,4,'#f5e4b4');r(5,18,17,4,'#d3ad66');
    r(9,7,7,1,'#826039');r(9,10,7,1,'#826039');r(10,13,5,5,'#af4556');r(11,14,3,2,'#e4877a');
    const marks={second_wind:[[12,6],[11,7],[13,7],[12,8]],long_jump:[[10,8],[12,7],[14,6]],quick_revive:[[12,6],[11,7],[12,7],[13,7],[12,8]],pack_mule:[[10,6],[14,6],[10,8],[14,8]],scavenger:[[10,6],[14,6],[12,8]],steady_hand:[[12,6],[12,8],[10,7],[14,7]]};
    for(const [x,y] of marks[ITEMS[type].skillScroll]||[])r(x,y,1,1,'#294e63');return;
  }
  if (ITEMS[type]?.bag) {
    const r = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
    r(6,7,12,14,'#3a3024'); r(7,8,10,12,ITEMS[type].color);
    r(9,3,6,5,'#dac28b'); r(8,6,8,3,'#655334');
    r(8,10,2,8,'#fff1c033'); r(11,11,4,5,'#f5d782'); r(12,12,2,3,'#5b6643');
    return;
  }
  if(['relic_dust','magic_essence','legendary_essence'].includes(type)){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    if(type==='relic_dust'){r(4,15,16,5,'#776650');r(7,11,10,7,'#b4a17a');r(10,7,4,9,'#ddc99c');r(3,7,2,2,'#c4af87');r(18,4,2,2,'#ddc99c');}
    else {const legendary=type==='legendary_essence',color=legendary?'#efb456':'#58bedb';r(8,6,8,14,color);r(6,11,12,6,color);r(10,2,4,19,legendary?'#fff2b4':'#cef8ff');r(3,8,2,3,color);if(legendary){r(17,3,3,3,'#fced8a');r(17,18,4,2,color);}else r(18,7,2,2,color);}
    return;
  }
  // Training equipment keeps its familiar base silhouette with a copper tag.
  if(type.startsWith('starter_')&&ITEMS[type.slice(8)]){
    paintItemBase(c,type.slice(8));c.fillStyle='#644b31';c.fillRect(2,19,6,4);c.fillStyle='#d2aa70';c.fillRect(3,20,4,2);return;
  }
  if(paintGearIcon(c,type))return;
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  if(type==='azure_bead'){r(10,2,4,4,'#b8a578');r(6,7,12,12,'#256981');r(4,10,16,6,'#256981');r(8,8,8,9,'#68d9ed');r(8,8,3,3,'#ddfaff');r(10,19,4,2,'#184c65');return;}
  if(type==='brinebell_deed'){
    r(5,3,14,17,'#665239');r(6,4,12,15,'#e7d8a5');r(8,7,8,1,'#877456');r(8,10,6,1,'#877456');
    r(13,14,4,8,'#924e42');r(12,13,6,5,'#ae6047');r(14,14,2,2,'#e0a46a');return;
  }
  if(type==='brinebell_wool'||type==='brinebell_black_wool'){
    const dark=type==='brinebell_black_wool',shadow=dark?'#3c3844':'#ab9e8c',base=dark?'#67606e':'#e8dfc4';
    r(4,10,16,8,shadow);r(6,7,12,12,shadow);r(8,5,6,15,shadow);
    for(const [x,y] of [[4,11],[7,7],[11,6],[14,9],[16,12],[9,13]]){r(x,y,5,5,base);r(x+1,y-1,3,2,dark?'#88808c':'#fff4d6');}return;
  }
  if(type==='brinebell_timber'||type==='brinebell_canvas'){
    const cloth=type==='brinebell_canvas';for(let i=0;i<4;i++){r(3+i*2,15-i*3,12,4,cloth?'#bdb5a3':'#866441');r(3+i*2,15-i*3,11,2,cloth?'#f0e5c6':'#bf9663');}return;
  }
  if(type==='brinebell_fittings'){for(const x of [4,13]){r(x,7,3,11,'#886b44');r(x,14,7,4,'#ba9859');r(x+4,5,3,12,'#e0c07a');r(x+1,4,5,3,'#a78456');}return;}
  if(type==='brinebell_biscuit'){r(5,6,13,13,'#bb884e');r(3,9,17,7,'#c99756');r(7,5,10,3,'#eac082');for(const [x,y] of [[7,10],[12,8],[15,14],[9,15]])r(x,y,2,2,'#875d39');return;}
  if(type==='phoenix_down_potion'){
    r(9,2,6,3,'#755043');r(10,2,4,1,'#c79866');r(9,5,6,4,'#59404a');
    r(7,8,10,2,'#59404a');r(5,10,14,9,'#59404a');r(7,19,10,3,'#59404a');
    r(7,11,10,7,'#ba5544');r(8,18,8,2,'#df8851');r(7,11,2,6,'#ffca86');
    r(11,15,2,4,'#ffcd79');r(12,12,2,4,'#fff1b5');r(14,10,2,4,'#ffcb73');
    r(11,6,2,2,'#d89a64');return;
  }
  if(type==='caught_marsh_firefly'){
    r(7,3,10,3,'#8f7044');r(8,3,8,1,'#d4b078');r(5,6,14,2,'#43665c');
    r(4,8,16,12,'#43665c');r(6,20,12,2,'#43665c');r(6,8,12,12,'#7d9c77');
    r(6,9,2,9,'#c6d1aa');r(8,13,9,5,'#aac876');r(10,11,5,7,'#c7de80');
    r(10,12,4,2,'#526047');r(11,11,2,2,'#59463b');r(11,14,3,3,'#f5f6a5');
    r(12,14,1,2,'#fff7ce');return;
  }
  if(type==='bellglass_magic_mushroom'){
    r(10,10,5,11,'#564258');r(11,11,2,8,'#ccb398');r(9,20,7,1,'#79647c');
    r(7,5,10,8,'#50385e');r(5,8,14,5,'#50385e');r(4,13,16,2,'#50385e');
    r(8,6,8,5,'#9980b5');r(6,9,12,4,'#785b9a');r(7,13,10,1,'#b599c6');
    r(8,8,2,2,'#d9cae2');r(13,7,2,2,'#c9b6d7');r(15,10,2,2,'#a8cba6');return;
  }
  if(type==='brinebell_shears'){
    r(5,14,5,6,'#53676a');r(14,14,5,6,'#53676a');r(6,15,3,3,'#a2ada2');r(15,15,3,3,'#a2ada2');
    r(9,10,6,5,'#9bafaa');r(11,9,2,4,'#e5ddbb');
    for(let i=0;i<8;i++){r(10-i,10-i,2,2,'#a6b8ae');r(13+i,10-i,2,2,'#d9dfc6');}return;
  }
  if(type==='tideglass_lens'){
    r(9,2,6,2,'#5c5247');r(6,4,12,2,'#7c6654');r(4,6,16,12,'#795e4a');
    r(3,9,18,6,'#544a43');r(6,6,12,12,'#cc9c70');r(6,8,12,8,'#33666c');
    r(8,6,8,12,'#4b929d');r(9,7,6,10,'#6ecccb');r(8,7,5,3,'#b9ede1');
    r(11,10,5,3,'#9bd9d0');r(15,13,3,3,'#376c8b');r(6,18,12,2,'#765c4d');
    r(9,20,6,2,'#494641');r(10,2,4,2,'#c79c73');return;
  }
  if(type==='moon_prism'){for(let y=3;y<22;y++){const w=Math.max(1,7-Math.abs(y-12)*.7)|0;r(12-w,y,w*2+1,1,y<12?'#a8a0ee':'#625baf');}r(11,5,2,12,'#e0dbff');return;}
  if(type==='starheart'){r(10,2,4,20,'#5cb9a0');r(2,10,20,4,'#5cb9a0');r(6,6,12,12,'#5cb9a0');r(8,8,8,8,'#a2f3d4');r(10,6,3,10,'#efffea');r(6,10,11,3,'#efffea');return;}
  if(type==='rainwheel_eye'){r(10,2,5,3,'#d9ac63');r(6,6,13,12,'#775b40');r(4,8,17,8,'#aa854f');r(7,7,11,9,'#55a996');r(7,10,11,4,'#eac781');r(10,9,5,5,'#245d62');r(12,10,1,3,'#b5efce');r(8,18,2,4,'#d9ac63');r(14,18,2,4,'#d9ac63');return;}
  if(type==='ritual_dagger'){r(11,2,3,12,'#91efcf');r(9,5,2,7,'#3e9b89');r(8,13,9,3,'#ddb457');r(11,16,3,5,'#78563f');r(10,20,5,2,'#eabf5c');return;}
  if(ITEMS[type]?.energyBlade){const blade=ITEMS[type].bladeColor;r(10,16,4,6,'#80603b');r(7,18,10,3,'#d7b264');if(blade==='#090611')r(10,0,5,19,'#be91ff');r(11,1,3,17,blade);if(blade!=='#090611')r(12,1,1,17,'#f4ffff');if(type==='energy_blade_red'){r(5,18,2,2,blade);r(17,18,2,2,blade);}else if(type==='energy_blade_blue'){r(7,16,2,2,blade);r(15,16,2,2,blade);r(10,15,6,2,blade);}else{r(6,19,2,2,blade);r(16,19,2,2,blade);r(9,15,8,2,blade);}for(const [x,y] of [[7,5],[17,9],[8,13]])r(x,y,2,2,blade);return;}
  if(type==='necromancer_dagger'){r(11,1,3,11,'#b36de0');r(9,4,2,9,'#6e3f9d');r(8,12,9,3,'#8fd3bd');r(11,15,3,7,'#352541');r(9,20,7,2,'#cf8cff');r(6,7,3,2,'#cf8cff');return;}
  if(type==='friendship_wand'){r(11,3,3,17,'#ff8fc8');r(7,2,11,4,'#ffb4df');r(5,4,4,4,'#ffb4df');r(15,4,4,4,'#ffb4df');r(10,7,5,5,'#fff0ff');return;}
  if(type==='sword_of_a_thousand_truths'){r(10,1,5,15,'#fff0ff');r(7,5,11,4,'#ff8fc8');r(10,15,5,7,'#8e5ad4');r(7,20,11,3,'#ffb4df');return;}
  if(type==='staff'||type==='greyhaven_rowan_staff'){
    const rowan=type==='greyhaven_rowan_staff';
    for(let y=7;y<23;y++){
      const x=8+Math.floor((23-y)/5);
      r(x,y,4,1,'#453137');r(x+1,y,2,1,rowan?'#a77a51':'#9d7cc8');
    }
    r(9,5,6,3,rowan?'#b99761':'#836698');
    r(9,2,7,3,'#4b385e');r(8,3,9,3,'#4b385e');r(10,2,5,4,'#ae8bdc');
    r(10,2,3,2,'#e4c9f5');r(12,4,3,2,'#7e64ad');
    return;
  }
  if(type==='mana_rune'){r(10,3,5,18,'#78d6e8');r(6,8,13,5,'#b7f7ff');r(8,5,9,12,'#347d9c');r(10,8,4,6,'#e2ffff');return;}
  if(type==='void_sigil'){r(5,6,14,13,'#422466');r(8,3,8,18,'#9f82e8');r(3,10,18,4,'#cbb0ff');r(10,9,4,5,'#1e1237');return;}
  if(type==='astral_heart'){r(6,5,5,5,'#e48cff');r(13,5,5,5,'#e48cff');r(5,9,14,9,'#ffb5ff');r(9,17,6,4,'#c74ee9');r(10,8,4,5,'#fff0ff');return;}
  if (type === "barricade") {
    for (let n = 0; n < 3; n++) {
      r(4 + n * 6, 3, 3, 19, "#9d7549");
      r(4 + n * 6, 3, 1, 19, "#cbae72");
    }
    r(2, 8, 20, 3, "#785236");
    r(2, 16, 20, 3, "#785236");
    return;
  }
  function line(x, y, xx, yy, color, width = 1) {
    const steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(xx - x), Math.abs(yy - y))),
    );
    for (let n = 0; n <= steps; n++)
      r(
        Math.round(x + ((xx - x) * n) / steps),
        Math.round(y + ((yy - y) * n) / steps),
        width,
        width,
        color,
      );
  };
  const gold = "#d5ad61",
    dark = "#202d31",
    silver = "#cadcd8",
    green = "#82aa63";
  const def = ITEMS[type],
    originalType = type;
  type = ['stick','sapphire','reedwatch_ward_lantern','dreamember_lantern','broom_speed_potion'].includes(originalType)?originalType:itemKind(type);
  if(def?.warlockGear){
    const cloth=def.artColor,bone='#d0c2a2',ink='#292332',mint='#81ceb1';
    if(type==='hat'){r(9,2,6,3,ink);r(6,5,12,4,cloth);r(4,9,16,12,ink);r(5,9,3,11,cloth);r(16,9,3,11,cloth);r(8,8,8,2,bone);r(8,11,8,6,'#443344');r(9,12,2,1,mint);r(13,12,2,1,mint);}
    else if(type==='armor'){r(7,3,10,5,cloth);r(3,7,18,7,cloth);r(6,13,12,9,cloth);r(11,8,2,13,ink);r(5,7,3,3,bone);r(16,7,3,3,bone);r(6,20,5,2,bone);r(13,20,5,2,bone);r(10,10,4,2,mint);}
    else if(type==='charm'){line(6,3,8,10,bone,1);line(18,3,16,10,bone,1);r(8,10,8,11,ink);r(9,11,6,8,cloth);r(11,10,2,11,mint);r(8,14,8,2,mint);}
    else if(type==='staff'){r(11,8,2,15,cloth);r(8,2,8,7,ink);r(9,3,6,5,bone);r(9,4,2,2,'#25392f');r(13,4,2,2,'#25392f');r(10,4,1,1,mint);r(13,4,1,1,mint);r(10,8,4,3,bone);r(10,9,1,2,ink);r(13,9,1,2,ink);r(10,15,4,2,bone);}
    else if(type==='cape'){r(8,2,8,3,bone);r(6,5,12,13,cloth);r(4,11,16,7,cloth);r(4,18,4,4,cloth);r(10,18,4,3,cloth);r(16,18,4,4,cloth);r(11,6,2,11,ink);}
    else {paintItemBase(c,def.base);r(9,10,6,4,cloth);r(10,10,4,1,bone);}
    return;
  }
  if (def?.style === "safari") {
    const khaki = def.artColor, trim = "#74553c", pale = "#eee0b0";
    if (type === "hat") {
      r(7,4,11,12,khaki); r(5,9,15,7,khaki); r(2,15,21,3,pale);
      r(6,12,14,3,trim); r(11,3,3,10,pale);
    } else if (type === "armor") {
      r(5,4,15,17,khaki); r(10,3,5,5,trim); r(12,8,1,13,trim);
      r(6,10,5,6,trim); r(14,10,5,6,trim); r(6,10,5,2,pale); r(14,10,5,2,pale);
    } else if (type === "pants") {
      r(5,3,14,6,khaki); r(5,9,5,13,khaki); r(14,9,5,13,khaki);
      r(5,4,14,2,trim); r(4,11,6,5,trim); r(14,11,6,5,trim); r(11,4,3,2,pale);
    } else for (const x of [2,13]) {
      if (type === "shoulder_armor") { r(x,7,9,9,khaki); r(x,7,9,2,pale); r(x+3,10,3,3,trim); }
      if (type === "gloves") { r(x+1,8,6,12,khaki); r(x+6,12,3,5,khaki); r(x,18,8,3,pale); }
      if (type === "boots") { r(x+1,4,6,16,khaki); r(x,18,10,4,trim); r(x+2,6,4,2,pale); r(x+2,11,4,2,pale); }
    }
    return;
  }
  switch (type) {
    case 'critter_net':
      line(5,23,12,11,'#a27d4f',2);line(8,3,18,3,'#c3ccb5',2);line(7,4,7,11,'#c3ccb5',2);line(19,4,19,11,'#c3ccb5',2);line(8,12,18,12,'#c3ccb5',2);for(let i=9;i<19;i+=3)line(i,4,i,11,'#8daba3');line(8,7,18,7,'#8daba3');break;
    case 'caught_fish':
      r(7,3,10,3,'#a78a56');r(5,7,14,15,'#4b827d');r(7,7,10,14,'#9bcbc180');r(7,8,2,11,'#d0efdf');r(5,21,14,2,'#b1d8c8');r(8,12,3,6,'#4f9cc0');r(11,12,7,5,'#84d6dc');r(15,13,2,2,'#173f54');r(12,11,3,1,'#e6cf83');break;
    case 'caught_crab':
      r(3,7,19,15,'#493e2e');r(9,13,8,5,'#dc8862');r(7,11,3,3,'#efb77e');r(17,11,3,3,'#efb77e');r(8,18,3,1,'#df9e70');r(16,18,3,1,'#df9e70');for(let i=4;i<23;i+=4)r(i,7,1,15,'#bea775');r(3,6,19,2,'#bea775');r(3,21,19,2,'#bea775');r(10,3,5,3,'#bea775');break;
    case 'empty_jar': case 'caught_frog': case 'caught_dragonfly': case 'caught_fairy':
      r(7,3,10,3,'#a78a56');r(5,7,14,15,'#4b827d');r(7,7,10,14,'#9bcbc180');r(7,8,2,11,'#d0efdf');r(5,21,14,2,'#b1d8c8');if(type!=='empty_jar'){r(10,13,type==='caught_frog'?5:3,5,type==='caught_fairy'?'#c7a1dd':type==='caught_dragonfly'?'#85c6cd':'#759c51');r(10,12,1,1,'#f3eebb');r(14,12,1,1,'#f3eebb');}break;
    case 'critter_cage': case 'caught_bird': case 'caught_white_mouse': case 'caught_scavenger':
      r(3,7,19,15,'#493e2e');if(type!=='critter_cage')r(8,12,type==='caught_bird'?6:8,7,type==='caught_white_mouse'?'#e5e7dc':type==='caught_bird'?'#bca477':'#9b886f');for(let i=4;i<23;i+=4)r(i,7,1,15,'#bea775');r(3,6,19,2,'#bea775');r(3,21,19,2,'#bea775');r(10,3,5,3,'#bea775');break;
    case 'dreamember_lantern':
      r(8,2,9,2,dark);r(7,4,2,5,gold);r(16,4,2,5,gold);r(5,8,15,3,dark);r(6,11,13,9,gold);r(8,11,9,8,'#b9e8ae');r(11,13,3,5,'#61b77f');r(12,13,1,3,'#f2ffce');r(5,20,15,3,dark);r(11,9,2,2,gold);break;
    case 'reedwatch_ward_lantern':
      r(8,2,9,2,dark); r(7,4,2,5,gold); r(16,4,2,5,gold);
      r(5,8,15,3,dark); r(6,11,13,9,'#55644a'); r(8,11,9,8,'#9ad68e');
      r(11,13,3,5,'#ddf6b1'); r(5,20,15,3,dark); r(11,9,2,3,gold);
      break;
    case "lantern":
      r(8,2,9,2,dark); r(7,4,2,5,gold); r(16,4,2,5,gold);
      r(5,8,15,3,dark); r(6,11,13,9,gold); r(8,11,9,8,"#fff0ab");
      r(11,13,3,5,"#ffa13f"); r(5,20,15,3,dark); r(11,9,2,11,gold);
      break;
    case "torch":
      r(10,11,4,12,"#805635"); r(9,9,6,5,"#aa986c");
      r(7,4,10,7,"#ec6936"); r(10,1,4,10,"#ffac42"); r(11,5,3,6,"#fff0a4");
      break;
    case "rifle":
      line(4,20,18,6,"#765036",4); line(12,11,21,2,"#39434b",2);
      line(13,11,22,2,"#c8d2ca"); r(3,17,4,6,"#a87b49");
      r(11,14,3,4,dark); r(13,6,4,2,dark);
      break;
    case "cartridge":
      r(9,6,6,15,gold); r(10,3,4,4,"#b97f49"); r(11,2,2,2,"#dbb176");
      r(10,8,2,12,"#fff0ab"); r(8,20,8,2,"#8c663a");
      break;
    case "stick":
      line(5, 13, 12, 3, "#9e7646", 2);
      line(9, 8, 14, 6, "#bf9c60", 1);
      break;
    case "log":
      r(3, 5, 10, 7, "#755237");
      r(3, 5, 10, 2, "#af8953");
      r(10, 5, 4, 7, "#d5b774");
      r(11, 7, 2, 3, "#8e663c");
      break;
    case "stone":
      r(3, 6, 11, 7, "#68766d");
      r(5, 3, 7, 9, "#929e8e");
      r(5, 3, 6, 2, "#c6c9ab");
      r(9, 7, 3, 5, "#79867b");
      break;
    case "bone_shard":
      line(5, 20, 18, 5, "#9a8f76", 3);
      line(7, 19, 19, 4, "#eee5c4", 2);
      r(17, 3, 4, 4, "#c9bea0");
      r(4, 18, 4, 4, "#c9bea0");
      break;
    case "golem_core":
      r(5, 5, 14, 15, "#304d4a");
      r(7, 3, 10, 18, "#709f91");
      r(9, 6, 6, 12, "#a5e0bf");
      r(10, 9, 4, 5, "#e0ffd0");
      break;
    case "web_silk":
      line(3, 5, 20, 20, "#d9c9e7", 1);
      line(20, 5, 3, 20, "#d9c9e7", 1);
      line(11, 3, 11, 22, "#f4eafa", 1);
      line(4, 12, 19, 12, "#b9a5cf", 1);
      break;
    case "beast_fang":
      line(7, 4, 15, 20, "#8f7957", 3);
      line(8, 4, 16, 18, "#fff0c8", 2);
      r(6, 3, 5, 4, "#d9c99e");
      break;
    case "frost_berry":
      r(10, 3, 3, 6, "#71905e");
      r(6, 8, 12, 12, "#522f58");
      r(8, 6, 9, 13, "#d879a4");
      r(10, 8, 3, 3, "#ffd5e8");
      r(14, 12, 3, 3, "#eea8d0");
      break;
    case "wand":
      line(7, 20, 15, 7, "#745a87", 2);
      r(12, 3, 7, 7, def.artColor);
      r(14, 4, 3, 3, "#f4e7ff");
      r(11, 10, 5, 2, gold);
      if (def.style === "flame") {
        r(11, 1, 8, 4, "#ff6034");
        r(13, 0, 4, 4, "#ffd45b");
        r(15, 3, 5, 4, "#f18b45");
      }
      break;
    case "cape":
      r(8, 3, 8, 3, gold);
      r(7, 6, 10, 5, def.artColor);
      r(5, 11, 14, 10, def.artColor);
      r(7, 9, 2, 11, "#583456");
      r(16, 12, 2, 8, "#d09bc4");
      break;
    case "sword":
    case "dagger": {
      const end = type === "sword" ? 3 : 8;
      line(7, 17, 20, end, dark, 3);
      line(8, 17, 21, end, silver, 2);
      line(9, 16, 21, end, "#f2f1d4");
      line(5, 15, 10, 20, gold, 2);
      line(4, 21, 8, 17, "#8b583c", 2);
      r(6,19,1,1,"#dfbb82");r(8,17,1,1,"#f5e2ae");
      r(3, 21, 3, 2, gold);
      break;
    }
    case "bow":
      line(7, 2, 14, 5, dark, 3);
      line(14, 5, 18, 11, dark, 3);
      line(18, 11, 14, 18, dark, 3);
      line(14, 18, 7, 21, dark, 3);
      line(8, 3, 15, 6, gold, 2);
      line(15, 6, 18, 12, gold, 2);
      line(18, 12, 14, 18, gold, 2);
      line(14, 18, 8, 22, gold, 2);
      line(8, 3, 8, 22, "#ece2b2");
      r(17, 10, 3, 5, "#765336");
      r(17,11,2,1,"#d5ad61");r(17,13,2,1,"#d5ad61");
      break;
    case "arrow":
      line(3, 20, 19, 4, "#6d4e36", 2);
      line(4, 20, 20, 4, gold);
      r(17, 2, 5, 3, silver);
      r(20, 3, 2, 5, silver);
      line(2, 15, 7, 20, "#ecdfbc", 2);
      line(2, 19, 4, 21, "#9cbd92", 2);
      break;
    case 'broom_speed_potion':
      // Mint glass, a slanted gold stopper and two speed streaks.
      r(12,2,7,4,dark);r(13,2,5,2,gold);r(12,5,5,4,'#cfefe1');
      r(9,7,9,15,dark);r(6,10,14,10,dark);r(8,9,10,10,'#307677');
      r(10,10,7,10,'#83d2bc');r(9,11,2,4,'#efffe3');r(12,17,4,2,'#c9f5cf');
      r(2,10,4,1,'#ace6d6');r(1,14,6,1,'#ecce76');r(3,18,3,1,'#83d2bc');
      break;
    case "stamina_potion":
    case "potion":
      r(9, 2, 7, 3, dark);
      r(10, 2, 5, 2, gold);
      r(9, 5, 7, 4, "#a5c9c7");
      r(6, 9, 13, 11, dark);
      r(8, 7, 9, 15, "#92c1bd");
      r(7, 10, 11, 10, type === "stamina_potion" ? "#2c7948" : "#a62d5c");
      r(9, 11, 7, 10, type === "stamina_potion" ? "#7fdb87" : "#e34e78");
      r(8, 10, 2, 5, "#fae6dc");
      r(10, 18, 6, 2, type === "stamina_potion" ? "#c5ff98" : "#f68e96");
      break;
    case "shield":
      r(4, 3, 16, 12, dark);
      r(6, 3, 12, 17, dark);
      r(9, 19, 6, 3, dark);
      r(6, 5, 12, 10, gold);
      r(8, 14, 8, 5, gold);
      r(10, 19, 4, 2, gold);
      r(8, 6, 8, 9, "#507c63");
      r(9, 14, 6, 4, "#507c63");
      r(11, 5, 2, 14, "#88ad79");
      r(10, 10, 4, 4, silver);
      break;
    case "gloves":
      for (const x of [2, 13]) {
        r(x, 10, 8, 11, dark);
        r(x + 1, 7, 2, 12, green);
        r(x + 4, 5, 2, 14, green);
        r(x + 2, 12, 6, 7, green);
        r(x + 7, 11, 2, 5, "#557e4d");
        r(x + 1, 19, 7, 3, "#b1b876");
        r(x + 2, 8, 1, 3, "#ecdfb7");
        r(x + 5, 6, 1, 3, "#ecdfb7");
      }
      break;
    case "boots":
      for (const x of [2, 13]) {
        r(x, 5, 7, 15, dark);
        r(x + 1, 6, 5, 12, "#567b46");
        r(x + 2, 16, 8, 5, green);
        r(x, 20, 10, 2, "#b6925d");
        r(x + 1, 8, 5, 2, "#a9bf76");
        r(x + 4, 14, 2, 5, "#bbce8b");
      }
      break;
    case "pants":
      r(5, 3, 15, 7, dark);
      r(6, 5, 12, 5, "#8dafaa");
      r(6, 9, 5, 12, "#7b9799");
      r(14, 9, 5, 12, "#647c83");
      r(6, 4, 13, 2, "#bfac77");
      r(10, 4, 3, 2, gold);
      r(7, 11, 1, 8, "#a6b8ad");
      r(15, 11, 1, 8, "#95a59f");
      break;
    case "armor":
      r(5, 3, 5, 7, dark);
      r(15, 3, 5, 7, dark);
      r(6, 7, 13, 15, dark);
      r(6, 4, 3, 7, "#bb9766");
      r(16, 4, 3, 7, "#bb9766");
      r(8, 8, 9, 12, "#997044");
      r(8, 11, 9, 2, "#c39b62");
      r(8, 17, 9, 2, "#c39b62");
      r(11, 8, 2, 12, "#674b33");
      break;
    case "hat":
      r(2, 15, 21, 4, dark);
      r(7, 6, 11, 10, dark);
      r(8, 5, 9, 10, gold);
      r(6, 10, 13, 6, gold);
      r(3, 15, 19, 3, "#ecd18f");
      r(7, 12, 11, 3, "#6c603f");
      r(9, 6, 4, 2, "#f0dca0");
      break;
    case "santa_hat":
      r(2, 15, 21, 4, dark);
      r(6, 9, 14, 8, dark);
      r(8, 6, 10, 10, "#d94d55");
      r(5, 11, 15, 6, "#e45b5b");
      r(4, 15, 18, 3, "#f5f0df");
      r(16, 5, 5, 5, "#f5f0df");
      r(19, 3, 4, 4, "#ffffff");
      break;
    case "shoulder_armor":
      for (const x of [2, 14]) {
        r(x, 8, 9, 11, dark);
        r(x + 1, 6, 7, 9, gold);
        r(x + 2, 5, 5, 5, "#ddc38a");
        r(x + 2, 15, 6, 2, "#b58c56");
        r(x + 4, 8, 2, 5, "#f0dda7");
      }
      break;
    case "charm":
      line(6, 3, 4, 9, gold);
      line(4, 9, 12, 14, gold);
      line(12, 14, 20, 9, gold);
      line(20, 9, 18, 3, gold);
      r(9, 12, 7, 10, "#755134");
      r(10, 13, 5, 8, "#ffb744");
      r(11, 14, 3, 5, "#ffdc7c");
      r(11, 14, 2, 2, "#fff1b5");
      break;
    case "relic":
      r(5, 5, 14, 15, dark);
      r(7, 3, 10, 17, def.artColor || gold);
      r(9, 5, 6, 13, "#343544");
      r(10, 7, 4, 9, def.artColor || gold);
      r(7, 2, 10, 2, gold);
      r(7, 19, 10, 2, gold);
      break;
    case "trap":
      line(3, 15, 8, 20, dark, 3);
      line(8, 20, 17, 20, dark, 3);
      line(17, 20, 21, 15, dark, 3);
      line(3, 14, 8, 19, silver, 2);
      line(8, 19, 17, 19, silver, 2);
      line(17, 19, 21, 14, silver, 2);
      line(4, 13, 8, 6, "#899a8c", 2);
      line(8, 6, 17, 6, "#899a8c", 2);
      line(17, 6, 21, 13, "#899a8c", 2);
      for (let x = 6; x < 21; x += 4) {
        r(x, 8, 2, 3, "#dde0b4");
        r(x, 15, 2, 3, "#dde0b4");
      }
      r(10, 11, 6, 3, gold);
      break;
    case "cup_of_tea":
      r(15,10,7,7,dark);r(16,11,5,5,"#e6d9b5");r(17,12,3,3,dark);
      r(3,8,15,10,dark);r(5,18,11,2,dark);r(4,9,13,7,"#fff1ce");
      r(5,15,11,3,"#cfbc99");r(5,9,11,2,"#975635");r(5,12,11,2,"#568884");
      r(7,4,2,3,"#dfebdc");r(9,2,2,2,"#dfebdc");r(13,3,1,4,"#dfebdc");
      break;
    case "shovel":
      {
      // The equipment icon raster accepts integer spans only. Sample the
      // original rotated rectangles at pixel centers inside the 24px icon.
      const cos=Math.cos(.72),sin=Math.sin(.72);
      const r=(x,y,w,h,color)=>{
        c.fillStyle=color;
        for(let j=0;j<24;j++)for(let i=0;i<24;i++){
          const u=(i-11.5)*cos+(j-11.5)*sin,v=(j-11.5)*cos-(i-11.5)*sin;
          if(u>=x&&u<x+w&&v>=y&&v<y+h)c.fillRect(i,j,1,1);
        }
      };
      r(-2,-10,4,16,dark);r(-1,-9,2,15,"#c68d52");r(-4,-13,8,6,dark);r(-2,-11,4,2,"#967047");
      r(-5,4,10,7,dark);r(-3,11,6,2,dark);r(-4,5,8,5,"#8da8ac");r(-3,6,3,4,"#d5e0d3");r(-2,10,4,2,"#70848b");
      break;
      }
    case "sapphire":
      r(3,8,18,7,dark);r(6,5,12,13,dark);r(9,3,6,17,dark);
      r(4,9,16,5,"#285abe");r(7,6,10,11,"#2775dc");r(10,4,4,15,"#264da2");
      r(7,7,8,7,"#4fb6fa");r(10,5,4,4,"#9ae6ff");r(6,9,3,3,"#e0fbff");r(12,11,5,4,"#2452b9");r(10,15,4,2,"#64c6ff");break;
    case "fruit":
      r(10,4,2,6,dark);r(12,3,7,4,dark);r(12,5,5,3,"#618142");r(14,4,4,1,"#b6cd69");
      r(4,10,16,6,dark);r(6,8,12,11,dark);r(9,18,6,3,dark);
      r(5,11,14,4,"#b94e34");r(7,9,10,9,"#d96839");r(10,17,4,3,"#9d4235");
      r(6,11,7,4,"#f6994b");r(8,10,3,2,"#ffe298");r(14,14,3,3,"#ad4236");break;
    case "apple":
      r(5,9,14,11,'#563529');r(7,7,10,15,'#8f3834');r(6,9,12,10,'#bc4e3c');r(8,9,4,3,'#e38a59');r(11,4,2,5,'#6c4c30');r(13,4,6,3,'#80914b');
      break;
    case "coconut":
      r(5, 7, 14, 13, dark);
      r(6, 6, 13, 14, "#765236");
      r(8, 5, 10, 3, "#ad8251");
      r(8, 9, 9, 8, "#9a6b3c");
      r(10, 10, 2, 2, "#d7b777");
      r(14, 10, 2, 2, "#d7b777");
      r(12, 3, 3, 4, "#567848");
      break;
    case "meat":
      line(4, 20, 10, 14, "#e4d6b4", 3);
      r(2, 19, 3, 4, "#fff0cf");
      r(4, 21, 3, 2, "#fff0cf");
      r(9, 5, 11, 12, "#703c42");
      r(7, 9, 14, 6, "#9d4a52");
      r(11, 5, 8, 12, "#c76f76");
      r(12, 7, 5, 3, "#edaf98");
      r(9, 12, 3, 4, "#e39984");
      break;
    default:
      r(8, 8, 8, 8, gold);
  }
  if (def?.variant || def?.relic) {
    // Distinct palette, trim, silhouette and emblem for every catalog item.
    const tint = def.artColor;
    if (type === "hat") {
      r(7, 7, 10, 5, tint);
      if (def.style === "horned") {
        line(5, 10, 3, 3, "#e4d8ac", 2);
        line(18, 10, 21, 3, "#e4d8ac", 2);
      }
      if (def.style === "hood") {
        r(5, 6, 3, 12, tint);
        r(17, 6, 3, 12, tint);
      }
      if (def.style === "circlet") {
        r(4, 10, 17, 2, tint);
        r(11, 7, 3, 4, "#e8d5ff");
      }
      if (["helmet", "fullhelm"].includes(def.style)) {
        r(5, 8, 3, 9, tint);
        r(16, 8, 3, 9, tint);
        r(7, 13, 10, 4, def.style === "fullhelm" ? "#48545a" : tint);
        r(8, 18, 8, 2, dark);
        if (def.style === "fullhelm") r(9, 14, 6, 1, "#d8e3dc");
      }
      if (def.style === "mask") {
        r(6, 11, 13, 7, tint);
        r(8, 13, 3, 2, "#f1d98d");
        r(14, 13, 3, 2, "#f1d98d");
        r(10, 18, 5, 2, "#31563a");
      }
      if (def.style === "crown") {
        r(5, 9, 14, 3, tint);
        r(6, 5, 3, 5, tint);
        r(11, 3, 3, 7, tint);
        r(16, 5, 3, 5, tint);
        r(11, 8, 3, 3, "#fff0b4");
      }
    } else if (type === "shoulder_armor") {
      r(3, 8, 7, 4, tint);
      r(2, 10, 9, 8, tint);
      r(3, 17, 8, 3, dark);
      r(5, 7, 4, 3, "#e7d4a0");
      r(14, 8, 7, 4, tint);
      r(13, 10, 9, 8, tint);
      r(14, 17, 8, 3, dark);
      r(16, 7, 4, 3, "#e7d4a0");
      if (def.style === "leaf") {
        line(4, 15, 9, 10, "#c9df9e", 2);
        line(15, 15, 20, 10, "#c9df9e", 2);
      } else if (def.style === "moon") {
        r(5, 12, 3, 3, "#e7d8ff");
        r(16, 12, 3, 3, "#e7d8ff");
      } else if (def.style === "sun") {
        r(5, 11, 3, 5, "#fff0b4");
        r(16, 11, 3, 5, "#fff0b4");
      }
    } else if (type === "armor") {
      r(8, 6, 9, 13, tint);
      if (def.style === "robe" || def.style === "coat") r(6, 17, 14, 5, tint);
      if (def.style === "plate") {
        r(4, 5, 5, 5, tint);
        r(16, 5, 5, 5, tint);
      }
    } else if (type === "pants") {
      r(6, 7, 5, 12, tint);
      r(14, 7, 5, 12, tint);
    } else if (type === "gloves") {
      r(5, 10, 5, 7, tint);
      r(15, 8, 5, 7, tint);
      if (def.style === "spiked") {
        r(4, 7, 2, 4, "#d2e1a5");
        r(17, 5, 2, 4, "#d2e1a5");
      }
    } else if (type === "boots") {
      r(5, 6, 5, 12, tint);
      r(14, 6, 5, 12, tint);
      if (def.style === "tall") {
        r(4, 3, 6, 4, tint);
        r(13, 3, 6, 4, tint);
      }
    } else if (type === "sword" || type === "dagger") {
      line(
        10,
        15,
        20,
        type === "sword" ? 3 : 8,
        tint,
        def.style === "broad" ? 4 : 2,
      );
      if (def.style === "crescent" || def.style === "hook")
        line(18, 7, 22, 6, tint, 2);
    } else if (type === "shield") {
      r(8, 7, 9, 11, tint);
      if (def.style === "tower") {
        r(5, 4, 3, 15, tint);
        r(17, 4, 3, 15, tint);
      }
    } else if (type === "bow") {
      line(14, 3, 20, 12, tint, 2);
      line(20, 12, 14, 21, tint, 2);
      if (def.style === "winged") {
        line(14, 3, 21, 4, tint, 2);
        line(14, 21, 21, 20, tint, 2);
      }
    } else if (type === "relic") {
      const accent = "#fff0b4";
      if (def.relicStyle === "scarab") {
        r(9, 8, 6, 8, accent);
        r(6, 10, 3, 5, tint);
        r(15, 10, 3, 5, tint);
        line(10, 7, 8, 4, accent);
        line(14, 7, 16, 4, accent);
      } else if (def.relicStyle === "eye") {
        r(7, 10, 10, 5, accent);
        r(10, 8, 4, 9, tint);
        r(11, 10, 2, 4, dark);
      } else if (def.relicStyle === "stone") {
        r(8, 8, 8, 8, accent);
        r(10, 9, 5, 6, tint);
      } else if (def.relicStyle === "reliquary") {
        r(9, 6, 6, 11, tint);
        r(10, 8, 4, 7, accent);
        r(8, 5, 8, 2, accent);
      } else if (def.relicStyle === "totem") {
        r(9, 5, 6, 12, tint);
        r(7, 8, 10, 3, accent);
        r(10, 12, 4, 4, accent);
      } else if (def.relicStyle === "sun") {
        for (const [x, y] of [
          [11, 5],
          [11, 17],
          [5, 11],
          [17, 11],
        ])
          r(x, y, 2, 2, accent);
        r(9, 9, 6, 6, accent);
        r(11, 11, 2, 2, tint);
      } else if (def.relicStyle === "moon") {
        r(9, 7, 7, 10, accent);
        r(11, 6, 7, 10, tint);
      } else if (def.relicStyle === "amber") {
        r(9, 8, 7, 8, accent);
        r(10, 9, 5, 6, tint);
        r(11, 10, 2, 2, "#fff5c8");
      }
    }
    // Unique heraldic inlay, retained at native pixel size.
    for (let bit = 0; bit < 6; bit++)
      if (def.variant & (1 << bit))
        r(9 + (bit % 3) * 2, 11 + Math.floor(bit / 3) * 2, 1, 1, "#fff0c1");
  }
  if(originalType==='stormcaller_blade'){
    line(12,5,9,10,'#80dcfb');r(9,10,5,1,'#c7f7ff');line(13,11,10,15,'#80dcfb');
    r(16,2,1,5,'#fbffff');r(14,4,5,1,'#fbffff');
  }
  if(originalType==='living_longbow'){
    for(const [x,y] of [[9,4],[16,10],[5,16]]){
      r(x,y,3,3,'#315d39');r(x+1,y-1,3,2,'#9ad16a');r(x+3,y-2,2,1,'#d2e98c');
    }
  }
  if(originalType==='wanderer_steps'){
    for(const [x,y] of [[3,7],[13,9]]){r(x,y,6,2,'#edb052');r(x+2,y+2,4,1,'#ffe398');}
  }
  if (originalType === "cinder_wand") {
    r(9, 3, 3, 2, "#ffd894");
    r(11, 1, 1, 2, "#ff7840");
  }
}
export function itemCanvas(type, dye = null) {
  const key = type + (dye || "");
  if (railwayRasterReady(cache.get(key))) return cache.get(key);
  cache.delete(key);
  const {canvas}=railwayRaster(24,24,'item-icon');
  paintItem(canvas.getContext("2d"), type);
  applyItemDye(canvas.getContext("2d"), dye, canvas.width);
  if (cache.size >= 512) cache.delete(cache.keys().next().value);
  cache.set(key, canvas);
  return canvas;
}

function applyItemDye(c, dye, size) {
  if (!dye || !/^#[0-9a-f]{6}$/i.test(dye)) return;
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.globalAlpha = 0.35;
  c.fillStyle = dye;
  c.fillRect(0, 0, size, size);
  c.restore();
}
export function drawItem(c, type, x, y, size = 24, dye = null) {
  if(type==='gold'){drawGoldIcon(c,x,y,size);return;}
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(
    detailedItemCanvas(type, dye),
    Math.round(x - size / 2),
    Math.round(y - size / 2),
    size,
    size,
  );
  c.restore();
}
// Keep the original icon composition and resolve its contours on a finer grid.
export function detailedItemCanvas(type,dye=null){
 const key='detail:'+outlineWidth()+':'+type+':'+(dye||'');if(railwayRasterReady(cache.get(key)))return cache.get(key);cache.delete(key);
 const custom=ITEMS[type]?.artPixels;
 let base;
 if(isNeffBeanie(type)&&!(Array.isArray(custom)&&custom.length===576)){
  base=railwayRaster(48,48,'item-detail').canvas;
  const ctx=base.getContext('2d');paintNeffBeanieIcon(ctx,type);applyItemDye(ctx,dye,48);
  if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(base,'item-detail'));return base;
 }
 if(type==='anaconda_fang'){
  base=railwayRaster(48,48,'item-detail').canvas;paintAnacondaFang(base.getContext('2d'),48);
  const out=outlineIcon(base);if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
 }
 if(type==='babblefish'||type==='grey_alien_head'){
  base=railwayRaster(48,48,'item-detail').canvas;paintGreyAlienItem(base.getContext('2d'),type);
  const out=outlineIcon(base);if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
 }
 if(Object.hasOwn(HOCKEY_ITEMS,type)){
  base=railwayRaster(48,48,'item-detail').canvas;paintHockeyItem(base.getContext('2d'),type);
  const out=outlineIcon(base);if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
 }
 if(type==='white_figure_skates'){
  base=railwayRaster(48,48,'item-detail').canvas;paintFigureSkates(base.getContext('2d'));
  const out=outlineIcon(base);if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
 }
 if(Object.hasOwn(BURIED_TREASURE_ITEMS,type)||Object.hasOwn(WARDROBE_ITEMS,type)){
  base=railwayRaster(48,48,'item-detail').canvas;
  const ctx=base.getContext('2d');if(!paintBuriedTreasure(ctx,type))paintWardrobeItem(ctx,type);applyItemDye(ctx,dye,48);
  const out=outlineIcon(base);if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
 }
 if(atelierPieces[type]&&!(Array.isArray(custom)&&custom.length===576)){
  base=document.createElement('canvas');
  base.width=base.height=48;
  const ctx=base.getContext('2d');
  atelierIcon(ctx,type,48);
  applyItemDye(ctx,dye,48);
  outlineIcon(base);
  cache.set(key,watchRailwayRaster(base,'item-detail'));
  return base;
 }
 const sword=swordIds.includes(type)&&!(Array.isArray(custom)&&custom.length===576);
 if(sword||hasHandGearIcon(type)&&!(Array.isArray(custom)&&custom.length===576)){
  base=document.createElement('canvas');
  base.width=base.height=HAND_GEAR_ICON_SIZE;
  const ctx=base.getContext('2d');
  if(sword)swordIcon(ctx,type);else paintHandGearIcon(ctx,type);
  applyItemDye(ctx,dye,HAND_GEAR_ICON_SIZE);
 }else{
  base=itemCanvas(type,dye);
 }
 const nativeShield=base.width===48&&shieldIds.includes(type);
 const out=outlineIcon(nativeShield||sword||ITEMS[type]?.rainwrightGear||ITEMS[type]?.style==='safari'?base:detailRaster(base));
 if(cache.size>=512)cache.delete(cache.keys().next().value);
 cache.set(key,watchRailwayRaster(out,'item-detail'));return out;
}
export function drawItemPart(
  c,
  type,
  part,
  x,
  y,
  width = 8,
  height = 10,
  dye = null,
) {
  const crop = {
    gloves: { L: [1, 4, 11, 18], R: [12, 4, 11, 18] },
    boots: { L: [1, 3, 11, 20], R: [12, 3, 11, 20] },
    shoulder_armor: { L: [1, 5, 11, 16], R: [12, 5, 11, 16] },
  }[itemKind(type)]?.[part];
  if (!crop) return;
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(
    detailedItemCanvas(type, dye),
    ...crop.map(n=>n*2),
    Math.round(x - width / 2),
    Math.round(y - height / 2),
    width,
    height,
  );
  c.restore();
}
export function lootSpot(game, x, y) {
  const north = overlookNorth(game) + 24;
  const clear = (xx, yy, space = true) =>
    (game.mapMode==='boundless'||xx>=24&&yy>=north&&xx<=1576&&yy<=1576) &&
    !game.blocked(xx, yy, 12) &&
    (!space || game.loot.every((l) => Math.hypot(l.x - xx, l.y - yy) >= 20));
  if (clear(x, y)) return { x, y };
  for (let radius = 16; radius <= 224; radius += 16)
    for (let n = 0; n < 24; n++) {
      const a = (n / 24) * Math.PI * 2,
        xx = Math.round(x + Math.cos(a) * radius),
        yy = Math.round(y + Math.sin(a) * radius);
      if (clear(xx, yy)) return { x: xx, y: yy };
    }
  if(game.mapMode==='boundless')return {x,y};
  return {
    x: Math.max(24, Math.min(1576, x)),
    y: Math.max(north, Math.min(1576, y)),
  };
}
