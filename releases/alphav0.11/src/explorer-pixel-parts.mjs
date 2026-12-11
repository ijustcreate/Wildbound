// Indexed artwork in half-unit rows. A dot lets the adjoining part show
// through. The top row of a sleeve or thigh overlaps its supporting joint.
const layouts={
  jacketFront:[
    '......kkkkkk......',
    '....kkbbqqbbkk....',
    '..kkqqbbqqbbqqkk..',
    '.kbqqbbbqqbbbqqbk.',
    'ksbqqlbbbsbbbqqssk',
    'ksbqbllbbbbbbbqssk',
    'ksqbbllbbbbbbbsqsk',
    'kslllllbbbbbbbsssk',
    'kslllllbbbbbbbsssk',
    '.ksllllbbbbbbbssk.',
    '.ksllllbbbbbbbssk.',
    '.ksllllbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.kssssssssssssssk.',
    '.kttttttttttttttk.',
    '.kttttttttttttttk.',
    '.kddddddddddddddk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
  ],
  jacketBack:[
    '......kkkkkk......',
    '....kkbbbbbbkk....',
    '..kkqqbbbbbbqqkk..',
    '.kbqqllllllllqqbk.',
    'ksbqqlllllllbqqssk',
    'ksbqbbbbbbbbbbqssk',
    'ksqbbbbbbbbbbbsqsk',
    'ksbbbbbbbbbbbbsssk',
    'ksbbbbbbbbbbbbsssk',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
    '.kssssssssssssssk.',
    '.kttttttttttttttk.',
    '.kttttttttttttttk.',
    '.kddddddddddddddk.',
    '.ksbbbbbbbbbbbssk.',
    '.ksbbbbbbbbbbbssk.',
  ],
  jacketProfile:[
    '....kkkkk....',
    '..kkbbbbqkk..',
    '.kbbbbbbqqbk.',
    '.kbbbbbsbqqkk',
    'kssbbbbssqqsk',
    'ksbbbbbbssqsk',
    'ksbbbbbbssqsk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
    'ksssssssssssk',
    'kttttttsssssk',
    'kttttttsssssk',
    'kdddddddssssk',
    'ksbbbbbbssssk',
    'ksbbbbbbssssk',
  ],
  seat:[
    '..bbbbbbbbbbbb..',
    '.bbbbbbbbbbbbbb.',
    '.bbbbbssbbbbbbb.',
    'bbbbbbssbbbbbbbb',
    '.bbbsskkssbbbbb.',
  ],
  sleeve:[
    '..kkbb..',
    '.ksbbbb.',
    'ksbbbbbb',
    'ksbbbbbb',
    'ksbbbbbb',
    'ksbbbbbb',
    'ksbbbbbb',
    'ksbbbbbk',
    'ksbbbbbk',
    'ksbbbbbk',
    '.sbbbbs.',
  ],
  cuff:[
    '.sbbbbs.',
    'ksbbbbbk',
    'ksbbbbbk',
    'ksbbbbbk',
    'ksbbbbbk',
    'ksbbbblk',
    'ksbbbblk',
    '.sbbbsk.',
    '.sbbbsk.',
    '.kkkkkk.',
  ],
  palm:[
    '.bbbbb.',
    'kbbbbk.',
    'kbbbbbk',
    'ksbbblk',
    'ksbllk.',
    '.kkkk..',
  ],
  thigh:[
    '.bbbbbb.',
    'sbbbbbbb',
    'ksllllbk',
    'ksllllbk',
    'ksllllbk',
    'ksllllbk',
    'ksbbbbbk',
    'ksbbbbbk',
    'ksbbbbsk',
    '.sbbbbs.',
    '.sbbbbs.',
  ],
  calf:[
    '.sbbbbs.',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    'ksbbbbsk',
    '.sbbbbs.',
  ],
  boot:[
    '.kkkkkk.',
    '.ksbbbk.',
    '.ksbbbk.',
    'ksbbllbk',
    'ksbllllk',
    'kssssssk',
    '.kkkkkk.',
  ],
  bootProfile:[
    '.....kkkkkk.',
    '.....kbbbsk.',
    '....kkbbbsk.',
    '..kkbbbbssk.',
    'kkbbbbbbbssk',
    'klllllllllsk',
    'kssssssssssk',
    'kkkkkkkkkkkk',
  ],};
const tiles=new Map();
const snap=value=>Math.round(value*2)/2;
const ink='#273032';
export const clothRamp=(ramp,near=true)=>{
  const b=near?ramp.body:ramp.shadow;
  return {k:ink,s:near?ramp.shadow:ramp.deep||ramp.shadow,b,l:near?ramp.light:ramp.body};
};

function paintRows(c,rows,palette){
  for(const [y,row] of rows.entries())for(const area of row.matchAll(/([a-z])\1*/g)){
    c.fillStyle=palette[area[1]];
    c.fillRect(area.index,y,area[0].length,1);
  }
}

export function paintExplorerPart(c,layout,palette,a,b,width,flip=false){
  const rows=layouts[layout],columns=rows[0].length;
  const dx=b.x-a.x,dy=b.y-a.y;
  // Small angles on dangling limbs stay on the horizontal pixel rows. Ease
  // into rotation as the bend grows so the artwork does not snap in motion.
  const angle=Math.atan2(dx,dy);
  const bend=dy>0?Math.min(1,Math.max(0,(Math.abs(angle)-.16)/.20)):1;
  const center=snap(a.x+dx*.45*(1-bend));
  const height=Math.max(.5,snap(dy*(1-bend)+Math.hypot(dx,dy)*bend));
  const extent=Math.max(.5,snap(width));
  c.save();
  c.translate(center,snap(a.y));
  if(bend)c.rotate(-angle*bend);
  if(flip)c.scale(-1,1);
  if(c.drawImage&&typeof document!=='undefined'){
    const key=JSON.stringify([layout,palette]);
    let tile=tiles.get(key);
    if(!tile){
      tile=document.createElement('canvas');
      tile.width=columns;
      tile.height=rows.length;
      paintRows(tile.getContext('2d'),rows,palette);
      if(tiles.size>=128)tiles.delete(tiles.keys().next().value);
      tiles.set(key,tile);
    }
    c.imageSmoothingEnabled=false;
    c.drawImage(tile,snap(-extent/2),0,extent,height);
  }else{
    c.translate(snap(-extent/2),0);
    c.scale(extent/columns,height/rows.length);
    paintRows(c,rows,palette);
  }
  c.restore();
}
