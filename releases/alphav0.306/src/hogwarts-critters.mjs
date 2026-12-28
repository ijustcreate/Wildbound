import {hasCatTreat,offerCatTreat,followCatTreat} from './cat-treat.mjs';
import {drawCritter} from './diagon-critter-art.mjs';
import {hogwartsCastleBlocked} from './hogwarts-castle.mjs';
import {hogwartsShiftPoint,hogwartsSight} from './hogwarts-cast.mjs';
import {hogwartsLocalPoint,hogwartsMap,hogwartsWorldPoint,HOGWARTS_TUNNEL_ROOM} from './hogwarts-layout.mjs';

const F1='hogwarts-floor-1',F2='hogwarts-floor-2',F3='hogwarts-floor-3',B1='hogwarts-b1',B2='hogwarts-b2';
const cat='graveyard_cat',rat='gloamwhisker_rat',mouse='wizard_mouse',spider='cobble_jumper',butterfly='moonvein_butterfly';
const rodent=kind=>kind===rat||kind===mouse;
const wildlife = [
  {id:'mrs-norris',name:'Mrs. Norris',kind:cat,floor:F2,room:'Upper Gallery',x:610,y:518,inspect:'Mrs. Norris sniffs your hand and sits where she can see both ends of the gallery.'},
  {id:'soot',name:'Soot',kind:cat,floor:F1,room:'Main Entry',x:691,y:643,inspect:'Soot leans into your hand, then settles beside the warm stones.'},
  {id:'thimble',name:'Thimble',kind:cat,floor:F2,room:'Reading Room',x:920,y:512,inspect:'Thimble interrupts a very long nap to investigate the edge of your sleeve.'},
  {id:'kitchen-field-mouse',name:'Little field mouse',kind:mouse,floor:B1,room:'Kitchen',x:440,y:666,inspect:'The little mouse pauses to wash its whiskers, then scurries towards the crumbs.'},
  {id:'oat-rat',name:'Kitchen rat',kind:rat,floor:B1,room:'Kitchen',x:415,y:666,inspect:'A well-fed little rat slips away from the bread tray.'},
  {id:'pantry-rat',name:'Pantry rat',kind:rat,floor:B2,room:'Pantry',x:685,y:543,inspect:'The pantry rat leaves a crumb behind as it darts out of reach.'},
  {id:'archive-rat',name:'Archive rat',kind:rat,floor:B2,room:'Lower Archives',x:459,y:260,inspect:'A rat noses a loose corner of a label and scampers away.'},
  {id:'hinge-spider',name:'Hinge spider',kind:spider,floor:B1,room:'Repair Workshop',x:351,y:927,inspect:'A tiny spider has tied one end of its web to an old hinge.'},
  {id:'stillroom-spider',name:'Stillroom spider',kind:spider,floor:B2,room:'Potions Classroom',x:553,y:811,inspect:'The spider keeps well clear of the warm flask.'},
  {id:'tower-spider',name:'Tower spider',kind:spider,floor:F3,room:'Clock Tower',x:195,y:830,inspect:'A spider has strung a loose thread just beyond the turning gears.'},
  {id:'fountain-wing',name:'Fountain butterfly',kind:butterfly,floor:F1,room:'Courtyard',x:529,y:355,inspect:'The butterfly takes a sip from the wet edge of a leaf.'},
  {id:'mint-wing',name:'Pale garden butterfly',kind:butterfly,floor:F1,room:'Courtyard',x:579,y:374,inspect:'The butterfly lifts away with a flash of pale green.'},
  {id:'candle-moth',name:'Candle moth',kind:butterfly,floor:F2,room:'Music Room',x:960,y:625,inspect:'The small moth keeps orbiting a spot where the candle used to stand.'},
];
const runtime = new WeakMap();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function animals(g) {
  const t=g.trainTest, floor=t?.design.activeRoom;
  if (!hogwartsMap(floor) || floor===HOGWARTS_TUNNEL_ROOM) return [];
  let rooms=runtime.get(t);
  if (!rooms) {rooms=new Map();runtime.set(t,rooms);}
  if (!rooms.has(floor)) rooms.set(floor,wildlife.filter(def=>def.floor===floor).flatMap((def,i)=>{
    const home=hogwartsShiftPoint(def);
    return home?[{...def,...home,home,hp:1,faceX:i%2?1:-1,faceY:0,phase:i*1.97,wait:2+i,step:0,moving:false,idle:'sit'}]:[];
  }));
  return rooms.get(floor);
}

