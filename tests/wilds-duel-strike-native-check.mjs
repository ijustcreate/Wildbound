import {createWildsDuelGame} from '../src/felix-arcade-wilds-duel.mjs';
export function verifyDuelStrikesNative(){
 const id='wilds-duel',checks=[],pictures={};
 const assert=(v,name)=>{if(!v)throw Error(name);checks.push(name);};
 const make=()=>{
  const g=createWildsDuelGame({seed:55});g.start();for(let i=0;i<100;i++)g.update(1/60,{});
  const s=g.exportSave();s.aiClock=1.9;s.aiInput={x:0,y:0,a:false,b:false,attack:null,plan:'measure'};s.hitstop=0;
  Object.assign(s.fighters[0],{x:118,y:181,vx:0,vy:0,grounded:true,attack:null,landRecovery:0,jumpBuffer:0,lastUp:false,lastAttack:null,dirs:[]});
  Object.assign(s.fighters[1],{x:290,y:181,vx:0,vy:0,grounded:true,attack:null});return s;
 };
 const open=(saved,device='keyboard')=>{
  if(qa.isOpen())qa.close();
  qa.hero.device=device;qa.hero.coins=100;assert(qa.write(id,qa.hero,saved,'AAA'),'seeded stage saved');
  assert(qa.open(id)&&qa.mode()==='title','actual cabinet roster opens');
  const button=[...qa.dialog().querySelectorAll('.cab-front-choice')].find(q=>q.textContent==='Continue');
  assert(button,'native Continue exists');button.click();qa.dialog().querySelector('.cab-profile-use').click();qa.advance(1);assert(qa.mode()==='playing','actual saved fight opens');
 };
 const key=(type,code)=>qa.dialog().dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 const pad=(held)=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:held.includes(i),value:+held.includes(i)}))});
 const controller=(held)=>qa.dialog().stepFelixArcadeController(pad(held),[],{confirm:0,back:1});
 const save=()=>{qa.close();return qa.save(id,qa.hero,'AAA');};
 const snap=name=>{pictures[name]=qa.dialog().querySelector('canvas').toDataURL();};
 open(make());key('keydown','ArrowDown');qa.advance(2);key('keydown','KeyC');qa.advance(1);
 assert(qa.dialog().dataset.duelP1Attack==='uppercut','actual keyboard crouch heavy launches uppercut');
 key('keyup','ArrowDown');key('keyup','KeyC');qa.advance(9);snap('keyboard-uppercut');let s=save();
 assert(s.fighters[0].attack.kind==='uppercut','native saved attack stays uppercut');
 open(make());key('keydown','ArrowUp');qa.advance(1);key('keyup','ArrowUp');qa.advance(2);snap('keyboard-jump');s=save();
 assert(s.fighters[0].y<181&&s.fighters[0].vy<0,'actual keyboard one-frame jump tap responds');
 open(make(),'pad:0');controller([]);controller([13]);qa.advance(2);controller([13,5]);qa.advance(1);
 assert(qa.dialog().dataset.duelP1Attack==='uppercut','actual Xbox down + RB launches uppercut');
 controller([]);qa.advance(9);snap('controller-uppercut');s=save();
 assert(s.fighters[0].attack.kind==='uppercut','controller native saved attack is uppercut');
 open(make(),'pad:0');controller([]);controller([12]);qa.advance(1);controller([]);qa.advance(3);snap('controller-jump');s=save();
 assert(s.fighters[0].y<181&&s.fighters[0].vy<0,'actual Xbox D-pad jump tap responds');
 open(make());key('keydown','ArrowDown');qa.advance(2);key('keydown','KeyL');qa.advance(1);
 assert(qa.dialog().dataset.duelP1Attack==='lowRoundhouse','actual keyboard heavy low kick');
 key('keyup','ArrowDown');key('keyup','KeyL');qa.advance(14);snap('low-roundhouse');qa.close();
 return {checks,pictures};
}
