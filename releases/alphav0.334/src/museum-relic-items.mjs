import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawCrownHeadwearIcon} from './headwear-crowns-art.mjs';

export const ARTHUR_CROWN='arthur_crown';
export const EXCALIBUR='excalibur';
export const HOVER_BRIEFCASE='futuristic_briefcase';
export const ASTRAL_BRIDLE='astral_bridle';

export const EVENTIDE_WAND='eventide_wand';
export const VOID_DEED='void_skiff_deed';
export const MUSEUM_RELIC_ITEMS={
  [EVENTIDE_WAND]:{name:'Eventide Wand',base:'wand',slot:'hand1',stack:1,rarity:'unique',supplyOnly:true,sellPrice:0,
    magic:true,damage:24,manaCost:24,eventideWand:true,color:'#ba562d',artColor:'#c97536',spellColor:'#ee913e',
    description:'A relic said to bend the world toward one point. Tap attack to launch a black-orange bolt; aim, hold attack, then release to summon a gravitational black hole. It pulls enemies and loose loot, damages enemies and swallows experience orbs.'},
  [VOID_DEED]:{name:'Deed to Charon',stack:1,rarity:'unique',sellPrice:0,supplyOnly:true,color:'#efc998',
    description:'The Ferryman’s bronze seal binds the skiff across both realities. Use it outdoors to recall distant Charon. Losing the deed returns her to the Ferryman.'},
  [ARTHUR_CROWN]:{name:'King Arthur’s Crown',base:'hat',slot:'head',stack:1,rarity:'unique',supplyOnly:true,
    sellPrice:0,color:'#dabc6d',artColor:'#e0b65b',style:'arthur-crown',
    description:'A weathered golden relic. The lake remembers its king.'},
  [EXCALIBUR]:{name:'Excalibur',base:'sword',slot:'hand1',stack:1,rarity:'unique',damage:39,sellPrice:0,supplyOnly:true,
    color:'#b8dfea',artColor:'#b3d6dc',description:'An ancient sword of the lake. At full health, a swing sends a blade of light ahead of you.'},
  [HOVER_BRIEFCASE]:{name:'Futuristic briefcase',stack:1,rarity:'unique',sellPrice:0,supplyOnly:true,
    color:'#b4c6cb',description:'An unusually futuristic silver briefcase. Blue Magic Essence makes the power mark glow.'},
  [ASTRAL_BRIDLE]:{name:'Astral Bridle',stack:1,rarity:'unique',sellPrice:0,supplyOnly:true,
    color:'#a5caca',description:'This star-set museum bridle summons your Celestial Steed outdoors. Tap Jump to hop or hold Jump for a flying leap.'},
};

export const hasHoverFuel=p=>(p.inventory||[]).some(item=>item?.type==='magic_essence'&&item.qty>0);

function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}

function paintAstralBridle(c){
  const shape=(color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
  const edge=(color,x,y,a,b)=>pixelLine(c,{x,y},{x:a,y:b},color);
  const ink='#23303b',shade='#405161',leather='#667e89',silver='#a8c2c1',light='#d7e0cc';
  shape(ink,[[3,8],[5,4],[8,2],[13,2],[18,4],[20,7],[18,9],[15,6],[11,5],[8,6],[6,10],[7,14],[10,16],[14,15],[18,10],[21,10],[21,13],[18,18],[14,20],[8,20],[4,16]]);
  shape(leather,[[4,8],[6,5],[8,3],[12,3],[17,5],[18,7],[15,5],[11,4],[8,5],[6,7],[5,11],[6,15],[10,17],[14,16],[19,11],[20,11],[18,16],[14,19],[9,19],[5,16]]);
  shape(shade,[[5,10],[6,13],[8,16],[12,17],[15,16],[18,13],[19,13],[17,16],[13,18],[9,18],[6,16]]);
  shape(ink,[[6,8],[9,9],[12,11],[17,12],[20,11],[21,13],[18,15],[13,14],[8,12],[6,11]]);
  shape(leather,[[7,9],[12,11],[17,13],[20,12],[19,14],[15,14],[9,12],[7,11]]);
  edge(silver,5,8,8,4);edge(light,8,3,12,3);edge(silver,8,10,11,11);edge(silver,15,13,18,13);
  pixel(c,6,13,3,4,'#826944');pixel(c,6,13,2,1,'#deb477');pixel(c,6,16,2,1,'#c69454');
  pixel(c,15,15,4,4,'#7c6946');pixel(c,14,16,2,3,'#c9a56a');pixel(c,17,17,1,1,ink);pixel(c,16,19,2,1,'#a07a46');
  shape('#8b693f',[[13,7],[16,9],[13,12],[10,9]]);
  pixel(c,13,7,1,5,'#e4bb76');pixel(c,11,9,5,1,'#d4a666');pixel(c,13,9,1,1,'#c9f0e4');
}

export function paintMuseumRelic(c,id,powered=false){
  if(id===VOID_DEED){
    pixel(c,5,3,14,18,'#74596d');pixel(c,6,4,12,15,'#ddc799');pixel(c,5,3,14,2,'#f8dfaf');
    for(const y of [7,10,13])pixel(c,8,y,8-(y%3),1,'#956f65');
    pixel(c,13,14,4,7,'#613853');pixel(c,12,14,6,4,'#aa5682');pixel(c,14,15,2,2,'#f0bc8d');
  }else if(id===ARTHUR_CROWN){
    drawCrownHeadwearIcon(c,ARTHUR_CROWN);
  }else if(id===EXCALIBUR){
    for(let i=0;i<16;i++){
      pixel(c,6+i,19-i,3,2,'#526c78');
      pixel(c,6+i,18-i,2,2,'#c7e6df');
      pixel(c,7+i,18-i,1,1,'#f1f6d9');
    }
    for(let i=0;i<6;i++)pixel(c,6+i,14+i,2,2,'#bd9653');
    pixel(c,4,21,3,2,'#dfb775');
  }else if(id===HOVER_BRIEFCASE){
    pixel(c,8,4,8,4,'#586a72');pixel(c,10,5,4,2,'#a8bdc3');
    pixel(c,3,8,18,13,'#465662');pixel(c,4,8,16,10,'#9cacb1');
    pixel(c,4,9,16,2,'#ccd8d7');pixel(c,4,16,16,2,'#6d818a');
    pixel(c,6,11,1,5,'#c5d3d4');pixel(c,17,11,1,5,'#c5d3d4');pixel(c,10,15,4,4,'#788995');
    if(powered){
      pixel(c,9,12,6,5,'#457b9d');pixel(c,10,13,4,4,'#81d8f2');
      pixel(c,11,12,2,4,'#d8fdff');pixel(c,11,15,2,1,'#457b9d');
    }
  }else if(id===EVENTIDE_WAND){
    for(let i=0;i<15;i++){pixel(c,5+i,20-i,3,3,'#241c25');pixel(c,6+i,20-i,1,2,i%3?'#a85d33':'#df933f');}
    pixel(c,4,21,4,2,'#68372b');pixel(c,16,4,5,4,'#6f4538');pixel(c,17,3,4,2,'#eb9a42');
    pixel(c,18,5,3,3,'#0f0a16');pixel(c,20,4,2,2,'#ffc06a');pixel(c,19,8,3,1,'#d57c36');
  }else if(id===ASTRAL_BRIDLE){
    paintAstralBridle(c);
  }else return false;
  return true;
}
