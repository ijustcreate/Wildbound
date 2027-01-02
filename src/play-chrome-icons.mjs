import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';

const palette={
 k:'#101e18', G:'#bb9152', P:'#f6e2aa', g:'#776347', n:'#385846',
 H:'#73d49d', m:'#3f966d', l:'#b3f2b9', R:'#ffd0ac', r:'#e87772',
};
const controlArt={
 kit: [
  '................',
  '.....kkkkkk.....',
  '.....kPPPPk.....',
  '.....kGkkGk.....',
  '...kkkkkkkkkk...',
  '..kPGGGGGGGGPk..',
  '..kggggggggggk..',
  '..kgggGGGGgggk..',
  '..knnnGPPGnnnk..',
  '..knnnGPPGnnnk..',
  '..knnnGkkGnnnk..',
  '..knnnGGGGnnnk..',
  '..knnnnnnnnnnk..',
  '..kPGGGGGGGGPk..',
  '..kkkkkkkkkkkk..',
  '................',
 ],
 journal: [
  '................',
  '................',
  '..kkkkk..kkkkk..',
  '.kPPPPPkkPPPPPk.',
  '.kPPPPPGGPPPPPk.',
  '.kPgggPGGPgggPk.',
  '.kPPPPPGGPPPPPk.',
  '.kPgggPGGPgggPk.',
  '.kPPPPPGGPPPPPk.',
  '.kPgggPGGPgggPk.',
  '.kPPPPPGGPPPPPk.',
  '.kGGGGGnnGGGGGk.',
  '.kGGGGGnnGGGGGk.',
  '.kkkkkkkkkkkkkk.',
  '................',
  '................',
 ],
 board: [
  '................',
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kPGGGGGGGGGGPk.',
  '.kGnnnnnnnnnnGk.',
  '.kGPPPPnmmnnmGk.',
  '.kGnnnPnnnnnnGk.',
  '.kGnnnPPPPPnnGk.',
  '.kGnnnnnnnPnnGk.',
  '.kGnnHPPPPPnnGk.',
  '.kGnnHHnnmnmmGk.',
  '.kGnnnnnnnnnnGk.',
  '.kPGGGGGGGGGGPk.',
  '.kkkkkkkkkkkkkk.',
  '................',
  '................',
 ],
 safe: [
  '................',
  '................',
  '.....kkkkkk.....',
  '...kkHHHHHHkk...',
  '...kHlllHHHHk...',
  '..kHHHHHHHHHHk..',
  '..kHHkHHHHkHHk..',
  '..kHHkHHHHkHHk..',
  '..kHHHHHHHHHHk..',
  '..kHHkHHHHkHHk..',
  '..kHHHkkkkHHHk..',
  '...kmmmmmmmmk...',
  '...kkmmmmmmkk...',
  '.....kkkkkk.....',
  '................',
  '................',
 ],
 pvp: [
  '................',
  '.R............R.',
  '.kRk........kRk.',
  '..Rrk......krR..',
  '...Rrk....krR...',
  '....Rrk..krR....',
  '.....RrkkrR.....',
  '......RRRR......',
  '......krrk......',
  '.....krRRrk.....',
  '...GGkk..kkGG...',
  '.....G....G.....',
  '....g.G..G.g....',
  '...g........g...',
  '..P..........P..',
  '................',
 ],
};
const icons=Object.fromEntries(Object.entries(controlArt).map(([name,rows])=>[
 name,compilePixelRecipe({width:16,height:16,palette,rows}),
]));

export function playControlIcon(name){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=16;
 canvas.className='play-chrome-icon';
 canvas.setAttribute('aria-hidden','true');
 drawPixelRecipe(canvas.getContext('2d'),icons[name],0);
 return canvas;
}

export function syncPlayPvpBadge(badge,active,playing){
 if(badge.hidden===playing)badge.hidden=!playing;
 if(!playing||badge.dataset.active===String(active))return;
 const message=active?'PvP on: players can damage each other':'PvP off: players cannot damage each other';
 badge.dataset.active=String(active);
 badge.title=message;
 badge.setAttribute('aria-label',message);
 badge.replaceChildren(playControlIcon(active?'pvp':'safe'));
}
