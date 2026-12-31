import {rectangle} from './wildbound-chess-highlights.mjs';

const CARVING_WIDTH = 17;
const CARVINGS = {
  p: [
    '......ssss.......', '.....shllms......', '....shlllmds.....',
    '....slllmdss.....', '.....smdsss......', '.......sds.......',
    '......slmds......', '......slmds......', '.....shlmmss.....',
    '....sllllmdds....', '...sssssssssss...', '...slllmmmmdds...',
    '...sssssssssss...',
  ],
  n: [
    '.....ss..........', '....shms.ss......', '....shlsshms.....',
    '...shlllmlmds....', '..shlmlgmlmdds...', '.shlllmmlmddds...',
    'shlllmmmdmddds...', 'sddmdssmmlmds....', '.ssss..slmdds....',
    '.......slmdds....', '......slmmdds....', '.....shlmddds....',
    '....shllmmddds...', '...ssssssssssss..', '...slllmmmddds...',
    '...sssssssssss...',
  ],
  b: [
    '........s........', '.......shs.......', '......shlms......',
    '.....shllmss.....', '....shllms.ms....', '....sllms.mds....',
    '....slls.mdds....', '.....smgmdss.....', '......smdss......',
    '.....sllmdss.....', '......smds.......', '......slms.......',
    '.....shlmds......', '....shlmmdds.....', '...slllmmddds....',
    '...sssssssssss...', '...slllmmmmdds...', '...sssssssssss...',
  ],
  r: [
    '..ssss.sss.ssss..', '..shls.shs.smls..', '..sllsssls.smds..',
    '..slllllmlmmdds..', '..sllllmmmmddds..', '...sssssssssss...',
    '....shllmmdss....', '....shlmmddss....', '....shlmmddss....',
    '....shlmmddss....', '....shlmddsss....', '...shlllmmddss...',
    '..sllllmmmmddss..', '..sssssssssssss..', '..slllmmmmdddss..',
    '..sssssssssssss..',
  ],
  q: [
    '.......sss.......', '..ss..shlms..ss..', '.shls..sls..slms.',
    '.shlss.sls.ssmds.', '..slmsssmsmmdds..', '..sllmmglmmdsss..',
    '...sllmmmdssss...', '....slllllllls...', '.....sssssss.....',
    '......slmds......', '......slmds......', '......slmds......',
    '.....shlmdss.....', '....shlmmddss....', '...shlllmmddss...',
    '..sssssssssssss..', '..sllllmmmmddss..', '..sssssssssssss..',
  ],
  k: [
    '......ssss.......', '......shls.......', '....ssshlsss.....',
    '....shhlllms.....', '....ssshlsss.....', '......shls.......',
    '......slls.......', '...sssslmssss....', '..shllmgmmlmds...',
    '..sllmmmmddds....', '...sllllmddss....', '....ssssssss.....',
    '.....shlmds......', '.....shmdds......', '.....shmdds......',
    '....shllmdds.....', '...shlllmmdds....', '..shllllmmdddss..',
    '..sssssssssssss..', '..sllllmmmmddss..', '..sssssssssssss..',
  ],
};
const CARVING_INK = 'sdmlhg';
const CARVING_COLORS = [
  ['#142f38','#246a70','#39a29a','#8aded0','#e0ffdd','#ffcb70'],
  ['#442d35','#a1644b','#e6a767','#ffe09c','#fff5d8','#248b88'],
];
const carvings = new Map();

