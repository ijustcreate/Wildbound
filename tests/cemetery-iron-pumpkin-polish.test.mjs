import test from 'node:test';import assert from 'node:assert/strict';
import {graveyardWorld,graveyardBlocked} from '../src/graveyard-world.mjs';
import {cemeteryIronRects,cemeteryIronBlocked,isCemeteryIron,harvestCemeteryIron,CEMETERY_IRON_HP} from '../src/cemetery-fence-geometry.mjs';
import {pickPumpkin,nearestPickablePumpkin} from '../src/pumpkins.mjs';
import {drawPumpkinCrop} from '../src/pumpkin-art.mjs';
import {cemeteryCandleSources} from '../src/cemetery-candle-sources.mjs';
import {wildCemeteryProps} from '../src/wild-cemetery-site.mjs';
test('each actual perimeter segment has position-correct collider and open gates use only posts',()=>{
 const g={...graveyardWorld(17),generatedEnvironment:'graveyard',phase:'play'};for(const p of g.scenery.filter(isCemeteryIron)){
  const boxes=cemeteryIronRects(p);assert(boxes.length);for(const b of boxes)assert(cemeteryIronBlocked(p,b.x+b.w/2,b.y+b.h/2,0));
  if(p.kind==='cemetery_gate')assert(!cemeteryIronBlocked(p,p.x,p.y,8));
  else assert(graveyardBlocked(g,p.x,p.y,8));
 }
 const translated={kind:'cemetery_gate',small:true,orientation:'vertical',x:6100,y:3200,blockers:[{x:10,y:10,w:8,h:8}]};
 assert(cemeteryIronBlocked(translated,6100,3164,0));assert(!cemeteryIronBlocked(translated,6100,3200,8));
});
test('repeated sword damage clears solid iron only at zero, persists Wilds ledger, no double damage',()=>{
 const gate={id:'gate1',kind:'cemetery_gate',small:true,orientation:'horizontal',x:300,y:300,graveyard:true};
 const hero={id:1,x:336,y:322,hp:100,faceX:0,faceY:-1,equipment:{hand1:'sword'}},t={design:{wildLands:true},nativeCollision:new Map([['1:1',[gate]]])},g={trainTest:t,phase:'play',persist(){}};
 assert(cemeteryIronBlocked(gate,336,300,8));
 for(let k=0;k<3;k++){assert(harvestCemeteryIron(g,hero,18,54));assert(cemeteryIronBlocked(gate,336,300,8));}
 assert(harvestCemeteryIron(g,hero,18,54));assert(gate.depleted);assert(!cemeteryIronBlocked(gate,336,300,8));assert.equal(t.nativeCemeteryIronDamage[gate.id],CEMETERY_IRON_HP);assert(!harvestCemeteryIron(g,hero,18,54));
});
test('native Wilds nearest crop and picked ledger, existing awakening chance and 24 clustered classic crops',()=>{
 const world=graveyardWorld(1);assert.equal(world.scenery.filter(p=>p.kind==='pumpkin_crop').length,24);assert.equal(wildCemeteryProps().filter(p=>p.kind==='pumpkin_crop').length,7);
 const a={id:'pumpkin-a',kind:'pumpkin_crop',x:302,y:302,rootY:302},b={id:'pumpkin-b',kind:'pumpkin_crop',x:333,y:302,rootY:302};
 const p={id:1,hp:100,x:305,y:302,inventory:Array(32).fill(null)},t={design:{wildLands:true},visibleForest:[a,b],pickedPumpkins:{}},g={trainTest:t,phase:'play',scenery:[],random:()=>.5,nextId:10,enemies:[],persist(){}};
 assert.equal(nearestPickablePumpkin(g,p),a);assert(pickPumpkin(g,p));assert(a.picked&&t.pickedPumpkins[a.id]);assert.equal(nearestPickablePumpkin(g,p),b);g.random=()=>0;p.x=333;assert(pickPumpkin(g,p));assert(b.picked&&b.awakened&&t.pickedPumpkins[b.id]);assert.equal(g.enemies[0].kind,'squashling');
 p.x=400;assert.equal(nearestPickablePumpkin(g,p),null);
 const pixels=[],ctx={fillRect(x,y,w,h){pixels.push({x,y,w,h,col:this.fillStyle})}};drawPumpkinCrop(ctx,{x:0,y:0,variant:2});assert(!pixels.some(q=>q.w>=30&&q.h>=3));assert(pixels.some(q=>q.col==='#597c47'));
});
test('each visible candle has subtle distinct correct flame coordinates; extinguished/depleted gives none',()=>{
 const p={id:'c',kind:'grave_candles',x:100,y:100,rootY:100,variant:1,wildCemeteryScale:.8},s=cemeteryCandleSources(p,10,1);assert.equal(s.length,2);assert.equal(s[0].x,96.8);assert.equal(s[1].x,104);assert(s[1].height>s[0].height);assert(s.every(l=>l.radius===72&&l.intensity<.6));assert.equal(cemeteryCandleSources({...p,depleted:true},10,1).length,0);
});
