import {surveyPoint,brinebellClearing} from './brinebell-layout.mjs';
import {GREYHAVEN} from './wild-castle-site.mjs';
import {northernCoastMargin} from './wild-north-geography.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {streamRegion} from './railway-stream.mjs';
import {creatures} from './definitions.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(x,y)=>({x,y});
const sites=[
 // Two small fore-island copses, a larger north-eastern woodland, and
 // one occasional forest bird. Deliberately not station platforms.
 {id:'northwest-pig',kind:'pig_spotted',zone:'forest',at:point(8270,-6760)},
 {id:'mid-island-pig',kind:'pig_spotted',zone:'forest',at:point(8370,-4348)},
 {id:'northwood-pig',kind:'pig_spotted',zone:'forest',at:point(12400,-6760)},
 {id:'northwood-pig-2',kind:'pig_spotted',zone:'forest',at:point(12462,-6798)},
 {id:'island-chicken',kind:'chicken',zone:'forest',at:point(8500,-4530)},
 // Sparse additional native residents: keep all original spotted pigs and
 // existing local cap, while adding pink pigs and solitary forest bears.
 {id:'northwood-pink-pig',kind:'pig',zone:'forest',at:point(12290,-6680)},
 {id:'mid-island-pink-pig',kind:'pig',zone:'forest',at:point(8460,-4420)},
 {id:'northwood-bear',kind:'redwood_bear',zone:'forest',at:point(12560,-6670)},
 {id:'northwest-bear',kind:'redwood_bear',zone:'forest',at:point(8400,-6820)},

 // Brinebell's own survey: orchard-side yard, herb-side green, and
 // central green behind the walk, not a front door or the harbor planks.
 {id:'brinebell-orchard',kind:'chicken',zone:'town',at:surveyPoint(302,100)},
 {id:'brinebell-herbs',kind:'chicken',zone:'town',at:surveyPoint(728,171)},
 {id:'brinebell-yard',kind:'chicken',zone:'town',at:surveyPoint(548,293)},
 {id:'greyhaven-yard',kind:'chicken',zone:'castle',at:point(GREYHAVEN.x-205,GREYHAVEN.entry.y-4)},
];
const offsets=[[0,0],[30,0],[-30,0],[0,30],[0,-30],[55,24],[-55,24],[32,-48],[-32,-48],[70,-25],[-70,-25],[12,72]];
export const ISLAND_FAUNA_HOMES=Object.freeze(sites.map(s=>Object.freeze({...s,key:'island-fauna:'+s.id,points:offsets.map(([x,y])=>point(Math.round(s.at.x+x),Math.round(s.at.y+y)))})));
export const ISLAND_FAUNA_CAP=6;
export const islandFaunaActor=e=>String(e?.wildSpawnKey||'').startsWith('island-fauna:');
export function islandFaunaHomeValid(g,t,site,p,live){
 const d=t.design;
 if(wildLandsSurfaceAt(d,p.x,p.y)!=='grass'||wildLandsPathAt(p.x,p.y))return false;
 if((site.zone==='forest'&&(wildLandsGround(d,p.x,p.y)!=='forest'||northernCoastMargin(p.x,p.y)<155))||
    (site.zone==='town'&&!brinebellClearing(p.x,p.y)))return false;
 if([t.route,...(t.otherRoutes||[])].some(route=>route&&nearestTrainTrack(route,p.x,p.y).distance<125))return false;
 const bear=site.kind==='redwood_bear',clearance=bear?21:14;
 if(live.some(e=>e.hp>0&&dist(e,p)<(bear?47:30)))return false;
 if(!streamRegion(t,p.x,p.y,4))return null;
 const step=bear?27:20;return !g.blocked(p.x,p.y,clearance)&&[[step,0],[-step,0],[0,step],[0,-step]].every(([dx,dy])=>wildLandsSurfaceAt(d,p.x+dx,p.y+dy)==='grass'&&!g.blocked(p.x+dx,p.y+dy,bear?17:10));
}
// Separate tiny ordinary-only resident budget: they do not take hostile
// encounter slots or multiply in Twilight. The existing wild-hibernation
// ledger owns their home/HP/defeat timing, not a new save system.
export function wakeIslandFauna(g,t,anchors,live){
 if(t.design.activeRoom||t.activeTwilightReality||!anchors.length)return 0;
 const residents=live.filter(islandFaunaActor),active=new Set(residents.map(e=>e.wildSpawnKey)),saved=t.wildBiomeSpawns??={};
 let spawned=0,tries=0;
 for(const site of ISLAND_FAUNA_HOMES){
  if(residents.length>=ISLAND_FAUNA_CAP||spawned>=2||tries>=12)break;
  if(active.has(site.key)||!anchors.some(a=>dist(a,site.at)<760))continue;
  const r=saved[site.key];if(r?.defeatedAt!=null&&t.time-r.defeatedAt<480)continue;
  const points=r?.home?[r.home]:site.points;
  for(const p of points){
   if(anchors.some(a=>dist(a,p)<150)||!anchors.some(a=>dist(a,p)<760)||++tries>12)continue;
   if(!islandFaunaHomeValid(g,t,site,p,[...live,...residents]))continue;
   const cfg=creatures[site.kind],e={id:g.nextId++,kind:site.kind,skin:site.kind,sprite:site.kind,group:site.key,
    x:p.x,y:p.y,homeX:p.x,homeY:p.y,wildSpawnKey:site.key,wildSpawnRoom:'surface',wildSpawnBiome:wildLandsGround(t.design,p.x,p.y),
    wildlife:true,faction:'neutral',hp:Math.min(cfg.stats.hp,r?.hp??cfg.stats.hp),maxHp:cfg.stats.hp,speed:cfg.stats.speed,damage:0,
    state:'graze',step:0,faceX:0,faceY:1,moving:false,attack:0,flash:0,cooldown:1,calmPlacement:site.zone!=='forest'};
   g.configureCreature(e,false);e.hp=Math.min(e.maxHp,r?.hp??e.maxHp);e.faction='neutral';e.damage=0;
   g.enemies.push(e);residents.push(e);active.add(site.key);if(r?.defeatedAt!=null)delete saved[site.key];spawned++;break;
  }
 }
 return spawned;
}
