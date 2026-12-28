import test from 'node:test';
import assert from 'node:assert/strict';
import {poseAt} from '../src/player-motion.mjs';
import {wizardMouseMotion,validateWizardMouseMotion,drawWizardMouse,drawWizardMouseHat} from '../src/wizard-mouse-motion.mjs';
import {FLOO_MOUSE,MOUSE_HOLE,newFlooMouse,tickFlooMouse,flooMouseVisible,flooMouseInteraction} from '../src/lobby-floo-mouse.mjs';
import {witchView,witchAction,mouseFood} from '../src/lobby-floo-witch.mjs';
import {ashwickSpeechDuration,ashwickPortraitPose} from '../src/hearth-mouse-portrait.mjs';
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
test('friendly mouse teaches only on explicit debug choice; direct buy unavailable; free gift once; trade food not gold',()=>{
 const p={inventory:[{type:'apple',qty:2}],equipment:{},coins:10,field:{}},g={persist(){}};
 assert.match(witchView(p).text,/Hey, hi there\. Oh!/);assert.match(witchView(p).text,/Frodo/);assert.ok(!witchView(p).choices.some(c=>c.action==='buy'||c.action==='gift'));assert.ok(witchView(p).choices.some(c=>c.action==='teach'));assert.equal(knowsFloo(p,'homestead'),false);assert.ok(witchView(p).choices.some(c=>c.action==='trade-menu'));const empty={inventory:[],equipment:{},field:{}};assert.ok(witchView(empty).choices.some(c=>c.action==='trade-menu'));assert.match(witchView(empty,true).text,/Bring me a spare morsel/);assert.ok(!witchView(empty,true).choices.some(c=>c.action.startsWith('trade:')));
 assert.equal(witchAction(g,p,'buy'),witchView(p).text);assert.equal(p.coins,10);
 assert.equal(witchView(p,true).choices[0].action,'trade:apple');witchAction(g,p,'trade:apple');assert.equal(count(p,'apple'),1);assert.equal(count(p,'floo_powder'),1);assert.equal(p.coins,10);
 witchAction(g,p,'teach');assert.ok(knowsFloo(p,'homestead'));assert.ok(witchView(p).choices.some(c=>c.action==='gift'));assert.ok(!p.inventory.some(i=>i?.type==='starter_wand'));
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
test('kind Floo specialist speaks from actual carried wand, storage, level and journal state; advice never grants anything',()=>{
 const p={name:'Fern',inventory:[],equipment:{},coins:0,field:{},level:1,chests:[[],[],[]]},g={persist(){throw Error('advice must not mutate')}};
 assert.match(witchView(p).text,/Hey, hi there\. Oh!/);assert.match(witchView(p).text,/Frodo by the Gameboard/);
 const before=structuredClone(p);
 assert.match(witchAction(g,p,'floo-how'),/linked fireplace.*One pinch per trip/);
 assert.match(witchAction(g,p,'wand-where'),/Starter chest.*lower-right wall/);
 assert.deepEqual(p,before);assert.ok(!p.field.debugFlooAll);
 p.starterChest=[{type:'starter_wand',qty:1}];assert.match(witchAction(g,p,'wand-where'),/has a Starter wand waiting/);
 p.chests[1].push({type:'fire_wand',qty:1});assert.match(witchAction(g,p,'wand-where'),new RegExp(ITEMS.fire_wand.name+' in your personal storage','i'));
 give(p.inventory,'starter_wand');assert.match(witchView(p).text,/Starter wand/);assert.ok(witchView(p).choices.some(c=>c.label==='What can I do with my wand?'));
 assert.match(witchAction(g,p,'wand-where'),/carrying a Starter wand/);assert.doesNotMatch(witchView(p).text,/got.*from the chest/i);
 p.equipment.hand1='fire_wand';p.level=9;p.field.floo=['homestead','felix-arcade'];p.field.wildboundPorted=true;
 assert.match(witchView(p).text,/fellow traveller/);assert.match(witchView(p).text,new RegExp(ITEMS.fire_wand.name,'i'));
 assert.match(witchAction(g,p,'floo-how'),/2 linked hearths already/);assert.match(witchAction(g,p,'floo-how'),/ready to start journeys/);
 p.field.flooGift=true;assert.match(witchAction(g,p,'wand-where'),/already had my starter powder/);
 assert.ok(!witchView(p).choices.some(c=>c.action==='gift'));
 assert.ok(witchView(p).choices.some(c=>c.action==='teach'));
 p.field.debugFlooAll=true;assert.match(witchAction(g,p,'floo-how'),/testing lesson/);
});
test('Ashwick mouth has alternating native speech frames, then closes and stays still',()=>{
 const duration=ashwickSpeechDuration('Hey, hi there. Oh! You surprised me!');
 assert.ok(duration>=1.5&&duration<=6);assert.equal(ashwickPortraitPose(0,duration),1);assert.equal(ashwickPortraitPose(.15,duration),0);
 assert.equal(ashwickPortraitPose(.30,duration),2);assert.equal(ashwickPortraitPose(duration,duration),0);assert.equal(ashwickPortraitPose(duration+60,duration),0);
});
test('Ashwick occasionally walks to Frodo, greets and returns home; active dialogue and approach interrupt leisure',()=>{
 const target={x:664,y:390},opts={visitorTarget:target,visitingAllowed:true},party=[{x:1000,y:450}],s=newFlooMouse();
 for(let i=0;i<89;i++)tickFlooMouse(s,1,party,opts);assert.equal(s.stage,'hidden');
 tickFlooMouse(s,1,party,opts);assert.equal(s.stage,'visiting');assert.equal(flooMouseInteraction(s),null);
 for(let i=0;i<600&&s.stage!=='visit-wait';i++)tickFlooMouse(s,.025,party,opts);
 assert.equal(s.stage,'visit-wait');assert.deepEqual([s.x,s.y],[target.x,target.y]);assert.match(s.emote,/Frodo/);
 for(let i=0;i<600&&s.stage!=='hidden';i++)tickFlooMouse(s,.025,party,opts);
 assert.equal(s.stage,'hidden');assert.deepEqual([s.x,s.y],[MOUSE_HOLE.x,MOUSE_HOLE.y]);
 for(let i=0;i<90;i++)tickFlooMouse(s,1,party,opts);
 assert.equal(s.stage,'visiting');for(let i=0;i<120;i++)tickFlooMouse(s,.025,party,opts);
 tickFlooMouse(s,.025,[{x:260,y:130}],{...opts,visitingAllowed:false});assert.equal(s.stage,'visit-return');
 for(let i=0;i<600&&s.stage!=='hidden';i++)tickFlooMouse(s,.025,[{x:260,y:130}],{...opts,visitingAllowed:false});
 assert.equal(s.stage,'hidden');
 tickFlooMouse(s,1,[{x:260,y:130}],{...opts,visitingAllowed:false});tickFlooMouse(s,1,[{x:260,y:130}],{...opts,visitingAllowed:false});assert.equal(s.stage,'active');
 tickFlooMouse(s,100,[{x:1000,y:450,panel:'floo-witch'}],opts);assert.equal(s.stage,'active');assert.ok(flooMouseInteraction(s));
 const guest=newFlooMouse();tickFlooMouse(guest,1,party,{...opts,guest:true});tickFlooMouse(guest,1,party,{...opts,guest:true});assert.equal(guest.stage,'active');assert.ok(flooMouseVisible(guest));
});