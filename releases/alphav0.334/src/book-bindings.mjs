// Original 24px Wildbound bookbinding family. Upright rounded leather spine,
// warm ivory fore-edge, gilded ridges, tooling and book-specific miniature stamp.
const ramps=[
 ['#3a2c36','#69414a','#9b5b51','#c98567'],
 ['#293847','#3e586f','#6284a0','#8aaeb9'],
 ['#303d32','#466449','#6c8856','#9aaf70'],
 ['#48352d','#82603d','#b08a50','#d3b876'],
 ['#332a44','#5c486d','#8d7191','#b495af'],
 ['#3f3531','#665343','#948170','#c5ac8b']
];
const motifs={
 bat:['10001','11011','11111','01110','00100'],
 lightning:['00110','01100','11110','00110','01100'],
 mirror:['01110','11011','10001','11011','01110'],
 star:['00100','10101','01110','10101','00100'],
 laurel:['10001','11011','01010','01110','00100'],
 hourglass:['11111','01010','00100','01010','11111'],
 quill:['00011','00110','01100','11000','10000'],
 flower:['00100','01110','11111','01110','00100'],
 rose:['01110','11011','11111','01110','00100'],
 flame:['00100','01100','01010','11011','01110'],
 wand:['00001','00010','10100','01000','10000'],
 shield:['11111','10001','10101','01110','00100'],
 chalice:['11111','01110','00100','00100','01110'],
 rune:['00100','01110','10101','01110','00100'],
 heart:['01010','11111','11111','01110','00100']
};
export const bookBindingMotif=motif=>motifs[motif]||motifs.star;
const spells={
 standard_book_of_spells:{coverColor:'#99534b',motif:'star',binding:0},
 alley_battle_charms:{coverColor:'#a76b43',motif:'shield',binding:3},
 alley_efficient_casting:{coverColor:'#4d8769',motif:'wand',binding:2},
 alley_healing_charms:{coverColor:'#608ab0',motif:'heart',binding:1},
 alley_mana_runes:{coverColor:'#8872a7',motif:'rune',binding:4}
};
export const SPELLBOOK_BINDINGS=Object.freeze(spells);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
export function bookBindingPixels(book){
 const p=Array(576).fill(null),put=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&j>=0&&i<24&&j<24)p[j*24+i]=c;};
 const raw=/^#[0-9a-f]{6}$/i.test(book?.coverColor||'')?book.coverColor:'#79553b',dark=mix(raw,'#241e29',.64),mid=mix(raw,'#30252b',.22),light=mix(raw,'#ebd6a7',.22),edge=mix(raw,'#f6ddae',.42),gold='#c69b59',glow='#ebcb83',shadow='#735238';
 // Slight stepped top edge and separate dark back board: silhouette 14×21.
 put(6,1,11,1,'#28252a');put(5,2,14,1,dark);put(4,3,16,18,'#28252a');
 put(6,21,13,1,dark);put(6,22,11,1,'#28252a');
 // Rear leather board stays visible behind the cream fore-edge.
 put(16,3,3,17,mid);put(17,4,2,16,dark);
 put(13,3,5,17,'#ac936b');put(13,4,4,15,'#dac39a');put(14,4,3,14,'#f0ddaf');put(15,5,2,13,'#dfc99c');
 for(const y of [6,10,14,18])put(15,y,2,1,'#c2a67a');
 put(16,4,1,14,'#a88961');put(13,2,4,1,'#f3dfad');put(13,20,5,1,'#a98a62');
 // The rounded spine projects forward with its own upper-left highlight,
 // dark hinge and stepped headcaps. Visible bands are actual tooling.
 put(5,3,9,18,dark);put(6,3,7,18,mid);put(6,4,6,16,raw);put(6,4,1,16,light);put(7,4,1,16,edge);put(12,4,1,16,dark);
 put(5,3,9,1,light);put(5,20,9,1,dark);
 for(const y of [5,17]){put(5,y,9,2,shadow);put(6,y,7,1,gold);put(7,y,4,1,glow);put(13,y,1,1,dark);}
 // Recessed embossed medallion, neat border and title-line texture.
 put(7,8,5,8,mid);put(7,8,5,1,shadow);put(7,15,5,1,gold);
 const mask=motifs[book?.motif]||motifs.star;
 mask.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')put(7+x,9+y,1,1,y<2?glow:gold);}));
 put(8,3,3,1,edge);put(8,19,3,1,gold);put(11,20,1,1,glow);
 return p;
}
export function paintBookBinding(c,book,x=0,y=0){
 const p=bookBindingPixels(book);for(let row=0;row<24;row++){for(let col=0;col<24;){const ink=p[row*24+col];let end=col+1;while(end<24&&p[row*24+end]===ink)end++;if(ink){c.fillStyle=ink;c.fillRect(x+col,y+row,end-col,1);}col=end;}}
}
export function paintSpellbookBinding(c,type,x=0,y=0){const b=spells[type];if(!b)return false;paintBookBinding(c,b,x,y);return true;}
export function drawShelfBinding(c,x,y,w,h,index=0){
 x=Math.round(x);y=Math.round(y);w=Math.max(1,Math.round(w));h=Math.max(2,Math.round(h));const [dark,body,light,shine]=ramps[((index%ramps.length)+ramps.length)%ramps.length];
 const put=(dx,dy,a,b,ink)=>{if(a<1||b<1)return;c.fillStyle=ink;c.fillRect(x+dx,y+dy,a,b);};
 put(0,0,w,h,dark);put(1,1,w-1,h-1,body);put(1,1,1,h-2,light);
 if(w>=4){put(w-1,1,1,h-2,'#b49a72');put(w-2,1,1,1,'#e2cda3');}
 if(h>=6){put(1,2,Math.max(1,w-2),1,'#c29a5e');put(1,h-3,Math.max(1,w-2),1,'#b58c54');}
 if(w>=5&&h>=9){put(2,Math.round(h*.5),1,1,shine);put(3,Math.round(h*.5)-1,1,1,'#d0b27b');}
}
