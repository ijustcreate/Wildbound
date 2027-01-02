import {READING_PAGE_MAP} from './portable-reading-map.mjs';
import {LIBRARY_CARD,libraryBookItem,libraryItem} from './library-items.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {give,take} from './items.mjs';
export const LIBRARY_LOAN_LIMIT=2;
const inList=(list,type)=>Array.isArray(list)&&list.some(i=>i?.type===type&&i.qty>0);
const has=(p,type)=>inList(p.inventory,type);
// Only this character's durable containers count. Shared stash, borrowed
// storage rooms, and another character's Gringotts lockbox never qualify.
const privateCardLists=p=>[...(Array.isArray(p.chests)?p.chests:[]),p.starterChest,p.field?.overflow,p.npcQuests?.gringottsLockbox?.items].filter(Array.isArray);
export const hasLibraryCard=p=>has(p,LIBRARY_CARD)||privateCardLists(p).some(list=>inList(list,LIBRARY_CARD));
export const cardStorageOwnedBy=(g,p,list=g?.storageFor?.(p))=>Array.isArray(list)&&privateCardLists(p).includes(list);
export function libraryTransferAllowed(p,item,from,to){
 const type=item?.type;if(!libraryItem(type))return true;
 const own=list=>list===p.inventory||privateCardLists(p).includes(list);
 return own(from)&&own(to)&&(type===LIBRARY_CARD||to===p.inventory);
}
export function libraryState(p){p.npcQuests??={};const s=p.npcQuests.portableLibrary??={card:false,loans:[],pages:{},manners:false};s.loans=Array.isArray(s.loans)?[...new Set(s.loans.filter(id=>portableLibraryBook(id)))].slice(0,LIBRARY_LOAN_LIMIT):[];s.ownedBooks=Array.isArray(s.ownedBooks)?[...new Set(s.ownedBooks.filter(id=>portableLibraryBook(id)))]:[];s.pages??={};s.readHighwater??={};s.card=hasLibraryCard(p);return s;}
export function currentLibraryLoans(p){return libraryState(p).loans.map(portableLibraryBook).filter(Boolean);}
export function reconcileLibraryLoans(p){
 const s=libraryState(p),missing=s.loans.filter(id=>!has(p,portableLibraryBook(id).itemId));
 if(missing.length){s.loans=s.loans.filter(id=>!missing.includes(id));s.manners=true;}
 return missing.length>0;
}
export function prepareLibraryVisit(g,p,site,isLibrarian){
 const previousCard=p.npcQuests?.portableLibrary?.card;
 const s=libraryState(p);let changed=reconcileLibraryLoans(p)||previousCard!==s.card,messages=[];
 if(isLibrarian){
  if(!s.card){
   if(give(p.inventory,LIBRARY_CARD)){s.card=true;changed=true;messages.push('Here is your library card, free of charge.');}
   else messages.push('Make a little room in your backpack and I shall issue your free library card.');
  }
  if(s.manners){messages.push('A little reminder, dear: it is good manners to return your books directly to the library, rather than leave them behind.');s.manners=false;changed=true;}
 }
 if(changed)g.persist?.();return messages.join(' ');
}
export function collectOwnedLibraryBook(p,id){
 const b=portableLibraryBook(id),s=libraryState(p);if(!b)return {ok:false,notice:'That volume is unavailable.'};
 if(s.loans.includes(b.id)||s.ownedBooks.includes(b.id)||has(p,b.itemId))return {ok:false,notice:'You already have this title.'};
 if(!give(p.inventory,b.itemId))return {ok:false,notice:'Make a space in your backpack first.'};
 s.ownedBooks.push(b.id);return {ok:true,notice:'Collected '+b.title+'. You can read your copy from your backpack.'};
}
export function borrowLibraryBook(g,p,id){
 const b=portableLibraryBook(id),s=libraryState(p);
 if(!b)return {ok:false,notice:'That volume is not on the catalogue.'};
 if(reconcileLibraryLoans(p))g.persist?.();
 if(!s.card)return {ok:false,notice:'Ask the librarian for your free library card first.'};
 if(s.ownedBooks.includes(b.id))return {ok:false,notice:'You own a copy of this title.'};
 if(s.loans.includes(b.id))return {ok:false,notice:'You already have this title checked out.'};
 if(s.loans.length>=LIBRARY_LOAN_LIMIT)return {ok:false,notice:'You have two books out already. Return one first.'};
 if(!has(p,b.itemId)&&!give(p.inventory,b.itemId))return {ok:false,notice:'Make a space in your backpack first.'};
 s.loans.push(b.id);g.persist?.();g.onSound?.('loot',p);return {ok:true,notice:b.title+' is checked out to '+p.name+'. Enjoy your reading!'};
}
export function returnLibraryBook(g,p,id,discard=false){
 const b=portableLibraryBook(id),s=libraryState(p);if(!b)return false;
 const known=s.loans.includes(b.id),owned=s.ownedBooks.includes(b.id),held=has(p,b.itemId);
 if(!known&&!held)return false;
 while(has(p,b.itemId))take(p.inventory,b.itemId);
 s.loans=s.loans.filter(x=>x!==b.id);s.ownedBooks=s.ownedBooks.filter(x=>x!==b.id);
 if(discard&&known)s.manners=true;
 g.persist?.();return true;
}
export function libraryBookmark(p,id,page){const b=portableLibraryBook(id);if(!b)return null;const s=libraryState(p);s.bookmarks??={};const clampPage=n=>Math.max(0,Math.min(b.pageCount-1,n));if(Number.isInteger(page))s.bookmarks[b.id]=clampPage(page);return Number.isInteger(s.bookmarks[b.id])?clampPage(s.bookmarks[b.id]):null;}
export function libraryReadProgress(p,id){
 const b=portableLibraryBook(id);if(!b)return {page:0,finished:false,started:false};const s=libraryState(p);
 const page=Math.max(0,Math.min(b.pageCount-1,Math.max(Number.isInteger(s.pages[b.id])?s.pages[b.id]:0,Number.isInteger(s.readHighwater[b.id])?s.readHighwater[b.id]:0)));
 const started=Number.isInteger(s.pages[b.id])||Number.isInteger(s.readHighwater[b.id]);
 const high=s.readingHighwaterLeaves?.[b.id],count=READING_PAGE_MAP[b.id]?.count;const finished=started&&(Number.isInteger(high)&&count?high>=count-1:page>=b.pageCount-1);return {page,finished,started};
}
export function libraryPage(p,id,page){
 const b=portableLibraryBook(id);if(!b)return 0;const s=libraryState(p);
 if(Number.isInteger(page)){const current=libraryReadProgress(p,id).page;s.pages[b.id]=Math.max(0,Math.min(b.pageCount-1,page));s.readHighwater[b.id]=Math.max(current,s.pages[b.id]);}
 return Number.isInteger(s.pages[b.id])?Math.max(0,Math.min(b.pageCount-1,s.pages[b.id])):0;
}
// Default for all new characters is the physical book. Optional easy-reading preference belongs to the character, never the console.
export function libraryReadingMode(p,mode){const s=libraryState(p);if(mode==='book'||mode==='ereader')s.readingMode=mode;return s.readingMode==='ereader'?'ereader':'book';}
export function useLibraryInventory(g,p,action){
 const u=p.ui;if(!u||u.carry)return false;
 if(u.panel==='chest'&&u.storage!=null&&!u.shop){
  const storage=g.storageFor?.(p),type=storage?.[u.index]?.type;
  if(libraryItem(type)&&!cardStorageOwnedBy(g,p,storage)&&['use','store','equip','drop','dropOne','sell','salvage'].includes(action)){u.notice='Library items belong to the reader who checked them out.';return true;}
  return false;
 }
 if(u.panel!=='pack')return false;
 const type=p.inventory[u.index]?.type,b=libraryBookItem(type);
 if(!libraryItem(type))return false;
 if(['drop','dropOne'].includes(action)||action==='store'&&u.storage==null&&!u.shop){
  if(b){const owned=libraryState(p).ownedBooks.includes(b.id);returnLibraryBook(g,p,b.id,!owned);u.notice=owned?'You donate your owned volume to the library.':'The book vanishes in a flutter of pages, returning to the library.';g.message?.(u.notice);return true;}
  take(p.inventory,LIBRARY_CARD);libraryState(p);u.notice='Your library card can be replaced by either librarian.';g.persist?.();return true;
 }
 if(u.shop||u.storage!=null){
  if(type===LIBRARY_CARD&&!u.shop&&u.storage!=null&&['use','store'].includes(action)&&cardStorageOwnedBy(g,p))return false;
  if((u.shop!=='robot'||!['stock','buyback'].includes(u.robotView))&&['use','store','sell','salvage','robotSell'].includes(action)){
   u.notice=type===LIBRARY_CARD?'Keep your library card in your own private storage or backpack.':'Return library items directly to the librarian.';return true;
  }
  return false;
 }
 if(['use','equip'].includes(action)){
  if(!b){u.notice='Your membership is valid at both libraries. Two books at a time.';return true;}
  if(!libraryState(p).loans.includes(b.id)&&!libraryState(p).ownedBooks.includes(b.id)){u.notice='Please check this book out at the library first.';return true;}
  p.ui={shop:'library-read',ownerDevice:p.device,libraryBook:b.id,libraryMode:libraryReadingMode(p),libraryReturn:u,index:0};p.charge=0;return true;
 }
 return false;
}
export function closeLibraryReader(p){if(p.ui?.shop==='library-read')p.ui=p.ui.libraryReturn||null;}
export function readLibraryLoan(p,id,back=p.ui){const b=portableLibraryBook(id);if(!b||!(libraryState(p).loans.includes(b.id)||libraryState(p).ownedBooks.includes(b.id))||!has(p,b.itemId))return false;p.ui={shop:'library-read',ownerDevice:p.device,libraryBook:b.id,libraryMode:libraryReadingMode(p),libraryReturn:back,index:0};p.charge=0;return true;}