function beginWalk(a,time,design) {
  const span=a.kind===cat?42:a.kind===butterfly?31:25;
  const phase=time*.078+a.phase;
  for (let i=0;i<8;i++) {
    const angle=phase+i*Math.PI/4, x=a.home.x+Math.cos(angle)*span, y=a.home.y+Math.sin(angle)*span*.74;
    const target={x,y};
    if (!hogwartsCastleBlocked(a.floor,x,y,5,design) && hogwartsSight(a.floor,a,target,design)) {
      a.target=target;
      return;
    }
  }
  a.wait=1.7;
}

function moveAnimal(a,dt,time,design) {
  a.moving=false;
  a.wait=Math.max(0,a.wait-dt);
  if (a.wait>0) return;
  if (!a.target) beginWalk(a,time,design);
  const target=a.target;
  if (!target) return;
  const run=(a.startledUntil||0)>time;
  const pace=(rodent(a.kind)?37:a.kind===cat?22:a.kind===spider?19:26)*(run?1.6:1);
  const gap=dist(a,target),step=Math.min(gap,dt*pace);
  if (gap>0) {
    const dx=(target.x-a.x)/gap, dy=(target.y-a.y)/gap;
    const x=a.x+step*dx,y=a.y+step*dy;
    if (!hogwartsCastleBlocked(a.floor,x,y,4,design)) {
      Object.assign(a,{x,y,faceX:dx,faceY:dy,moving:step>0,idle:run?'run':'idle',step:a.step+step*.24});
      if (step<gap) return;
    }
  }
  a.target=null;a.wait=a.kind===cat?3:1.1;a.idle=a.kind===cat?'sit':'idle';
}

export function tickHogwartsCritters(g,dt) {
  const {time,design}=g.trainTest;
  for (const a of animals(g)) {
    if (rodent(a.kind) && g.players.some(p=>p.hp>0 && !p.room && dist(a,hogwartsLocalPoint(p))<27)) a.startledUntil=time+1;
    const owner=a.treatFollow&&g.players.find(p=>p.id===a.treatFollow.owner&&p.hp>0&&!p.room);
    if(!followCatTreat(a,owner&&hogwartsLocalPoint(owner),dt,g.time,(x,y)=>hogwartsCastleBlocked(a.floor,x,y,5,design)))moveAnimal(a,dt,time,design);
    if (a.kind===butterfly) a.altitude=(a.moving?18:7)+Math.sin(time*4+a.phase)*4;
  }
}

export function hogwartsCritterSubjects(g,view,animator) {
  return animals(g).filter(a=>a.x>=view.left-25 && a.x<=view.right+25 && a.y>=view.top-26 && a.y<=view.bottom+26).map(a=>({
    depth:a.y,paint:c=>{
      if (a.kind===cat || rodent(a.kind)) {
        c.fillStyle='#17202266';c.fillRect(Math.round(a.x-6),Math.round(a.y),12,2);
        animator.draw(c,{...a,stationCatId:a.id,sprite:a.kind,startled:rodent(a.kind)&&(a.startledUntil||0)>g.trainTest.time},g.time,a.kind===cat?35:a.kind===mouse?29:43);
      } else drawCritter(c,a,g.time);
    },
  }));
}

export function nearbyHogwartsCritter(g,p) {
  const at=hogwartsLocalPoint(p);
  return animals(g).filter(a=>dist(a,at)<29 && hogwartsSight(a.floor,at,a,g.trainTest.design)).sort((a,b)=>dist(a,at)-dist(b,at))[0]||null;
}

export const hogwartsCritterLabel=(a,p)=>a.kind===cat&&hasCatTreat(p)&&a.treatFollow?.owner!==p.id?'Give meat treat':a.kind===cat?`Greet ${a.name}`:`Observe ${a.name.toLowerCase()}`;

export function interactHogwartsCritter(g,a,p) {
  const time=g.trainTest.time;
  if (a.kind===cat) {
    if(p&&offerCatTreat(g,p,a,hogwartsLocalPoint(p)))return a.name+' accepts the treat.';
    a.wait=3;a.moving=false;a.target=null;a.idle='sit';
    g.onSound?.('hogwartsCat',hogwartsWorldPoint(a));
  } else if (rodent(a.kind)) {a.wait=0;a.startledUntil=time+1.4;}
  return a.inspect;
}
