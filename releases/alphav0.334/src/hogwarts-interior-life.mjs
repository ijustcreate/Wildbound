import {nearbyFlyingLibraryBook,openFlyingLibraryBook} from './flying-library-books.mjs';
import {hogwartsThemedProps} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-layout.mjs';
import {hogwartsSight,nearbyHogwartsResident,openHogwartsResident} from './hogwarts-cast.mjs';
import {hogwartsCritterLabel,interactHogwartsCritter,nearbyHogwartsCritter} from './hogwarts-critters.mjs';
import {HOGWARTS_OBSERVATORY_TELESCOPE} from './hogwarts-observatory-room.mjs';
import {openObservatory} from './observatory-ui.mjs';
import {nearbyHogwartsPortrait,openHogwartsPortrait} from './hogwarts-portraits.mjs';
import {interactDivinationFixture,nearbyDivinationFixture} from './hogwarts-divination-interactions.mjs';
import {interactGeometryTarget,nearbyGeometryTarget} from './hogwarts-geometry-classroom.mjs';
import {POTIONS_CLASSROOM} from './hogwarts-potions-classroom.mjs';
import {craft,protectedItem,RECIPES} from './field-systems.mjs';
import {nearbyLibraryTarget,openLibraryTarget} from './hogwarts-library.mjs';

const cues={bell:'hogwartsChime',page:'hogwartsPage',ratchet:'hogwartsMechanism',shimmer:'hogwartsSpark',steam:'hogwartsKettle',brew:'hogwartsVial'};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const propsInUse=new WeakMap();

function nearestFeature(g,p) {
  if (!p || p.ui || p.hp<=0 || p.room || p.trainRide || p.pirateRide || p.broomMount || p.wingHover || p.vehicleId || p.jumpHeight>3) return null;
  const floor=g.trainTest?.design.activeRoom;
  const at=hogwartsLocalPoint(p);
  const actor=nearbyHogwartsResident(g,p);
  const critter=nearbyHogwartsCritter(g,p);
  const portrait=nearbyHogwartsPortrait(g,p);
  const features=[];
  const geometry=nearbyGeometryTarget(g,p);
  if(geometry)features.push({geometry,label:geometry.label,distance:geometry.distance});
  const flyingBook=nearbyFlyingLibraryBook(g,p);if(flyingBook){const feature={flyingBook,label:flyingBook.label,distance:flyingBook.distance};if(flyingBook.distance<=28)return feature;features.push(feature);}
  const library=nearbyLibraryTarget(g,p);
  if(library)features.push({library,label:library.label,distance:library.distance});
  const divination=nearbyDivinationFixture(g,p);
  if (divination) features.push({divination,label:divination.label,distance:divination.distance});
  if (actor&&actor.residentId!=='madam_pince') features.push({actor,label:actor.visitorCreature?`Observe ${actor.name}`:`Talk to ${actor.name}`,distance:distance(actor,at)});
  if (critter) features.push({critter,label:hogwartsCritterLabel(critter,p),distance:distance(critter,at)});
  if (portrait) features.push({portrait,label:portrait.label,distance:portrait.distance});
  if(floor===POTIONS_CLASSROOM.floor)for(const station of POTIONS_CLASSROOM.stations){
    const gap=distance(at,station.anchor);
    if(gap<=25&&hogwartsSight(floor,at,station.anchor))features.push({station,label:station.label,distance:gap});
  }
  for (const prop of hogwartsThemedProps(floor,g.trainTest.design)) {
    if (!prop.interaction || !prop.anchor) continue;
    const gap=distance(at,prop.anchor);
    if (gap<=34 && hogwartsSight(floor,at,prop.anchor,g.trainTest.design)) features.push({prop,label:prop.interaction.label,distance:gap});
  }
  return features.sort((a,b)=>a.distance-b.distance)[0]||null;
}

export const hogwartsLifePrompt=(g,p)=>nearestFeature(g,p)?.label.toUpperCase()||'';
export const hogwartsPropActive=(g,id)=>(propsInUse.get(g.trainTest)?.get(id)??-Infinity)>g.trainTest.time;

function useProp(g,station){
  const t=g.trainTest;
  if (!propsInUse.has(t)) propsInUse.set(t,new Map());
  propsInUse.get(t).set(station.id,t.time+station.duration);
  if(station.sound)g.onSound?.(cues[station.sound]||'hogwartsChime',hogwartsWorldPoint(station.anchor));
}

function usePotionsStation(g,p,station){
  if(!station.recipe){useProp(g,station);return station.response;}
  const recipe=RECIPES.find(r=>r.id===station.recipe);
  if(Object.keys(recipe.ingredients).some(type=>protectedItem(p,type)))return 'Unlock the Frostberries in your pack before brewing.';
  const before=p.inventory,response=craft(p,station.recipe);
  if(p.inventory!==before){
    useProp(g,station);
    g.uiRevision=(g.uiRevision||0)+1;
    g.persist?.();
  }
  return response;
}

export function interactHogwartsLife(g,p) {
  const feature=nearestFeature(g,p);
  if (!feature) return false;
  if(feature.flyingBook)return openFlyingLibraryBook(g,p,feature.flyingBook);
  if (feature.library) return openLibraryTarget(g,p,feature.library);
  if (feature.geometry) return interactGeometryTarget(g,p,feature.geometry);
  if (feature.divination) return interactDivinationFixture(g,p,feature.divination);
  if (feature.actor) return openHogwartsResident(g,p,feature.actor);
  if (feature.portrait) return openHogwartsPortrait(g,p,feature.portrait);
  const t=g.trainTest;
  if (feature.station) t.notice=usePotionsStation(g,p,feature.station);
  else if (feature.prop) {
    const {id,interaction,anchor}=feature.prop;
    if (id===HOGWARTS_OBSERVATORY_TELESCOPE&&!openObservatory(g,p)) return false;
    useProp(g,{id,anchor,...interaction});
    t.notice=interaction.response;
  } else t.notice=interactHogwartsCritter(g,feature.critter,p);
  t.noticeUntil=t.time+4.8;
  p.consumeInput=true;
  return true;
}
