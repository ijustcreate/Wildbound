// Spoiler-aware, per-character reading discussions. No question is consumed
// simply by rendering a menu; only the explicit discussion action records it.
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {libraryState,libraryReadProgress} from './library-loans.mjs';
import {eligibleLibraryQuestions} from './library-discussion-questions.mjs';
export const LIBRARY_DISCUSSION_COOLDOWN_MS=90_000;
const sessions=new WeakMap();
const currentTime=()=>Date.now();
const historyFor=p=>libraryState(p).discussion;
function seenQuestions(p,id){
 const ids=historyFor(p)?.asked?.[id];
 return new Set(Array.isArray(ids)?ids:[]);
}
function cooldownReady(p,now){
 const last=historyFor(p)?.lastAt;
 return !Number.isFinite(last)||now<last||now-last>=LIBRARY_DISCUSSION_COOLDOWN_MS;
}
export function unansweredLibraryQuestions(p,id){
 const b=portableLibraryBook(id);if(!b)return [];
 const read=libraryReadProgress(p,b.id),seen=seenQuestions(p,b.id);
 if(!read.started)return [];
 return eligibleLibraryQuestions(b.id,read).filter(q=>!seen.has(q.id));
}
export function availableLibraryDiscussion(p,id,now=currentTime()){
 return !p.ui?.libraryDiscussed&&!p.ui?.libraryShelfOnly&&cooldownReady(p,now)&&unansweredLibraryQuestions(p,id).length>0;
}
// Prefer the librarian's actual current title. Otherwise offer one title the
// character has read most deeply; no claim that the librarian is reading it.
export function libraryDiscussionOffer(p,current,now=currentTime()){
 if(current&&availableLibraryDiscussion(p,current.id,now))return current;
 return PORTABLE_LIBRARY_BOOKS.filter(b=>availableLibraryDiscussion(p,b.id,now)).sort((a,b)=>
  (libraryReadProgress(p,b.id).page+1)/b.pageCount-(libraryReadProgress(p,a.id).page+1)/a.pageCount)[0]||null;
}
export function takeLibraryDiscussionQuestion(g,p,id,now=currentTime()){
 if(!p.ui||!availableLibraryDiscussion(p,id,now))return null;
 const b=portableLibraryBook(id),options=unansweredLibraryQuestions(p,b.id);
 if(!options.length)return null;
 // Ask from the most recently reached section first. Questions about endings
 // get preference only after the furthest-read page reaches the last page.
 const newest=Math.max(...options.map(q=>q.minPage));
 let pool=options.filter(q=>q.minPage===newest);
 let runtime=sessions.get(g);if(!runtime)sessions.set(g,runtime=new Map());
 const recent=runtime.get(b.id)||[];
 const fresh=pool.filter(q=>!recent.includes(q.id));
 if(fresh.length)pool=fresh;
 // No reshuffling based on the UI render clock. The persistent seed spreads
 // the first prompt between characters while recent IDs prevent same-session
 // echoes whenever another eligible question exists.
 const key=String(p.profileId??p.characterId??p.id??p.name??'reader');
 let seed=0;for(let i=0;i<key.length;i++)seed=(seed*31+key.charCodeAt(i))>>>0;
 const picked=pool[(seed+seenQuestions(p,b.id).size)%pool.length];
 const s=libraryState(p);s.discussion??={asked:{}};s.discussion.asked??={};
 const asked=s.discussion.asked[b.id];s.discussion.asked[b.id]=[...new Set([...(Array.isArray(asked)?asked:[]),picked.id])];
 s.discussion.lastAt=now;
 runtime.set(b.id,[picked.id,...recent.filter(i=>i!==picked.id)].slice(0,7));
 p.ui.libraryDiscussed=true;
 p.ui.libraryDiscussionBook=b.id;
 p.ui.libraryDiscussionQuestion=picked.id;
 g.persist?.();
 return picked;
}
export function libraryDiscussionQuestion(p){
 const id=p.ui?.libraryDiscussionBook,question=p.ui?.libraryDiscussionQuestion;
 if(!id||!question||!p.ui.libraryDiscussed||!seenQuestions(p,id).has(question))return null;
 const b=portableLibraryBook(id);if(!b)return null;
 const progress=libraryReadProgress(p,b.id);
 return progress.started?eligibleLibraryQuestions(b.id,progress).find(q=>q.id===question)||null:null;
}
