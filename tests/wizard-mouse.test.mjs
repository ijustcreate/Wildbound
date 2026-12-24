import test from 'node:test';
import assert from 'node:assert/strict';
import {poseAt} from '../src/player-motion.mjs';
import {wizardMouseMotion,validateWizardMouseMotion,drawWizardMouse,drawWizardMouseHat} from '../src/wizard-mouse-motion.mjs';
import {FLOO_MOUSE,MOUSE_HOLE,newFlooMouse,tickFlooMouse,flooMouseVisible,flooMouseInteraction} from '../src/lobby-floo-mouse.mjs';
import {witchView,witchAction,mouseFood} from '../src/lobby-floo-witch.mjs';
import {ITEMS,BACKPACK_SLOTS,count,give} from '../src/items.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {knowsFloo} from '../src/floo-knowledge.mjs';
test('exact donor, finite articulated poses and distinct clip movement; Native studio subject points at new rig',()=>{
 assert.equal(wizardMouseMotion.provenance.model,1141018);
 assert.equal(wizardMouseMotion.provenance.sourceAnimations,9);assert.equal(Object.keys(wizardMouseMotion.joints).length,36);
 assert.ok(validateWizardMouseMotion(wizardMouseMotion));assert.equal(rigSubject('wizard_mouse').data,wizardMouseMotion);
 for(const [name,clip] of Object.entries(wizardMouseMotion.clips)){const p=poseAt(wizardMouseMotion,name,0),q=poseAt(wizardMouseMotion,name,clip.length*.5);for(const v of Object.values(q))assert.ok(v.every(Number.isFinite));assert.ok(Object.keys(p).some(k=>Math.hypot(...p[k].map((n,i)=>n-q[k][i]))>.05),name);}
 const standing=poseAt(wizardMouseMotion,'talk',4),walk=poseAt(wizardMouseMotion,'walk',4);
 assert.ok(standing.head[2]>walk.head[2]+4);assert.ok(standing.hat[2]>standing.head[2]);
});
test('delayed emergence after 1 second, physical travel to hearth, absent 10 seconds then scurry home',()=>{
 const s=newFlooMouse(),party=[{x:260,y:130}];
 tickFlooMouse(s,.65,party);assert.equal(s.stage,'waiting');assert.ok(!flooMouseVisible(s));assert.equal(flooMouseInteraction(s),null);
 tickFlooMouse(s,.34,party);assert.equal(s.stage,'waiting');tickFlooMouse(s,.01,party);assert.equal(s.stage,'emerging');
 tickFlooMouse(s,.2,party);assert.ok(s.y>MOUSE_HOLE.y&&s.y<FLOO_MOUSE.y);assert.ok(flooMouseInteraction(s));
 tickFlooMouse(s,.8,party);assert.equal(s.stage,'active');assert.deepEqual([s.x,s.y],[FLOO_MOUSE.x,FLOO_MOUSE.y]);
 tickFlooMouse(s,9.99,[]);assert.equal(s.stage,'active');tickFlooMouse(s,.01,[]);assert.equal(s.stage,'returning');
 tickFlooMouse(s,1,[]);assert.equal(s.stage,'hidden');assert.ok(!flooMouseVisible(s));
});
test('multiple players keep tutor available and open conversation defers departure, short approach resets',()=>{
 const s=newFlooMouse(),a={x:262,y:128},b={x:337,y:140};
 tickFlooMouse(s,.6,[a]);tickFlooMouse(s,.1,[]);tickFlooMouse(s,.5,[a]);assert.equal(s.stage,'waiting');
 tickFlooMouse(s,.5,[a]);tickFlooMouse(s,1,[a]);assert.equal(s.stage,'active');
 tickFlooMouse(s,15,[b]);assert.equal(s.stage,'active');
 tickFlooMouse(s,15,[{x:800,y:600,panel:'floo-witch'}]);assert.equal(s.stage,'active');
 tickFlooMouse(s,10.1,[]);assert.equal(s.stage,'hidden');
});
test('friendly mouse teaches wand users; direct buy unavailable; free gift once; trade food not gold',()=>{
 const p={inventory:[{type:'apple',qty:2}],equipment:{},coins:10,field:{}},g={persist(){}};
 assert.match(witchView(p).text,/Psst! Over here, dear friend/);assert.ok(!witchView(p).choices.some(c=>c.action==='buy'||c.action==='teach'));assert.ok(witchView(p).choices.some(c=>c.action==='trade-menu'));const empty={inventory:[],equipment:{},field:{}};assert.ok(witchView(empty).choices.some(c=>c.action==='trade-menu'));assert.match(witchView(empty,true).text,/Bring me a spare morsel/);assert.ok(!witchView(empty,true).choices.some(c=>c.action.startsWith('trade:')));
 assert.equal(witchAction(g,p,'buy'),witchView(p).text);assert.equal(p.coins,10);
 assert.equal(witchView(p,true).choices[0].action,'trade:apple');witchAction(g,p,'trade:apple');assert.equal(count(p,'apple'),1);assert.equal(count(p,'floo_powder'),1);assert.equal(p.coins,10);
 give(p.inventory,'starter_wand');assert.ok(witchView(p).choices.some(c=>c.action==='teach'));witchAction(g,p,'teach');assert.ok(knowsFloo(p,'homestead'));
 witchAction(g,p,'gift');witchAction(g,p,'gift');assert.equal(count(p,'floo_powder'),4);
});
test('food classification and full pack exchange is atomic; stale choices cannot consume or grant',()=>{
 const g={persist(){}},items=[...Array(BACKPACK_SLOTS-1)].map(()=>({type:'sword',qty:1})),p={coins:50,inventory:[...items,{type:'fruit',qty:2}]};
 for(const id of ['apple','fruit','meat','coconut','easter_chocolate','maple_hamburger','maple_ice_cream_chocolate','tofurkey'])assert.ok(mouseFood(id),id);
 for(const id of ['sword','legendary_essence','arrow','floo_powder','caught_fish','potion'])assert.ok(!mouseFood(id),id);
 const before=structuredClone(p.inventory);witchAction(g,p,'trade:fruit');assert.deepEqual(p.inventory,before);assert.equal(p.coins,50);
 p.inventory.at(-1).qty=1;witchAction(g,p,'trade:fruit');assert.equal(count(p,'fruit'),0);assert.equal(count(p,'floo_powder'),1);
 const after=structuredClone(p.inventory);witchAction(g,p,'trade:fruit');witchAction(g,p,'trade:sword');assert.deepEqual(p.inventory,after);
});

