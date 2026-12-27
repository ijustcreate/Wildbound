import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {ITEMS,SLOTS,equip,unequip,give,stat,itemKind,fitsSlot} from '../src/items.mjs';
import {Profiles} from '../src/profiles.mjs';
import {NEFF_BEANIE_IDS,NEFF_BEANIE_STOCK} from '../src/neff-beanie-items.mjs';
import {paintNeffBeanieIcon} from '../src/neff-beanie-art.mjs';
import {directionalHelmet} from '../src/wearable-art.mjs';
import {paintItem} from '../src/item-art.mjs';
import {alleyGate,ALLEY_SHOPS,interactAlley} from '../src/diagon-alley.mjs';
import {mirroredShopPoint} from '../src/diagon-shop-rooms.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {leaveTrainTest,trainInteraction} from '../src/train-test.mjs';
import {merchantAction,merchantRows} from '../src/traveling-merchant.mjs';

function capture(paint){
 const pixels=new Map(),ctx={fillStyle:'',fillRect(x,y,w,h){
  assert.ok([x,y,w,h].every(Number.isInteger)&&w>0&&h>0);
  assert.match(this.fillStyle,/^#[\da-f]{6}$/i);
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set(xx+','+yy,this.fillStyle);
 }};
 paint(ctx);return pixels;
}
const connected=pixels=>{
 const seen=new Set(),pending=[[...pixels.keys()][0]];
 while(pending.length){const key=pending.pop();if(seen.has(key)||!pixels.has(key))continue;
  seen.add(key);const [x,y]=key.split(',').map(Number);
  pending.push([x+1,y].join(','),[x-1,y].join(','),[x,y+1].join(','),[x,y-1].join(','));
 }
 return seen.size===pixels.size;
};

test('Four common beanies occupy the head slot, swap without loss and leave other slots unchanged',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');p.inventory=[];p.equipment.head='hat';
 for(const id of NEFF_BEANIE_IDS){
  assert.equal(itemKind(id),'hat');assert.ok(fitsSlot(id,'head'));assert.equal(ITEMS[id].stack,1);
  for(const slot of SLOTS)assert.equal(fitsSlot(id,slot),slot==='head');
  give(p.inventory,id);assert.ok(equip(p,p.inventory.findIndex(i=>i?.type===id)));
  assert.equal(p.equipment.head,id);assert.equal(stat(p,'armor'),1);
 }
 assert.ok(p.inventory.some(i=>i?.type==='hat'));
 assert.ok(unequip(p,'head'));assert.equal(p.equipment.head,null);
 for(const id of NEFF_BEANIE_IDS)assert.equal(p.inventory.filter(i=>i?.type===id).length,1);
 assert.equal(p.inventory.filter(i=>i?.type==='hat').length,1);
});

test('Native 48 px inventory and compact 24 px pickup art share each material but not enlarged pixels',()=>{
 const icons=[];
 for(const id of NEFF_BEANIE_IDS){
  const native=capture(c=>assert.ok(paintNeffBeanieIcon(c,id,48))), ground=capture(c=>paintItem(c,id));
  assert.ok(native.size>600&&native.size<1800);assert.ok(ground.size>120&&ground.size<500);
  for(const [pixels,size] of [[native,48],[ground,24]]){
   assert.ok(connected(pixels));assert.ok([...pixels.values()].includes(ITEMS[id].artColor));
   for(const key of pixels.keys()){const [x,y]=key.split(',').map(Number);assert.ok(x>0&&x<size-1&&y>0&&y<size-1);}
  }
  const reconstructed=new Map();
  for(const [k,color] of ground){const [x,y]=k.split(',').map(Number);for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)reconstructed.set([x*2+dx,y*2+dy].join(','),color);}
  assert.notDeepEqual(native,reconstructed);
  icons.push(JSON.stringify([...native.values()]));
 }
 assert.equal(new Set(icons).size,4);
});

test('Beanie cuffs remain fitted to every facing, follow the skull anchor and have no brim or detached pixels',()=>{
 for(const id of NEFF_BEANIE_IDS){
  const views=[];
  for(let d=0;d<8;d++){
   const art=capture(c=>assert.ok(directionalHelmet(c,id,{x:0,y:0},d)));
   const moved=capture(c=>directionalHelmet(c,id,{x:31,y:-20},d));
   assert.ok(art.size>=85&&art.size<170);assert.ok(connected(art));
   assert.equal(art.size,moved.size);
   assert.ok([...art.values()].includes(ITEMS[id].artColor));
   for(const [k,color] of art){const [x,y]=k.split(',').map(Number);
    assert.ok(x>=-7&&x<=7&&y>=-11&&y<=-2);
    assert.equal(moved.get([x+31,y-20].join(',')),color);
   }
   assert.ok([...art].some(([,color])=>color==='#d3c5ab')===([0,1,2,6,7].includes(d)));
   views.push(JSON.stringify([...art]));
  }
  assert.ok(new Set(views).size>=6);
  const original=capture(c=>directionalHelmet(c,id,{x:0,y:0},0));
  const dyed=capture(c=>directionalHelmet(c,id,{x:0,y:0},0,{dye:'#856aab'}));
  assert.deepEqual([...original.keys()],[...dyed.keys()]);
  assert.ok([...dyed.values()].includes('#856aab'));
 }
});

