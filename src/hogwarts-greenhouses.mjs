import {creatures} from './definitions.mjs';
import {HOGWARTS_APPROACH,HOGWARTS_WINGS} from './wild-north-geography.mjs';
import {hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {creatureRenderSize} from './render-settings.mjs';

const houses=[
 ['seed','Seed House','seed'],
 ['herbs','Potion Herbs','herb'],
 ['ferns','Tropical Ferns','fern'],
 ['flowers','Moonflower House','flower'],
 ['water','Aquatic Plants','water'],
 ['restricted','Restricted Greenhouse','restricted'],
];
const roomWidth=420,roomHeight=310;
const outerDoor=h=>({x:HOGWARTS_APPROACH.x+h.x+h.w/2,y:HOGWARTS_APPROACH.y+h.y+h.d+12});
const beds=[{x:103,y:115,w:91,d:24},{x:317,y:115,w:91,d:24},
 {x:103,y:181,w:91,d:24},{x:317,y:181,w:91,d:24},
 {x:103,y:236,w:79,d:24},{x:317,y:236,w:79,d:24}];

export const HOGWARTS_GREENHOUSES=HOGWARTS_WINGS.filter(wing=>wing.kind==='glasshouse').map((wing,index)=>{
 const [id,name,species]=houses[index],room=`hogwarts-greenhouse-${id}`;
 return {id:room,name,species,door:outerDoor(wing),width:roomWidth,height:roomHeight,
  beds:species==='restricted'?beds.slice(0,4):beds,
  ports:[{id:'door',x:roomWidth/2,y:266,reach:28,arrival:{x:roomWidth/2,y:237},label:'Leave '+name,to:null,toPort:'greenhouse-grounds',from:room}],
 };
});
const maps=new Map(HOGWARTS_GREENHOUSES.map(map=>[map.id,map]));
export const hogwartsGreenhouseMap=id=>maps.get(id);

export function nearbyHogwartsGreenhouse(player){
 let house=null,distance=22;
 for(const map of HOGWARTS_GREENHOUSES){
  const d=Math.hypot(player.x-map.door.x,player.y-map.door.y);
  if(d<distance){house=map;distance=d;}
 }
 return house;
}

export function greenhouseWalkable(map,x,y,radius=0){
 if(x-radius<34||x+radius>map.width-34||y-radius<59||y+radius>277)return false;
 return !map.beds.some(b=>{
  const dx=x-Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,x));
  const dy=y-Math.max(b.y-b.d,Math.min(b.y,y));
  return dx*dx+dy*dy<=radius*radius;
 });
}

const hazardousPlants=[['carnivorous_flower',113,147,'orchid'],['mimic_vine',304,146],['carnivorous_flower',321,231,'maw']];

export function tickHogwartsGreenhouse(g){
 const t=g.trainTest,map=hogwartsGreenhouseMap(t?.design.activeRoom);
 if(map?.species!=='restricted')return;
 // Existing room saves may contain the old hostile-by-default plants.
 // Preserve evidence of a real prior player hit, not mere proximity aggro.
 for(const e of g.enemies)if(e.hogwartsGreenhousePlant&&e.hogwartsGreenhouseAngry===undefined){
  e.hogwartsGreenhouseAngry=e.killedBy!=null&&e.hp<e.maxHp;
  if(!e.hogwartsGreenhouseAngry&&e.faction!=='ally'){
   e.faction='neutral';e.aggro=false;e.state='idle';e.attack=0;e.moving=false;
   delete e.houseVines;delete e.speciesCombat;delete e.animationAction;delete e.poseTime;
  }
 }
 if(t.hogwartsGreenhousePrepared)return;
 t.hogwartsGreenhousePrepared=true;
 if(g.enemies.some(enemy=>enemy.hogwartsGreenhousePlant))return;
 for(const [kind,x,y,plantVariant]of hazardousPlants){
  const point=hogwartsWorldPoint({x,y}),stats=creatures[kind].stats;
  g.enemies.push({id:g.nextId++,kind,skin:kind,size:creatureRenderSize(kind),...point,homeX:point.x,homeY:point.y,
   hogwartsGreenhousePlant:true,hogwartsGreenhouseAngry:false,faction:'neutral',group:map.id,hp:stats.hp,maxHp:stats.hp,damage:stats.damage,speed:0,
   state:'idle',faceX:0,faceY:1,step:0,attack:0,cooldown:1.1,flash:0,dx:0,dy:0,timer:1,tacticTime:1.6,
   orbit:1,temperament:'patient',plantVariant});
 }
}
