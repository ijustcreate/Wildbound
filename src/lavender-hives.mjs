import {launchBeeFromHive,tickHivePassage,noteBeeAtHive} from './bee-hive-motion.mjs';
import {REED_SHARK_HABITATS} from './reed-shark-data.mjs';
export const LAVENDER_HIVE_FIELDS=Object.freeze(REED_SHARK_HABITATS.filter(f=>f.crop==='lavender'&&!f.room));
export const LAVENDER_HIVE_COMMUTERS=4,LAVENDER_HIVE_MAX=6;
const trees=new Set(['tree','forest_tree','grave_forest_tree','palm','snow_tree']);
const keyFor=f=>'lavender-hive:'+f.id,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lookup=new WeakMap();
const livePlayer=p=>p.hp>0&&!p.room&&!p.disconnected&&!p.spectator;
const stateFor=(t,key)=>(t.lavenderHiveState??={})[key]??=((t.lavenderHiveState)[key]={});
function nearbyTree(g,t,field,props){
 const candidates=props.filter(q=>q.id&&trees.has(q.kind)&&!q.depleted&&!q.fallen&&!q.falling).map(q=>({q,root:q.rootY??q.y+(q.size||64)*.35})).filter(({q,root})=>Math.hypot(q.x-field.x,root-field.y)<490&&Math.hypot(q.x-field.x,root-field.y)>60);
 candidates.sort((a,b)=>Math.hypot(a.q.x-field.x,a.root-field.y)-Math.hypot(b.q.x-field.x,b.root-field.y)||String(a.q.id).localeCompare(String(b.q.id)));
 for(const {q,root} of candidates){
  const sign=q.x<field.x?1:-1;
  for(const n of [Math.max(24,(q.size||64)*.27),Math.max(35,(q.size||64)*.38)]){const x=q.x+sign*n,y=root+7;
   if(!g.blocked(x,y,3)){return {tree:q,x,y,lift:Math.min(31,Math.max(22,(q.size||64)*.27)),treeId:q.id,treeX:q.x,treeY:root};}
  }
 }
 return null;
}
function treeAt(t,s){
 if(!s.treeId||t.nativeCollisionRoom!=='surface')return null;
 const bx=Math.floor(s.treeX/256),by=Math.floor(s.treeY/256);
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
  const q=t.nativeCollision?.get((bx+dx)+':'+(by+dy))?.find(q=>q.id===s.treeId);
  if(q)return q;
 }
 return null;
}
function makeBee(g,hive,field,i,guard=false){
 const a=i*2.399963;
 const e={id:g.nextId++,kind:'bee',faction:'enemy',group:hive.group,hiveId:hive.id,lavenderHiveKey:hive.lavenderHiveKey,lavenderField:field.id,lavenderSlot:i,lavenderGuard:guard,
  x:hive.x+Math.cos(a)*18,y:hive.y+Math.sin(a)*16,hp:27,maxHp:27,speed:90,damage:7,faceX:Math.cos(a),faceY:Math.sin(a),step:0,state:'hunt',attack:0,cooldown:1,flash:0,moving:true};
 launchBeeFromHive(e,hive);g.enemies.push(e);return e;
}
export function tickLavenderHives(g,t,anchors,nativeProps,ensure){
 if(t.design.activeRoom||t.activeTwilightReality)return;
 const players=anchors.filter(livePlayer);
 for(const field of LAVENDER_HIVE_FIELDS){
  const key=keyFor(field),s=stateFor(t,key),hive=g.enemies.find(e=>e.kind==='bee_hive'&&e.lavenderHiveKey===key),near=players.some(p=>dist(p,field)<760||Number.isFinite(s.x)&&dist(p,s)<760);
  if(s.destroyed||hive?.hp<=0){s.destroyed=true;g.enemies=g.enemies.filter(e=>e.kind!=='bee'||e.lavenderHiveKey!==key||e.faction==='ally'||e.controlledBy);continue;}
  if(!near){if(hive){s.hp=hive.hp;s.lift=hive.hiveLift;}g.enemies=g.enemies.filter(e=>e.lavenderHiveKey!==key||e.faction==='ally'||e.controlledBy);continue;}
  if(!Number.isFinite(s.x)){
   if(!ensure(t,field.x,field.y,12))continue;
   const spot=nearbyTree(g,t,field,nativeProps(t,{left:field.x-490,right:field.x+490,top:field.y-490,bottom:field.y+490}));if(!spot)continue;
   const {tree,...data}=spot;Object.assign(s,data,{hp:160});lookup.set(s,tree);
  }
  let h=hive;
  if(!h){h={id:g.nextId++,kind:'bee_hive',faction:'enemy',group:key,lavenderHiveKey:key,lavenderField:field.id,x:s.x,y:s.y,hiveLift:s.lift||0,hiveTreeX:s.treeX,hiveTreeY:s.treeY,hp:s.hp??160,maxHp:160,speed:0,damage:0,state:'idle',faceX:0,faceY:1,step:0,flash:0,spawnTimer:0};g.enemies.push(h);}
  s.hp=h.hp;s.lift=h.hiveLift;
  // A loaded tree may disappear from the view list, but its indexed live record
  // remains available. Never interpret an unloaded region as a felled tree.
  const tree=treeAt(t,s)||lookup.get(s);if(tree){lookup.set(s,tree);h.hiveTreeX=tree.artSourceX??tree.x;h.hiveTreeY=tree.artSourceY??tree.y;}
  if(!tree&&s.lift>0&&ensure(t,s.treeX,s.treeY,4)){nativeProps(t,{left:s.treeX-50,right:s.treeX+50,top:s.treeY-50,bottom:s.treeY+50});const q=treeAt(t,s);if(q)lookup.set(s,q);}
  if(s.lift>0&&(tree?.falling||tree?.depleted||tree?.fallen)&&!h.hiveDropping){h.hiveDropping=true;h.hiveDropFrom=h.hiveLift;h.hiveDropTime=0;}
  const bees=g.enemies.filter(e=>e.kind==='bee'&&e.lavenderHiveKey===key&&e.hp>0);
  const slots=new Set(bees.map(e=>e.lavenderSlot));
  const approaching=players.some(p=>dist(p,h)<135);
  // Initial commuters appear together. Replacement brood is capped at one
  // every 6s after death, and guards only wake near the tree.
  const initial=!h.lavenderBroodStarted,guardInitial=approaching&&!h.lavenderGuardsStarted;
  let budget=initial?4:guardInitial?2:t.time>=(h.nextLavenderBrood||0)?1:0;
  for(let i=0;i<(approaching?LAVENDER_HIVE_MAX:LAVENDER_HIVE_COMMUTERS)&&budget>0;i++)if(!slots.has(i)&&bees.length<LAVENDER_HIVE_MAX){bees.push(makeBee(g,h,field,i,i>=LAVENDER_HIVE_COMMUTERS));slots.add(i);budget--;h.nextLavenderBrood=t.time+6;}
  h.lavenderBroodStarted=true;if(approaching)h.lavenderGuardsStarted=true;
  // One quiet shared spatial cue, not one buzzing voice per bee.
  if(players.some(p=>dist(p,h)<185||dist(p,field)<185)&&t.time>=(h.nextLavenderBuzz||0)){
   h.nextLavenderBuzz=t.time+1.8;const at=[h,...bees].sort((a,b)=>Math.min(...players.map(p=>dist(p,a)))-Math.min(...players.map(p=>dist(p,b))))[0];
   g.onSound?.('lavenderBeeBuzz',at);
  }
 }
}
export function tickLavenderHive(g,h,dt){
 tickHivePassage(h,dt,g);h.flash=Math.max(0,(h.flash||0)-dt);h.moving=false;
 if(h.hiveDropping){h.hiveDropTime=(h.hiveDropTime||0)+dt;const u=Math.min(1,h.hiveDropTime/.48);h.hiveLift=Math.max(0,h.hiveDropFrom*(1-u*u));if(u===1){delete h.hiveDropping;delete h.hiveDropFrom;delete h.hiveDropTime;g.onSound?.('harvest',h);(g.environmentParticles||=[]).push({x:h.x,y:h.y,kind:'tree',life:.35});}const t=g.trainTest;if(t)stateFor(t,h.lavenderHiveKey).lift=h.hiveLift;}
}
export function tickLavenderBee(g,e,dt,targets){
 if(!e.lavenderHiveKey||e.lavenderGuard&&targets.some(p=>dist(p,e)<170)||e.aggro&&targets.some(p=>dist(p,e)<130))return false;
 const h=g.enemies.find(a=>a.kind==='bee_hive'&&a.lavenderHiveKey===e.lavenderHiveKey&&a.hp>0),f=LAVENDER_HIVE_FIELDS.find(a=>a.id===e.lavenderField);
 if(!h||!f){e.moving=false;return true;}
 e.aggro=false;e.attack=0;e.state='hunt';
 // Distinct phase offsets make commuters fly both directions continuously.
 // Endpoints are native roots; the curved flight remains world-space stable.
 const phase=(e.lavenderPhase??(e.lavenderSlot*.25))+dt/Math.max(5.5,dist(h,f)/42),u=(1-Math.cos(phase*Math.PI*2))/2,a=e.lavenderSlot*2.399963;
 e.lavenderPhase=phase%1;const fx=e.lavenderGuard?h.x+Math.cos(a)*62:f.x+Math.cos(a)*f.w*.28,fy=e.lavenderGuard?h.y+Math.sin(a)*45:f.y+Math.sin(a)*f.h*.3;
 const px=h.x+(fx-h.x)*u+Math.sin(phase*6.283+a)*12*Math.sin(Math.PI*u),py=h.y+(fy-h.y)*u+Math.cos(phase*6.283+a)*9*Math.sin(Math.PI*u);
 const dx=px-e.x,dy=py-e.y,len=Math.hypot(dx,dy)||1,max=(e.speed||90)*dt;
 // Smooth first arrival and return; no teleporting when a saved bee wakes.
 const step=Math.min(max,len);e.x+=dx/len*step;e.y+=dy/len*step;e.faceX=dx/len;e.faceY=dy/len;e.moving=step>.05;e.beeLift=((h.hiveLift||0)+4)*(1-u)+4*u;
 noteBeeAtHive(e,h);e.beeHiveVisibility=Math.max(0,Math.min(1,(dist(e,h)-1.5)/5));
 return true;
}
export function recordLavenderHiveDestroyed(g,h){if(h.lavenderHiveKey&&g.trainTest)stateFor(g.trainTest,h.lavenderHiveKey).destroyed=true;}
export const lavenderHiveArrowHit=(h,a)=>h.hp>0&&Math.hypot(h.x-a.x,h.y-a.y)<19&&a.z>Math.max(0,(h.hiveLift||0)-8)&&a.z<(h.hiveLift||0)+43;
