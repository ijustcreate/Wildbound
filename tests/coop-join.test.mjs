import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {availableJoinHeroes,createJoinPicker} from '../src/coop-picker.mjs';
import {linkCharacterOptions,resolveLinkCharacter} from '../src/lan-join-selection.mjs';
class Element{
 constructor(key,d){this.key=key;this.doc=d;this.dataset={};this.disabled=false;this.connected=true;}
 focus(){this.doc.activeElement=this;}
 click(){if(!this.disabled)this.onclick?.();}
}
function fixture(){
 const old={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 const doc={activeElement:null,body:{append(e){e.connected=true;}},createElement(){
   const node=new Element('dialog',doc),nodes=new Map();
   node.querySelector=s=>{if(!nodes.has(s)){const e=new Element(s,doc);if(s==='canvas'){e.width=260;e.height=208;e.getContext=()=>({});}nodes.set(s,e);}return nodes.get(s);};
   node.querySelectorAll=s=>[Object.assign(node.querySelector('rot-1'),{dataset:{turn:'-1'}}),Object.assign(node.querySelector('rot1'),{dataset:{turn:'1'}})];
   node.addEventListener=()=>{};node.showModal=()=>node.open=true;node.close=()=>node.open=false;node.remove=()=>node.connected=false;
   return node;
 }};
 globalThis.document=doc;globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 return {doc,done(){Object.assign(globalThis,old);}};
}
const heroes=[{id:'a',name:'Ember',level:7},{id:'b',name:'Astral',level:3},{id:'c',name:'Scout',level:12}];
test('local picker excludes active profiles without mutating saves; locks unmet progress',()=>{
 const c=availableJoinHeroes(heroes,[{profileId:'a'}],h=>h.id!=='c');
 assert.deepEqual(c.map(x=>[x.hero.id,x.allowed]),[['b',true],['c',false]]);assert.equal(heroes.length,3);
});
test('local picker previews, cycles, blocks locked hero, creates and cancels exactly once',()=>{
 const f=fixture();try{
 let picked=[],created=0,cancelled=0,painted=[];
 const open=()=>createJoinPicker({device:'pad:1',playerNumber:2,choices:availableJoinHeroes(heroes,[{profileId:'a'}],h=>h.id!=='c'),drawPreview:(_c,h)=>painted.push(h?.id),allowNew:true,lockReason:'Unlock first',onChoose:h=>picked.push(h.id),onNew:()=>created++,onCancel:()=>cancelled++,help:()=>''});
 let p=open();assert.equal(f.doc.activeElement.key,'.coop-confirm');assert.equal(p.dataset.ownerDevice,'pad:1');assert.equal(p.querySelector('.coop-hero-summary strong').textContent,'Astral');
 p.querySelector('.coop-next').click();assert.equal(p.querySelector('.coop-confirm').disabled,true);p.querySelector('.coop-confirm').click();assert.deepEqual(picked,[]);
 p.querySelector('.coop-prev').click();p.querySelector('.coop-confirm').click();p.querySelector('.coop-confirm').click();assert.deepEqual(picked,['b']);assert.equal(p.connected,false);
 p=open();p.querySelector('.coop-new').click();assert.equal(created,1);
 p=open();p.cancelDropIn();p.cancelDropIn();assert.equal(cancelled,1);assert.ok(painted.includes('c'));
 }finally{f.done();}
});
test('controller carousel honors edge gestures and joining owner',()=>{
 const f=fixture();try{
 let picked=[];
 const p=createJoinPicker({device:'pad:1',playerNumber:2,choices:availableJoinHeroes(heroes,[{profileId:'a'}]),drawPreview:()=>{},onChoose:h=>picked.push(h.id),onNew:()=>{},onCancel:()=>{},help:()=>''});
 const pad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};pad.buttons[15].pressed=true;p.stepDropInController(pad,[],{confirm:0,back:1});
 assert.equal(p.querySelector('.coop-hero-summary strong').textContent,'Scout');
 p.stepDropInController(pad,pad.buttons.map(b=>b.pressed),{confirm:0,back:1});assert.equal(p.querySelector('.coop-hero-summary strong').textContent,'Scout');
 pad.buttons[15].pressed=false;pad.buttons[0].pressed=true;p.stepDropInController(pad,[],{confirm:0,back:1});assert.deepEqual(picked,['c']);
 }finally{f.done();}
});
test('paired guest options contain only visual selection metadata, no inventory or account data',()=>{
 const secretHeroes=heroes.map(h=>({...h,inventory:['private'],appearance:{private:true}}));
 const result=linkCharacterOptions(secretHeroes,[{profileId:'a'}],{eligible:h=>h.id==='b',allowNew:false});
 assert.deepEqual(result.heroes,[{id:'b',name:'Astral',level:3,allowed:true},{id:'c',name:'Scout',level:12,allowed:false}]);assert.equal(result.allowNew,false);assert.doesNotMatch(JSON.stringify(result),/inventory|private|appearance/);
});
test('host revalidates active and unavailable saved heroes plus new name',()=>{
 const rules={eligible:h=>h.id!=='c',allowNew:true,nameError:n=>n==='Ember'?'Taken':''};
 assert.equal(resolveLinkCharacter(heroes,[{profileId:'a'}],{kind:'saved',id:'b'},rules).hero.id,'b');
 assert.ok(resolveLinkCharacter(heroes,[{profileId:'a'}],{kind:'saved',id:'a'},rules).error);
 assert.ok(resolveLinkCharacter(heroes,[],{kind:'saved',id:'c'},rules).error);
 assert.ok(resolveLinkCharacter(heroes,[],{kind:'saved',id:'bad'},rules).error);
 assert.ok(resolveLinkCharacter(heroes,[],{kind:'new',name:'Ember'},rules).error);
 assert.equal(resolveLinkCharacter(heroes,[],{kind:'new',name:'Otter'},rules).name,'Otter');
 assert.ok(resolveLinkCharacter(heroes,[],{kind:'new',name:'Otter'},{allowNew:false}).error);
});
function actualDropIn(edition){
 const source=fs.readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
 const x=source.slice(source.indexOf('function beginDropIn('),source.indexOf('function pause(',source.indexOf('function beginDropIn(')));
 let added=0,placed=0,capture=0,opts=null,finishNew=null,cancelNew=null;
 const g={players:[{profileId:'a',device:'pad:0'}],phase:'play',addPlayer(device){added++;const p={device};this.players.push(p);return p;},persist(){}};
 const ctx={game:g,screen:'play',rooms:{role:null,lanThin:false},paused:false,document:{getElementById:()=>null},profiles:{data:{heroes},assign:(p,h)=>p.profileId=h.id,capture:()=>capture++},availableJoinHeroes,characterWildsUnlocked:()=>true,controllerFamily:()=> 'generic',CONTROLLER_NAMES:{generic:'controller'},placeDroppedInPlayer:()=>placed++,persistSession:()=>Promise.resolve(),renderRoster(){},sound(){},wildsRequirement:'unlock',DEFAULT_APPEARANCE:{},creationFamily:()=> 'generic',creationMenuButtons:()=>({}),creationButtonLabels:()=>({}),createJoinPicker:o=>{opts=o;return{updateControllerFamily(){}}},nameNewCharacter:(p,ok,cancel)=>{finishNew=()=>{p.profileId='new';ok();};cancelNew=()=>{g.players=g.players.filter(q=>q!==p);cancel();};}};
 vm.createContext(ctx);vm.runInContext(x,ctx);
 const run=()=>vm.runInContext("beginDropIn('pad:1',{})",ctx);
 return {g,ctx,run,counts:()=>({added,placed,capture}),select:()=>opts,finishNew:()=>finishNew(),cancelNew:()=>cancelNew()};
}
for(const edition of ['this build']){
 test(edition+' actual app drop-in selection does not add phantom players; cancel resumes',()=>{
 const f=actualDropIn(edition);assert.equal(f.run(),true);assert.equal(f.g.players.length,1);assert.equal(f.ctx.paused,true);f.select().onCancel();assert.equal(f.ctx.paused,false);assert.equal(f.g.players.length,1);
 });
 test(edition+' actual app joins selected explorer and new creation finishes/cancels correctly',()=>{
 const a=actualDropIn(edition);assert.equal(a.run(),true);a.select().onChoose(heroes[1]);assert.deepEqual(a.counts(),{added:1,placed:1,capture:1});assert.equal(a.g.players[1].profileId,'b');assert.equal(a.ctx.paused,false);
 const b=actualDropIn(edition);b.run();b.select().onNew();b.finishNew();assert.equal(b.g.players[1].profileId,'new');assert.equal(b.ctx.paused,false);assert.equal(b.counts().placed,1);
 const c=actualDropIn(edition);c.run();c.select().onNew();c.cancelNew();assert.equal(c.g.players.length,1);assert.equal(c.ctx.paused,false);assert.equal(c.counts().placed,0);
 });
}