export function carvingSprite(piece,dye) {
  const key=dye?piece+dye[1]:piece;
  if (carvings.has(key)) return carvings.get(key);
  const rows = CARVINGS[piece.toLowerCase()];
  const sprite = document.createElement('canvas');
  Object.assign(sprite, {width:CARVING_WIDTH, height:rows.length});
  const c = sprite.getContext('2d');
  const original=CARVING_COLORS[Number(piece === piece.toUpperCase())];
  // Preserve the recessed outline, light bevel and contrasting inlay.
  const colors=dye?['#211d2a',dye[0],dye[1],dye[2],'#fff8df',original[5]]:original;
  for (const [y, row] of rows.entries()) {
    for (const [x, pixel] of [...row].entries()) {
      let shade = CARVING_INK.indexOf(pixel);
      // Individual sculpted ornament bands follow the existing solid mask,
      // never changing collision, fracture region or original silhouette.
      const role=piece.toLowerCase();
      const shoulder=role==='p'?7:role==='n'?9:role==='b'?10:role==='r'?5:role==='q'?7:11;
      if(shade>=2&&y===shoulder&&x>=5&&x<=11)shade=(x===7||x===8||x===9)?5:4;
      if(shade>=2&&y===shoulder+1&&x===8)shade=5;
      if(shade>=2&&y===rows.length-4&&x>=4&&x<=11)shade=x===8?5:3;
      if(shade>=2&&y===rows.length-2&&(x===4||x===5||x===6))shade=4;
      if(shade>=2&&y===rows.length-2&&(x===8||x===9))shade=5;
      // The slim plinth's bevel is lit, with a tiny inlaid metal badge; no
      // changed silhouette, footprint, hitbox, or camera invariance.
      if (shade >= 0) rectangle(c, x, y, 1, 1, colors[shade]);
    }
  }
  carvings.set(key, sprite);
  return sprite;
}

export function carving(c, piece, x, y, scale = 1,dye) {
  const sprite = carvingSprite(piece,dye);
  const left = Math.round(x) - (CARVING_WIDTH >> 1) * scale;
  const bottom = Math.round(y) + scale;
  if (scale === 1) {
    rectangle(c, x - 7, y, 15, 2, '#232a2580');
    rectangle(c, x - 5, y + 2, 12, 1, '#232a254d');
  }
  c.drawImage(sprite, left, bottom - sprite.height * scale, sprite.width * scale, sprite.height * scale);
}

// Cut the original carving into uneven shards. Keep the foot intact until
// the crown has split, then let each chip bounce once on the board.
const fractures=new Map();
function shards(piece){
  const rows=CARVINGS[piece.toLowerCase()], chips=[];
  let seed=piece.charCodeAt(0);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let y=0,h;y<rows.length;y+=h){
    h=Math.min(rows.length-y,2+Math.floor(random()*3));
    for(let x=0,w;x<CARVING_WIDTH;x+=w){
      w=Math.min(CARVING_WIDTH-x,2+Math.floor(random()*3));
      const top=rows.slice(y,y+h).findIndex(row=>/[^.]/.test(row.slice(x,x+w)));
      if(top<0)continue;
      const edge=rows[y+top].slice(x,x+w).search(/[^.]/);
      const dx=x-8,dy=y+1-rows.length;
      chips.push({x,y,w,h,dx,dy,top,edge,delay:.21*y/rows.length+.06*random(),
        vx:(dx+w/2)*1.65+18*random()-9,lift:4+random()*10,life:.57+.16*random()});
    }
  }
  return chips;
}

export function crumbleCarving(c,piece,fall,shadow,dye){
  if(!fractures.has(piece))fractures.set(piece,shards(piece));
  const sprite=carvingSprite(piece,dye),alpha=c.globalAlpha;
  for(const chip of fractures.get(piece)){
    const {x,y,w,h,dx,dy,delay,vx,lift,life}=chip;
    const t=Math.max(0,(fall-delay)/life);
    if(t>=1)continue;
    const u=Math.min(1,t/.68);
    const drop=(1-h-dy)*u*u-lift*4*u*(1-u)-2*Math.sin(Math.PI*Math.max(0,t-.68)/.32);
    c.globalAlpha=alpha*Math.min(1,(1-t)*3);
    const px=Math.round(dx+vx*(1-(1-t)**2)),py=Math.round(dy+(shadow?Math.max(0,drop):drop));
    c.drawImage(sprite,x,y,w,h,px,py,w,h);
    // Exposed edges catch the light briefly, especially on green stone.
    if(!shadow&&t>0&&t<.72){
      c.fillStyle=piece===piece.toUpperCase()?'#fff0bf':'#cfebcf';
      c.globalAlpha*=1-t;
      c.fillRect(px+chip.edge,py+chip.top,1,1);
    }
  }
  c.globalAlpha=alpha;
}

export function hitsCarving(piece, x, y, anchorX, anchorY) {
  const rows = CARVINGS[piece.toLowerCase()];
  const column = Math.floor(x - Math.round(anchorX) + (CARVING_WIDTH >> 1));
  const row = Math.floor(y - Math.round(anchorY) - 1 + rows.length);
  return CARVING_INK.includes(rows[row]?.[column]);
}
