// The two old giant members become independent bosses without recreating a
// defeated resident or changing ordinary spider/egg spawn keys.
import {FOREST_SPIDER_BOSSES} from './hogwarts-forest-layout.mjs';
import {dressForestSpiderBoss} from './hogwarts-forest-events.mjs';
const group=b=>'forbidden-forest:'+b.id;
export function normalizeForestSpiderBosses(g){
 const t=g.trainTest;if(!t)return;
 const records=new Set([t.wildBiomeSpawns,...Object.values(t.expeditionRealityProgress||{}).map(p=>p?.wildBiomeSpawns)].filter(Boolean));
 for(const saved of records)for(const b of FOREST_SPIDER_BOSSES){
  const old=saved[b.oldKey];if(!old)continue;
  if(!saved[b.key])saved[b.key]={...old,home:{x:b.x,y:b.y}};
  delete saved[b.oldKey];
 }
 const layers=new Set([g,...Object.values(t.expeditionRoomActors||{}),...Object.values(t.wildBiomeRoomActors||{}),t.hollowSurfaceActors,t.alleyActors].filter(Boolean));
 for(const layer of layers){
  if(!Array.isArray(layer.enemies))continue;
  for(const b of FOREST_SPIDER_BOSSES){
   let existing=layer.enemies.find(e=>e.wildSpawnKey===b.key);
   for(const e of layer.enemies){
    if(e.wildSpawnKey!==b.oldKey)continue;
    if(existing){e._retiredForestGiant=true;continue;}
    const hp=e.hp;dressForestSpiderBoss(e,b,{hp});Object.assign(e,{wildSpawnKey:b.key,group:group(b),homeX:b.x,homeY:b.y,x:b.x,y:b.y,state:'hunt',moving:false,attack:0});
    delete e.giantBite;delete e.nestX;delete e.nestY;delete e.animationAction;delete e.speciesCombat;delete e.wildAwareOf;delete e.wildRetaliation;
    if(b.skin==='widow'){e.nestX=b.x;e.nestY=b.y;}
    existing=e;
   }
  }
  layer.enemies=layer.enemies.filter(e=>!e._retiredForestGiant);
 }
}
