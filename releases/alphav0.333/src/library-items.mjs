import {bookBindingPixels} from './book-bindings.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
export const LIBRARY_CARD='library_card';
export const libraryBookItem=type=>portableLibraryBook(type);
export const libraryItem=type=>type===LIBRARY_CARD||!!libraryBookItem(type);
const color=(hex,factor)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*factor))).toString(16).padStart(2,'0')).join('');
// 24x24 native inventory pixels, upper-left lamplight, ivory paper, leather spine and distinct cover stamp.
function art(book){
 const grid=Array(576).fill(null),put=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&j>=0&&i<24&&j<24)grid[j*24+i]=c;};
 if(!book){
  put(3,6,18,12,'#352f28');put(4,5,16,14,'#3a554d');put(4,6,16,11,'#b8b390');put(5,7,14,9,'#e7d7aa');put(5,7,14,1,'#f4e9c9');put(5,15,14,1,'#9e9679');
  put(6,9,4,5,'#4c7263');put(7,9,2,1,'#dbc478');put(7,11,2,2,'#d4c9a1');put(11,9,7,1,'#625b48');put(11,11,6,1,'#95876a');put(11,13,4,1,'#95876a');return grid;
 }
 return bookBindingPixels(book);
}
const card={name:'Library Card',stack:1,libraryCard:true,supplyOnly:true,questReward:true,sellPrice:0,rarity:'common',color:'#c9c4a2',description:'Membership of both libraries. Two books at a time, free of charge.',artPixels:art(null)};
export const LIBRARY_ITEMS=Object.fromEntries([[LIBRARY_CARD,card],...PORTABLE_LIBRARY_BOOKS.map(b=>[b.itemId,{name:b.title,stack:1,libraryBook:true,supplyOnly:true,questReward:true,sellPrice:0,rarity:'common',color:b.coverColor,description:b.author+' · '+b.description+' Borrowed from the library. Use to read. Return at either library.',artPixels:art(b)}])]);
