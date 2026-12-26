// Column ranges are inclusive. Heights are surface Y in the 256 x 144 TV.
export const TV_SECTION_TILES=28;
export const TV_SCENES_PER_LEVEL=5;
const columns=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);

// A held jump rises 37 px and travels 57 px walking or 84 px running.
// Leave a 24+ px tunnel below shelves for the 20 px powered runner.
// Coin lines use the surface under the runner, not the top of its head.
function room(name,{pits=[],shelves=[],pipes,enemies,box,lines=[],prize,stairs=[],open,turtle=false}){
  const [mushroom,questionY,powerup='mushroom']=box;
  const bricks=shelves.flatMap(([a,b,y])=>columns(a,b).map(c=>[c,y]));
  const coins=lines.flatMap(([a,b,y=120])=>columns(a,b).map(c=>[c*16+8,y-11]));
  let gem=prize&&[prize[0]*16+8,prize[1]-14];
  for(const [a,b] of pits){
    // Mark both lips and the apex of every jump. The first apex is a gem.
    const mid=(a+b+1)*8,spread=Math.min(24,(b-a+1)*8);
    coins.push([mid-spread,83],[mid+spread,83]);
    if(!gem)gem=[mid,70];
    else coins.push([mid,73]);
  }
  const specialEnemies=turtle||open?[[enemies[0],'turtle']]:[];
  const ceiling=open?columns(0,27).filter(c=>!open.some(([a,b])=>c>=a&&c<=b)).map(c=>[c,16,16]):[];
  return Object.freeze({name,gaps:pits.flatMap(([a,b])=>columns(a,b)),bricks,pipes,enemies,
    mushroom,questionY,powerup,specialEnemies,pillars:stairs,ceiling,coins,gem});
}

export const TV_SCENES=Object.freeze([
  room('Classic',{
    box:[8,72,'flower'],shelves:[[6,7,72],[9,9,72],[19,20,72]],pits:[[13,15]],
    lines:[[3,4],[6,7,72],[19,20,72]],pipes:[[22,32],[23,48]],enemies:[10,25],turtle:true,
  }),
  room('Coin meadow',{
    box:[6,80],shelves:[[7,9,80],[15,19,64]],pipes:[[23,32]],enemies:[12,21],
    lines:[[3,4],[10,11],[15,16,64],[18,19,64]],prize:[17,64],
  }),
  room('Twin ravines',{
    box:[12,72],shelves:[[13,14,72]],pits:[[7,8],[18,19]],pipes:[[24,32]],enemies:[15,23],
    lines:[[3,4],[21,22]],
  }),
  room('Stairway',{
    box:[5,80],shelves:[[6,7,80],[10,11,64],[14,15,48],[18,19,64]],
    lines:[[10,11,64],[14,14,48],[18,19,64]],prize:[15,48],pipes:[[23,48]],enemies:[12,21],
  }),
  room('Pipe garden',{
    box:[9,72,'flower'],shelves:[[10,11,72],[17,19,56]],pipes:[[5,32],[14,48],[23,32]],
    lines:[[10,11,72],[17,17,56],[19,19,56]],prize:[18,56],enemies:[12,21],turtle:true,
  }),
  room('High road',{
    box:[5,72],shelves:[[6,7,72],[10,11,56],[16,17,56],[20,21,72]],pits:[[13,14]],
    lines:[[10,11,56],[16,17,56],[20,21,72]],pipes:[[24,32]],enemies:[8,22],
  }),
  room('Brick arcade',{
    box:[7,72],shelves:[[5,6,72],[8,9,72],[15,19,72]],pipes:[[23,32]],enemies:[12,21],
    lines:[[5,6,72],[11,11],[13,13],[15,16,72],[18,19,72]],prize:[17,72],
  }),
  room('Long leap',{
    box:[5,72],shelves:[[6,7,72],[18,19,64]],pits:[[11,14]],pipes:[[23,32]],enemies:[8,21],
    lines:[[3,4],[18,19,64]],
  }),
  room('Mushroom grove',{
    box:[10,72],shelves:[[5,6,80],[11,12,72],[16,17,80],[20,21,64]],
    lines:[[5,6,80],[16,17,80],[20,20,64]],prize:[21,64],pipes:[[24,48]],enemies:[14,22],
  }),
  room('Stepping stones',{
    box:[4,72],shelves:[[5,5,72],[22,23,72]],pits:[[8,9],[13,14],[18,19]],
    lines:[[22,23,72]],pipes:[[25,32]],enemies:[6,23],
  }),
  room('Low ceiling',{
    box:[5,80],shelves:[[6,9,80],[15,19,80]],pipes:[[23,32]],enemies:[12,21],
    lines:[[6,9],[15,16,80],[18,19,80]],prize:[17,80],
  }),
  room('Lookout',{
    box:[18,72],shelves:[[5,6,80],[9,10,64],[13,14,48],[19,20,72]],
    lines:[[5,6,80],[9,10,64],[13,13,48]],prize:[14,48],pipes:[[23,48]],enemies:[8,16],
  }),
  room('Broken bridge',{
    box:[4,72],shelves:[[5,6,72],[13,14,72],[22,23,72]],pits:[[9,10],[17,18]],
    lines:[[13,14,72],[22,23,72]],pipes:[[25,32]],enemies:[7,22],
  }),
  room('Treasure approach',{
    box:[6,72],shelves:[[7,8,72],[12,14,80],[17,20,56]],pipes:[[23,48]],enemies:[11,21],
    lines:[[12,14,80],[17,18,56],[20,20,56]],prize:[19,56],
  }),
]);