test('Actual Diagon Alley apparel merchant offers all four beanies once in old saved shops, charges gold, transfers purchases',()=>{
 const g=new Game(()=>.5),original=g.addPlayer('keyboard');g.start();g.phase='play';g.openingBoard=false;
 g.house=null;g.enemies=[];g.scenery=[];g.terrain.fill('grass');
 Object.assign(original,{x:430,y:430,faceX:1,faceY:0,coins:1250});original.equipment.hand1='starter_wand';
 assert.ok(enterWildLands(g).ok);g.trainTest.preparing=false;
 const p=g.players[0],gate=alleyGate(g);
 Object.assign(p,{x:gate.x,y:gate.y+60});
 assert.ok(trainInteraction(g,p));g.trainTest.time+=1;assert.ok(trainInteraction(g,p));
 const shop=ALLEY_SHOPS.find(value=>value.id==='malkins'),id=shop.id;
 const old=shop.stock.filter(([type])=>!NEFF_BEANIE_IDS.includes(type));
 (g.trainTest.alleyMerchants??={})[id]={alleyShop:true,trainTailor:true,revision:0,
  stock:old.map(([type,price])=>({item:{type,qty:1},price}))};
 Object.assign(p,mirroredShopPoint(shop,{x:85,y:15}));assert.ok(interactAlley(g,p));
 assert.equal(p.ui.alleyShop,id);
 const rows=merchantRows(g,p);assert.deepEqual(rows.map(row=>[row.item.type,row.price]),shop.stock);
 p.ui=null;assert.ok(interactAlley(g,p));assert.deepEqual(merchantRows(g,p),rows);
 for(const [type,price] of NEFF_BEANIE_STOCK){
  const coins=p.coins,row=rows.find(row=>row.item.type===type);assert.ok(row);
  assert.ok(merchantAction(g,p,'select:'+row.index));assert.ok(merchantAction(g,p,'use'));
  assert.equal(p.coins,coins-price);assert.ok(p.inventory.some(item=>item?.type===type));
 }
 p.ui=null;leaveTrainTest(g);
 for(const type of NEFF_BEANIE_IDS)assert.ok(original.inventory.some(item=>item?.type===type));
});

test('Inventory equipment drop and actual world collect preserve the selected beanie',()=>{
 const g=new Game(()=>.33),p=g.addPlayer('keyboard');
 g.start();g.phase='play';g.openingBoard=false;g.house=null;g.enemies=[];g.scenery=[];g.loot=[];g.terrain.fill('grass');
 p.inventory=[];const id=NEFF_BEANIE_IDS[0];give(p.inventory,id);assert.ok(equip(p,0));
 g.openInventory(p);g.inventoryAction(p,'panel:gear');p.ui.index=SLOTS.indexOf('head');
 g.inventoryAction(p,'drop');assert.equal(p.equipment.head,null);
 const ground=g.loot.find(item=>item.type===id);assert.ok(ground);assert.ok(ground.manualPickup);
 p.ui=null;assert.ok(g.collect(p,ground));assert.equal(p.inventory.filter(i=>i?.type===id).length,1);
 assert.ok(equip(p,p.inventory.findIndex(i=>i?.type===id)));assert.equal(p.equipment.head,id);
});

test('Profile persistence keeps purchased variants and equipped IDs through the normal capture/load/assign flow',async()=>{
 const old=globalThis.window;let disk;
 globalThis.window={desktop:{saveProfiles:async data=>{disk=structuredClone(data);},loadProfiles:async()=>structuredClone(disk)}};
 try{
  const profiles=new Profiles(),g=new Game(()=>.5),p=g.addPlayer('keyboard');
  const h=profiles.create('Beanie check');profiles.assign(p,h);p.inventory=[];
  for(const type of NEFF_BEANIE_IDS)assert.ok(give(p.inventory,type));
  assert.ok(equip(p,0));await profiles.capture(g);await profiles.save();
  const restored=new Profiles();await restored.load();assert.equal(restored.error,null);
  const q=new Game(()=>.5).addPlayer('keyboard');restored.assign(q,restored.data.heroes[0]);
  assert.equal(q.equipment.head,NEFF_BEANIE_IDS[0]);
  assert.deepEqual(q.inventory.filter(Boolean).map(i=>i.type),NEFF_BEANIE_IDS.slice(1));
  assert.ok(unequip(q,'head'));
  assert.equal(q.inventory.filter(Boolean).length,4);
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}
});
