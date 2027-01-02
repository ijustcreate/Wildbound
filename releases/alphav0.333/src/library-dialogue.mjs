import {flyingLibraryDialogueView,flyingLibraryDialogueAction} from './flying-library-books.mjs';
import {READING_PAGE_MAP} from './portable-reading-map.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {libraryDialogueIdentity,libraryLibrarianReading} from './hogwarts-library.mjs';
import {libraryVisitorDialogueView,libraryVisitorDialogueAction} from './library-visitors.mjs';
import {libraryDiscussionOffer,takeLibraryDiscussionQuestion,libraryDiscussionQuestion} from './library-discussion.mjs';
import {libraryState,currentLibraryLoans,borrowLibraryBook,returnLibraryBook,readLibraryLoan,libraryPage,libraryReadProgress,LIBRARY_LOAN_LIMIT} from './library-loans.mjs';
const titles={gothic:'Gothic & strange tales',wonder:'Wonder & adventure',letters:'Plays & letters',poetry:'Epic & illustrated poetry'};
const choice=(label,action,detail='',itemType)=>({label,action,detail,itemType});
const back=()=>choice('Back to the librarian','library:greeting');
const loanCount=p=>currentLibraryLoans(p).length;
const bookmark=(p,b)=>{const map=READING_PAGE_MAP[b.id],leaf=libraryState(p).readingLeaves?.[b.id]??map?.first[libraryPage(p,b.id)]??libraryPage(p,b.id);return 'Bookmark: page '+(leaf+1)+' / '+(map?.count??b.pageCount);};
const suffix=p=>loanCount(p)+' / '+LIBRARY_LOAN_LIMIT+' books checked out';
// Mention only the title the living librarian is actually holding or reading.
// Unread titles get an invitation, never a plot question or an answer check.
export function libraryReadingInvitation(p,b){
 if(!b)return {text:'',choices:[]};
 const read=libraryReadProgress(p,b.id),title=b.title;
 if(read.finished)return {text:`I've been reading ${title}. You've finished it, too! We needn't worry about spoiling the ending.`,choices:[]};
 if(read.started)return {text:`I've been reading ${title}. I see you've started it; no rush, we can keep to the pages you've reached.`,choices:[]};
 return {text:`I've been reading ${title}. Would you like a copy to try?`,choices:[choice('Tell me about this book','library:book:'+b.id,b.author,b.itemId)]};
}

