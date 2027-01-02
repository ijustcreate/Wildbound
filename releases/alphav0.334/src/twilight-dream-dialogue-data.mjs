// Read-only location and voice registry for the Dreamember recognition state.
// Real actor positions are gathered through the same cast providers used by
// the native renderer. Refresh uses only the previously chosen provider.
import {DREAM_NPC_LINES} from './twilight-dream-voice-lines.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {reedwatchResidents} from './reedwatch.mjs';
import {REEDWATCH_CAST} from './reedwatch-layout.mjs';
import {BRINEBELL_CAST} from './brinebell-data.mjs';
import {brinebellActors} from './brinebell.mjs';
import {hogwartsCastActors} from './hogwarts-cast.mjs';
import {castleResidents} from './wild-castle-residents.mjs';
import {castleStory,toCastleWorld} from './wild-castle.mjs';
import {GREYHAVEN_CAST} from './greyhaven-cast.mjs';
import {greyhavenMimActive} from './greyhaven-mim.mjs';
import {greyhavenStableActorHidden} from './greyhaven-stables.mjs';
import {greyhavenOutlawActorHidden} from './greyhaven-outlaws.mjs';
import {HOGSMEADE_NPCS} from './hogsmeade.mjs';
import {TAROT_WITCH} from './tarot-reading.mjs';
import {lupinNpc} from './remus-lupin.mjs';
import {lagoonMermaids} from './lagoon-mermaids.mjs';
import {stationTicketBooths} from './railway-station.mjs';
import {trainConductor} from './train-conductor.mjs';
import {trainStudents} from './train-students.mjs';
import {trainCarsForService,railServiceOfRide,withRailService} from './railway-dual-service.mjs';
import {cemeteryResidents} from './cemetery-residents.mjs';
import {cemeteryDoors} from './regions/cemetery/cemetery-doors.mjs';
import {holidayResidents} from './holiday-world.mjs';
import {mysteryVisitors} from './mystery-inc.mjs';
import {pirateCrewActors} from './pirate-crew.mjs';
import {libraryWorldActors} from './hogwarts-library.mjs';
import {lighthousePeople} from './wildbound-twilight-lighthouse.mjs';
import {WISE_LITTLE_GOBLIN} from './bayou-goblin-hut.mjs';
import {TIDEGLASS_SURVEYOR} from './tideglass-quest.mjs';
import {HOCKEY_COACH} from './hockey-rink.mjs';
import {quidditchCoachActor} from './quidditch-dialogue.mjs';
import {alienCaveNPC,ALIEN_CAVE_ROOM} from './frozen-alien-cave.mjs';
import {wardrobeLucyLocation,WARDROBE_LUCY_ROOM} from './wardrobe-lucy.mjs';
import {WARDROBE_TUMNUS} from './wardrobe-wilds-site.mjs';
import {shadowTrackerActors} from './shadow-tracker.mjs';
import {arcadeFelixResident} from './felix-arcade-resident.mjs';
import {alanActor} from './alan-ally.mjs';

