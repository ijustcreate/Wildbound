// Runs against the actual cabinet host fixture, without modifying player saves.
const ids=['midnight-hunt','star-runner','crystal-stack','ironwood-siege','underhold','burrow-blitz','bubble-burrow','frog-crossing','wilds-duel','wildbound-rally','ghost-maze','sky-squadron','prize-claw'];
export async function checkArcadeTitles(qa,{capture=async()=>{},checks=[]}={}){
 const p=await import('../src/felix-arcade-persistence.mjs');
 const ok=(name,value,detail)=>{checks.push({name,ok:!!value,detail});if(!value)throw Error(name+': '+JSON.stringify(detail));};
 const click=(selector)=>{const target=qa.dialog().querySelector(selector);if(!target)throw Error('No '+selector);target.click();};
 const key=(code)=>qa.dialog().dispatchEvent(new KeyboardEvent('keydown',{code,key:code.slice(3),bubbles:true,cancelable:true}));
 const labels=()=>[...qa.dialog().querySelectorAll('.cab-front-choice')].map(b=>b.textContent);
 const selected=()=>qa.dialog().querySelector('.cab-front-choice.cab-selected')?.textContent;
 for(const id of ids){
  qa.close();ok(id+' opens',qa.open(id));await new Promise(r=>setTimeout(r,70));qa.advance(2);
  const canvas=qa.dialog().querySelector('canvas'),before=canvas.toDataURL();
  if(id==='prize-claw'){
   const gold=qa.hero.coins;
   ok(id+' opens directly onto free playable machine',qa.mode()==='playing'&&labels().length===0&&qa.dialog().querySelector('.cab-screen-menu').hidden);
   await capture(id+'-machine');qa.advance(72);
   ok(id+' aim/idle free',qa.hero.coins===gold);
   qa.close();ok(id+' stock ledger has no run continuation',p.arcadeContinuationSlots(id,qa.hero).length===0);
   ok(id+' reopens directly and free',qa.open(id)&&qa.mode()==='playing'&&qa.hero.coins===gold);qa.close();continue;
  }
  qa.advance(72);
  ok(id+' native attract animates',canvas.toDataURL()!==before);
  ok(id+' starts with New Game',qa.mode()==='title'&&labels().join(',')==='New Game'&&selected()==='New Game',labels());
  await capture(id+'-title');
  const gold=qa.hero.coins;click('.cab-front-choice');
  for(let n=0;n<4&&qa.mode()==='title';n++)click('.cab-start');
  qa.advance(30);
  ok(id+' plays using native start',qa.mode()==='playing'&&qa.hero.coins===gold-1,{mode:qa.mode(),gold:qa.hero.coins,prior:gold});
  qa.close();const slots=p.arcadeContinuationSlots(id,qa.hero);
  ok(id+' exact save exists',slots.length===1,slots);const slot=slots[0],save=p.readArcadeSave(id,qa.hero,slot);
  ok(id+' opens title rather than auto resumes',qa.open(id)&&qa.mode()==='title'&&labels().join(',')==='New Game,Continue'&&selected()==='New Game',labels());
  await capture(id+'-continue-title');
  const b=qa.dialog().querySelectorAll('.cab-front-choice')[1];b.click();ok(id+' explicit code selector',!!qa.dialog().querySelector('.cab-profile-editor'));
  // Unknown code cannot create or load an empty save.
  for(const k of 'ZZZ')key('Key'+k);
  ok(id+' invalid code rejected',qa.dialog().querySelector('.cab-profile-use').disabled&&qa.mode()==='title');
  // Back returns to the menu with default New Game.
  key('Escape');ok(id+' back returns to New Game',selected()==='New Game');
  // Resume from actual saved code, without another gold.
  qa.dialog().querySelectorAll('.cab-front-choice')[1].click();
  const beforeGold=qa.hero.coins;qa.dialog().querySelector('.cab-profile-use').click();
  ok(id+' free resume',qa.mode()==='playing'&&qa.hero.coins===beforeGold,{mode:qa.mode(),gold:qa.hero.coins,prior:beforeGold});
  qa.close();ok(id+' restored save remains readable',!!p.readArcadeSave(id,qa.hero,slot));
  // New Game does not overwrite existing checkpoint. Preserve exact snapshot
  // from previous session; may be reserialized by resume before this point.
  const retained=JSON.stringify(p.readArcadeSave(id,qa.hero,slot));qa.open(id);click('.cab-front-choice');
  for(let n=0;n<4&&qa.mode()==='title';n++)click('.cab-start');qa.advance(10);qa.close();
  ok(id+' new run preserves previous save',JSON.stringify(p.readArcadeSave(id,qa.hero,slot))===retained&&p.arcadeContinuationSlots(id,qa.hero).length>=2);
 }
 // The second player has independent local identity, and gamepad release
 // ownership is still required before the first press starts a round.
 qa.guest.device='pad:1';ok('guest opens Underhold without owner save',qa.open('underhold',qa.guest)&&labels().join(',')==='New Game');
 const pad=(pressed,previous=[])=>qa.dialog().stepFelixArcadeController({index:1,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))},Array.from({length:16},(_,i)=>previous.includes(i)),{confirm:0,back:1});
 pad([0]);ok('opening held A cannot spend gold',qa.mode()==='title');pad([]);pad([0]);qa.advance(15);ok('fresh controller A starts owned run',qa.mode()==='playing');qa.close();
 ok('guest save scoped only to guest',p.arcadeContinuationSlots('underhold',qa.guest).length===1&&p.arcadeContinuationSlots('underhold',qa.hero).length>=2);
 qa.open('underhold',qa.guest);pad([]);pad([13]);ok('controller D-pad selects Continue',selected()==='Continue');pad([]);pad([0]);ok('controller A opens code picker',!!qa.dialog().querySelector('.cab-profile-editor'));pad([]);pad([1]);ok('controller B closes only code picker',selected()==='New Game');qa.close();
 qa.open('underhold',qa.hero,true);click('.cab-invite-yes');qa.advance(2);
 ok('invited board starts New Game first',qa.dialog().querySelectorAll('.cab-party-front-choice')[0]?.textContent==='New Game');
 ok('invited board sees only guest Continue',qa.dialog().querySelectorAll('.cab-party-front-choice')[1]?.textContent==='Continue');qa.close();
 return checks;
}
