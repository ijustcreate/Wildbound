import test from 'node:test';
import assert from 'node:assert/strict';
import{readArcadeSave,writeArcadeSave,arcadeInitialsSlots,arcadeLastInitials,rememberArcadeInitials,migrateIronwoodCodes,migrateMidnightInitials,arcadeContinuationSlots,freshArcadeSaveSlot,arcadeDisplayedSaveCode,arcadeResumable}from'../src/felix-arcade-persistence.mjs';
const a={profileId:'a',name:'Hero A'},b={profileId:'b',name:'Hero B'};
function memory(){const map=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)}});}
test('initials slots are per game, local character, and separate from legacy',()=>{memory();const legacy={time:10},fox={time:20},owl={time:30},mine={time:40};assert(writeArcadeSave('midnight-hunt',a,legacy));assert(writeArcadeSave('midnight-hunt',a,fox,'FOX'));assert(writeArcadeSave('midnight-hunt',a,owl,'OWL'));assert(writeArcadeSave('underhold',a,mine,'FOX'));assert.deepEqual(readArcadeSave('midnight-hunt',a,'FOX'),fox);assert.deepEqual(readArcadeSave('midnight-hunt',a),legacy);assert.deepEqual(readArcadeSave('underhold',a,'FOX'),mine);assert.equal(readArcadeSave('midnight-hunt',b,'FOX'),null);assert.deepEqual(arcadeInitialsSlots('midnight-hunt',a),['AAA','FOX','OWL']);assert.deepEqual(arcadeInitialsSlots('underhold',a),['FOX']);assert(rememberArcadeInitials('midnight-hunt',a,'FOX'));assert.equal(arcadeLastInitials('midnight-hunt',a),'FOX');assert.equal(arcadeLastInitials('underhold',a),null);assert.equal(arcadeLastInitials('midnight-hunt',b),null);assert(!writeArcadeSave('midnight-hunt',a,null,'bad'));assert.deepEqual(readArcadeSave('midnight-hunt',a),legacy);});
test('eight active initials slots cap refuses ninth without evicting, and existing slots update',()=>{memory();for(const c of 'ABCDEFGH')assert(writeArcadeSave('midnight-hunt',a,{letter:c},'AA'+c));assert.equal(arcadeInitialsSlots('midnight-hunt',a).length,8);assert(!writeArcadeSave('midnight-hunt',a,{letter:'I'},'AAI'));assert(writeArcadeSave('midnight-hunt',a,{letter:'updated'},'AAA'));assert.deepEqual(readArcadeSave('midnight-hunt',a,'AAA'),{letter:'updated'});assert.equal(readArcadeSave('midnight-hunt',a,'AAI'),null);assert(writeArcadeSave('underhold',a,{letter:'I'},'AAI'));assert(writeArcadeSave('midnight-hunt',b,{letter:'I'},'AAI'));});
test('discarding completed named run does not erase other slots or legacy',()=>{memory();assert(writeArcadeSave('midnight-hunt',a,{x:1},'FOX'));assert(writeArcadeSave('midnight-hunt',a,{x:2}));assert(writeArcadeSave('midnight-hunt',a,{x:3},'OWL'));assert(writeArcadeSave('midnight-hunt',a,null,'FOX'));assert.equal(readArcadeSave('midnight-hunt',a,'FOX'),null);assert.deepEqual(readArcadeSave('midnight-hunt',a,'OWL'),{x:3});assert.deepEqual(readArcadeSave('midnight-hunt',a),{x:2});assert(rememberArcadeInitials('star-runner',a,'FOX'));assert(writeArcadeSave('star-runner',a,{x:5},'FOX'));assert.deepEqual(readArcadeSave('star-runner',a,'FOX'),{x:5});assert.equal(readArcadeSave('star-runner',b,'FOX'),null);});
test('Ironwood three-letter aliases retain original word and unnamed snapshots privately',()=>{
 memory();const game='ironwood-siege',legacy={class:'warrior'},first={class:'archer'},second={class:'wizard'},collision={class:'distinct'};
 assert(writeArcadeSave(game,a,legacy));assert(writeArcadeSave(game,a,collision,'AFO'));assert(writeArcadeSave(game,a,first,'ASH-FOX-OAK'));assert(writeArcadeSave(game,a,second,'RUNE-OWL-STAR'));assert(rememberArcadeInitials(game,a,'ASH-FOX-OAK'));
 const aliases=migrateIronwoodCodes(a),oldFirst=Object.keys(aliases).find(k=>aliases[k]==='ASH-FOX-OAK'),oldSecond=Object.keys(aliases).find(k=>aliases[k]==='RUNE-OWL-STAR'),oldUnnamed=Object.keys(aliases).find(k=>aliases[k]==='legacy');
 assert.notEqual(oldFirst,'AFO');assert.equal(oldSecond,'ROS');assert.equal(oldUnnamed,'AAA');assert.equal(arcadeLastInitials(game,a),oldFirst);assert.deepEqual(arcadeInitialsSlots(game,a),['AAA','AAB','AFO','ROS']);
 assert.deepEqual(readArcadeSave(game,a,oldFirst),first);assert.deepEqual(readArcadeSave(game,a,'ASH-FOX-OAK'),first);assert.deepEqual(readArcadeSave(game,a,oldUnnamed),legacy);assert.deepEqual(readArcadeSave(game,a,oldSecond),second);assert.deepEqual(readArcadeSave(game,a,'AFO'),collision);assert.equal(readArcadeSave(game,b,oldFirst),null);
 assert(writeArcadeSave(game,a,{class:'new'},'XYZ'));assert.deepEqual(readArcadeSave(game,a,'XYZ'),{class:'new'});assert(!writeArcadeSave(game,a,{bad:true},'ASH-FOX'));assert(!writeArcadeSave(game,a,{bad:true},'ASH-FOX-UNKNOWN'));assert.equal(readArcadeSave('midnight-hunt',a,'ASH-FOX-OAK'),null);assert.deepEqual(migrateIronwoodCodes(a),aliases);assert.equal(arcadeLastInitials('underhold',a),null);
});

