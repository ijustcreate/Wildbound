import {CLOCK_FACE_SIZE} from './wall-clock.mjs';
import {ensureHouseChristmas} from './holiday-decor.mjs';
import publishedGardenVilla from './published-garden-villa.mjs';
export const HOUSE_KEY='wildbound-house-designs-v1';
export const HOUSE_STATE_KEY='wildbound-house-state-v1';
const browserUsesPublishedVilla=()=>typeof document!=='undefined'&&!globalThis.desktop;
let pendingSave=Promise.resolve(),saveTimer;
export async function loadHouseStorage(){
 if(globalThis.desktop?.loadHouseDesigns){
  const disk=await globalThis.desktop.loadHouseDesigns();
  let local;try{local=JSON.parse(globalThis.localStorage.getItem(HOUSE_STATE_KEY)||'null');}catch{}
  if(disk?.version===1&&(!local||disk.updatedAt>local.updatedAt)){
   globalThis.localStorage.setItem(HOUSE_STATE_KEY,JSON.stringify(disk));
   if(disk.library)globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(disk.library));
  }
 }else if(!browserUsesPublishedVilla()){
  return;
 }
 // A saved copy of the original built-in floorplan predates the gallery
 // layout. Persist the safe upgrade before another launch reloads the disk.
 houseLibrary();
 if(defaultHouseUpgradePending){try{await flushHouseStorage();defaultHouseUpgradePending=false;}catch(e){console.warn('House layout upgrade could not reach disk',e);}}
}
export function houseDraft(){try{const draft=JSON.parse(globalThis.localStorage?.getItem(HOUSE_STATE_KEY)||'null')?.draft||null;if(retiredHouseName(draft?.house?.name)||houseLibrary().retiredDesigns?.some(d=>d.id===draft?.id))return null;return draft;}catch{return null;}}
export function preserveHouseDraft(h,id){
 const state={version:1,updatedAt:Date.now(),library:houseLibrary(),draft:{id,house:structuredClone(h)}};
 globalThis.localStorage?.setItem(HOUSE_STATE_KEY,JSON.stringify(state));
 clearTimeout(saveTimer);saveTimer=setTimeout(()=>{flushHouseStorage().catch(()=>{});},200);
}
export function flushHouseStorage(){
 clearTimeout(saveTimer);
 let state;try{state=JSON.parse(globalThis.localStorage?.getItem(HOUSE_STATE_KEY)||'null');}catch{}
 state||={version:1,updatedAt:Date.now(),draft:null};state.library=houseLibrary();state.updatedAt=Date.now();
 globalThis.localStorage?.setItem(HOUSE_STATE_KEY,JSON.stringify(state));
 if(globalThis.desktop?.saveHouseDesigns)pendingSave=pendingSave.catch(()=>{}).then(()=>globalThis.desktop.saveHouseDesigns(state));
 return pendingSave;
}
export const contains=(r,x,y)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
export function faceHouseTableChairs(house){
 const tables=house.furniture.filter(f=>f.kind==='table');
 const barriers=[...(house.walls||[]),...(house.doors||[])];
 for(const chair of house.furniture){
  if(chair.kind!=='chair'||Number.isInteger(chair.artTurn)||chair.chairFacing||chair.facing||chair.faceX||chair.faceY)continue;
  const x=chair.x+chair.w/2,y=chair.y+chair.h/2;
  let nearest=72;
  for(const table of tables){
   const padding=8+Math.min(chair.w,chair.h)/2;
   const across=x>=table.x-padding&&x<=table.x+table.w+padding;
   const along=y>=table.y-padding&&y<=table.y+table.h+padding;
   const sides=[['south',x,table.y,across],['north',x,table.y+table.h,across],
    ['east',table.x,y,along],['west',table.x+table.w,y,along]];
   for(const [facing,edgeX,edgeY,aligned] of sides){
    const distance=facing==='south'?edgeY-y:facing==='north'?y-edgeY:facing==='east'?edgeX-x:x-edgeX;
    if(!aligned||distance<0||distance>=nearest)continue;
    if(barriers.some(b=>b.x<=Math.max(x,edgeX)&&b.x+b.w>=Math.min(x,edgeX)&&
      b.y<=Math.max(y,edgeY)&&b.y+b.h>=Math.min(y,edgeY)))continue;
    nearest=distance;chair.chairFacing=facing;
   }
  }
 }
 return house;
}
let defaultHouseUpgradePending=false;
const legacyDefaultFingerprint=h=>{const json=JSON.stringify(h);let hash=2166136261;for(let i=0;i<json.length;i++){hash^=json.charCodeAt(i);hash=Math.imul(hash,16777619);}return json.length===4068&&(hash>>>0)===0xf0817f23;};
export const LOW_FURNITURE={bed:16,table:16,desk:16,sofa:10,chair:8,bench:8,counter:16};
export function furnitureHeight(f){
 if(f.jumpable===false||!LOW_FURNITURE[f.kind])return 0;
 const configured=Number(f.surfaceHeight)||LOW_FURNITURE[f.kind];
 // Old authored seats store 8, but the actual native cushion and picnic tabletop rise to pixel 11.
 const seat=!f.lobbySurface&&(f.kind==='chair'||f.kind==='bench'&&f.picnicTable)&&configured===8;
 return Math.max(6,Math.min(f.lobbySurface?100:18,seat?11:configured));
}
export function upgradeHouseFeatures(h){
 // These two shipped garden layouts put the post on the south rail bed.
 for(const post of h.furniture||[])if(post.kind==='mailbox'&&post.y===1536&&[880,896].includes(post.x)){
  post.y=1440;
 }
 if(h.name==='The Garden Villa'){
  const shelf=h.furniture?.find(f=>f.kind==='bookcase'&&[1040,1072].includes(f.x)&&f.y===736&&f.w===32&&f.h===128);
  if(shelf){shelf.kind='piano';shelf.artTurn=1;}
  const piano=h.furniture?.find(f=>f.kind==='piano'&&f.x===1040&&f.y===736&&f.w===32&&f.h===128);
  if(piano)piano.x=1072;
  for(const piece of h.furniture||[]){
   if(piece.kind==='piano'&&piece.x===1072&&piece.y===736&&piece.w===32&&piece.h===128)
    Object.assign(piece,{w:25,h:86});
   if(piece.kind==='sofa'&&[496,512].includes(piece.x)&&piece.y===736&&piece.w===48&&piece.h===128)
    Object.assign(piece,{w:35,h:94});
   if(piece.kind==='bed'&&piece.y===512&&piece.x===912&&piece.surfaceHeight===12)piece.surfaceHeight=16;
   if(piece.kind==='bed'&&piece.y===496&&piece.x===928&&piece.surfaceHeight===12)piece.surfaceHeight=16;
  }
  const chest=h.furniture?.find(f=>f.chestId==='house-engine-part'&&f.x===352&&f.y===1184);
  if(chest)chest.x=248;
  const tree=h.trees?.find(t=>t.x===400&&t.y===1248);
  if(tree)tree.x=232;
 }
 ensureHouseChristmas(h);
 if(!h.clockVersion){
  h.clockVersion=1;
  const wall=h.walls.find(w=>w.w>w.h&&w.w>=60&&(!w.kind||w.kind==='wall'));
  if(wall&&!(h.furniture||[]).some(f=>f.kind==='wall_clock'))(h.furniture??=[]).push({
   kind:'wall_clock',x:wall.x+36,y:wall.y+4,w:CLOCK_FACE_SIZE,h:CLOCK_FACE_SIZE,wallMounted:true,
  });
 }
 if((h.lightingVersion||0)<2){
  h.lightingVersion=2;
  if(!(h.furniture||[]).some(f=>['lamp','ceiling_light'].includes(f.kind)))for(const floor of h.floors||[]){
   for(const [dx,dy]of [[24,24],[floor.w-48,floor.h-48]]){const x=floor.x+dx,y=floor.y+dy;if(x<900&&x+24>700&&y<878&&y+24>700)continue;if((h.furniture||[]).some(f=>x<f.x+f.w&&x+24>f.x&&y<f.y+f.h&&y+24>f.y))continue;h.furniture.push({kind:'lamp',x,y,w:24,h:24,lightMode:'auto',lightRadius:180});}
  }
  // Keep every named room independently lit, including older saved houses
  // that only received the original four corner lamps.
  for(const room of h.rooms||[]){
   const hasLamp=(h.furniture||[]).some(f=>['lamp','ceiling_light'].includes(f.kind)&&Math.hypot((f.x+12)-room.x,(f.y+12)-room.y)<70);
   if(!hasLamp){const lampX=room.x===800?room.x-92:room.x-12;h.furniture.push({kind:'lamp',x:lampX,y:room.y-12,w:24,h:24,lightMode:'auto',lightRadius:180});}
  }
 }
 for(const p of h.pools||[])p.waterType='pool';
 for(const f of h.furniture||[])if(LOW_FURNITURE[f.kind]&&f.jumpable===undefined){f.jumpable=true;f.surfaceHeight=LOW_FURNITURE[f.kind];}
 if(h.featuresVersion>=1)return h;
 h.featuresVersion=1;
 if(h.walls.some(w=>w.kind==='window'))return h;
 const walls=[];
 for(const w of h.walls){
  const horizontal=w.w>w.h,length=horizontal?w.w:w.h,x=w.x+w.w/2,y=w.y+w.h/2;
  const inside=(x,y)=>h.floors.some(f=>contains(f,x,y));
  const exterior=horizontal?inside(x,w.y-2)!==inside(x,w.y+w.h+2):inside(w.x-2,y)!==inside(w.x+w.w+2,y);
  if(w.kind==='fence'||length<144||!exterior){walls.push(w);continue;}
  const half=(length-48)/2;
  walls.push({...w,[horizontal?'w':'h']:half},{...w,kind:'window',x:horizontal?w.x+half:w.x,y:horizontal?w.y:w.y+half,[horizontal?'w':'h']:48},{...w,x:horizontal?w.x+half+48:w.x,y:horizontal?w.y:w.y+half+48,[horizontal?'w':'h']:half});
 }
 h.walls=walls;return h;
}
function stockGardenVilla(){
 const walls=[],doors=[];
 const wall=(x,y,w,h,kind='wall')=>walls.push({x,y,w,h,kind});
 const horizontal=(x,y,w,openings,kind='wall')=>{let left=x;for(const center of openings){const size=kind==='fence'?128:96;wall(left,y,center-size/2-left,16,kind);doors.push({x:center-size/2,y,w:size,h:16,open:false,kind:kind==='fence'?'gate':'door'});left=center+size/2;}wall(left,y,x+w-left,16,kind);};
 // A continuous central gallery links front entry, board room and rear patio.
 // Side-room partitions never cut across that axis or the party's board area.
 horizontal(480,480,640,[640,800]);horizontal(480,1104,640,[800]);wall(480,496,16,608);
 wall(1104,496,16,56);doors.push({x:1104,y:552,w:16,h:96,open:false,kind:'door'});wall(1104,648,16,456);
 for(const y of [672,944]){horizontal(496,y,240,[624]);horizontal(864,y,240,[976]);}
 for(const y of [496,960]){wall(736,y,16,y===496?176:144);wall(848,y,16,y===496?176:144);}
 horizontal(320,144,960,[800],'fence');wall(320,160,16,320,'fence');wall(1264,160,16,320,'fence');wall(320,464,160,16,'fence');wall(1120,464,160,16,'fence');
 // Garage wing and driveway, echoing the reference plan's lower-left service
 // edge while keeping the board gallery and party approach unobstructed.
 wall(320,1120,160,16);wall(320,1344,64,16);wall(512,1344,48,16);wall(320,1120,16,224);wall(544,1120,16,224);
 doors.push({x:480,y:1120,w:64,h:16,open:false,kind:'door'},{x:384,y:1344,w:128,h:16,open:false,kind:'garage'});
 const furniture=[];const add=(kind,x,y,w,h)=>furniture.push({kind,x,y,w,h});
 add('counter',512,512,96,32);add('counter',656,512,64,32);add('sink',528,512,40,32);add('stove',656,512,48,32);add('table',544,576,80,48);add('chair',560,640,24,24);add('chair',600,560,24,24);
 add('bed',912,512,80,112);add('dresser',1032,512,48,32);add('plant',880,512,32,32);
 add('sofa',512,736,48,128);add('bookcase',1040,736,32,128);add('rug',920,832,128,80);add('table',944,848,64,48);add('plant',1056,880,32,32);
 add('desk',512,992,112,40);add('chair',544,1040,32,32);add('bookcase',688,992,24,96);add('rug',760,992,72,80);add('bookcase',1040,976,32,112);add('desk',896,992,80,40);add('chair',912,1048,24,24);
 add('mailbox',1136,1360,24,32);add('bench',528,288,112,32);add('plant',512,352,32,32);furniture.push({kind:'chest',x:1032,y:560,w:48,h:32,chestId:'house-car-key',opened:false,loot:[{type:'car_key',qty:1}]});furniture.push({kind:'chest',x:352,y:1184,w:48,h:32,chestId:'house-engine-part',opened:false,loot:[{type:'car_engine_part',qty:1}]});
 furniture.push({kind:'garage_button',x:496,y:1140,w:16,h:16});
 const house=upgradeHouseFeatures({version:1,floorplanVersion:3,name:'The Garden Villa',walls,doors,floors:[{x:480,y:480,w:640,h:640},{x:320,y:1120,w:240,h:240,material:'cement'}],pools:[{x:896,y:240,w:256,h:160}],paths:[{x:736,y:1120,w:128,h:352},{x:736,y:400,w:128,h:80},{x:576,y:432,w:576,h:48},{x:1120,y:552,w:128,h:96},{x:320,y:1184,w:160,h:64}],furniture,trees:[{x:400,y:256,size:92},{x:416,y:400,size:82},{x:1200,y:240,size:96},{x:1216,y:416,size:80},{x:400,y:1248,size:96},{x:512,y:1392,size:80},{x:1248,y:1232,size:92},{x:1216,y:1456,size:80}],vehicles:[{id:'villa-car',unitCategory:'vehicle',unitType:'car',kind:'car',x:400,y:1168,w:80,h:128,heading:0,occupiable:true,maxSpeed:280,acceleration:150,brakePower:270,reverseSpeed:105,steering:2.35,seats:{}}],rooms:[{name:'Kitchen & dining',x:624,y:648},{name:'Bedroom one',x:976,y:648},{name:'Bedroom two',x:976,y:800},{name:'Board & living room',x:800,y:904},{name:'Study',x:624,y:1080},{name:'Garage',x:400,y:1168}]});
 return faceHouseTableChairs(house);
}
export function defaultHouse(){
 return browserUsesPublishedVilla()?upgradeHouseFeatures(structuredClone(publishedGardenVilla)):stockGardenVilla();
}

