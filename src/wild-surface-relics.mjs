import {eastwoodArchitectureProps} from './eastwood-lookout-layout.mjs';
import {wildLandsGround,wildLandsSurface} from './wild-lands-world.mjs';

const placements=[
 ['frostmere-marker',9450,5100,67,35,41,'terrace','snow'],
 ['frostmere-shrine',9470,5790,72,38,62,'shrine','snow'],
 ['frostmere-pillar',9690,5720,47,30,54,'pillar','snow'],
 ['dune-marker',8220,-850,66,35,39,'terrace','sand'],
 ['dune-shrine',9240,-950,74,41,57,'shrine','sand'],
 ['dune-pillar',9920,-1510,52,32,54,'pillar','sand'],
];
const worlds=new WeakMap();

export function wildSurfaceRelics(design){
 if(!design.wildLands||design.activeRoom)return [];
 let relics=worlds.get(design);
 if(!relics){
  relics=[...eastwoodArchitectureProps(design)];
  for(const [name,x,y,width,depth,height,shape,capTerrain] of placements){
   const biome=capTerrain==='snow'?'ice':'desert';
   if(wildLandsGround(design,x,y)!==biome||wildLandsSurface(design,x,y)!=='grass')continue;
   relics.push({id:'surface-relic:'+name,kind:'forest_ruin',x,y,rootY:y,width,depth,height,shape,capTerrain,
    size:Math.max(width,height+depth),seed:Math.abs(x*13+y),procedural:true,_biome:biome,nativeSource:biome});
  }
  worlds.set(design,relics);
 }
 return relics;
}