// Roof cutouts give the high route space for a second jump.
export const TV_CAVERN_SCENES=Object.freeze([
  room('Entry block chamber',{
    box:[11,72],shelves:[[12,14,72]],pits:[[20,21]],stairs:[[5,16],[6,32],[7,48],[8,32],[9,16]],
    lines:[[5,5,104],[6,6,88],[7,7,72],[16,17]],open:[[5,15]],pipes:[[24,32]],enemies:[15,25],
  }),
  room('Ceiling arcade',{
    box:[6,72],shelves:[[7,9,72],[17,19,64]],stairs:[[14,16],[15,32]],
    lines:[[10,11],[17,17,64],[19,19,64]],prize:[18,64],open:[[5,10],[15,20]],pipes:[[23,48]],enemies:[12,21],
  }),
  room('Twin chasms',{
    box:[12,72],shelves:[[13,14,72]],pits:[[8,9],[18,19]],stairs:[[5,16],[22,16]],
    lines:[[3,4],[22,22,104]],open:[[7,10],[12,15],[17,20]],pipes:[[24,32]],enemies:[6,15],
  }),
  room('Brick stair vault',{
    box:[5,72],shelves:[[6,7,72],[16,18,56]],stairs:[[11,16],[12,32],[13,48],[14,64]],
    lines:[[11,11,104],[12,12,88],[13,13,72],[16,16,56],[18,18,56]],prize:[17,56],
    open:[[5,7],[11,19]],pipes:[[23,32]],enemies:[9,21],
  }),
  room('Green pipe hall',{
    box:[8,72],shelves:[[9,10,72],[17,19,64]],pipes:[[5,32],[14,48],[23,32]],enemies:[12,21],
    lines:[[3,4],[17,17,64],[19,19,64]],prize:[18,64],open:[[7,11],[13,20]],
  }),
  room('Upper coin shelf',{
    box:[5,72],shelves:[[6,8,72],[16,19,64]],pits:[[12,13]],pipes:[[24,48]],enemies:[9,22],
    lines:[[16,19,64]],open:[[5,9],[14,20]],
  }),
  room('Masonry galleries',{
    box:[7,72],shelves:[[5,6,72],[8,9,72],[16,20,72]],pipes:[[24,32]],enemies:[12,22],
    lines:[[5,6,72],[11,11],[13,13],[16,17,72],[19,20,72]],prize:[18,72],open:[[4,10],[15,21]],
  }),
  room('Long cavern leap',{
    box:[5,72],shelves:[[6,7,72],[18,19,72]],pits:[[11,14]],pipes:[[23,32]],enemies:[8,21],
    lines:[[3,4],[18,19,72]],open:[[8,20]],
  }),
  room('Low pipe room',{
    box:[5,80],shelves:[[6,8,80],[15,17,72]],stairs:[[19,16],[20,32]],pipes:[[12,32],[24,48]],enemies:[10,18],
    lines:[[6,8],[15,15,72],[17,17,72],[20,20,88]],prize:[16,72],open:[[13,21]],
  }),
  room('Islands below the vault',{
    box:[4,72],shelves:[[5,5,72],[22,23,72]],pits:[[8,9],[13,14],[18,19]],pipes:[[25,32]],enemies:[6,23],
    lines:[[22,23,72]],open:[[6,10],[12,15],[17,21]],
  }),
  room('Low ceiling passage',{
    box:[5,80],shelves:[[6,9,80],[15,18,72]],pipes:[[23,32]],enemies:[12,21],
    lines:[[6,9],[15,15,72],[17,18,72]],prize:[16,72],open:[[13,20]],
  }),
  room('Block mountain',{
    box:[5,72],shelves:[[6,7,72],[16,17,64]],stairs:[[10,16],[11,32],[12,48],[13,64],[14,48]],
    lines:[[10,10,104],[11,11,88],[12,12,72],[16,17,64]],prize:[13,56],
    open:[[5,7],[9,18]],pipes:[[22,48]],enemies:[9,20],
  }),
  room('Broken masonry bridge',{
    box:[4,72],shelves:[[5,6,72],[13,14,72],[22,23,72]],pits:[[9,10],[17,18]],
    lines:[[13,14,72],[22,23,72]],open:[[8,19]],pipes:[[25,32]],enemies:[7,22],
  }),
  room('Exit pipe approach',{
    box:[6,72],shelves:[[7,9,72],[13,14,72]],stairs:[[17,16],[18,32],[19,48],[20,64]],
    lines:[[13,14,72],[17,17,104],[18,18,88],[19,19,72]],prize:[20,56],
    open:[[5,9],[16,24]],pipes:[[23,64]],enemies:[11,25],
  }),
]);
export function tvSceneIndex(section,seed){
 if(section===0)return 0;
 // Seeded bags include each variation once, instead of repeating a fixed scene.
 const bag=Math.floor((section-1)/TV_SCENES.length),order=TV_SCENES.map((_,i)=>i);
 let state=(seed+Math.imul(bag+1,2654435761))>>>0;
 for(let i=order.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 return order[(section-1)%order.length];
}