export function libraryDialogueView(g,p){
 const u=p.ui;
 if(u?.libraryFlyingBook)return flyingLibraryDialogueView(g,p);
 if(u?.libraryVisitor)return libraryVisitorDialogueView(g,p);
 const identity=libraryDialogueIdentity(g,p),s=libraryState(p);let text,choices=[];
 if(!identity)return {npc:null,title:'Library',text:'The librarian is elsewhere.',choices:[choice('Leave','close')]};
 const {npc,title,greeting,lore=[]}=identity;
 if(u.node==='greeting'){
  text=greeting+' '+(u.notice?u.notice+' ':'')+(s.card?'Your card is welcome here. You may borrow two books at a time.':'A free library card is needed for borrowing.');
  // Keep the recommendation stable while this conversation remains open.
  if(!u.libraryShelfOnly&&!Object.hasOwn(u,'conversationReadingId'))u.conversationReadingId=libraryLibrarianReading(g,p)?.id??null;
  const reading=u.libraryShelfOnly?null:portableLibraryBook(u.conversationReadingId),invitation=libraryReadingInvitation(p,reading),discussion=libraryDiscussionOffer(p,reading);
  if(invitation.text)text+=' '+invitation.text;
  choices=[choice('Browse the shelves','library:browse'),choice('My books / return a book','library:loans',suffix(p)),...invitation.choices,
   ...(discussion?[choice('Discuss '+discussion.title,'library:discuss:'+discussion.id,'One thought to ponder; no test')]:[]),...lore.map((l,i)=>choice(l.question,'library:lore:'+i)),choice('Goodbye','close')];
 }else if(u.node==='discussion'){
  const q=libraryDiscussionQuestion(p),book=portableLibraryBook(u.libraryDiscussionBook);
  text=q&&book?`A little thought about ${book.title}: ${q.text}`:'Take your time. There is always more to discover in a good book.';
  choices=[choice('Something to think about.','library:greeting'),choice('Goodbye','close')];
 }else if(u.node==='browse'){
  text='Which shelf would you like to explore? '+suffix(p)+'.';
  choices=[...Object.entries(titles).map(([id,label])=>choice(label,'library:shelf:'+id,PORTABLE_LIBRARY_BOOKS.filter(b=>b.shelf===id).length+' volumes')),back()];
 }else if(u.node==='shelf'){
  text=(titles[u.libraryShelf]||'The bookshelves')+' · '+suffix(p)+'. '+(!s.card?'Speak to the librarian for a free card before checking out a book.':'Choose a volume.');
  choices=[...PORTABLE_LIBRARY_BOOKS.filter(b=>b.shelf===u.libraryShelf).map(b=>choice(b.title,'library:book:'+b.id,b.author+(s.loans.includes(b.id)?' · '+bookmark(p,b):''),b.itemId)),...(u.libraryShelfOnly?[choice('Leave this shelf','close')]:[choice('Browse another shelf','library:browse'),back()])];
 }else if(u.node==='book'){
  const b=portableLibraryBook(u.librarySelected);if(!b){u.node='browse';return libraryDialogueView(g,p);}
  const borrowed=s.loans.includes(b.id),owned=s.ownedBooks.includes(b.id);
  text=b.author+' · '+b.description+' '+(borrowed?bookmark(p,b)+'. ':'')+suffix(p)+'.';
  choices=[...((borrowed||owned)?[choice('Open book','library:read:'+b.id,bookmark(p,b)),choice(owned?'Donate your copy':'Return to library','library:return:'+b.id)]:[choice('Check out this book','library:borrow:'+b.id,s.card?(loanCount(p)<2?'Free · borrow for as long as you like':'Return one of your two books first'):'Library card required',b.itemId)]),choice('Back to shelf','library:shelf:'+b.shelf),...(u.libraryShelfOnly?[choice('Leave this shelf','close')]:[back()])];
 }else if(u.node==='loans'){
  text=suffix(p)+'. Take the books with you and open them from your inventory. '+(!loanCount(p)?'There are no books on your account.':'Choose a book to open or return.');
  choices=[...currentLibraryLoans(p).map(b=>choice(b.title,'library:book:'+b.id,b.author+' · '+bookmark(p,b),b.itemId)),back()];
 }else if(u.node==='lore'){
  text=lore[u.libraryLore]?.answer||greeting;choices=[back(),choice('Browse the shelves','library:browse')];
 }else {u.node='greeting';return libraryDialogueView(g,p);}
 return {npc,title,text,choices,notice:u.node==='greeting'?'':u.notice};
}
export function libraryDialogueAction(g,p,action){
 const u=p.ui;if(!u?.librarySite)return false;
 if(u.ownerDevice!==p.device)return false;
 if(u.libraryFlyingBook)return flyingLibraryDialogueAction(g,p,action);
 if(u.libraryVisitor)return libraryVisitorDialogueAction(g,p,action);
 const v=libraryDialogueView(g,p);if(['next','down','prev','up'].includes(action)){u.index=((u.index||0)+(['next','down'].includes(action)?1:-1)+v.choices.length)%v.choices.length;return true;}
 if(action==='use')action=v.choices[u.index||0]?.action;
 if(typeof action==='string'&&action.startsWith('choice:'))action=v.choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;return true;}
 if(typeof action!=='string'||!action.startsWith('library:')||!v.choices.some(c=>c.action===action&&!c.disabled))return true;
 const [,verb,id]=action.split(':');u.index=0;delete u.notice;
 switch(verb){
 case 'greeting':u.node='greeting';break;
 case 'browse':u.node='browse';break;
 case 'shelf':if(Object.hasOwn(titles,id)){u.node='shelf';u.libraryShelf=id;}break;
 case 'book':if(portableLibraryBook(id)){u.node='book';u.librarySelected=id;}break;
 case 'loans':u.node='loans';break;
 case 'discuss':if(takeLibraryDiscussionQuestion(g,p,id))u.node='discussion';break;
 case 'lore':u.node='lore';u.libraryLore=Number(id);break;
 case 'borrow':{const r=borrowLibraryBook(g,p,id);u.notice=r.notice;break;}
 case 'return':if(returnLibraryBook(g,p,id)){u.notice='Thank you for returning the book in person.';u.node='loans';}break;
 case 'read':readLibraryLoan(p,id,u);break;
 }
 return true;
}
