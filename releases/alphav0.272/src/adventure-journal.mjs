import {actorName,bossActor,titleOf,nearbyActors} from './field-scenes.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {ITEMS} from './items.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';

const samples=new WeakMap(),scanIn=new WeakMap();
const rare=new Set(['rare','unique','legendary','epic','mythic']);
function note(rows,key,name,detail,art){
 if(!rows.some(r=>r.key===key))rows.push({key,name,detail,art});
}
export function recordJournal(g,dt=0){
 const j=g.adventureJournal??={creatures:[],bosses:[],places:[],items:[],secrets:[],party:[]};
 const d=g.trainTest?.design;
 const remaining=(scanIn.get(g)||0)-dt,scan=!dt||remaining<=0;
 scanIn.set(g,scan ? .25 : remaining);
 for(const p of g.players){
  const area=expeditionRoom(g,p)||(d?.wildLands?'wild-lands':g.generatedEnvironment);
  const key=p.profileId||p.id;
  let row=j.party.find(r=>r.key===key);
  if(!row)j.party.push(row={key,name:p.name,distance:0,deaths:0});
  const last=samples.get(p),down=p.hp<=0;
  if(last?.j===j){
   if(!last.down&&down)row.deaths++;
   if(!down&&!last.down&&!p.room&&!p.trainRide&&!p.vehicleId&&last.area===area){
    const step=Math.hypot(p.x-last.x,p.y-last.y);
    if(step<18)row.distance+=step;
   }
  }
  samples.set(p,{j,x:p.x,y:p.y,down,area:p.room?null:area});
  if(!scan)continue;
  for(const slot of [...(p.inventory||[]),...Object.values(p.equipment||{})]){
   const type=slot?.type||slot,item=ITEMS[type];
   if(item&&rare.has(item.rarity))note(j.items,type,item.name,titleOf(item.rarity)+' · '+p.name,type);
  }
  if(p.npcQuests?.museumGifts?.beholder)note(j.secrets,'jewel','Jewel of Many Eyes','Hatched a Beholder','beholder');
  if(p.hunterPet)note(j.creatures,p.hunterPet.kind,titleOf(p.hunterPet.kind),'Companion of '+p.name,p.hunterPet.kind);
  const well=p.room&&g.portals?.find(d=>d.oldWell&&d.id===p.room);
  if(well)note(j.places,well.mausoleum?'mausoleum':'old-well',well.mausoleum?'Mausoleum':'Old Well','Underground');
  if(!p.room&&!down){
   if(area)note(j.places,area,area==='hogwarts-b2'?'Hogwarts B2':titleOf(area),'Visited');
   if(p.ui?.museumExhibit!=null||p.npcQuests?.museumGifts?.beholder)note(j.places,'museum','Museum of Lost Relics','Visited');
   for(const e of nearbyActors(g,p)){
    if(!e.kind||e.hp<=0||e.room||e.practiceTarget||e.spawnReadyAt>g.time||Math.hypot(p.x-e.x,p.y-e.y)>=340)continue;
    const boss=bossActor(e)&&e.faction!=='ally';
    note(boss?j.bosses:j.creatures,boss?actorName(e):e.kind,actorName(e),titleOf(area),e.kind);
   }
  }
 }
 if(!scan)return j;
 for(const portal of g.portals||[]){
  if(portal.oldWell&&portal.well?.chest?.opened){
   const tomb=portal.mausoleum;
   note(j.secrets,tomb?'mausoleum':'old-well',tomb?'Lantern treasure':'Old Well treasure','Chest uncovered');
  }
 }
 const wild=g.trainTest?.wildExploration;
 if(wild)for(const site of WILD_LANDS_SITES){
  if(wild.discovered?.has(site.id))note(j.places,site.id,site.name,'Landmark');
  if(wild.opened?.has(site.id))note(j.secrets,site.id,site.name,'Hidden cache opened');
 }
 return j;
}