test('Ashwick hat has a broad tapered skirt, long pointed cone, directional clasp and fitted tilt',()=>{
 const palette=wizardMouseMotion.palette;
 const capture=(d,head=null)=>{const pixels=[];const c={fillStyle:'',fillRect(x,y,w,h){assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&w===1&&h===1);pixels.push({x,y,k:this.fillStyle});}};drawWizardMouseHat(c,{x:0,y:0},d,palette,head);return pixels;};
 const fronts=[];
 for(let d=0;d<8;d++){
  const p=capture(d),width=Math.max(...p.map(x=>x.x))-Math.min(...p.map(x=>x.x))+1;
  const top=Math.min(...p.map(x=>x.y)),bottom=Math.max(...p.map(x=>x.y));
  assert.equal(width,15);assert.equal(top,-13);assert.equal(bottom,-1);
  assert.equal(p.filter(x=>x.y===top).length,1,'point is not tall rounded crown');
  assert.ok(p.filter(x=>x.y===-2).length>=13,'swept broad brim');
  assert.ok(p.filter(x=>x.y===-10).length<7,'narrow taper');
  assert.equal(p.some(x=>x.k==='#ead195'),d<3||d>5,'buckle should not turn up on rear side');
  const shape=new Set(p.map(x=>x.x+','+x.y)),connected=new Set(),walk=[p[0]];
  while(walk.length){const q=walk.pop(),key=q.x+','+q.y;if(connected.has(key))continue;connected.add(key);for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const x=q.x+dx,y=q.y+dy;if(shape.has(x+','+y)&&!connected.has(x+','+y))walk.push({x,y});}}
  assert.equal(connected.size,shape.size,'the point and brim must remain one felt silhouette');
  const fallen=capture(d,{x:-5,y:0});assert.equal(Math.max(...fallen.map(x=>x.x)),13,'hat follows fallen skull orientation');
  fronts.push(p.map(x=>[x.x,x.y,x.k]));
 }
 assert.notDeepEqual(fronts[2],fronts[6]);assert.notDeepEqual(fronts[0],fronts[4]);
});