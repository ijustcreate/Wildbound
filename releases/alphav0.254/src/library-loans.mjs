import {LIBRARY_CARD,libraryBookItem,libraryItem} from './library-items.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {give,take} from './items.mjs';
export const LIBRARY_LOAN_LIMIT=2;
const has=(p,type)=>p.inventory?.some(i=>i?.type===type&&i.qty>0);
export function libraryState(p){p.npcQuests??={};const s=p.npcQuests.portableLibrary??={card:false,loans:[],pages:{},manners:false};s.loans=Array.isArray(s.loans)?[...new Set(s.loans.filter(id=>portableLibraryBook(id)))].slice(0,LIBRARY_LOAN_LIMIT):[];s.pages??={};return s;}
export function currentLibraryLoans(p){return libraryState(p).loans.map(portableLibraryBook).filter(Boolean);}
export function reconcileLibraryLoans(p){
 const s=libraryState(p),missing=s.loans.filter(id=>!has(p,portableLibraryBook(id).itemId));
 if(missing.length){s.loans=s.loans.filter(id=>!missing.includes(id));s.manners=true;}
 return missing.length>0;
}
export function prepareLibraryVisit(g,p,site,isLibrarian){
 const s=libraryState(p);let changed=reconcileLibraryLoans(p),messages=[];
 if(isLibrarian){
  if(!has(p,LIBRARY_CARD)){
   if(give(p.inventory,LIBRARY_CARD)){s.card=true;changed=true;messages.push('Here is your library card, free of charge.');}
   else messages.push('Make a little room in your backpack and I shall issue your free library card.');
  }else if(!s.card){s.card=true;changed=true;}
  if(s.manners){messages.push('A little reminder, dear: it is good manners to return your books directly to the library, rather than leave them behind.');s.manners=false;changed=true;}
 }
 if(changed)g.persist?.();return messages.join(' ');
}
export function borrowLibraryBook(g,p,id){
 const b=portableLibraryBook(id),s=libraryState(p);
 if(!b)return {ok:false,notice:'That volume is not on the catalogue.'};
 if(reconcileLibraryLoans(p))g.persist?.();
 if(!s.card)return {ok:false,notice:'Ask the librarian for your free library card first.'};
 if(s.loans.includes(b.id))return {ok:false,notice:'You already have this title checked out.'};
 if(s.loans.length>=LIBRARY_LOAN_LIMIT)return {ok:false,notice:'You have two books out already. Return one first.'};
 if(!has(p,b.itemId)&&!give(p.inventory,b.itemId))return {ok:false,notice:'Make a space in your backpack first.'};
 s.loans.push(b.id);g.persist?.();g.onSound?.('loot',p);return {ok:true,notice:b.title+' is checked out to '+p.name+'. Enjoy your reading!'};
}
export function returnLibraryBook(g,p,id,discard=false){
 const b=portableLibraryBook(id),s=libraryState(p);if(!b)return false;
 const known=s.loans.includes(b.id),held=has(p,b.itemId);
 if(!known&&!held)return false;
 while(has(p,b.itemId))take(p.inventory,b.itemId);
 s.loans=s.loans.filter(x=>x!==b.id);
 if(discard&&known)s.manners=true;
 g.persist?.();return true;
}
export function libraryBookmark(p,id,page){const b=portableLibraryBook(id);if(!b)return null;const s=libraryState(p);s.bookmarks??={};const clampPage=n=>Math.max(0,Math.min(b.pageCount-1,n));if(Number.isInteger(page))s.bookmarks[b.id]=clampPage(page);return Number.isInteger(s.bookmarks[b.id])?clampPage(s.bookmarks[b.id]):null;}
export function libraryPage(p,id,page){const b=portableLibraryBook(id);if(!b)return 0;const s=libraryState(p);const clampPage=n=>Number.isInteger(n)?Math.max(0,Math.min(b.pageCount-1,n)):0;if(Number.isInteger(page))s.pages[b.id]=clampPage(page);return clampPage(s.pages[b.id]);}
// Default for all new characters is the physical book. Optional easy-reading preference belongs to the character, never the console.
export function libraryReadingMode(p,mode){const s=libraryState(p);if(mode==='book'||mode==='ereader')s.readingMode=mode;return s.readingMode==='ereader'?'ereader':'book';}
export function useLibraryInventory(g,p,action){
 const u=p.ui;if(!u||u.panel!=='pack'||u.carry)return false;
 const type=p.inventory[u.index]?.type,b=libraryBookItem(type);
 if(!libraryItem(type))return false;
 if(['drop','dropOne'].includes(action)||action==='store'&&u.storage==null&&!u.shop){
  if(b){returnLibraryBook(g,p,b.id,true);u.notice='The book vanishes in a flutter of pages, returning to the library.';g.message?.(u.notice);return true;}
  take(p.inventory,LIBRARY_CARD);u.notice='Your library card can be replaced by either librarian.';g.persist?.();return true;
 }
 if(u.shop||u.storage!=null){if((u.shop!=='robot'||!['stock','buyback'].includes(u.robotView))&&['use','store','sell','salvage','robotSell'].includes(action)){u.notice='Return library items directly to the librarian.';return true;}return false;}
 if(['use','equip'].includes(action)){
  if(!b){u.notice='Your membership is valid at both libraries. Two books at a time.';return true;}
  if(!libraryState(p).loans.includes(b.id)){u.notice='Please check this book out at the library first.';return true;}
  p.ui={shop:'library-read',ownerDevice:p.device,libraryBook:b.id,libraryMode:libraryReadingMode(p),libraryReturn:u,index:0};p.charge=0;return true;
 }
 return false;
}
export function closeLibraryReader(p){if(p.ui?.shop==='library-read')p.ui=p.ui.libraryReturn||null;}
export function readLibraryLoan(p,id,back=p.ui){const b=portableLibraryBook(id);if(!b||!libraryState(p).loans.includes(b.id)||!has(p,b.itemId))return false;p.ui={shop:'library-read',ownerDevice:p.device,libraryBook:b.id,libraryMode:libraryReadingMode(p),libraryReturn:back,index:0};p.charge=0;return true;}