function houseSignature(house){
 const canonical=faceHouseTableChairs(structuredClone(house));
 return JSON.stringify(canonical,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)
  ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value);
}

let stockVillaSignature,publishedVillaSignature;
export function isStockGardenVilla(house){
 stockVillaSignature??=houseSignature(stockGardenVilla());
 return houseSignature(house)===stockVillaSignature;
}
export function isPublishedGardenVilla(house){
 if(!browserUsesPublishedVilla())return false;
 publishedVillaSignature??=houseSignature(defaultHouse());
 return houseSignature(house)===publishedVillaSignature;
}

function villaFloorplan(house){
 const structure=['floors','walls','doors','pools'];
 return JSON.stringify(structure.map(key=>(house[key]||[]).map(
  ({x,y,w,h,kind,material})=>JSON.stringify([x,y,w,h,kind??null,material??null]),
 ).sort()));
}
let villaFloorplans;
export function hasGardenVillaFloorplan(house){
 if(house?.name!=='The Garden Villa')return false;
 villaFloorplans??=new Set([villaFloorplan(stockGardenVilla()),villaFloorplan(publishedGardenVilla)]);
 return villaFloorplans.has(villaFloorplan(house));
}

export function validateHouse(h){
 if(h?.version!==1||typeof h.name!=='string'||!h.name.trim()||h.name.length>60)return false;
 const rect=r=>r&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.x>=16&&r.y>=16&&r.w>=8&&r.h>=8&&r.x+r.w<=1584&&r.y+r.h<=1584;
 for(const key of ['walls','doors','floors','pools','paths','furniture'])if(!Array.isArray(h[key])||h[key].length>300||!h[key].every(rect))return false;
 if(h.vehicles!==undefined&&(!Array.isArray(h.vehicles)||h.vehicles.length>16||!h.vehicles.every(v=>rect(v)&&typeof v.id==='string'&&v.id.length<60)))return false;
 if(!Array.isArray(h.trees)||h.trees.length>100||!h.trees.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.y)&&t.x>=32&&t.x<=1568&&t.y>=32&&t.y<=1568&&Number.isFinite(t.size)&&t.size>=32&&t.size<=160))return false;
 if(!Array.isArray(h.rooms)||h.rooms.length>40||!h.rooms.every(r=>Number.isFinite(r.x)&&Number.isFinite(r.y)&&typeof r.name==='string'&&r.name.length<60))return false;
 return h.floors.some(r=>contains(r,800,800))&&!h.walls.concat(h.doors,h.pools,h.furniture.filter(f=>!['rug','plant'].includes(f.kind))).some(r=>r.x<900&&r.x+r.w>700&&r.y<878&&r.y+r.h>700);
}
const retiredHouseName=name=>['The Living House (original layout)','Unfinished original-house draft'].includes(name?.trim());
export function houseLibrary(){
 try{const data=JSON.parse(globalThis.localStorage?.getItem(HOUSE_KEY)||'null');if(data?.designs?.length&&data.designs.every(d=>typeof d.id==='string'&&validateHouse(d.house))){
  const original=data.designs.find(d=>d.id==='default');
  if(original&&legacyDefaultFingerprint(original.house)){
   const archived=structuredClone(original);archived.id='original-house-floorplan';archived.house.name='The Living House (original layout)';
   for(let suffix=2;data.designs.some(d=>d.id===archived.id);suffix++)archived.id='original-house-floorplan-'+suffix;
   data.designs.push(archived);
   original.house=defaultHouse();defaultHouseUpgradePending=true;
   globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(data));
  }
  for(const d of data.designs)upgradeHouseFeatures(d.house);
  const currentDefault=data.designs.find(d=>d.id==='default');
  if(currentDefault&&browserUsesPublishedVilla()){
   if(isStockGardenVilla(currentDefault.house)){
    currentDefault.house=defaultHouse();defaultHouseUpgradePending=true;
    globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(data));
   }
  }else if(currentDefault&&Number(currentDefault.house.floorplanVersion||0)<3){
   const archived=structuredClone(currentDefault);archived.id='original-house-garden-layout';archived.house.name='The Living House (previous layout)';
   if(!data.designs.some(d=>d.id===archived.id))data.designs.push(archived);
   currentDefault.house=defaultHouse();defaultHouseUpgradePending=true;
   globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(data));
  }
  const removed=data.designs.filter(d=>retiredHouseName(d.house.name)||/^original-house-floorplan(?:-\d+)?$/.test(d.id));
  if(removed.length){
   data.retiredDesigns||=[];
   for(const design of removed)if(!data.retiredDesigns.some(d=>d.id===design.id))data.retiredDesigns.push(design);
   data.designs=data.designs.filter(d=>!removed.includes(d));
   if(!data.designs.length)data.designs.push({id:'default',house:defaultHouse()});
   if(!data.designs.some(d=>d.id===data.active))data.active=data.designs.find(d=>d.id==='default')?.id||data.designs[0].id;
   globalThis.localStorage?.setItem(HOUSE_KEY,JSON.stringify(data));defaultHouseUpgradePending=true;
  }
  return data;
 }}catch{}
 return {active:'default',designs:[{id:'default',house:defaultHouse()}]};
}
export function activeHouse(){const lib=houseLibrary();return faceHouseTableChairs(ensureHouseChristmas(structuredClone((lib.designs.find(d=>d.id===lib.active)||lib.designs[0]).house)));}
export function saveHouseVersion(h,id=null,activate=true){
 if(!validateHouse(h))throw Error('Keep the board and starting area clear (700–900, 700–878), include a floor under the board, and keep objects within the map.');
 const lib=houseLibrary();id ||= crypto.randomUUID();const entry=lib.designs.find(d=>d.id===id);if(entry)entry.house=structuredClone(h);else lib.designs.push({id,house:structuredClone(h)});if(activate)lib.active=id;
 globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(lib));return id;
}
export function activateHouse(id){const lib=houseLibrary();if(!lib.designs.some(d=>d.id===id))throw Error('Unknown house');lib.active=id;globalThis.localStorage.setItem(HOUSE_KEY,JSON.stringify(lib));}
export function carveDoor(h,door){
 const horizontal=door.w>door.h,parts=[];
 for(const w of h.walls){
  if(horizontal&&w.w>w.h&&Math.abs(w.y-door.y)<20&&door.x<w.x+w.w&&door.x+door.w>w.x){door.y=w.y;door.h=w.h;if(door.x>w.x)parts.push({...w,w:door.x-w.x});if(door.x+door.w<w.x+w.w)parts.push({...w,x:door.x+door.w,w:w.x+w.w-door.x-door.w});}
  else if(!horizontal&&w.h>w.w&&Math.abs(w.x-door.x)<20&&door.y<w.y+w.h&&door.y+door.h>w.y){door.x=w.x;door.w=w.w;if(door.y>w.y)parts.push({...w,h:door.y-w.y});if(door.y+door.h<w.y+w.h)parts.push({...w,y:door.y+door.h,h:w.y+w.h-door.y-door.h});}
  else parts.push(w);
 }h.walls=parts;h.doors.push(door);
}

