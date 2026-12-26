// Site IDs are save keys. Keys and discoveries are shared world progress,
// not backpack items. Existing opened and partially looted boxes stay intact.
export const caches={
 'hearth':['Wooden','Maple Court','maple_pin'],
 'east-lookout':['Iron','Eastwood','eastwood_boots'],
 'fern-glade':['Silver','Fern Glade','fern_mantle'],
 'bayou-camp':['Silver','Reedwatch','reedwatch_gloves'],
 'driftwood':['Iron','Driftwood','sailor_pin'],
 'cemetery-cache':['Cursed','Cemetery','burial_hood'],
 'jade-court':['Golden','Jade Court','jade_wraps'],
 'frost-cache':['Silver','Icefields','frost_treads'],
 'grotto':['Golden','Crystal Grotto','crystal_pendant'],
 'reliquary':['Cursed','Shadow','veil_mantle'],
 'greywake-summit':['Ancient','Greywake','summit_crown'],
 'hollow-cache':['Ancient','Smuggler’s Hollow','smuggler_coat'],
};
export const locks={'greywake-summit':'fern-glade','hollow-cache':'driftwood'};
export const keyFor=id=>Object.keys(locks).find(other=>locks[other]===id);
export function cacheHint(state,id){
 const tier=caches[id]?.[0];
 if(!tier)return 'OPEN CHEST';
 if(state?.opened.has(id))return 'CHECK '+tier.toUpperCase()+' CHEST';
 const key=locks[id];
 if(key&&!state?.opened.has(key))return 'LOCKED · KEY AT '+caches[key][1].toUpperCase();
 return tier==='Cursed'?'CURSED CHEST · LOSE 20% HEALTH':'OPEN '+tier.toUpperCase()+' CHEST';
}
export const cacheColors={
 Wooden:['#653923','#c58449','#ffe19a'],Iron:['#29313b','#657687','#d7e6d9'],
 Silver:['#374361','#9faec4','#fbffff'],Golden:['#723c22','#db8e26','#fff19c'],
 Ancient:['#183e43','#338e85','#ffee91'],Cursed:['#331c40','#834484','#fa7385'],
};
export function drawCache(c,t,site,open){
 const tier=caches[site.id][0], [dark,mid,light]=cacheColors[tier];
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const locked=locks[site.id]&&!t.wildExploration?.opened.has(locks[site.id]);
 const elapsed=t.time-t.cacheOpenAt?.[site.id];
 const lift=open?Math.min(1,Number.isFinite(elapsed)?elapsed*4:1):0;
 c.save();
 if(site.id==='fern-glade')c.scale(.75,.75);
 r(-13,1,27,4,'#19221b66');r(-11,-8,22,11,'#211e25');r(-10,-6,20,8,dark);
 r(-9,-5,18,4,mid);r(-9,-3,18,1,dark);
 for(const x of [-8,6]){r(x,-7,3,9,dark);r(x,-6,2,7,mid);r(x,-6,1,5,light);}
 r(-10,-9,20,3,'#17151f');
 const y=-13-Math.round(6*lift);
 r(-11,y+2,22,5,'#211e25');r(-9,y,18,7,dark);r(-9,y+1,18,4,mid);
 r(-8,y+1,15,1,light);r(-10,y+3,1,2,mid);
 for(const x of [-8,6]){r(x,y+1,3,5,dark);r(x,y+1,2,4,light);}
 if(lift){r(-9,y+6,18,Math.round(5*lift),dark);r(-8,y+6,16,Math.round(4*lift),'#211e25');}
 if(!open){
  r(-3,-9,6,6,dark);r(-2,-8,4,4,light);r(-1,-7,2,2,dark);
  if(locked){r(-2,-12,4,4,light);r(-1,-11,2,3,dark);}
  if(tier==='Cursed'){r(-3,-9,6,4,light);r(-2,-8,1,2,dark);r(1,-8,1,2,dark);r(-1,-5,2,2,light);}
  if(['Ancient','Golden','Cursed'].includes(tier)){
   const x=Math.floor((t.time||0)*2)%2?8:-6;
   r(x-1,-17,3,1,light);r(x,-18,1,3,light);
  }
 }
 c.restore();
}
