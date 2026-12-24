import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PORTABLE_LIBRARY_BOOKS} from '../src/portable-library-catalog.mjs';
import {LIBRARY_DISCUSSION_QUESTIONS,eligibleLibraryQuestions} from '../src/library-discussion-questions.mjs';
import {LIBRARY_DISCUSSION_COOLDOWN_MS,unansweredLibraryQuestions,availableLibraryDiscussion,libraryDiscussionOffer,takeLibraryDiscussionQuestion,libraryDiscussionQuestion} from '../src/library-discussion.mjs';
import {libraryPage,libraryReadProgress,libraryState} from '../src/library-loans.mjs';
import {libraryReadingInvitation} from '../src/library-dialogue.mjs';
import {npcDialogueView,npcDialogueAction} from '../src/npc-quests.mjs';
import {hogwartsWorldPoint,hogwartsLocalPoint} from '../src/hogwarts-coordinates.mjs';
import {libraryWorldActors} from '../src/hogwarts-library.mjs';
import {interactHogwartsLife} from '../src/hogwarts-interior-life.mjs';

const player=(id)=>({id,name:'Reader '+id,device:id===1?'keyboard':'pad:'+id,hp:100,inventory:Array(32).fill(null),ui:{shop:'npc-dialogue',librarySite:'tunnel',ownerDevice:id===1?'keyboard':'pad:'+id,node:'greeting',index:0}});
const reopen=p=>p.ui={shop:'npc-dialogue',librarySite:'tunnel',ownerDevice:p.device,node:'greeting',index:0};
const start=1000000;
test('each actual edition has 42 individually authored questions, six fixed source-page groups and seven explicit finished-only prompts',()=>{
 const every=Object.values(LIBRARY_DISCUSSION_QUESTIONS).flat();
 assert.equal(every.length,420);assert.equal(new Set(every.map(q=>q.id)).size,420);assert.equal(new Set(every.map(q=>q.text)).size,420);
 for(const b of PORTABLE_LIBRARY_BOOKS){
  const source=JSON.parse(readFileSync(new URL('../assets/portable-library/'+b.id+'.json',import.meta.url),'utf8'));
  const questions=LIBRARY_DISCUSSION_QUESTIONS[b.id];assert.equal(questions.length,42,b.title);
  assert.equal(source.pages.length,b.pageCount,b.title);
  const thresholds=[...new Set(questions.map(q=>q.minPage))];assert.equal(thresholds.length,6);assert.equal(thresholds.at(-1),b.pageCount-1);
  for(const [i,threshold] of thresholds.entries()){
   assert.ok(threshold>=1&&threshold<source.pages.length,b.title);
   const exact=questions.filter(q=>q.minPage===threshold);assert.equal(exact.length,7);
   assert.ok(exact.every(q=>q.text.trim().endsWith('?')&&q.text.length<=180&&q.through));
   assert.ok(exact.every(q=>q.finished===(i===5)));
   const prior=eligibleLibraryQuestions(b.id,{page:threshold-1,finished:false}),at=eligibleLibraryQuestions(b.id,{page:threshold,finished:false});
   assert.equal(prior.length,i*7,b.title+' at '+threshold);assert.equal(at.length,Math.min(35,(i+1)*7),b.title+' at '+threshold);
   assert.ok(!at.some(q=>q.minPage>threshold||q.finished));
  }
  assert.equal(eligibleLibraryQuestions(b.id,{page:b.pageCount-1,finished:true}).length,42);
 }
});
test('unread and early title invitations never leak a plot question; returning backwards preserves earned progress and finished prompts',()=>{
 const p=player(1),b=PORTABLE_LIBRARY_BOOKS[0];
 assert.match(libraryReadingInvitation(p,b).text,/Would you like a copy/);assert.equal(unansweredLibraryQuestions(p,b.id).length,0);
 libraryPage(p,b.id,5);assert.match(libraryReadingInvitation(p,b).text,/no rush/);assert.equal(unansweredLibraryQuestions(p,b.id).length,0);
 libraryPage(p,b.id,22);libraryPage(p,b.id,2);
 assert.equal(libraryReadProgress(p,b.id).page,22);assert.equal(unansweredLibraryQuestions(p,b.id).length,7);
 libraryPage(p,b.id,b.pageCount-1);libraryPage(p,b.id,1);
 assert.match(libraryReadingInvitation(p,b).text,/finished it/);assert.equal(unansweredLibraryQuestions(p,b.id).length,42);
 assert.equal(libraryReadingInvitation(p,null).text,'');
});
test('one question per encounter, cooldown independent per character, no session echo, progress gates and saved no-repeat history',()=>{
 const a=player(1),b=player(2),games={persistCount:0,persist(){this.persistCount++}},book='dracula';
 libraryPage(a,book,22);libraryPage(b,book,22);
 const qa=takeLibraryDiscussionQuestion(games,a,book,start);assert.ok(qa);assert.ok(qa.minPage<=22&&!qa.finished);
 assert.equal(libraryDiscussionQuestion(a).id,qa.id);assert.equal(takeLibraryDiscussionQuestion(games,a,book,start+1),null);
 const qb=takeLibraryDiscussionQuestion(games,b,book,start);assert.ok(qb);assert.notEqual(qa.id,qb.id);
 reopen(a);assert.equal(takeLibraryDiscussionQuestion(games,a,book,start+1),null);
 const asked=new Set([qa.id]);
 for(let i=1;i<7;i++){
  reopen(a);const question=takeLibraryDiscussionQuestion(games,a,book,start+i*LIBRARY_DISCUSSION_COOLDOWN_MS);
  assert.ok(question);assert.ok(!asked.has(question.id));asked.add(question.id);
 }
 reopen(a);assert.equal(takeLibraryDiscussionQuestion(games,a,book,start+8*LIBRARY_DISCUSSION_COOLDOWN_MS),null);
 assert.equal(asked.size,7);assert.equal(games.persistCount,8);
 const restored=player(1);restored.npcQuests=JSON.parse(JSON.stringify(a.npcQuests));
 assert.equal(unansweredLibraryQuestions(restored,book).length,0);
 libraryPage(restored,book,508);assert.equal(unansweredLibraryQuestions(restored,book).length,35);
 assert.equal(libraryDiscussionOffer(restored,PORTABLE_LIBRARY_BOOKS[0],start+9*LIBRARY_DISCUSSION_COOLDOWN_MS)?.id,book);
 const finished=takeLibraryDiscussionQuestion(games,restored,book,start+9*LIBRARY_DISCUSSION_COOLDOWN_MS);assert.ok(finished?.finished);
});
test('native NPC dialogue path offers earned discussion, displays one short question then returns without reoffering',()=>{
 const g={sky:{elapsed:80},time:0,players:[],trainTest:{time:0,design:{activeRoom:'hogwarts-tunnel'}},persist(){}};
 const keeper=libraryWorldActors(g)[0],local=hogwartsLocalPoint(keeper),p=player(1);p.ui=null;
 Object.assign(p,hogwartsWorldPoint({x:local.x+14,y:local.y+12}));g.players.push(p);
 assert.ok(interactHogwartsLife(g,p));assert.equal(p.ui.node,'greeting');
 libraryPage(p,'time-machine',18);
 const v=npcDialogueView(g,p),questionChoice=v.choices.find(c=>c.action==='library:discuss:time-machine');assert.ok(questionChoice);
 assert.ok(npcDialogueAction(g,p,questionChoice.action));assert.equal(p.ui.node,'discussion');
 const detail=npcDialogueView(g,p);assert.ok(detail.text.includes('The Time Machine'));assert.ok(detail.text.trim().endsWith('?'));
 assert.equal(detail.choices.length,2);
 assert.ok(npcDialogueAction(g,p,'use'));assert.equal(p.ui.node,'greeting');
 assert.ok(!npcDialogueView(g,p).choices.some(c=>c.action.startsWith('library:discuss:')));
 assert.ok(npcDialogueAction(g,p,'close'));assert.equal(p.ui,null);
});
