import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {defaultHouse,houseLibrary,saveHouseVersion,preserveHouseDraft,flushHouseStorage,loadHouseStorage,activeHouse,houseDraft,HOUSE_KEY,HOUSE_STATE_KEY} from '../src/house-design.mjs';
import {applyActiveHouse,applyChangedHouse} from '../src/apply-house.mjs';
import {readFileSync} from 'node:fs';
import publishedGardenVilla from '../src/published-garden-villa.mjs';

test('Removed original house layouts cannot be selected or restored as the editor draft',()=>{
 const prior=globalThis.localStorage,data=new Map();globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 try{
  const original={...defaultHouse(),name:'The Living House (original layout)'},draft={...defaultHouse(),name:'Unfinished original-house draft'},custom={...defaultHouse(),name:'My custom house'};
  data.set(HOUSE_KEY,JSON.stringify({active:'old-draft',designs:[{id:'default',house:defaultHouse()},{id:'original-house-floorplan',house:original},{id:'old-draft',house:draft},{id:'custom',house:custom}]}));
  data.set(HOUSE_STATE_KEY,JSON.stringify({draft:{id:'old-draft',house:draft}}));
  const library=houseLibrary();assert.deepEqual(library.designs.map(d=>d.id),['default','custom']);assert.equal(library.active,'default');assert.equal(library.retiredDesigns.length,2);assert.equal(houseDraft(),null);
  assert.equal(houseLibrary().retiredDesigns.length,2);assert.equal(library.designs.find(d=>d.id==='custom').house.name,'My custom house');
 }finally{globalThis.localStorage=prior;}
});

test('House library and unfinished draft recover from desktop storage after browser storage changes',async()=>{
 const oldStorage=globalThis.localStorage,oldDesktop=globalThis.desktop,data=new Map();let disk;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.desktop={saveHouseDesigns:async s=>{disk=structuredClone(s);},loadHouseDesigns:async()=>disk};
 try{const house=defaultHouse();house.name='My saved house';const id=saveHouseVersion(house);house.furniture[0].x+=16;preserveHouseDraft(house,id);await flushHouseStorage();data.clear();await loadHouseStorage();assert.equal(activeHouse().name,'My saved house');assert.equal(houseDraft().house.furniture[0].x,house.furniture[0].x);assert.ok(data.has(HOUSE_KEY)&&data.has(HOUSE_STATE_KEY));}
 finally{globalThis.localStorage=oldStorage;globalThis.desktop=oldDesktop;}
});

test('Unedited original default upgrades without erasing its saved draft',async()=>{
 const oldStorage=globalThis.localStorage,oldDesktop=globalThis.desktop,data=new Map();
 const old=JSON.parse(readFileSync(new URL('./fixtures/legacy-default-house.json',import.meta.url)));
 const draft=structuredClone(old);draft.walls[23].h-=48;
 let disk={version:1,updatedAt:1,library:{active:'default',designs:[{id:'default',house:old}]},draft:{id:'default',house:draft}};
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.desktop={saveHouseDesigns:async s=>{disk=structuredClone(s);},loadHouseDesigns:async()=>disk};
 try{await loadHouseStorage();assert.equal(activeHouse().floorplanVersion,3);assert.equal(activeHouse().rooms.length,6);
  assert.equal(houseDraft().house.walls[23].h,draft.walls[23].h);
  assert.equal(disk.library.retiredDesigns.find(d=>d.id==='original-house-floorplan').house.walls[23].h,old.walls[23].h);
  assert.equal(disk.library.designs.find(d=>d.id==='default').house.floorplanVersion,3);
  const count=disk.library.designs.length;await loadHouseStorage();assert.equal(disk.library.designs.length,count);
 }finally{globalThis.localStorage=oldStorage;globalThis.desktop=oldDesktop;}
});

test('The browser upgrades the stock Villa and preserves a custom selection and draft',async()=>{
 const oldStorage=globalThis.localStorage,oldDocument=globalThis.document;
 const stock=defaultHouse();
 const custom={...structuredClone(stock),name:'Browser home'};
 const draft={id:'custom',house:{...structuredClone(custom),name:'Unfinished browser home'}};
 const library={active:'custom',designs:[{id:'default',house:stock},{id:'custom',house:custom}]};
 const values=new Map([[HOUSE_KEY,JSON.stringify(library)],[HOUSE_STATE_KEY,JSON.stringify({draft})]]);
 globalThis.document={};
 globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 try{
  await loadHouseStorage();
  assert.deepEqual(houseLibrary().designs[0].house.walls,publishedGardenVilla.walls);
  assert.deepEqual(JSON.parse(values.get(HOUSE_STATE_KEY)).library,houseLibrary());
  assert.equal(activeHouse().name,custom.name);
  assert.deepEqual(houseDraft(),draft);

  const edited={...structuredClone(stock),floorplanVersion:2};
  edited.furniture[0].x+=8;
  const editedLibrary={active:'default',designs:[{id:'default',house:edited}]};
  values.set(HOUSE_KEY,JSON.stringify(editedLibrary));
  await loadHouseStorage();
  assert.equal(activeHouse().furniture[0].x,edited.furniture[0].x);
  assert.equal(activeHouse().floorplanVersion,2);
  assert.deepEqual(houseDraft(),draft);
 }finally{
  if(oldDocument===undefined)delete globalThis.document;
  else globalThis.document=oldDocument;
  globalThis.localStorage=oldStorage;
 }
});

test('Live house application relocates blocked actors while preserving progress and inventory',()=>{
 const oldStorage=globalThis.localStorage,data=new Map();globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 try{const g=new Game();g.environment='house';const p=g.addPlayer('keyboard');g.start();g.house.doors[0].open=true;assert.equal(applyChangedHouse(g),false);assert.equal(g.house.doors[0].open,true);p.x=600;p.y=600;p.progress=13;const inventory=JSON.stringify(p.inventory),house=defaultHouse();house.furniture.push({kind:'sofa',x:576,y:576,w:64,h:64});saveHouseVersion(house);assert.equal(applyChangedHouse(g),true);assert.equal(g.blocked(p.x,p.y,8,false,false,false,0),false);assert.equal(p.progress,13);assert.equal(JSON.stringify(p.inventory),inventory);g.generatedEnvironment='temple';assert.equal(applyActiveHouse(g),false);}
 finally{globalThis.localStorage=oldStorage;}
});
