// Ordinary knit caps. Named at the player's request; all artwork is original
// and the small woven tabs are plain cloth, not a reproduced brand mark.
const finishes=[
 ['olive','Olive','#747a50'],
 ['charcoal','Charcoal','#505762'],
 ['marigold','Marigold','#b18a3e'],
 ['plum','Plum','#83576f'],
];
export const NEFF_BEANIE_ITEMS=Object.freeze(Object.fromEntries(finishes.map(([id,name,color])=>[
 'neff_beanie_'+id,Object.freeze({
  name:'Neff beanie · '+name,base:'hat',slot:'head',style:'beanie',stack:1,armor:1,
  rarity:'common',supplyOnly:true,sockets:0,sellPrice:8,color,artColor:color,
  description:'A soft rib-knit beanie with a folded cuff and small woven tab. '+name+' finish. Armor +1.',
 }),
])));
export const NEFF_BEANIE_IDS=Object.freeze(Object.keys(NEFF_BEANIE_ITEMS));
export const NEFF_BEANIE_STOCK=Object.freeze(NEFF_BEANIE_IDS.map(id=>Object.freeze([id,16])));
export const isNeffBeanie=id=>Object.hasOwn(NEFF_BEANIE_ITEMS,id);
