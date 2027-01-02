import {isNeffBeanie} from './neff-beanie-items.mjs';
import {drawGreyAlienHead} from './grey-alien-art.mjs';
import {atelierBody,atelierHead} from './atelier-art.mjs';
import {drawWitchHat} from './witch-hat-art.mjs';
import {drawMerlinHat} from './merlin-hat-art.mjs';
import { ITEMS } from "./items.mjs";
import { gearPalette, gearPixels } from './gear-art.mjs';
import {bansheeHood,bansheeCuirass} from './banshee-gear-art.mjs';
import {drawSuccubusHorns} from './succubus-attachments.mjs';
import {drawGhostHood} from './ghost-art.mjs';
import {detailedProcedural,materialIndex} from './humanoid-hd.mjs';
import {drawAlanTurtleHelmet,drawAlanTunicDetails} from './alan-gear-art.mjs';
import {drawModernNpcBodice} from './modern-npc-garment-art.mjs';
import {drawResolvedHeadwear,headwearStyle} from './resolved-headwear.mjs';
import {drawDeathEaterMask} from './death-eater-masks.mjs';
import {drawArenaCostumeTrim} from './diagon-arena-wardrobe.mjs';
import {drawPirateCaptainHat,drawPirateCoatTrim,drawWillyEyepatch} from './pirate-captain-gear.mjs';
import {drawReedwatchBodice} from './reedwatch-gear-art.mjs';
import {drawRainwrightMask,drawRainwrightBodice} from './rainwright-gear-art.mjs';
import {drawSafariVestDetails} from './safari-hunter-art.mjs';
import {drawWardrobeJacketDetails} from './wardrobe-jacket-art.mjs';
// Procedural pixel assets follow joint anchors and preserve eight-facing silhouettes.
export function wearableDetails(c, p, gear, look, d, time, cosmetics = {}) {
  if(atelierBody(c,gear.chest||gear.pants,p,d,cosmetics.dye))return;
  if(ITEMS[gear.chest]?.blankExplorer)return;
  if(detailedProcedural(c,p.chest,pen=>wearableDetails(pen,p,gear,look,d,time,cosmetics),materialIndex(gear.chest||gear.pants)))return;
  const back = d >= 3 && d <= 5,
    side = d === 2 || d === 6;
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const chest = p.chest,
    head = p.head;
  if(ITEMS[gear.chest]?.bansheeGear)bansheeCuirass(c,p,d,gearPalette(gear.chest,cosmetics.dye),look?.skin||'#85b9cd');
  else if (gear.chest) {
    // Decoration follows the torso instead of stamping a second torso above it.
    const bottom = p.pelvis;
    const material=gearPalette(gear.chest,cosmetics.dye),style=ITEMS[gear.chest]?.style;
    // The torso raster already supplies the clean outer contour and broad
    // light/shadow planes. Add only one identifying construction detail per
    // garment family instead of outlining every row of cloth.
    if(ITEMS[gear.chest]?.modernNpcCut){
      drawModernNpcBodice(c,p,d,ITEMS[gear.chest].modernNpcCut,material);
    }else if(ITEMS[gear.chest]?.wardrobeJacket){
      drawWardrobeJacketDetails(c,p,d,gear.chest,material);
    }else if(gear.chest==='rainwright_vestment'){
      drawRainwrightBodice(c,p,d);
    }else if(ITEMS[gear.chest].reedwatchBodice){
      drawReedwatchBodice(c,p,d,ITEMS[gear.chest].reedwatchBodice,material);
    }else if(gear.chest==='pirate_captain_coat'){
      drawPirateCoatTrim(c,p,d,material);
    }else if(ITEMS[gear.chest]?.arenaCut){
      drawArenaCostumeTrim(c,chest,d,ITEMS[gear.chest].arenaCut,material);
    }else if(gear.chest==='armor'){
      const x=chest.x+(bottom.x-chest.x)*.75, y=chest.y+(bottom.y-chest.y)*.75;
      rect(x-(side?1:2),y,side?3:5,1,material.leather);
      if(!back)rect(x+(d===2?-1:d===6?1:0),y,1,1,material.trim);
    }else if(!back&&!side&&style==='plate'){
      const y=chest.y+2;
      rect(chest.x-2,y,5,1,material.dark);rect(chest.x-1,y+1,3,2,material.base);
      rect(chest.x-1,y+1,1,1,material.light);rect(chest.x,y+1,1,2,material.shine);
    }else if(style==='safari'){
      drawSafariVestDetails(c,p,d,material);
    }else if(!back&&!side&&style==='arcanist'){
      const y=(chest.y+bottom.y)*.5;
      rect(chest.x-1,y-1,3,3,'#283148');rect(chest.x,y-1,1,2,'#70c7bf');rect(chest.x-1,y+1,2,1,'#bbcf9c');
    }else if(!back&&!side&&['robe','coat'].includes(style)){
      const y=chest.y+2;
      rect(chest.x+2,y,1,4,material.trim);rect(chest.x+1,y,1,1,material.light);
    }
    if(ITEMS[gear.chest]?.warlockGear){
      // Broad split robe panels follow each moving leg; the outer silhouette and
      // one value break carry the cloth instead of a stack of horizontal rows.
      for(const leg of ['L','R']){
        const hip=p['hip'+leg],knee=p['knee'+leg],y0=bottom.y,y1=bottom.y+(knee.y-bottom.y)*.85+2;
        const x=hip.x+(knee.x-hip.x)*.35,w=side?2:3,h=Math.max(3,Math.round(y1-y0));
        rect(x-w/2-1,y0,w+2,h,material.ink);rect(x-w/2,y0,w,h-1,leg==='L'?material.base:material.dark);
        rect(x-w/2,y0,1,Math.max(1,h-2),leg==='L'?material.light:material.trim);rect(x-w/2,y1-1,w+2,1,'#baa780');
      }
      if(!back){rect(chest.x-1,chest.y+2,3,4,'#baa780');rect(chest.x,chest.y+3,1,2,'#d8cfaa');}
    }
    if(gear.chest==='alan_tunic')drawAlanTunicDetails(c,p,d);
  }
  if (gear.pants)
    for (const side of ["L", "R"]) {
      const k = p["knee" + side];
      const material=gearPalette(gear.pants,cosmetics.dye),style=ITEMS[gear.pants]?.style;
      if(style==='plated'||style==='scales') {
        rect(k.x-1,k.y-1,3,2,material.ink);rect(k.x-1,k.y-1,2,1,material.light);
        rect(k.x,k.y,2,1,material.base);rect(k.x,k.y+1,2,1,material.dark);
      }else if(style==='safari'){
        rect(k.x-2,k.y-2,4,2,material.dark);rect(k.x-2,k.y-2,3,1,material.light);
      }else{
        rect(k.x-1,k.y,1,1,material.light);rect(k.x+1,k.y+1,1,1,material.dark);
      }
      if(style==='striped')rect(k.x-2,k.y-2,1,4,material.light);
      if(gear.pants==='alan_trousers'){rect(k.x-2,k.y-2,3,3,'#69583c');rect(k.x-2,k.y-2,1,2,'#be9d68');rect(k.x,k.y,1,1,'#a58b58');}else if(style==='wilderness')rect(k.x-2,k.y-2,2,1,'#bb9357');
    }
  // Alan's mantle is painted once at the shoulder pivots by fittedGear.
  if (look?.face === "freckles" && !back) {
    rect(head.x - 3, head.y, 1, 1, "#985e42");
    rect(head.x + 2, head.y, 1, 1, "#985e42");
  }
  if (look?.face === "scar" && !back)
    rect(head.x + 2, head.y - 2, 1, 4, "#ad6e5b");
  if (look?.face === "beard" && !back) {
    rect(head.x - 2, head.y + 2, 5, 2, look.hairColor || "#593923");
    rect(head.x - 1, head.y + 4, 3, 1, look.hairColor || "#593923");
  }
}
export function directionalHelmet(c, id, h, d, cosmetics = {}, time = 0, witchMotion) {
  if(id==='grey_alien_head')return drawGreyAlienHead(c,h,d);
  if(atelierHead(c,id,h,d,cosmetics.dye))return true;
  const def=ITEMS[id];
  if(!def) return false;
  if(id==='rainwright_mask')return drawRainwrightMask(c,h,d);
  if(id==='greyhaven_starwatch_hat')return drawMerlinHat(c,h,d,witchMotion);
  if(def.style==='witch')return drawWitchHat(c,h,d,id,witchMotion);
  if(id==='pirate_captain_hat')return drawPirateCaptainHat(c,h,d);
  if(id==='one_eyed_willy_eyepatch')return drawWillyEyepatch(c,h,d);
  const style=headwearStyle(id,def);
  if(isNeffBeanie(id))return drawResolvedHeadwear(c,h,d,style,gearPalette(id,cosmetics.dye),id,time);
  // The fitted Olthoi carapace already uses the current head's quarter-unit raster.
  // Reprocessing it through detailedProcedural would resample its aperture and pivot.
  if(id==='olthoi_helm')return drawResolvedHeadwear(c,h,d,style,gearPalette(id,cosmetics.dye),id,time);
  if(id==='bone_carver_crown'||id==='santa_hat')return drawResolvedHeadwear(c,h,d,style,gearPalette(id),id,time);
  if(detailedProcedural(c,h,pen=>directionalHelmet(pen,id,h,d,cosmetics,time),materialIndex(id,'metal')))return true;
  const p=gearPalette(id,cosmetics.dye),r=gearPixels(c,h);
  const back=d>=3&&d<=5,side=d===2||d===6;
  const front=d===0?0:d<4?-3:3;
  if(drawResolvedHeadwear(c,h,d,style,p,id,time))return true;
  if(drawDeathEaterMask(c,h,d,id))return true;
  if(style==='succubus_horns'){drawSuccubusHorns(c,h,d,def.hornsPalette);return true;}
  if(style==='santa'){
    for(const [y,w] of [[-11,2],[-10,4],[-9,5],[-8,6],[-7,6],[-6,6],[-5,6]]){
      r(-w,y,w*2+1,1,p.ink);r(-w+1,y,w*2-1,1,back?p.dark:p.base);
      r(-w+1,y,Math.min(2,w),1,p.light);
    }
    r(-7,-4,15,3,'#ede5cd');r(-6,-2,13,1,'#c3c5b4');
    const tassel=d<4?-4:4;r(tassel,-12,3,2,'#ede5cd');r(tassel+1,-12,1,1,'#fff1d4');return true;
  }
  if(def.bansheeGear){bansheeHood(c,h,d,p);return true;}
  if(style==='hood'&&!def.warlockGear){
    // Rounded crown and a continuous cheek-to-collar rim, rather than a square
    // helmet stamp. The rear is closed cloth; profile exposes only the near rim.
    for(let y=-10;y<=5;y++){
      const w=y<-8?3:y<-6?5:y<2?6:5;
      if(back||y<-4){r(-w,y,w*2+1,1,p.ink);r(-w+1,y,w*2-1,1,p.base);r(-w+1,y,2,1,p.light);r(w-1,y,1,1,p.dark);}
      else{
        const near=side?(d===2?3:-5):-5;
        r(near,y,3,1,p.ink);r(near+1,y,1,1,p.base);
        if(!side){r(3,y,3,1,p.ink);r(4,y,1,1,p.light);}
        // Leave the face's own pixels intact inside the hood opening.
        if(y===5){r(-4,y,9,1,p.base);r(-3,y,3,1,p.light);}
      }
    }
    return true;
  }
  if(def.warlockGear){
    // Pointed cloth cowl, open face, layered hem; rear view has no floating eyes.
    r(-1,-11,3,1,p.ink);r(-3,-10,7,1,p.ink);r(-5,-9,11,2,p.ink);
    r(-6,-7,13,6,p.ink);r(-4,-9,9,2,p.base);r(-5,-7,11,4,p.base);
    r(-3,-9,3,1,p.light);r(-5,-6,2,2,p.light);r(4,-7,2,4,p.dark);
    if(back){r(-5,-2,11,6,p.ink);r(-4,-2,9,5,p.base);r(-3,-2,2,4,p.light);r(2,-2,2,4,p.dark);}
    else{const near=side?(d===2?3:-5):-5;r(near,-3,3,7,p.ink);r(near+1,-3,1,6,p.base);
      if(!side){r(3,-3,3,7,p.ink);r(4,-3,1,6,p.light);}
      r(-3,-3,side?4:7,2,p.dark);const sigil=def.rasputinGear?'#a7f553':'#91d9bc';r(side?(d===2?-2:2):-2,-2,1,1,sigil);if(!side)r(2,-2,1,1,sigil);
    }
    r(-5,4,11,1,p.ink);r(-4,3,9,1,p.base);r(front,-8,1,2,'#baa780');return true;
  }
  if(style==='turtle')return drawAlanTurtleHelmet(c,h,d);
  if(style==='halo') {
    const y=-12,w=side?5:7;
    r(-w+2,y,w*2-3,1,'#fff9d8');r(-w,y+1,2,3,'#ffe8a0');r(w-1,y+1,2,3,'#d5ae59');
    r(-w+1,y+4,w*2-1,1,'#ffe8a0');r(-w+2,y+4,w*2-3,1,'#fff9d8');
    return true;
  }
  if(style==='circlet'||style==='crown') {
    r(-6,-4,13,3,p.ink);r(-5,-4,11,1,p.light);r(-5,-3,11,1,p.base);
    if(style==='crown') for(const x of [-5,-1,3]) {
      r(x,-8,3,5,p.ink);r(x+1,-7,1,4,p.light);r(x,-5,3,1,p.base);
    }
    if(!back) {r(front-1,-5,3,4,p.dark);r(front,-5,1,3,p.shine);}
    return true;
  }
  // A stepped dome, with its seam and highlight following the viewing angle.
  r(-4,-9,9,1,p.ink);r(-6,-8,13,5,p.ink);
  r(-5,-7,11,4,p.base);r(-3,-8,7,1,p.light);
  r(-5,-6,2,2,p.light);r(4,-6,2,3,p.dark);
  r(-6,-3,13,2,p.ink);r(-5,-3,11,1,p.dark);
  if(style==='brim'||style==='safari'||style==='cap') {
    const w=style==='cap'?6:8;
    r(-w,-2,w*2+1,2,p.ink);r(-w+1,-2,w*2-1,1,p.light);
    r(-4,-4,9,1,p.leather);
    if(style==='safari') {r(-2,-10,5,2,p.ink);r(-1,-11,3,2,p.base);r(0,-12,1,2,p.light);r(front,-8,1,4,p.shine);r(front-1,-4,3,1,p.trim);}
    return true;
  }
  if(back) {
    r(-5,-2,11,5,p.ink);r(-4,-2,9,4,p.base);r(-3,-2,2,3,p.light);r(2,-2,2,4,p.dark);
  } else if(style==='hood'||style==='helmet'||style==='fullhelm'||style==='horned') {
    const cheek=side?(d===2?3:-5):-5;
    r(cheek,-2,3,6,p.ink);r(cheek+1,-2,1,5,p.base);
    if(!side) {r(3,-2,3,6,p.ink);r(4,-2,1,5,p.light);}
    if(style==='fullhelm') {
      r(-4,-1,9,4,p.dark);r(-3,0,7,1,p.ink);r(front,1,1,2,p.light);
      r(-3,3,7,1,p.light);
    }
  }
  if(style==='hood') {r(-5,3,11,2,p.ink);r(-4,3,9,1,p.base);}
  if(style==='horned') {
    // Horns turn with the skull: one silhouette in profile, two in front/rear.
    const horns=side?[{x:d===2?2:-3,sign:d===2?1:-1,far:false}]:
      [{x:-5,sign:-1,far:d===1||d===3},{x:5,sign:1,far:d===5||d===7}];
    for(const {x,sign,far} of horns){
      const reach=far?2:3,rise=far?4:5;
      r(x-1,-7,3,3,p.ink);r(x,-7,1,2,p.trim);
      for(let n=0;n<rise;n++){
        const bend=Math.min(reach,Math.floor(n/2)),xx=x+sign*bend;
        r(xx-1,-8-n,n===rise-1?2:3,1,p.ink);
        r(xx,-8-n,1,1,far?p.dark:n<3?p.trim:p.shine);
      }
    }
    r(front,-8,1,4,p.light);
  }
  if(style==='mask'&&!back) {
    r(-5,-2,11,6,p.ink);r(-4,-2,9,5,p.base);r(-4,-2,2,4,p.light);
    r(-3,-1,2,1,p.ink);if(!side)r(2,-1,2,1,p.ink);
    r(front,0,1,3,p.trim);r(-2,3,5,1,p.dark);
  }
  if(!back&&def.rarity!=='common') {r(front,-6,2,2,p.dark);r(front,-6,1,1,p.shine);}
  return true;
}
