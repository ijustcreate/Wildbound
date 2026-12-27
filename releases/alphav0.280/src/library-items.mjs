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
 const raw=book.coverColor||'#74513d',base=/^#[0-9a-f]{6}$/i.test(raw)?raw:'#74513d',dark=color(base,.52),mid=color(base,.85),light=color(base,1.25),gold='#d9b676',glow='#f0d8a0';
 put(4,3,15,19,'#292421');put(3,4,16,16,dark);put(5,3,13,17,mid);
 put(8,19,11,2,'#bd9f77');put(7,18,12,2,'#e1cda8');put(8,19,10,1,'#f4e4bc');put(17,18,2,2,'#aa926b');
 put(5,3,13,14,base);put(6,4,12,1,light);put(18,5,1,12,dark);put(6,5,1,12,light);put(5,18,13,1,dark);
 put(8,6,8,1,gold);put(8,15,8,1,gold);put(8,7,1,8,mid);put(15,7,1,8,mid);
 const motif=book.motif||'star',mask={
 bat:['100001','110011','111111','011110','001100','000000'],
 lightning:['000110','001100','011000','011110','000110','001100'],
 mirror:['011110','110011','100001','100001','110011','011110'],
 star:['001100','001100','111111','011110','011110','110011'],
 laurel:['100001','010010','110011','010010','011110','001100'],
 hourglass:['111111','010010','001100','001100','010010','111111'],
 quill:['000011','000110','001110','011100','011000','110000'],
 flower:['001100','010010','110011','010010','001100','001100'],
 rose:['011110','110011','111111','011110','001100','011000'],
 flame:['001000','001100','010110','110011','110111','011110']
 }[motif]||['001100','011110','111111','011110','001100','000000'];
 mask.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')put(9+x,8+y,1,1,y<3?glow:gold);}));
 put(4,5,2,1,gold);put(4,15,2,1,gold);put(4,17,2,1,mid);return grid;
}
const card={name:'Library Card',stack:1,libraryCard:true,supplyOnly:true,questReward:true,sellPrice:0,rarity:'common',color:'#c9c4a2',description:'Membership of both libraries. Two books at a time, free of charge.',artPixels:art(null)};
export const LIBRARY_ITEMS=Object.fromEntries([[LIBRARY_CARD,card],...PORTABLE_LIBRARY_BOOKS.map(b=>[b.itemId,{name:b.title,stack:1,libraryBook:true,supplyOnly:true,questReward:true,sellPrice:0,rarity:'common',color:b.coverColor,description:b.author+' · '+b.description+' Borrowed from the library. Use to read. Return at either library.',artPixels:art(b)}])]);