const normalize=v=>typeof v==='string'?v.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim():'';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const finite=a=>!!a&&Number.isFinite(a.x)&&Number.isFinite(a.y);
const roomOf=(g,p)=>g.trainTest?.design.wildLands?expeditionRoom(g,p)??null:p.room??null;
const surface=(g,p)=>!!g.trainTest?.design.wildLands&&!roomOf(g,p)&&!p.room;
const sameRoom=(a,p)=>!a.room||a.room===p.room;
const available=(a,p)=>finite(a)&&a.hp!==0&&!a.imperio&&!a.fled&&!a.fleeing&&!a.hidden&&sameRoom(a,p)&&!/^(?:iri sade|iri sedge|other iri|void elf)$/i.test(a.name||'');
const stable=(a)=>String(a.npcId??a.residentId??a.id??'');
const names=(a)=>[a.name,a.npcId,a.residentId,a.villagerId,a.id].filter(v=>v!=null);
const record=(provider,ns,id,a,extra={})=>({provider,namespace:ns,voiceKey:ns+':'+id,key:ns+':'+id,id:a.id??id,name:a.name,x:a.x,y:a.y,sprite:a.sprite||'player',appearance:a.appearance,equipment:a.equipment,npc:a,aliases:names(a),...extra});
const map=(provider,ns,actors,id=stable,extra=()=>({}))=>actors.filter(Boolean).map(a=>record(provider,ns,id(a),a,extra(a)));
const worldCastle=a=>({...a,...toCastleWorld(a)});
function surfaceNearby(g,p,anchors,r=1000){return surface(g,p)&&anchors.some(a=>finite(a)&&gap(a,p)<r);}
function brinebell(g,p){if(!surfaceNearby(g,p,BRINEBELL_CAST.map(a=>a.work)))return [];return map('brinebell','brinebell',brinebellActors(g).filter(a=>a.id!=='brinebell_iri'&&a.id!=='brinebell_iri_dream'));}
function reedwatch(g,p){if(!surfaceNearby(g,p,REEDWATCH_CAST))return [];return map('reedwatch','reedwatch',reedwatchResidents(g.trainTest),a=>String(a.id),a=>({portraitKind:'reedwatch',actorId:'reedwatch:'+a.id}));}
function hogwarts(g,p){if(!String(roomOf(g,p)||'').startsWith('hogwarts-'))return [];return map('hogwarts','hogwarts',hogwartsCastActors(g),a=>String(a.residentId??a.id));}
function greyhaven(g,p){
 if(!g.trainTest?.design.wildLands)return [];
 const story=castleStory(roomOf(g,p));
 if(!story&&!surface(g,p))return [];
 const live=story?castleResidents(g,story).filter(a=>!a.sleeping).map(worldCastle):[];
 const fixed=GREYHAVEN_CAST.filter(a=>a.story===story&&!greyhavenStableActorHidden(g,a.id)&&!greyhavenOutlawActorHidden(g,a.id)&&!(a.id==='greyhaven-mim'&&greyhavenMimActive(g))).map(a=>story?worldCastle(a):a);
 return map('greyhaven','greyhaven',[...live,...fixed]);
}
function hogsmeade(g,p){if(!surfaceNearby(g,p,HOGSMEADE_NPCS))return [];const people=[...HOGSMEADE_NPCS,TAROT_WITCH];const lupin=lupinNpc(g);if(lupin)people.push(lupin);return map('hogsmeade','hogsmeade',people,a=>normalize(a.name)==='remus lupin'?'remus_lupin':stable(a));}
function stations(g,p){
 if(!surface(g,p)||p.trainRide)return [];
 return stationTicketBooths(g.trainTest.design).filter(b=>gap(b.approach,p)<150).map(b=>record('stations','station',b.stationId,b.seller,{aliases:[...names(b.seller),'The ticket clerk',b.stationId,b.stationName],stationName:b.stationName,stationId:b.stationId}));
}
function train(g,p){const t=g.trainTest;if(!t||!p.trainRide)return [];const service=railServiceOfRide(t,p.trainRide);
 return withRailService(t,service,()=>{const cars=trainCarsForService(t,service),conductor=trainConductor(g,cars);
 return [...(conductor?[record('train','train',conductor.id,conductor.actor,{aliases:[...names(conductor.actor),conductor.id,'The conductor','Conductor']})]:[]),
 ...trainStudents(g,cars).filter(s=>s.actor).map(s=>record('train','train',String(s.id),s.actor,{aliases:[...names(s.actor),s.id]}))];});
}
function villagers(g,p){return map('villagers','villager',[...(g.villagers||[]),...(g.villageFollowers||[])].filter(a=>sameRoom(a,p)),a=>String(a.villagerId??a.npcId??a.id));}
function quest(g,p){const alan=alanActor(g);return map('quest','quest',[...(g.questNpcs||[]),...(alan?[{...alan,name:'Alan',npcId:'alan'}]:[])].filter(a=>sameRoom(a,p)&&(!a.rescueExplorer||a.rescueReady)),a=>String(a.npcId??a.id),a=>a.rescueExplorer?{voiceKey:'quest:rescue'}:{});}
function lagoon(g,p){if(!surface(g,p)||p.x<17000||p.x>17800||p.y<5100||p.y>5750)return [];return map('lagoon','lagoon',lagoonMermaids(g.trainTest));}
function cemetery(g,p){if(!surface(g,p)||p.x<1900||p.x>4500||p.y<5000||p.y>7000)return [];return map('cemetery','cemetery',cemeteryResidents(g.trainTest,cemeteryDoors).filter(a=>a.id!=='dog'),a=>String(a.id));}
function holiday(g,p){if(!String(roomOf(g,p)||'').startsWith('holiday-'))return [];return map('holiday','holiday',holidayResidents(g));}
function mystery(g,p){if(!g.trainTest?.design.wildLands)return [];return map('mystery','mystery',mysteryVisitors(g));}
function pirate(g,p){if(!p.pirateRide)return [];return map('pirate','pirate',pirateCrewActors(g).filter(a=>!a.pirateHostile),a=>String(a.pirateRole??a.id));}
function library(g,p){if(!String(roomOf(g,p)||'').startsWith('hogwarts-'))return [];return map('library','library',libraryWorldActors(g),a=>normalize(a.name)==='mara quillwick'?'mara-quillwick':stable(a),a=>a.residentId&&DREAM_NPC_LINES['hogwarts:'+a.residentId]?{voiceKey:'hogwarts:'+a.residentId}:{});}
function surfaceCast(g,p){
 const people=[];
 if(surface(g,p))people.push(WISE_LITTLE_GOBLIN,TIDEGLASS_SURVEYOR,HOCKEY_COACH,WARDROBE_TUMNUS,quidditchCoachActor());
 if(roomOf(g,p)===ALIEN_CAVE_ROOM){const a=alienCaveNPC(g);if(a)people.push(a);}
 if(roomOf(g,p)===WARDROBE_LUCY_ROOM){const pos=wardrobeLucyLocation(g);if(finite(pos))people.push({id:'wardrobe-lucy',name:'Lucy',sprite:'player',...pos});}
 // The Void Elf is intentionally exempt, including the special merchant
 // route. Other lighthouse names only exist when their actual scene says so.
 if(g.trainTest?.design.wildLands)people.push(...lighthousePeople(g).filter(a=>a.id!=='void-elf'));
 return map('surfaceCast','surface',people);
}
function shadow(g,p){if(!g.trainTest?.design.wildLands)return [];return map('shadow','shadow',shadowTrackerActors(g).filter(a=>a.kind==='player'||a.id==='shadow-drizzt'));}
function arcade(g,p){if(roomOf(g,p)!=='felix-arcade')return [];const a=arcadeFelixResident(g);return a?[record('arcade','arcade','felix',a)]:[];}
const providers={reedwatch,brinebell,hogwarts,greyhaven,hogsmeade,stations,train,villagers,quest,lagoon,cemetery,holiday,mystery,pirate,library,surfaceCast,shadow,arcade};
function candidates(g,p,provider){
 const list=provider?[provider]:Object.keys(providers);
 return list.flatMap(k=>providers[k]?.(g,p)||[]).filter(a=>a.name&&a.key&&available(a.npc,p)&&finite(a));
}
function dialogue(identity){
 const authored=DREAM_NPC_LINES[identity.voiceKey]||DREAM_NPC_LINES[identity.key]||
  (identity.key==='hogsmeade:remus_lupin'?DREAM_NPC_LINES['hogwarts:remus_lupin']:null);
 if(authored)return {...identity,first:authored[0],returned:authored[1]};
 // Only dynamic/custom named records whose authoring is outside the stock
 // table reach this fallback. Include their actual name/role or station so
 // it cannot invent a quest or claim a different NPC's history.
 const {name,stationName,npc}=identity,role=String(npc.title||'').trim();
 const first=stationName?("I'm "+name+". The station at "+stationName+"... I can remember the tracks and the platform again."):(role?"I remember my name, "+name+", and the work I knew as "+role+". Your light has brought that memory back.":"I can remember my name again. "+name+". I was trying to say it, but the sounds would not come out.");
 const returned=stationName?("Back at "+stationName+" with your green lantern. I, "+name+", remember you now."):(role?"There you are. "+name+" remembers the little flame, and why "+role+" mattered.":"You came back with the flame. I remember you, and the name "+name+", for a little while.");
 return {...identity,first,returned,generated:true};
}
function hints(speaker,ordinaryView,p){
 const given=[speaker,ordinaryView?.npc].filter(Boolean),ids=given.flatMap(a=>[a.id,a.npcId,a.residentId,a.villagerId]).filter(v=>v!=null).map(String);
 const namesWanted=given.map(a=>normalize(a.name)).filter(Boolean);
 if(p.ui?.npcId!=null)ids.push(String(p.ui.npcId));
 if(p.ui?.reedwatch!=null)ids.push('reedwatch:'+p.ui.reedwatch);
 if(p.ui?.brinebell!=null)ids.push(String(p.ui.brinebell));
 if(p.ui?.hogwartsResident!=null)ids.push(String(p.ui.hogwartsResident));
 if(p.ui?.trainTicketStation!=null)ids.push('station:'+p.ui.trainTicketStation);
 return {ids,namesWanted};
}
export function resolveDreamNpcIdentity(g,p,speaker,ordinaryView){
 if(!g||!finite(p)||p.hp<=0||!speaker&&!ordinaryView?.npc)return null;
 const {ids,namesWanted}=hints(speaker,ordinaryView,p);
 if(namesWanted.some(n=>['iri sedge','other iri','void elf','charon'].includes(n)))return null;
 if(!ids.length&&!namesWanted.length)return null;
 const possible=candidates(g,p).filter(c=>gap(c,p)<112);
 const score=c=>{const exact=[c.key,c.id,...c.aliases].some(v=>ids.includes(String(v)));const name=namesWanted.some(n=>c.aliases.map(normalize).includes(n)||normalize(c.name)===n);return exact?1000-gap(c,p):name?500-gap(c,p):-Infinity;};
 const selected=possible.sort((a,b)=>score(b)-score(a))[0];
 return selected&&Number.isFinite(score(selected))?dialogue(selected):null;
}
export function refreshDreamNpcIdentity(g,p,identity){
 if(!g||!identity?.provider||!identity.key||!finite(p))return null;
 const fresh=candidates(g,p,identity.provider).find(a=>a.key===identity.key);
 return fresh?dialogue(fresh):null;
}
export {DREAM_NPC_LINES};