test('Midnight Hunt unnamed save gets collision-safe letter alias, other titles/characters untouched',()=>{memory();const game='midnight-hunt',initial={time:42},unnamed={time:71},independent={time:9};assert(writeArcadeSave(game,a,initial,'AAA'));assert(writeArcadeSave(game,a,unnamed));assert(writeArcadeSave('underhold',a,independent));assert(rememberArcadeInitials(game,a,'legacy'));const aliases=migrateMidnightInitials(a);assert.deepEqual(aliases,{AAB:'legacy'});assert.equal(arcadeLastInitials(game,a),'AAB');assert.deepEqual(arcadeInitialsSlots(game,a),['AAA','AAB']);assert.deepEqual(readArcadeSave(game,a,'AAB'),unnamed);assert.deepEqual(readArcadeSave(game,a),unnamed);assert.deepEqual(readArcadeSave(game,a,'AAA'),initial);assert.equal(readArcadeSave(game,b,'AAB'),null);assert.deepEqual(readArcadeSave('underhold',a),independent);assert.deepEqual(arcadeInitialsSlots('underhold',a),['AAA']);assert.deepEqual(readArcadeSave('underhold',a,'AAA'),independent);assert.deepEqual(migrateMidnightInitials(a),aliases);});

test('all resumable cabinets use explicit local code selection; finished and corrupt saves do not qualify',()=>{
 memory();const game='star-runner',live={game,mode:'playing',score:23},other={game:'ghost-maze',mode:'paused',score:18},finished={game,mode:'lost'};
 assert(writeArcadeSave(game,a,live));assert(writeArcadeSave(game,a,finished,'FIN'));assert(writeArcadeSave(game,b,live,'FOX'));assert(writeArcadeSave('ghost-maze',a,other,'FOX'));
 assert.deepEqual(arcadeContinuationSlots(game,a),['AAA']);assert.equal(arcadeDisplayedSaveCode(game,a,'legacy'),'AAA');
 assert.equal(arcadeResumable(game,other),false);assert.deepEqual(arcadeContinuationSlots(game,a,()=>false),[]);
 assert.deepEqual(arcadeContinuationSlots(game,b),['FOX']);assert.deepEqual(arcadeContinuationSlots('ghost-maze',a),['FOX']);
 assert.deepEqual(arcadeContinuationSlots('prize-claw',a),[]);assert(!writeArcadeSave('prize-claw',a,{},'ABC'));
});
test('fresh runs allocate free codes without overwriting legacy or another character, and cap safely',()=>{
 memory();const game='bubble-burrow',live={game,mode:'paused',score:19};const first=freshArcadeSaveSlot(game,a,{preferLegacy:true});assert.equal(first,'legacy');
 assert(writeArcadeSave(game,a,live,first));assert.deepEqual(arcadeContinuationSlots(game,a),['AAA']);
 const second=freshArcadeSaveSlot(game,a,{preferLegacy:true});assert.equal(second,'AAB');assert(writeArcadeSave(game,a,{...live,score:30},second));assert.deepEqual(readArcadeSave(game,a),live);
 assert.equal(freshArcadeSaveSlot(game,b,{preferLegacy:true}),'legacy');
 for(const letter of 'CDEFGH')assert(writeArcadeSave(game,a,live,'AA'+letter));
 assert.equal(freshArcadeSaveSlot(game,a),null);assert.equal(arcadeContinuationSlots(game,a).length,8);assert.deepEqual(readArcadeSave(game,a),live);
});
test('mode-less Crystal Stack and Underhold next-depth checkpoints remain resumable',()=>{
 assert(arcadeResumable('crystal-stack',{kind:'crystal-stack',board:[],queue:[]}));assert(!arcadeResumable('crystal-stack',{kind:'crystal-stack'}));
 assert(arcadeResumable('underhold',{kind:'underhold',nextDepth:2}));assert(!arcadeResumable('underhold',{kind:'underhold',nextDepth:null}));
 assert(arcadeResumable('air-hockey',{kind:'air-hockey',state:{mode:'playing',match:'solo'}}));assert(!arcadeResumable('air-hockey',{kind:'air-hockey',state:{mode:'playing',match:'duo'}}));
});

test('completed active alias can be released after score recording without deleting another save',()=>{
 memory();const id='frog-crossing',run={game:id,mode:'paused',stage:1};
 assert(writeArcadeSave(id,a,run));assert.deepEqual(arcadeContinuationSlots(id,a),['AAA']);assert(writeArcadeSave(id,a,run,'FOX'));
 assert(writeArcadeSave(id,a,null,'AAA'));assert.deepEqual(arcadeContinuationSlots(id,a),['FOX']);
 assert.equal(freshArcadeSaveSlot(id,a),'AAA');assert.deepEqual(readArcadeSave(id,a,'FOX'),run);
});
