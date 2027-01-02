import {drawOrganicDragon} from './dragon-organic-raster.mjs';
export const DRAGON_PALETTES={red:{body:'#ab423d',shade:'#652d38',light:'#dc7454',outline:'#342b34',face:'#be5340',detail:'#efd19a',eye:'#f9d45a'},blue:{body:'#497eae',shade:'#354b79',light:'#80b9d0',outline:'#26364b',face:'#609bbf',detail:'#d8eddf',eye:'#d4ffff'},bone:{body:'#c7bba0',shade:'#827967',light:'#eee1bf',outline:'#363542',face:'#e1d4b4',detail:'#fff0cf',eye:'#bc85f3'}};
export function drawDragonPixels(c,actor,model,pose,d){
 const pal=actor.dragonVariant?DRAGON_PALETTES[actor.dragonVariant]||model.palette:model.palette;
 return drawOrganicDragon(c,actor,pose,d,pal,actor.dragonRenderClock||0);
}
