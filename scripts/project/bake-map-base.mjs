// Only fixed geography and stock rail stops go into the lookup.
import {writeFile,readFile} from 'node:fs/promises';
import {wildMapTerrainColor} from '../../src/wild-lands-art.mjs';
import {wildLandsTop} from '../../src/wild-north-geography.mjs';
import {WILD_HOMESTEAD} from '../../src/overlook-maze-layout.mjs';
import {wildLandsDesign,ensureNorthernRailStops} from '../../src/wild-lands.mjs';
import {buildTrainRoute} from '../../src/train-track.mjs';
const design=wildLandsDesign();
design.wildStops=[];
design.activeRoom=null;
ensureNorthernRailStops({design,route:buildTrainRoute(design),
 otherRoutes:design.routes.filter(r=>r.id!==design.activeRoute).map(r=>buildTrainRoute(design,r.id))});
const stops=design.wildStops.map(({id,x,y})=>[id,x,y]);
const top=wildLandsTop(design),width=320,height=Math.ceil(width*(design.height-top)/design.width);
const sx=design.width/width,sy=(design.height-top)/height;
const palette=[null],keys=new Map([[null,0]]),rows=[];
for(let y=0;y<height;y+=2){
 const row=[];
 for(let x=0;x<width;x+=2){
   const wx=(x+1)*sx,wy=top+(y+1)*sy;
   // 800-unit house radius plus the largest (256-unit) biome probe.
   const live=Math.abs(wx-WILD_HOMESTEAD.x)<=1056&&Math.abs(wy-WILD_HOMESTEAD.y)<=1056;
   const ink=live?null:wildMapTerrainColor(design,wx,wy);
   if(!live&&!/^#[0-9a-f]{6}$/i.test(ink))throw Error('Unexpected terrain color '+ink);
   if(!keys.has(ink)){keys.set(ink,palette.length);palette.push(ink);}
   row.push(keys.get(ink));
 }
 rows.push(row);
}
if(palette.length>256)throw Error('Minimap palette overflow');
const raster={worldWidth:design.width,worldHeight:design.height,top,width,height,stops,palette,
 rows:rows.map(row=>Buffer.from(row).toString('base64'))};
const file=new URL('../../assets/wild-lands-minimap-base.json',import.meta.url);
const json=JSON.stringify(raster,null,1)+'\n';
if(process.argv.includes('--check')){
 if((await readFile(file,'utf8')).replaceAll('\r\n','\n')!==json)throw Error('Stale terrain. Run node scripts/project/bake-map-base.mjs');
}else await writeFile(file,json);
console.log(width,height,palette.length,'palette entries,',json.length,'bytes');
