import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TAROT_CARDS} from '../src/tarot-card-data.mjs';
import {TAROT_SPREADS,TAROT_WITCH,tarotDeck,createTarot,tarotView,tarotAction,synthesizeTarot,hogsmeadeTarotView,hogsmeadeTarotAction,tarotAvailable} from '../src/tarot-reading.mjs';
const act=(t,a)=>assert.equal(tarotAction(t,'tarot:'+a),true,a);
const start=(spread,seed=123)=>{const t=createTarot(seed);act(t,'private:yes');act(t,'spread:'+spread);return t;};
test('78 distinct historical cards, 156 unique art-specific authored questions, verified provenance',()=>{
 assert.equal(TAROT_CARDS.length,78);assert.equal(new Set(TAROT_CARDS.map(c=>c.name)).size,78);
 const questions=TAROT_CARDS.flatMap(c=>c.questions);assert.equal(new Set(questions.map(x=>x.text)).size,156);
 for(const c of TAROT_CARDS){assert.ok(c.upright&&c.reversed&&c.upright!==c.reversed);assert.notEqual(c.questions[0].motif,c.questions[1].motif);for(const q of c.questions)assert.equal(q.weights.length,2);}
 const p=JSON.parse(readFileSync(new URL('../assets/tarot/rws1909-provenance.json',import.meta.url)));assert.equal(p.cards.length,79);assert.ok(p.cards.every((c,i)=>c.index===i&&c.license==='Public domain'&&c.source.startsWith('https://commons.wikimedia.org/')));
 assert.ok(readFileSync(new URL('../assets/tarot/rws1909-atlas.webp',import.meta.url)).length<1300000);
});
test('deterministic full deck without duplicates; both spreads complete without changing drawn cards',()=>{
 for(const seed of [0,1,9,123,4294967295]){
  const deck=tarotDeck(seed);assert.deepEqual(deck,tarotDeck(seed));assert.equal(new Set(deck.map(c=>c.id)).size,78);
 }
 for(const spread of ['three','cross']){
  const t=start(spread),original=JSON.stringify(t.cards);
  for(let i=0;i<TAROT_SPREADS[spread].positions.length;i++){
   assert.equal(t.screen,'draw');act(t,'draw');assert.equal(t.revealed,i+1);
   assert.ok(tarotView(t).text.includes(TAROT_CARDS[t.cards[i].id].questions[0].motif));act(t,'answer:1');
   assert.ok(tarotView(t).text.includes(TAROT_CARDS[t.cards[i].id].questions[1].motif));act(t,'answer:skip');
  }
  assert.equal(t.screen,'summary');assert.equal(JSON.stringify(t.cards),original);
  assert.equal(synthesizeTarot(t).details.length,t.cards.length);assert.match(synthesizeTarot(t).summary,/not turn this into a certain yes or no/);
  act(t,'detail');assert.equal(t.long,true);act(t,'back');assert.equal(t.at,t.cards.length-1);assert.equal(t.q,1);act(t,'answer:-1');assert.equal(t.screen,'summary');assert.equal(JSON.stringify(t.cards),original);
 }
});
test('each card in either orientation and each position shows both real illustration motifs and responds to answers',()=>{
 for(const spread of ['three','cross'])for(const [i] of TAROT_SPREADS[spread].positions.entries())for(const data of TAROT_CARDS)for(const reversed of [false,true]){
  const t=start(spread);t.cards[i]={id:data.id,reversed};t.at=i;t.screen='question';t.q=0;t.revealed=i+1;
  assert.ok(tarotView(t).text.includes(data.questions[0].motif));t.q=1;assert.ok(tarotView(t).text.includes(data.questions[1].motif));
  t.answers[i]=[1,null];const yes=synthesizeTarot(t);t.answers[i]=[-1,null];const no=synthesizeTarot(t);
  assert.notEqual(yes.summary,no.summary);assert.ok(yes.summary.includes(data.name));assert.ok(no.summary.includes(data.name));assert.ok(yes.score.some(x=>x!==0));assert.ok(no.score.some(x=>x!==0));
 }
});
test('private answers, owner validation, back/skip/exit, no saves or inventory mutation',()=>{
 let persisted=0;const p={id:1,device:'keyboard',hp:100,inventory:[{type:'lantern',qty:1}],x:TAROT_WITCH.x+12,y:TAROT_WITCH.y+8,ui:{shop:'npc-dialogue',hogsmeadeNpc:TAROT_WITCH.id,ownerDevice:'keyboard',index:0}};
 const g={trainTest:{design:{wildLands:true}},persist(){persisted++},players:[p]};
 assert.equal(tarotAvailable(g,p),true);assert.match(hogsmeadeTarotView(g,p).text,/Keep your question/);
 hogsmeadeTarotAction(g,p,'tarot:open');assert.equal(p.ui.tarot.screen,'private');
 hogsmeadeTarotAction(g,p,'next');hogsmeadeTarotAction(g,p,'use');assert.equal(p.ui.tarot.privateQuestion,false);
 hogsmeadeTarotAction(g,p,'tarot:spread:cross');hogsmeadeTarotAction(g,p,'tarot:draw');hogsmeadeTarotAction(g,p,'tarot:answer:1');
 hogsmeadeTarotAction(g,p,'tarot:back');assert.equal(p.ui.tarot.q,0);hogsmeadeTarotAction(g,p,'tarot:answer:0');
 assert.deepEqual(p.ui.tarot.answers[0],[0,null]);hogsmeadeTarotAction(g,p,'close');assert.equal(p.ui,null);assert.equal(persisted,0);assert.equal(p.inventory[0].type,'lantern');
 p.ui={shop:'npc-dialogue',hogsmeadeNpc:TAROT_WITCH.id,ownerDevice:'other',index:0};hogsmeadeTarotAction(g,p,'tarot:open');assert.equal(p.ui,null);
 p.twilightReality=true;assert.equal(tarotAvailable(g,p),false);
});
test('mixed resonance mentions incompatible answer evidence and no-answer reading remains open',()=>{
 const t=start('three');t.answers[0]=[1,-1];const mixed=synthesizeTarot(t);assert.match(mixed.summary,/another thread/);assert.match(mixed.summary,/did not resonate/);
 const blank=start('three');assert.match(synthesizeTarot(blank).summary,/images open/);
});
test('same seeded spread: one answer changes immediate reflective suggestion and synthesis meaning without redealing',()=>{
 const yes=start('cross',123),no=start('cross',123),uncertain=start('cross',123),skip=start('cross',123);
 const original=JSON.stringify(yes.cards);for(const t of [yes,no,uncertain,skip])act(t,'draw');
 act(yes,'answer:1');act(no,'answer:-1');act(uncertain,'answer:0');act(skip,'answer:skip');
 for(const t of [yes,no,uncertain,skip])assert.equal(JSON.stringify(t.cards),original);
 const prompt=TAROT_CARDS[yes.cards[0].id].questions[1].text;
 const first=TAROT_CARDS[yes.cards[0].id].questions[0];
 const immediate=[yes,no,uncertain,skip].map(t=>tarotView(t).text);
 assert.equal(new Set(immediate).size,4);
 for(const text of immediate)assert.ok(text.includes(prompt),'same next motif, different reflective response');
 assert.ok(immediate[0].includes(first.motif)&&immediate[1].includes(first.motif));
 assert.match(immediate[0],/something to offer/);assert.match(immediate[1],/need not force/);assert.match(immediate[2],/evidence/);assert.match(immediate[3],/need not carry any weight/);
 for(const t of [yes,no,uncertain,skip]){
  act(t,'answer:skip');assert.equal(t.screen,'draw');assert.match(tarotView(t).text,/unspoken/);act(t,'draw');assert.doesNotMatch(tarotView(t).text,/unspoken/);
  while(t.screen!=='summary'){act(t,'answer:skip');act(t,'answer:skip');if(t.screen==='draw')act(t,'draw');}
 }
 const y=synthesizeTarot(yes),n=synthesizeTarot(no);
 assert.notDeepEqual(y.score,n.score);assert.notEqual(y.summary,n.summary);
 assert.ok(y.score.some((v,i)=>v!==0&&v===-n.score[i]));
 assert.match(y.summary,/worth exploring/);assert.match(n.summary,/should not force/);
 assert.equal(JSON.stringify(yes.cards),original);assert.equal(JSON.stringify(no.cards),original);
 assert.equal(uncertain.answers[0][0],0);assert.equal(skip.answers[0][0],null);
});
test('same card-associated answers but swapping positions changes contextual weighting and interpretation',()=>{
 const t=start('cross',123);t.answers=t.cards.map(()=>[null,null]);
 t.answers[0][0]=1;t.answers[3][0]=-1;
 const old=synthesizeTarot(t),swapped=structuredClone(t);
 // Preserve the answer made to each card, but move the two entire cards to
 // different positions. A central crossing position carries a greater
 // contextual weight than recent past, so the same input is interpreted anew.
 [swapped.cards[0],swapped.cards[3]]=[swapped.cards[3],swapped.cards[0]];
 [swapped.answers[0],swapped.answers[3]]=[swapped.answers[3],swapped.answers[0]];
 const changed=synthesizeTarot(swapped);
 assert.notDeepEqual(old.score,changed.score);assert.notEqual(old.summary,changed.summary);
 assert.match(old.summary,/Present situation/);assert.match(changed.summary,/Recent past/);
 assert.notEqual(old.details[0],changed.details[0]);
});
test('owner-scoped exit during the card flip clears UI and does not consume a card or persist answers',()=>{
 let saved=0;const p={id:1,device:'pad:1',hp:100,x:TAROT_WITCH.x+12,y:TAROT_WITCH.y+7,equipment:{},inventory:[],ui:{shop:'npc-dialogue',hogsmeadeNpc:TAROT_WITCH.id,ownerDevice:'pad:1',index:0}},other={id:2,device:'keyboard',hp:100,ui:null};
 const g={players:[p,other],trainTest:{design:{wildLands:true}},persist(){saved++}};
 hogsmeadeTarotAction(g,p,'use');hogsmeadeTarotAction(g,p,'use');hogsmeadeTarotAction(g,p,'next');hogsmeadeTarotAction(g,p,'use');hogsmeadeTarotAction(g,p,'use');
 assert.equal(p.ui.tarot.screen,'question');assert.ok(Date.now()-p.ui.tarot.flipAt<800);
 assert.equal(p.ui.tarot.revealed,1);assert.equal(other.ui,null);hogsmeadeTarotAction(g,p,'close');
 assert.equal(p.ui,null);assert.equal(p.consumeInput,true);assert.equal(p.interactUsed,true);assert.equal(other.ui,null);assert.equal(saved,0);
});
