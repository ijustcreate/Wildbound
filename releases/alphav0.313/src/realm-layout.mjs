import {HOLLOWDEEP_REALM_ASSETS} from './hollowdeep-props.mjs';
import {swampIslands,swampTile,swampRouteDistance} from './swamp-layout.mjs';
import {UNDERWORLD_DETAILS,dressUnderworld,UNDERWORLD_DRESSING_VERSION} from './shadow-underworld-layout.mjs';
import {addShadowPools} from './shadow-forest-layout.mjs';
// Native, deterministic environments. All coordinates and tuning remain plain save data.
export const REALMS = ['swamp','caverns','shadow'];
export const REALM_NAMES = {swamp:'Bayou Marsh',caverns:'Hollowdeep Caverns',shadow:'The Shadow Realm'};
export const BAYOU_SHRINE_BASE = {width:76, depth:20};
export const realmHash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
export const REALM_ASSETS = {
 swamp:{mangrove:{type:'tree',size:220},old_cypress:{type:'tree',size:240},cypress_knee:{type:'rock',size:28},peat_boulder:{type:'rock',size:60},marsh_reeds:{size:38},bayou_lily:{size:24},marsh_fern:{size:34},bayou_iris:{size:53},moss_log:{type:'log',size:76},bayou_shrine:{size:210},bayou_ruin:{size:120},bayou_snag:{size:150},bayou_landing:{size:110}},
 caverns:{limestone_shelf:{type:'rock',size:90},stalagmite:{type:'mineral',size:64},cave_crystal:{type:'crystal',size:65},amber_crystal:{type:'crystal',size:58},cave_mushroom:{size:42},cave_drip:{size:26},ceiling_stalactite:{type:'ceiling',size:46},cave_rubble:{size:40},...HOLLOWDEEP_REALM_ASSETS},
 shadow:{wither_tree:{type:'tree',size:150},root_arch:{type:'arch',size:155},shadow_obsidian:{type:'crystal',size:68},thorn_fan:{size:52},echo_fungus:{size:44},shadow_bloom:{size:36},ashen_log:{type:'log',size:80},veil_stone:{type:'rock',size:88},underworld_gate:{size:320},underworld_ribs:{size:190},soul_brazier:{size:65},...UNDERWORLD_DETAILS},
};
export function realmAsset(kind){for(const realm of REALMS){const asset=REALM_ASSETS[realm]?.[kind];if(asset)return asset;}return undefined;}
export function realmResourceScale(p){const type=realmAsset(p.kind)?.type;if(!['rock','mineral','crystal'].includes(type))return 1;const chunks=p.chunks??p.maxChunks??Math.max(2,Math.round((p.size||64)/16)),total=p.maxChunks??chunks;return Math.max(.2,Math.min(1,(chunks-(p.harvest||0)/36)/Math.max(1,total)));}
export const realmTree=p=>realmAsset(p.kind)?.type==='tree';
export const realmHarvestable=p=>['tree','rock','mineral','crystal','log'].includes(realmAsset(p.kind)?.type);
export const REALM_DEFAULTS={hazardCount:5,hazardWarning:1.6,hazardDamage:5,propDensity:100};
const settingsKey='wildbound-realm-layouts-v1';
export function readRealmLayouts(){try{return JSON.parse(globalThis.localStorage?.getItem(settingsKey)||'{}');}catch{return {};}}
export function saveRealmLayout(env,layout){if(!REALMS.includes(env))throw Error('Unknown environment');const all=readRealmLayouts();all[env]=structuredClone(layout);globalThis.localStorage?.setItem(settingsKey,JSON.stringify(all));}
const segmentDistance=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);};
export function realmProp(kind,x,y,index=0,extra={}){const def=realmAsset(kind);if(!def)throw Error('Unknown realm asset: '+kind);return {id:'realm:'+index,kind,x,y:y-def.size*.19,rootY:y,size:def.size,procedural:true,realm:true,...extra};}
export function realmWorld(seed,env,{authored=true,settings:overrides={},layout=undefined,streamed=false}={}){
 const saved=layout!==undefined?layout:authored?readRealmLayouts()[env]:null,settings={...REALM_DEFAULTS,...saved?.settings,...overrides};
 settings.hazardCount=Math.max(0,Math.min(8,Number(settings.hazardCount)||0));settings.hazardWarning=Math.max(1,Math.min(4,Number(settings.hazardWarning)||1.6));settings.hazardDamage=Math.max(1,Math.min(8,Number(settings.hazardDamage)||5));settings.propDensity=Math.max(30,Math.min(150,Number(settings.propDensity)||100));
 const terrain=Array(2500),scenery=[];
 const chambers=[{x:800,y:800,r:245},{x:370,y:400,r:174},{x:820,y:280,r:152},{x:1250,y:440,r:190},{x:1250,y:1120,r:190},{x:780,y:1330,r:165},{x:310,y:1150,r:180},{x:260,y:750,r:140}];
 if(streamed)for(let i=1;i<chambers.length;i++){const p=chambers[i];p.x+=(realmHash(seed+i,701)-.5)*140;p.y+=(realmHash(seed+i,907)-.5)*120;p.r+=(realmHash(seed+i,301)-.5)*40;}
 let links=[[0,1],[1,2],[2,3],[3,0],[0,4],[4,5],[5,6],[6,7],[7,1],[7,0]];
 const swamp=env==='swamp'?swampIslands(seed):null;
 if(swamp){chambers.splice(0,chambers.length,...swamp.islands);links=swamp.links;}
 const route=(x,y)=>swamp?swampRouteDistance(swamp,x,y):Math.min(...links.map(([a,b])=>segmentDistance(x,y,chambers[a],chambers[b])));
 for(let ty=0;ty<50;ty++)for(let tx=0;tx<50;tx++){
  const x=tx*32+16,y=ty*32+16,id=ty*50+tx,center=Math.hypot(x-800,y-800),edge=tx<2||ty<2||tx>47||ty>47;
  const noise=Math.sin(x*.027+seed*.13)*9+Math.sin(y*.031-x*.009)*11;
  const room=Math.min(...chambers.map(a=>Math.hypot(x-a.x,(y-a.y)*1.12)-a.r));
  if(env==='caverns'){
   const open=room<noise||route(x,y)<57+noise*.35;
   terrain[id]=!edge&&open?'cave_floor':'cave_void';
   const pool=Math.min((x-1250)**2/105**2+(y-430)**2/78**2,(x-320)**2/80**2+(y-1160)**2/60**2);
   if(open&&!edge&&pool<1)terrain[id]=pool<.6?'water':'shallow';
  }else if(env==='swamp'){
   terrain[id]=swampTile(swamp,seed,x,y);
  }else{
   const marginX=54+22*Math.sin(y*.014+seed)+12*Math.cos(y*.032);
   const marginY=56+21*Math.cos(x*.016-seed)+14*Math.sin(x*.037);
   const outerBank=Math.min(x,1600-x)<marginX||Math.min(y,1600-y)<marginY;
   terrain[id]=!outerBank&&(room<noise+60||route(x,y)<95+noise*.4)?'shadow_soil':'shadow_void';
   if(center<240)terrain[id]='shadow_soil';
   if(!edge&&Math.hypot(x-1240,(y-440)*1.3)<90)terrain[id]='shallow';
  }
 }
 if(env==='shadow')addShadowPools(terrain,chambers,links,seed);
 // Pixel terrain edits are layered on generated topology, never on another save.
 for(const [id,kind]of Object.entries(saved?.tiles||{}))if(Number.isInteger(+id)&&+id>=0&&+id<2500&&REALM_TILES.includes(kind))terrain[+id]=kind;
 const kinds=Object.keys(REALM_ASSETS[env]).filter(k=>!realmAsset(k).authoredOnly&&realmAsset(k).type!=='ceiling'&&!Object.hasOwn(UNDERWORLD_DETAILS,k)&&!['bayou_shrine','bayou_ruin','bayou_snag','bayou_landing','underworld_gate','underworld_ribs','soul_brazier'].includes(k));
 let irisCount=0;
 for(let i=0;i<1400&&scenery.length<settings.propDensity;i++){
  const x=80+realmHash(seed+i,73)*1440,y=80+realmHash(i,seed+91)*1440;
  const tile=terrain[Math.floor(y/32)*50+Math.floor(x/32)],r=realmHash(i+seed,9);
  if(['cave_void','shadow_void','water','bridge'].includes(tile)||Math.hypot(x-800,y-800)<245||route(x,y)<(swamp?30:48)||scenery.some(p=>Math.hypot(p.x-x,p.rootY-y)<(swamp?36:55)))continue;
  let kind=kinds[Math.floor(r*kinds.length)];
  if(env==='shadow'&&kind==='wither_tree'&&[-48,0,48].some(dx=>[-40,-80,-120].some(dy=>['water','shallow'].includes(terrain[Math.floor((y+dy)/32)*50+Math.floor((x+dx)/32)]))))continue;
  if(env==='swamp')kind=tile==='shallow'?(r>.84?'bayou_iris':r>.55?'bayou_lily':'marsh_reeds'):r<.12?'old_cypress':r<.25?'mangrove':r<.41?'marsh_fern':r<.54?'bayou_iris':r<.71?'cypress_knee':r<.86?'moss_log':'peat_boulder';
  if(kind==='bayou_iris'){if(irisCount>=16)kind=tile==='shallow'?'bayou_lily':'marsh_fern';else irisCount++;}
  if(env==='swamp'&&realmAsset(kind).type==='tree'&&scenery.some(p=>realmTree(p)&&Math.hypot(p.x-x,p.rootY-y)<105))continue;
  if(env==='shadow'&&kind==='root_arch'&&scenery.filter(p=>p.kind==='root_arch').length>=3)kind='wither_tree';
  if(env==='caverns'&&realmAsset(kind).type==='crystal'){
   const tx=Math.floor(x/32),ty=Math.floor(y/32),nearWall=[[2,0],[-2,0],[0,2],[0,-2]].some(([dx,dy])=>terrain[(ty+dy)*50+tx+dx]==='cave_void');
   if(!nearWall)kind=r>.5?'stalagmite':'cave_mushroom';
  }
  scenery.push(realmProp(kind,x,y,scenery.length,{...(swamp&&realmTree({kind})?{treeVariantSeed:Math.floor(realmHash(seed,i)*100000)}:{}),size:Math.round(realmAsset(kind).size*(.85+realmHash(i,21)*.3))}));
 }
 // Authored wall growths and landmarks give every room a recognisable destination.
 const landmarks=env==='caverns'?[['cave_crystal',430,330],['amber_crystal',870,220],['cave_crystal',1350,520],['limestone_shelf',1150,1180],['cave_mushroom',720,1370]]:env==='swamp'?[]:[['root_arch',1280,1100],['wither_tree',380,350],['shadow_obsidian',820,240]];
 for(const [kind,x,y]of landmarks)scenery.push(realmProp(kind,x,y,scenery.length));
 if(env==='shadow'&&!Array.isArray(saved?.scenery)){
  // Monumental decorations do not add blockers or alter a single route tile.
  for(const [kind,x,y]of [['underworld_gate',820,415],['underworld_ribs',800,640],['underworld_ribs',800,1080],['underworld_ribs',1250,1170],['soul_brazier',650,700],['soul_brazier',950,700],['soul_brazier',650,940],['soul_brazier',950,940],['soul_brazier',1200,1120]]){
   if(terrain[Math.floor(y/32)*50+Math.floor(x/32)]==='shadow_soil')scenery.push(realmProp(kind,x,y,scenery.length));
  }
 }
 if(env==='swamp')for(let i=0,trees=0;i<1600&&trees<22;i++){
  const x=100+realmHash(seed+i,541)*1400,y=100+realmHash(i,seed+941)*1400;
  if(terrain[Math.floor(y/32)*50+Math.floor(x/32)]!=='marsh_grass'||Math.hypot(x-800,y-800)<260||route(x,y)<42||scenery.some(p=>Math.hypot(p.x-x,p.rootY-y)<(realmTree(p)?110:40)))continue;
  scenery.push(realmProp(trees%3?'old_cypress':'mangrove',x,y,scenery.length,{treeVariantSeed:Math.floor(realmHash(seed,i)*100000)}));trees++;
 }
 if(swamp&&!saved?.scenery){
  // Destinations sit off the traversable routes; decorative ruins have no new blockers.
  for(const [i,island]of chambers.entries()){
   const candidates=[];
   for(let j=0;j<32;j++){
    const a=j*2.399963,x=island.x+Math.cos(a)*island.r*(i===0?.82:.55),y=island.y+Math.sin(a)*island.r*(i===0?.82:.55);
    if(terrain[Math.floor(y/32)*50+Math.floor(x/32)]!=='marsh_grass'||route(x,y)<40||scenery.some(p=>realmTree(p)&&Math.hypot(p.x-x,p.rootY-y)<70))continue;
    candidates.push({x,y});
   }
   if(!candidates.length)continue;const {x,y}=candidates[0];
   scenery.push(realmProp(i===0||i===4?'bayou_shrine':i%3===0?'bayou_ruin':'bayou_snag',x,y,scenery.length));
  }
  // Three modest crossings on existing shallow routes; never a road grid.
  let crossings=0;
  for(const points of swamp.routes){
   if(crossings>=3)break;const mid=points[1],tx=Math.floor(mid.x/32),ty=Math.floor(mid.y/32);
   if(tx<2||tx>47||ty<2||ty>47||terrain[ty*50+tx]!=='shallow')continue;
   const horizontal=Math.abs(points[2].x-points[0].x)>Math.abs(points[2].y-points[0].y);
   for(let k=-1;k<=1;k++){const id=(ty+(horizontal?0:k))*50+tx+(horizontal?k:0);if(saved?.tiles?.[id]===undefined&&['shallow','mud'].includes(terrain[id]))terrain[id]='bridge';}
   scenery.push(realmProp('bayou_landing',tx*32+16,ty*32+16,scenery.length,{size:horizontal?110:52}));
   crossings++;
  }
  // Join adjacent staggered landings when they share an unobstructed short span.
  const ends=scenery.filter(p=>p.kind==='bayou_landing').map(p=>[Math.floor(p.x/32),Math.floor(p.rootY/32)]);
  join: for(let i=0;i<ends.length;i++)for(const [x,y] of ends.slice(i+1)){
   const [a,b]=ends[i];
   if(Math.abs(a-x)+Math.abs(b-y)>7)continue;
   const span=[];
   for(let u=Math.min(a,x);u<=Math.max(a,x);u++)span.push([u,b]);
   for(let v=Math.min(b,y);v<=Math.max(b,y);v++)span.push([x,v]);
   if(span.some(([u,v])=>saved?.tiles?.[v*50+u]!==undefined||scenery.some(p=>p.kind!=='bayou_landing'&&Math.hypot(p.x-u*32-16,p.rootY-v*32-16)<22)))continue;
   const gap=new Set(span.map(([u,v])=>v*50+u).filter(i=>terrain[i]!=='bridge'));
   if(gap.size>4||!gap.size)continue;
   for(const id of gap)terrain[id]='bridge';
   break join;
  }
 }
 if(env==='caverns')for(let i=0;i<settings.hazardCount;i++){const p=chambers[1+i%7];scenery.push(realmProp('ceiling_stalactite',p.x-55,p.y+65,scenery.length,{warning:settings.hazardWarning,damage:settings.hazardDamage,hazardState:'idle'}));}
 if(Array.isArray(saved?.scenery)){
  scenery.length=0;for(const p of saved.scenery.slice(0,180))if(realmAsset(p.kind)&&Number.isFinite(p.x+p.rootY)&&p.x>=32&&p.x<1568&&p.rootY>=32&&p.rootY<1568)scenery.push({...p,realm:true,procedural:true});
 }
 const world={terrain,scenery,house:null,webs:[],realmState:{version:1,env,seed,settings,chambers,links,animals:Array.isArray(saved?.fauna)?structuredClone(saved.fauna.filter(a=>typeof a.kind==='string'&&Number.isFinite(a.x+a.y)&&a.x>=32&&a.x<=1568&&a.y>=32&&a.y<=1568).slice(0,24)):null,event:null}};
 if(env==='shadow'){if(Array.isArray(saved?.scenery)){world.realmState.underworldDressingVersion=UNDERWORLD_DRESSING_VERSION;world.realmState.underworldAuthored=true;}else dressUnderworld(world);}
 return world;
}
export const REALM_TILES=['marsh_grass','mud','shallow','water','bridge','cave_floor','cave_void','shadow_soil','shadow_void'];
