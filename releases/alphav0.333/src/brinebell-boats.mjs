import {fourIslandAt,fourIslandLanding} from './wild-four-islands-layout.mjs';
import {BRINEBELL_DOCKS,OWNED_PIER} from './brinebell-layout.mjs';
import {wildLandsSurface} from './wild-lands-world.mjs';

import {deepHull,advanceWake,deckPosition} from './brinebell-schooner.mjs';

export const FERRY_SPEED=122;
const landings=[OWNED_PIER,...BRINEBELL_DOCKS];
const owner=p=>String(p.characterId??p.id);
const pier=d=>({x:d.pierX??d.x,y:d.pierY??d.y});
const atLanding=(p,d)=>Math.min(distance(p,d),distance(p,pier(d)))<155;
const skiffBerth=d=>d===OWNED_PIER?{x:d.seaX,y:d.seaY}:d.id==='brinebell'?{x:d.seaX+138,y:d.seaY}:d.id==='southbank'?{x:d.pierX-30,y:d.pierY-74}:{x:d.seaX,y:d.pierY-95};
const sea=d=>({x:d.seaX,y:d.seaY});
const state=g=>g.trainTest?.brinebell;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const available=g=>g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality;
const notice=(g,text)=>{g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+5;};
export function brinebellBoats(g){
  const s=state(g);if(!s)return [];
  if(!s.boats.some(b=>b.id==='brinebell-ferry'))s.boats.push({id:'brinebell-ferry',name:'The Reedwake',ferry:true,...sea(BRINEBELL_DOCKS[0]),dock:'brinebell',heading:0});
  for(const p of g.players){
    const id='brinebell-skiff-'+owner(p);
    if(p.npcQuests?.brinebell?.ship==='owned'&&!s.boats.some(b=>b.id===id))s.boats.push({id,name:p.name+'’s schooner',owner:owner(p),...skiffBerth(OWNED_PIER),dock:OWNED_PIER.id,heading:0});
  }
  for(const b of s.boats)if(b.berthVersion!==3){
    const dock=landings.find(d=>d.id===b.dock);
    if(dock&&b.route){
      const dest=landings.find(d=>d.id===b.destination);
      if(dest){const route=crossing(dock,dest);
        const nearest=route.reduce((best,pt,i)=>distance(pt,b)<distance(route[best],b)?i:best,0);
        Object.assign(b,route[nearest],{route,routeIndex:nearest});}
    }else if(dock)Object.assign(b,b.ferry?sea(dock):skiffBerth(dock));
    b.berthVersion=3;
  }
  return s.boats;
}
export function moveMooredBoat(g,boat,point){
  if(boat.route||!boat.dock||!available(g)||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
  const dock=landings.find(d=>d.id===boat.dock);
  if(!dock||distance(point,boat.ferry?sea(dock):skiffBerth(dock))>60)return false;
  if(!deepHull((x,y)=>wildLandsSurface(g.trainTest.design,x,y),point.x,point.y,boat.heading||0))return false;
  Object.assign(boat,{x:point.x,y:point.y});return true;
}
export function brinebellBoatChoices(g,p){
  const ferry=brinebellBoats(g).find(b=>b.ferry);
  if(ferry?.route)return [{label:'The ferry is on a crossing',action:'ferry:busy'}];
  return BRINEBELL_DOCKS.filter(d=>d.id!==ferry?.dock).map(d=>({label:'Ferry to '+d.name,action:'ferry:'+d.id}));
}
function crossing(from,to){
  // All routes pass through the open sound south of the northern islands.
  const exits={brinebell:[{x:16620,y:-2200},{x:11100,y:-2650}],
    westhaven:[{x:7350,y:-3150},{x:7800,y:-2820},{x:9700,y:-2700},{x:11100,y:-2650}],
    islebell:[{x:9800,y:-3300},{x:9700,y:-2700},{x:11100,y:-2650}],
    southbank:[{x:13550,y:-1500},{x:11100,y:-2650}]};
  const route=[...exits[from.id],...exits[to.id].slice(0,-1).reverse(),sea(to)];
  return route;
}
export function startBrinebellVoyage(g,p,id){
  const ferry=brinebellBoats(g).find(b=>b.ferry),destination=BRINEBELL_DOCKS.find(d=>d.id===id);
  const origin=BRINEBELL_DOCKS.find(d=>d.id===ferry?.dock);
  if(!available(g)||!ferry||ferry.route||!origin||!destination||destination===origin||!atLanding(p,origin))return false;
  if(p.brinebellBoat||p.vehicleId||p.broomMount||p.stableHorseId||p.hp<=0)return false;
  ferry.route=crossing(origin,destination);ferry.routeIndex=0;ferry.destination=id;ferry.riders=[];
  for(const q of g.players)if(q.hp>0&&!q.room&&!q.trainRide&&!q.pirateRide&&!q.vehicleId&&!q.broomMount&&!q.brinebellBoat&&atLanding(q,origin)){
    ferry.riders.push(q.id);q.brinebellBoat=ferry.id;q.ui=null;q.swimming=false;
  }
  notice(g,'Tam · Next landing, '+destination.name+'. Enjoy the crossing.');g.persist?.();return true;
}
function mooredIslandBoat(g,p){
 const site=fourIslandAt(p.x,p.y);if(!site)return null;
 return brinebellBoats(g).find(b=>!b.ferry&&!b.route&&!b.speed&&b.owner===owner(p)&&b.islandMooring?.islandId===site.id&&distance(p,b.islandMooring)<78&&distance(b,b.islandMooring)<205&&deepHull((x,y)=>wildLandsSurface(g.trainTest.design,x,y),b.x,b.y,b.heading||0));
}
function dockNear(p){return landings.filter(d=>atLanding(p,d)).sort((a,b)=>Math.min(distance(a,p),distance(pier(a),p))-Math.min(distance(b,p),distance(pier(b),p)))[0];}
export function brinebellBoatPrompt(g,p){
  const dock=dockNear(p);if(!dock)return mooredIslandBoat(g,p)?'BOARD YOUR SCHOONER':'';
  const boats=brinebellBoats(g),ferry=boats.find(b=>b.ferry&&b.dock===dock.id&&!b.route);
  const skiff=boats.find(b=>b.owner===owner(p)&&b.dock===dock.id);
  return skiff?'BOARD YOUR SCHOONER':ferry?'HAIL TAM’S FERRY':'';
}
export function interactBrinebellBoat(g,p){
  if(!available(g))return false;
  const boats=brinebellBoats(g);
  if(p.brinebellBoat){
    const b=boats.find(b=>b.id===p.brinebellBoat);
    if(!b){delete p.brinebellBoat;return false;}
    const berth=b.ferry?sea:skiffBerth;
    const dock=landings.filter(d=>distance(b,berth(d))<115).sort((a,d)=>distance(b,berth(a))-distance(b,berth(d)))[0];
    if(!dock&&!b.ferry&&!b.route&&b.owner===owner(p)&&p.hp>0){
     const surface=(x,y)=>wildLandsSurface(g.trainTest.design,x,y);
     const landing=deepHull(surface,b.x,b.y,b.heading||0)&&fourIslandLanding(b,surface,(x,y)=>g.blocked(x,y,8,false,true,false,0,0,false,p)||g.players.some(q=>q!==p&&Math.hypot(q.x-x,q.y-y)<16));
     if(landing){
      delete p.brinebellBoat;Object.assign(p,{x:landing.x,y:landing.y,swimming:false,trainVisualLift:0,trainGround:0});
      b.speed=0;b.dock=null;b.islandMooring={...landing};notice(g,'Anchored off the beach. Return here to board your schooner.');g.persist?.();return true;
     }
    }
    if(b.ferry&&b.route||!dock){notice(g,'Sail close to a landing before stepping ashore.');return true;}
    delete p.brinebellBoat;Object.assign(p,{...pier(dock),swimming:false,trainVisualLift:0,trainGround:0});
    b.speed=0;b.dock=dock.id;delete b.islandMooring;Object.assign(b,berth(dock),{heading:0});g.persist?.();return true;
  }
  const dock=dockNear(p);if(!dock){const islandBoat=mooredIslandBoat(g,p);if(!islandBoat||p.vehicleId||p.trainRide||p.broomMount||p.wingHover||p.hp<=0)return false;p.brinebellBoat=islandBoat.id;p.swimming=false;g.persist?.();notice(g,'Boarded your schooner.');return true;}
  const skiff=boats.find(b=>b.owner===owner(p)&&b.dock===dock.id);
  if(skiff){p.brinebellBoat=skiff.id;p.swimming=false;notice(g,'Move to steer and sail. Interact beside a landing to step ashore.');g.persist?.();return true;}
  const ferry=boats.find(b=>b.ferry&&b.dock===dock.id&&!b.route);
  if(ferry){
    const tam=state(g).actors.find(a=>a.id==='brinebell_tam');if(tam){tam.x=p.x+12;tam.y=p.y-6;}
    p.ui={shop:'npc-dialogue',brinebell:'brinebell_tam',npcId:'brinebell_tam',ownerDevice:p.device,index:0};return true;
  }
  return false;
}
export function tickBrinebellBoatPlayer(g,p,input,old,dt){
  if(!p.brinebellBoat)return false;
  const b=brinebellBoats(g).find(b=>b.id===p.brinebellBoat);
  if(!b){delete p.brinebellBoat;return false;}
  if(p.hp<=0){delete p.brinebellBoat;return false;}
  if(input.interact&&!old.interact||input.use&&!old.use){interactBrinebellBoat(g,p);if(!p.brinebellBoat)return true;}
  if(!b.ferry){
    const x=input.x||0,y=input.y||0,len=Math.hypot(x,y),speed=145;
    b.speed=len>.1?Math.min(1,len)*speed:0;
    if(len>.1){
      const heading=Math.atan2(y,x),surface=(x,y)=>wildLandsSurface(g.trainTest.design,x,y);
      let left=b.speed*dt,moved=false;
      while(left>0){
        const step=Math.min(left,9),nx=b.x+Math.cos(heading)*step,ny=b.y+Math.sin(heading)*step;
        if(!deepHull(surface,nx,ny,heading)){b.speed=0;break;}
        Object.assign(b,{x:nx,y:ny,heading,dock:null});delete b.islandMooring;left-=step;moved=true;
      }
      advanceWake(b,dt,moved);
    }
  }
  const seat=Math.max(0,b.riders?.indexOf(p.id)??0);
  const position=b.ferry?deckPosition(b,5-Math.floor(seat/2)*13,(seat%2?1:-1)*11):deckPosition(b,-36);
  Object.assign(p,{...position,faceX:Math.cos(b.heading),faceY:Math.sin(b.heading),swimming:false,moving:false,charge:0,trainGround:0,trainVisualLift:13,jumpHeight:0});
  return true;
}
export function tickBrinebellBoats(g,dt){
  if(!available(g)||!state(g))return;
  const ferry=brinebellBoats(g).find(b=>b.ferry);
  if(ferry.route){
    let remaining=dt*FERRY_SPEED;
    const surface=(x,y)=>wildLandsSurface(g.trainTest.design,x,y);
    while(remaining>0&&ferry.routeIndex<ferry.route.length){
      const target=ferry.route[ferry.routeIndex],gap=distance(ferry,target),step=Math.min(remaining,gap,14);
      if(gap>.001){
       const heading=Math.atan2(target.y-ferry.y,target.x-ferry.x),nx=ferry.x+Math.cos(heading)*step,ny=ferry.y+Math.sin(heading)*step;
       if(!deepHull(surface,nx,ny,heading))break;
       Object.assign(ferry,{x:nx,y:ny,heading});
      }
      remaining-=step;if(gap<=step+.001)ferry.routeIndex++;
    }
    advanceWake(ferry,dt,true);
    for(const [i,id] of (ferry.riders||[]).entries()){
      const rider=g.players.find(p=>p.id===id&&p.brinebellBoat===ferry.id);
      if(rider)Object.assign(rider,deckPosition(ferry,5-Math.floor(i/2)*13,(i%2?1:-1)*11),{trainVisualLift:14});
    }
    if(ferry.routeIndex===ferry.route.length){
      const dock=BRINEBELL_DOCKS.find(d=>d.id===ferry.destination);
      ferry.dock=dock.id;ferry.heading=0;delete ferry.route;
      for(const p of g.players)if(p.brinebellBoat===ferry.id){delete p.brinebellBoat;Object.assign(p,{...pier(dock),swimming:false,trainVisualLift:0});}
      notice(g,'Tam · '+dock.name+'. I’ll wait here for the return crossing.');g.persist?.();
    }
  }
  for(const b of state(g).boats)if(b.ferry?!b.route:!b.speed)advanceWake(b,dt,false);
  // Tam belongs to his ferry at every landing.
  const tam=state(g).actors.find(a=>a.id==='brinebell_tam');
  if(tam&&(ferry.route||ferry.dock!=='brinebell')){const dock=BRINEBELL_DOCKS.find(d=>d.id===ferry.dock);if(ferry.route)Object.assign(tam,deckPosition(ferry,-41,0),{faceX:Math.cos(ferry.heading),faceY:Math.sin(ferry.heading)});else Object.assign(tam,{x:pier(dock).x+8,y:pier(dock).y-8});}
}
