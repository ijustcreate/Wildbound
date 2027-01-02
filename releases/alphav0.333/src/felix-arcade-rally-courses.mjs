// Five hand-authored, original Wildbound routes. Legacy course geometry remains
// available for an in-progress checkpoint from an earlier desktop build.
import {buildTrack,mod,wrappedDelta} from './felix-arcade-rally-geometry.mjs';
const OLD=[
 {id:'maple',name:'MAPLE CIRCUIT',terrain:'forest',subtitle:'Flowing forest lanes',width:106,points:[[270,120],[550,112],[695,205],[695,385],[550,510],[320,510],[146,410],[126,230]]},
 {id:'frost',name:'FROST PASS',terrain:'snow',subtitle:'Ice and sweeping curves',width:108,points:[[240,126],[482,110],[665,178],[708,350],[599,504],[401,486],[267,377],[132,438],[100,266]]},
 {id:'ember',name:'EMBERWOOD LOOP',terrain:'amber',subtitle:'Wide corners, quick straights',width:102,points:[[258,104],[474,102],[683,174],[714,330],[621,470],[443,511],[310,433],[160,495],[102,338],[127,195]]}
];
const NEW=[
 {...OLD[0],name:'MOSSWOOD RUN',subtitle:'Forest and a muddy crossing',tip:'FIND THE DRY MUD GAP',points:[[260,104],[545,105],[700,220],[650,365],[490,405],[452,521],[242,510],[122,374],[133,210]]},
 {id:'beach',name:'TIDELINE BEACH',terrain:'beach',subtitle:'Long coast, tidal bends',tip:'SAND GRIPS LESS THAN ROAD',width:104,points:[[180,124],[382,92],[608,124],[700,245],[630,375],[520,404],[396,515],[217,490],[115,345],[170,234]]},
 {id:'desert',name:'SUNSTONE CANYON',terrain:'desert',subtitle:'Fast straight, canyon hairpin',tip:'BRAKE FOR CANYON HAIRPIN',width:95,points:[[236,103],[608,101],[718,205],[699,443],[585,516],[430,495],[410,365],[296,326],[210,428],[118,365],[107,205]]},
 {id:'shadow',name:'UMBRAL CROSSING',terrain:'shadow',subtitle:'Two levels, one figure eight',tip:'BRIDGE OVER THE LOWER ROAD',width:90,points:[[180,165],[300,195],[410,310],[550,451],[680,428],[702,285],[600,175],[515,218],[410,310],[294,447],[175,452],[111,320]],bridgePoint:2,bridgeHalf:92},
 {id:'sky',name:'PRISM SKYWAY',terrain:'sky',subtitle:'Starlit switchbacks and colors',tip:'PRISM BOOSTS ON THE STRAIGHT',width:100,points:[[218,106],[593,102],[720,220],[684,376],[566,501],[420,505],[365,408],[258,382],[171,484],[104,370],[105,234]]}
];

// Original extended courses, not scaled-up short splines. Same lane width
// and native car scale, more terrain and longer straights between bends.
const LONG=[
 {id:'mosswood-expedition',name:'MOSSWOOD GRAND RUN',terrain:'forest',subtitle:'LONG / Woodland bends',tip:'LONG ROUTE - 3 LAPS',width:106,world:{width:1420,height:1000},points:[[250,150],[560,128],[860,160],[1160,115],[1290,260],[1250,455],[1090,525],[920,405],[740,461],[684,687],[478,850],[210,790],[118,580],[255,420],[126,300]]},
 {id:'tideline-expedition',name:'TIDELINE GRAND COAST',terrain:'beach',subtitle:'LONG / Coastal curves',tip:'LONG ROUTE - 3 LAPS',width:104,world:{width:1460,height:1000},points:[[240,145],[650,110],[1040,160],[1260,230],[1325,420],[1160,560],[1010,680],[790,835],[538,846],[310,744],[125,575],[170,390],[360,366]]},
 {id:'sunstone-expedition',name:'SUNSTONE GRAND CANYON',terrain:'desert',subtitle:'LONG / Canyon passages',tip:'LONG ROUTE - 3 LAPS',width:95,world:{width:1420,height:1040},points:[[235,130],[650,110],[1160,145],[1290,302],[1220,470],[1150,730],[920,860],[690,845],[615,640],[820,535],[740,385],[480,400],[410,635],[166,742],[115,510],[120,255]]}
];
const make=c=>{const t=buildTrack({...c,samplesPerSegment:34});if(c.bridgePoint!==undefined)t.bridge={center:t.samples[c.bridgePoint*34].distance,half:c.bridgeHalf};return Object.freeze(t)};
export const RALLY_COURSES=Object.freeze(NEW.map(make));
export const RALLY_EXTENDED_COURSES=Object.freeze(LONG.map(c=>make({...c,extended:true,world:Object.freeze({...c.world,left:17,right:c.world.width-17,top:22,bottom:c.world.height-18})})));
export const RALLY_SELECTABLE_COURSES=Object.freeze([...RALLY_COURSES,...RALLY_EXTENDED_COURSES]);
export const LEGACY_COURSES=Object.freeze(OLD.map(make));
export function rallyBridgeLevel(track,r){
 if(!track.bridge||!r)return 0;
 const sample=track.samples[r.hint];if(!sample)return 0;
 return Math.abs(wrappedDelta(track.bridge.center,sample.distance,track.totalLength))<=track.bridge.half?1:0;
}
export function sameRallyDeck(track,a,b){
 if(!track.bridge||rallyBridgeLevel(track,a)===rallyBridgeLevel(track,b))return true;
 const sa=track.samples[a.hint],sb=track.samples[b.hint];if(sa&&sb&&Math.abs(wrappedDelta(sa.distance,sb.distance,track.totalLength))<track.width*1.5)return true;
 // During a figure-eight crossing these are different vertical roads.
 return false;
}
export function bridgeSamples(track){if(!track.bridge)return [];const {center,half}=track.bridge;return track.samples.filter(s=>Math.abs(wrappedDelta(center,s.distance,track.totalLength))<=half).sort((a,b)=>wrappedDelta(center,a.distance,track.totalLength)-wrappedDelta(center,b.distance,track.totalLength));}
