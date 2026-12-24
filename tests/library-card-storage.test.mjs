import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {give,take} from '../src/items.mjs';
import {LIBRARY_CARD} from '../src/library-items.mjs';
import {hasLibraryCard,cardStorageOwnedBy,libraryTransferAllowed,libraryState,prepareLibraryVisit,borrowLibraryBook,returnLibraryBook,currentLibraryLoans,libraryPage,libraryBookmark,libraryReadProgress,libraryReadingMode} from '../src/library-loans.mjs';
import {PORTABLE_LIBRARY_BOOKS as books} from '../src/portable-library-catalog.mjs';
import {transferBatch} from '../src/field-systems.mjs';
const count=(list,type)=>list.filter(i=>i?.type===type).reduce((n,i)=>n+i.qty,0);
function fixture(){
 const g=new Game(()=>.5,{deferWorld:true});g.persist=()=>{};g.onSound=()=>{};g.message=()=>{};
 const a=g.addPlayer('keyboard','Reader'),b=g.addPlayer('pad:1','Friend');
 a.inventory=[];b.inventory=[];a.chests=[[],[],[]];b.chests=[[],[],[]];g.sharedStash=[];
 g.portals=[{id:'private-a',owner:a.id},{id:'private-b',owner:b.id}];
 return {g,a,b};
}
function cardIndex(p){return p.inventory.findIndex(i=>i?.type===LIBRARY_CARD);}
test('membership derives from own backpack, each private chest, starter chest, bank lockbox and own recovery',()=>{
 const {g,a,b}=fixture();
 a.starterChest=[];a.field.overflow=[];a.npcQuests={gringottsLockbox:{items:[]}};
 for(const storage of [a.inventory,...a.chests,a.starterChest,a.field.overflow,a.npcQuests.gringottsLockbox.items]){
  give(storage,LIBRARY_CARD);assert.equal(hasLibraryCard(a),true);assert.equal(libraryState(a).card,true);
  assert.equal(hasLibraryCard(b),false);assert.equal(borrowLibraryBook(g,b,books[0].id).ok,false);
  prepareLibraryVisit(g,a,'castle',true);assert.equal(count(storage,LIBRARY_CARD),1);
  if(storage!==a.inventory)assert.equal(count(a.inventory,LIBRARY_CARD),0);
  take(storage,LIBRARY_CARD);assert.equal(hasLibraryCard(a),false);assert.equal(libraryState(a).card,false);
 }
});
test('private card can be deposited by real inventory action, checked against both librarians and withdrawn by drag transfer',()=>{
 const {g,a}=fixture();prepareLibraryVisit(g,a,'tunnel',true);a.room='private-a';
 a.ui={panel:'pack',index:cardIndex(a),storage:1};
 assert.equal(cardStorageOwnedBy(g,a),true);
 g.inventoryAction(a,'store');
 assert.equal(count(a.inventory,LIBRARY_CARD),0);assert.equal(count(a.chests[1],LIBRARY_CARD),1);
 assert.equal(hasLibraryCard(a),true);assert.ok(borrowLibraryBook(g,a,books[0].id).ok);
 prepareLibraryVisit(g,a,'castle',true);assert.equal(count(a.inventory,LIBRARY_CARD),0);
 const index=a.chests[1].findIndex(i=>i?.type===LIBRARY_CARD);
 assert.ok(g.moveInventoryItem(a,{mode:'chest',index},{mode:'pack',index:3}));
 assert.equal(count(a.chests[1],LIBRARY_CARD),0);assert.equal(count(a.inventory,LIBRARY_CARD),1);
 a.ui={panel:'pack',index:cardIndex(a),storage:2};assert.ok(g.moveInventoryItem(a,{mode:'pack',index:cardIndex(a)},{mode:'chest',index:0}));
 assert.equal(count(a.chests[2],LIBRARY_CARD),1);a.ui={panel:'chest',index:0,storage:2};g.inventoryAction(a,'use');
 assert.equal(count(a.chests[2],LIBRARY_CARD),0);assert.equal(count(a.inventory,LIBRARY_CARD),1);
});
test('card remains valid stored in starter chest by real inventory action',()=>{
 const {g,a}=fixture();prepareLibraryVisit(g,a,'tunnel',true);a.room=null;
 a.ui={panel:'pack',index:cardIndex(a),storage:'starter'};g.inventoryAction(a,'store');
 assert.equal(count(a.inventory,LIBRARY_CARD),0);assert.equal(count(a.starterChest,LIBRARY_CARD),1);
 assert.equal(hasLibraryCard(a),true);assert.ok(borrowLibraryBook(g,a,books[0].id).ok);
});
test('guests cannot borrow, deposit or withdraw with another character card; shared stash never validates',()=>{
 const {g,a,b}=fixture();prepareLibraryVisit(g,a,'tunnel',true);a.room='private-a';b.room='private-a';a.field.access='shared';
 a.ui={panel:'pack',index:cardIndex(a),storage:0};g.inventoryAction(a,'store');assert.equal(count(a.chests[0],LIBRARY_CARD),1);
 b.ui={panel:'chest',index:0,storage:0};assert.equal(cardStorageOwnedBy(g,b),false);
 g.inventoryAction(b,'use');assert.equal(count(b.inventory,LIBRARY_CARD),0);assert.equal(count(a.chests[0],LIBRARY_CARD),1);
 assert.equal(g.moveInventoryItem(b,{mode:'chest',index:0},{mode:'pack',index:0}),false);
 assert.equal(borrowLibraryBook(g,b,books[1].id).ok,false);
 prepareLibraryVisit(g,b,'tunnel',true);b.ui={panel:'pack',index:cardIndex(b),storage:0};
 g.inventoryAction(b,'store');assert.equal(count(b.inventory,LIBRARY_CARD),1);
 assert.equal(g.moveInventoryItem(b,{mode:'pack',index:cardIndex(b)},{mode:'chest',index:0}),false);
 b.ui={panel:'pack',index:cardIndex(b),storage:'shared'};g.inventoryAction(b,'store');
 assert.equal(count(g.sharedStash,LIBRARY_CARD),0);
 assert.equal(g.moveInventoryItem(b,{mode:'pack',index:cardIndex(b)},{mode:'chest',index:0}),false);
 take(b.inventory,LIBRARY_CARD);give(g.sharedStash,LIBRARY_CARD);
 assert.equal(hasLibraryCard(b),false);assert.equal(borrowLibraryBook(g,b,books[0].id).ok,false);
});
test('Field Kit batch transfer allows own card, refuses dropping it in shared stash and loan books in chests',()=>{
 const {g,a}=fixture();prepareLibraryVisit(g,a,'tunnel',true);borrowLibraryBook(g,a,books[0].id);
 assert.equal(libraryTransferAllowed(a,{type:LIBRARY_CARD},a.inventory,g.sharedStash),false);
 transferBatch(a,a.inventory,g.sharedStash,24);assert.equal(count(a.inventory,LIBRARY_CARD),1);assert.equal(count(a.inventory,books[0].itemId),1);
 transferBatch(a,a.inventory,a.chests[0],24);assert.equal(count(a.chests[0],LIBRARY_CARD),1);assert.equal(count(a.chests[0],books[0].itemId),0);assert.equal(hasLibraryCard(a),true);
 transferBatch(a,a.chests[0],a.inventory,32);assert.equal(count(a.inventory,LIBRARY_CARD),1);
});
test('discarded card requires free replacement, retains books and bookmark, and respects two-book limit',()=>{
 const {g,a}=fixture();prepareLibraryVisit(g,a,'tunnel',true);borrowLibraryBook(g,a,books[0].id);libraryPage(a,books[0].id,10);libraryBookmark(a,books[0].id,7);libraryReadingMode(a,'ereader');
 a.ui={panel:'pack',index:cardIndex(a)};g.inventoryAction(a,'drop');
 assert.equal(count(a.inventory,LIBRARY_CARD),0);assert.equal(libraryState(a).card,false);
 assert.equal(currentLibraryLoans(a).length,1);assert.equal(libraryPage(a,books[0].id),10);assert.equal(libraryBookmark(a,books[0].id),7);assert.equal(libraryReadingMode(a),'ereader');
 prepareLibraryVisit(g,a,'castle',false);assert.equal(count(a.inventory,LIBRARY_CARD),0);assert.equal(borrowLibraryBook(g,a,books[1].id).ok,false);
 assert.match(prepareLibraryVisit(g,a,'castle',true),/free of charge/);assert.equal(count(a.inventory,LIBRARY_CARD),1);prepareLibraryVisit(g,a,'tunnel',true);assert.equal(count(a.inventory,LIBRARY_CARD),1);
 assert.ok(borrowLibraryBook(g,a,books[1].id).ok);assert.equal(borrowLibraryBook(g,a,books[2].id).ok,false);
 take(a.inventory,LIBRARY_CARD);assert.equal(libraryState(a).card,false);assert.ok(returnLibraryBook(g,a,books[0].id));assert.equal(borrowLibraryBook(g,a,books[2].id).ok,false);
});
test('reading progress keeps a highwater independent of last-opened page and bookmark, including older saves',()=>{
 const {a,b}=fixture(),id=books[0].id;
 assert.deepEqual(libraryReadProgress(a,id),{page:0,started:false,finished:false});
 libraryState(a).pages[id]=11;assert.deepEqual(libraryReadProgress(a,id),{page:11,started:true,finished:false});
 libraryPage(a,id,2);assert.equal(libraryPage(a,id),2);assert.equal(libraryReadProgress(a,id).page,11);
 libraryPage(a,id,books[0].pageCount-1);libraryBookmark(a,id,5);libraryPage(a,id,4);
 assert.equal(libraryReadProgress(a,id).finished,true);assert.equal(libraryReadProgress(a,id).page,books[0].pageCount-1);assert.equal(libraryPage(a,id),4);assert.equal(libraryBookmark(a,id),5);
 assert.equal(libraryReadProgress(b,id).started,false);
});
