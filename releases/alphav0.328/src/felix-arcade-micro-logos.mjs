// Micro logo palettes and iconography redrawn from approved generated marquee atlas. 19×5 logical pixels, no subpixel texture.
const TILES={"star-runner":["SR","#111044","#ffefcc","#f53f3a",["0001000","0011100","1111110","0111110","0100010"]],"midnight-hunt":["MH","#15134a","#ac8af4","#ffdf8f",["0011100","0110000","1100010","1110110","0111100"]],"crystal-stack":["CS","#1c0739","#ffce00","#db67ef",["0011000","0111100","0011000","0001110","0001110"]],"ironwood-siege":["IS","#082318","#c4db95","#e9d3aa",["0011100","0111110","0101010","0011100","0001000"]],"burrow-blitz":["BZ","#311408","#ffe7b1","#d87d40",["0011100","0011100","0001000","0001110","0000010"]],"bubble-burrow":["BB","#21113e","#6afac5","#b194ed",["0011000","0100100","0100110","0011001","0000110"]],"underhold":["UH","#24140e","#ead8ac","#9c6152",["0001000","0011100","0111110","0100010","0100010"]],"frog-crossing":["FC","#102a10","#bdf608","#7bdf41",["0100010","0111110","1101011","0111110","0100010"]],"wilds-duel":["WD","#151018","#ff384d","#efc9ac",["0001000","1001001","0101010","0011100","0100010"]],"wildbound-rally":["WR","#10101a","#fff6de","#f65d40",["0011100","0111110","1111111","1011101","0100010"]],"broomstick-rally":["BR","#211044","#ffce29","#20f6bd",["0000010","0000100","0001000","1110000","1100000"]],"dragon-riders":["DR","#171329","#ffce20","#e66a42",["1110111","0111110","0011100","0001100","0001000"]],"sky-squadron":["SS","#081b42","#fff2d5","#6bb8ef",["0001000","0001000","1111111","0011100","0010100"]],"prize-claw":["PC","#28102b","#ff4094","#86f2ed",["0001000","0011100","0101010","0100010","0010100"]],"ember-vanguard":["EV","#102519","#f5be66","#f66535",["0001000","0011000","0110100","0111100","0011000"]],"legendary-frontier":["LF","#111d35","#83a5d5","#ffdd9b",["0001000","0011100","0111110","0101010","0101010"]],"arcade-chess":["CH","#1a161a","#ffe6ac","#bc9561",["0011100","0001000","0011100","0011100","0111110"]],"ghost-maze":["GM","#111333","#62f6ff","#f6d552",["0011100","0111110","0101010","0111110","0101010"]],"air-hockey":["AH","#07204b","#fff2d5","#6affef",["0000000","0110000","1110110","0110110","0000000"]],"wildwest-pinball":["WP","#31150e","#f66110","#ffdd9b",["0011100","0111110","1111111","0011100","0001000"]],"jungle-temple-pinball":["JP","#092313","#7fd469","#efc063",["0001000","0011100","0111110","0101010","1111111"]],"skee-ball":["SB","#461015","#ffe9ae","#ff8b3c",["0011100","0111110","0101010","0111110","0011100"]]};
const GLYPH={"A":"010101111101101","B":"110101110101110","C":"011100100100011","D":"110101101101110","E":"111100110100111","F":"111100110100100","G":"011100101101011","H":"101101111101101","I":"111010010010111","J":"001001001101010","L":"100100100100111","M":"101111111101101","N":"101111111111101","P":"110101110100100","R":"110101110101101","S":"011100010001110","U":"101101101101111","V":"101101101101010","W":"101101111111101","Z":"111001010100111"};

export function cabinetLogoKey(o){
 if(o.id==='sky-squadron')return o.visualTheme==='planes'?'sky-squadron':'dragon-riders';
 if(o.id==='wildbound-rally'&&o.visualTheme==='brooms')return 'broomstick-rally';
 return o.id==='skee-ball-2'?'skee-ball':o.id;
}
export function paintMicroCabinetLogo(c,key,point){
 const tile=TILES[key];if(!tile)return false;
 const [name,bg,ink,accent,icon]=tile;
 for(let y=0;y<5;y++)for(let x=0;x<19;x++)point(x,y,bg);
 for(let y=0;y<5;y++)for(let x=0;x<7;x++)if(icon[y][x]==='1')point(x+1,y,y<2?accent:ink);
 for(let i=0;i<2;i++){const g=GLYPH[name[i]];if(!g)continue;for(let y=0;y<5;y++)for(let x=0;x<3;x++)if(g[y*3+x]==='1')point(10+i*4+x,y,ink);}
 point(18,1,accent);point(18,3,accent);return true;
}
// Match the original front-panel projection (.57 height squash; z=44..48).
// Dir 0, 1, 7 expose its face; the rear and side never receive a decal.
export function paintProjectedCabinetLogo(c,key,dir,x,y,px){
 const a=(dir|0)*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 if(co<=.5)return false;
 return paintMicroCabinetLogo(c,key,(u,v,col)=>px(c,col,x+(u-9)*co-9.6*si,y+((u-9)*si+9.6*co)*.57-(48-v)));
}
