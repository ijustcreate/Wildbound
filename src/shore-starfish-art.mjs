// Sparse seabed decoration: one opportunity per 32-unit tile, aligned to
// the world rather than the viewport. No entities, simulation, or save data.
const PIXELS=[
 '.....2.....',
 '.....32....',
 '.22..43..22',
 '..33344332.',
 '...344443..',
 '....4433...',
 '...34343...',
 '..332.233..',
 '..2.....2..',
];
const PALETTES=[
 ['','#95684e','#ab775a','#cf976c','#e6b684'],
 ['','#805f68','#a17a7d','#c09695','#e0bbad'],
 ['','#826846','#a58752','#c5a76a','#dfc58a']
];
function hash(x,y,seed,salt){
 let h=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x119de1f3)^Math.imul(seed|0,0x27d4eb2d)^salt;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export function shoreStarfishAt(tileX,tileY,seed,shallowAt){
 const tx=Math.floor(tileX/32),ty=Math.floor(tileY/32);
 if(hash(tx,ty,seed,0x76a943)>1/18)return null;
 const x=tx*32+8+Math.floor(hash(tx,ty,seed,0x814b)*16);
 const y=ty*32+8+Math.floor(hash(tx,ty,seed,0xea12)*16);
 // Confirm the full silhouette stays submerged, including at tile seams.
 for(const dy of [-6,0,6])for(const dx of [-6,0,6])if(!shallowAt(x+dx,y+dy))return null;
 return {x,y,variant:Math.floor(hash(tx,ty,seed,0xa384)*3),
  turn:Math.floor(hash(tx,ty,seed,0x78de)*4)};
}
export function drawShoreStarfish(c,star){
 const {x,y,variant,turn}=star,palette=PALETTES[variant];
 c.save();c.translate(x,y);
 c.rotate(turn*Math.PI/2);
 // Low-contrast contact shadow and sea-green translucent glaze follow the
 // sand-bed palette. Subsequent caustic and foam passes cross over the arms.
 c.globalAlpha*=.72;
 c.fillStyle='#456a66';c.fillRect(-3,-1,7,4);
 for(let row=0;row<PIXELS.length;row++)for(let col=0;col<PIXELS[row].length;col++){
  const n=Number(PIXELS[row][col]);if(!n)continue;
  c.fillStyle=palette[n];c.fillRect(col-5,row-4,1,1);
 }
 c.globalAlpha*=.38;c.fillStyle='#77b5aa';
 c.fillRect(-2,-1,4,1);c.restore();
}
