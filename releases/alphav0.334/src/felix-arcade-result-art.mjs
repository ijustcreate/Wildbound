// Small original, hand-clustered native pixel emblems for the arcade's
// terminal cards. No title-screen render, asset fetch or per-frame animation.
const themes={
 'frog-crossing':['FROG CROSSING','#253f42','#486f50','#c4e58b','#e5b879','frog'],
 'star-runner':['STAR RUNNER','#242b49','#4f517b','#acd5ef','#f0af80','starship'],
 'sky-squadron':['DRAGON RIDERS','#24464b','#46786d','#b5dfab','#e3bb7d','dragon'],
 'sky-plane':['SKY SQUADRON','#273c50','#55748a','#c0dbe5','#f1ce91','plane'],
 'midnight-hunt':['MIDNIGHT HUNT','#242736','#514767','#c4badf','#f4ca8c','moon'],
 'ghost-maze':['GHOST MAZE','#203c3e','#3a6462','#b8e2b9','#d9aa80','ghost'],
 'burrow-blitz':['BURROW BLITZ','#49372f','#78513c','#f0c789','#c5da9e','mine'],
 'bubble-burrow':['BUBBLE BURROW','#29424e','#4b7084','#b4e8e6','#eabe99','bubble'],
 'crystal-stack':['CRYSTAL STACK','#27384e','#53628b','#b7e6e6','#dbb1eb','crystal'],
 'ironwood-siege':['IRONWOOD SIEGE','#423948','#735767','#d9b8a2','#f0d490','shield'],
 'underhold':['UNDERHOLD','#39283e','#674361','#d9aed8','#e7bf81','heart'],
 'legendary-frontier':['LEGENDARY FRONTIER','#34473e','#637755','#def0a5','#e9c284','keep'],
 'ember-vanguard':['EMBER VANGUARD','#4d303b','#925654','#ffc58e','#e0dca0','flame'],
 'wilds-duel':['WILDS DUEL','#46323e','#845267','#eabcb0','#f3cf8a','duel'],
 'wildbound-rally':['WILDBOUND RALLY','#354444','#687a69','#deebac','#e8b57d','car'],
 'broom-rally':['WILDBOUND BROOMSTICK RALLY','#314555','#636c91','#d1caf6','#f2d4a0','broom'],
 'wildwest-pinball':['WILD WEST PINBALL','#4a3830','#8a6547','#f6d2a1','#c5dbbc','western'],
 'jungle-temple-pinball':['JUNGLE TEMPLE PINBALL','#29443b','#53795d','#cce9a6','#e6bd83','temple'],
 'arcade-chess':['CHESS','#344849','#667d70','#e8e5ba','#d6a778','chess'],
 'wizard-chess':["WIZARD'S CHESS",'#383650','#655e88','#d6ccf6','#e7bd83','wizard'],
 'prize-claw':['PRIZE CLAW','#44354d','#775a81','#e3bde6','#eac58a','claw'],
};
export function arcadeResultTheme(id,model={}){
 const key=id==='sky-squadron'&&model.visualTheme!=='dragons'&&model.visualTheme!=null?'sky-plane':
 id==='wildbound-rally'&&model.visualTheme==='brooms'?'broom-rally':
 id==='arcade-chess'&&model.visualTheme==='wizard'?'wizard-chess':id;
 const [title,base,mid,light,gold,emblem]=themes[key]||[model.title||'ARCADE','#293f48','#536a70','#c5ddcc','#eac58a','starship'];
 return {key,title,base,mid,light,gold,emblem};
}
const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const poly=(c,points,color)=>{
 c.fillStyle=color;const top=Math.floor(Math.min(...points.map(p=>p[1]))),bottom=Math.ceil(Math.max(...points.map(p=>p[1])));
 for(let y=top;y<bottom;y++){const hit=[];for(let i=0,j=points.length-1;i<points.length;j=i++){const [ax,ay]=points[j],[bx,by]=points[i];if((ay>y+.5)!==(by>y+.5))hit.push(ax+(y+.5-ay)*(bx-ax)/(by-ay));}hit.sort((a,b)=>a-b);for(let i=0;i+1<hit.length;i+=2)c.fillRect(Math.ceil(hit[i]-.5),y,Math.max(0,Math.ceil(hit[i+1]-.5)-Math.ceil(hit[i]-.5)),1);}
};
const ink='#182330',shade='#24313a',sun='#fff1c2';
function disc(c,x,y,radius,color){for(let dy=-radius;dy<=radius;dy++){const w=Math.floor(Math.sqrt(radius*radius-dy*dy));r(c,x-w,y+dy,w*2+1,1,color);}}
function spark(c,x,y,color){r(c,x-2,y,5,1,color);r(c,x,y-2,1,5,color);}
function shield(c,x,y,col,edge){poly(c,[[x-10,y-10],[x+10,y-10],[x+10,y+3],[x,y+13],[x-10,y+3]],ink);poly(c,[[x-8,y-8],[x+8,y-8],[x+8,y+2],[x,y+10],[x-8,y+2]],col);r(c,x-7,y-7,14,2,edge);r(c,x-2,y-5,4,12,edge);r(c,x-5,y-1,10,3,edge);}
function crystal(c,x,y,s,col,hi){poly(c,[[x,y-s*2],[x+s,y-s],[x+s,y+s],[x,y+s*2],[x-s,y+s],[x-s,y-s]],ink);poly(c,[[x,y-s*2+2],[x+s-1,y-s],[x+s-1,y+s],[x,y+s*2-2]],col);poly(c,[[x,y-s*2+2],[x-s+1,y-s],[x-s+1,y+s],[x,y+s*2-2]],hi);r(c,x-1,y-s+1,1,s*2,sun);}
export function drawArcadeResultBadge(c,theme,mode){
 const {base,mid,light,gold,emblem}=theme,lost=mode==='lost';
 r(c,0,0,56,34,ink);r(c,2,2,52,30,base);r(c,3,3,50,2,mid);
 // Offset star/torch highlights and clustered floor shadows create readable
 // silhouettes even on a 33px-wide party-board badge.
 for(let i=0;i<3;i++){let y=8+i*7;r(c,4+(i%2)*4,y,5,1,mid);r(c,43-(i%2)*5,y+3,6,1,mid);}
 r(c,8,28,40,2,shade);r(c,16,26,24,2,ink);
 switch(emblem){
 case 'frog':
  r(c,4,21,48,8,'#416f72');for(const [x,y,w]of [[6,23,8],[38,24,10],[13,29,5]])r(c,x,y,w,1,'#7eb5a0');
  poly(c,[[11,25],[17,21],[38,21],[45,25],[38,29],[17,29]],'#344f3e');poly(c,[[15,24],[21,20],[35,20],[42,24],[36,27],[21,27]],'#70984f');
  r(c,17,18,9,6,'#34563f');r(c,30,18,9,6,'#34563f');r(c,21,11,14,12,ink);r(c,18,13,20,8,'#4e8147');r(c,21,11,14,11,'#74a756');r(c,23,18,10,5,'#c1d77d');
  r(c,19,9,7,7,ink);r(c,30,9,7,7,ink);r(c,20,10,5,5,'#9dc86a');r(c,31,10,5,5,'#9dc86a');
  if(lost){r(c,21,12,3,1,ink);r(c,32,12,3,1,ink);r(c,26,19,4,1,'#628f4b');}else{r(c,22,11,2,3,ink);r(c,33,11,2,3,ink);r(c,27,17,3,1,ink);spark(c,44,8,gold);}
  r(c,16,23,8,2,'#b5cf77');r(c,32,23,8,2,'#b5cf77');break;
 case 'starship':
  for(const [x,y]of [[10,8],[40,9],[7,18],[47,19]])r(c,x,y,1,1,light);
  poly(c,[[28,5],[35,17],[45,23],[45,27],[32,23],[24,23],[11,27],[11,23],[21,17]],ink);poly(c,[[28,7],[33,18],[40,23],[33,22],[23,22],[16,23],[23,18]],light);r(c,26,12,4,7,mid);r(c,27,12,2,3,sun);r(c,24,23,3,4,gold);r(c,29,23,3,4,gold);break;
 case 'dragon':
  poly(c,[[27,15],[12,5],[5,8],[9,20],[16,15],[20,24],[27,19]],ink);poly(c,[[24,15],[12,7],[8,9],[10,17],[16,13],[20,20]],mid);
  poly(c,[[29,15],[44,5],[51,8],[47,20],[40,15],[36,24],[29,19]],ink);poly(c,[[32,15],[44,7],[48,9],[46,17],[40,13],[36,20]],light);
  poly(c,[[24,12],[32,10],[38,16],[31,27],[35,30],[25,29],[22,24],[23,19]],ink);poly(c,[[25,12],[31,12],[35,16],[29,25],[25,26],[24,21]],mid);r(c,30,15,3,2,gold);r(c,26,9,2,5,light);r(c,30,8,2,5,light);break;
 case 'plane':
  poly(c,[[26,6],[30,6],[32,16],[47,22],[47,25],[32,23],[31,28],[25,28],[24,23],[9,25],[9,22],[24,16]],ink);poly(c,[[27,7],[29,7],[30,17],[45,23],[31,21],[29,26],[27,26],[25,21],[11,23],[26,17]],light);r(c,27,12,2,4,mid);r(c,18,21,4,2,gold);r(c,34,21,4,2,gold);r(c,21,6,14,1,gold);break;
 case 'moon':
  disc(c,28,16,10,'#d6d7b6');disc(c,32,13,8,base);r(c,8,25,40,2,ink);poly(c,[[12,24],[18,12],[24,24]],mid);poly(c,[[36,24],[42,10],[48,24]],mid);spark(c,13,9,light);spark(c,43,6,gold);r(c,25,22,5,6,'#767780');r(c,24,22,7,2,'#a7a4a2');break;
 case 'ghost':
  poly(c,[[20,9],[36,9],[41,16],[41,27],[34,23],[29,28],[22,23],[15,27],[15,16]],ink);poly(c,[[21,11],[35,11],[39,16],[39,23],[34,21],[28,25],[22,21],[17,24],[17,16]],light);r(c,21,13,5,6,sun);r(c,31,13,5,6,sun);r(c,24,15,2,3,mid);r(c,34,15,2,3,mid);r(c,24,22,8,1,mid);break;
 case 'mine':
  for(const [x,y,col]of [[12,20,mid],[17,24,gold],[35,21,light],[41,24,mid]]){poly(c,[[x-4,y],[x,y-6],[x+5,y],[x+2,y+5],[x-3,y+5]],ink);r(c,x-2,y-2,4,3,col);}
  poly(c,[[20,25],[23,28],[35,12],[32,10]],gold);poly(c,[[15,11],[20,7],[35,7],[43,13],[42,17],[36,12],[21,12]],ink);poly(c,[[18,11],[23,9],[34,9],[40,13],[39,14],[34,11],[22,11]],light);break;
 case 'bubble':
  disc(c,29,17,12,ink);disc(c,29,17,10,light);disc(c,30,18,8,mid);r(c,21,10,5,2,sun);r(c,22,12,2,2,sun);poly(c,[[23,21],[26,14],[31,14],[35,20],[33,24],[23,24]],gold);r(c,26,17,2,2,ink);r(c,31,17,2,2,ink);disc(c,10,10,3,mid);r(c,9,8,2,1,light);disc(c,45,24,3,light);break;
 case 'crystal':
  crystal(c,18,18,5,mid,light);crystal(c,27,15,6,mid,'#9bd4d8');crystal(c,37,19,4,'#8271ad',light);spark(c,43,7,gold);break;
 case 'shield':
  shield(c,29,17,mid,light);poly(c,[[13,25],[16,28],[37,5],[34,5]],ink);poly(c,[[15,24],[16,26],[35,7],[34,7]],gold);r(c,13,22,7,2,gold);break;
 case 'heart':
  poly(c,[[16,12],[20,8],[27,8],[29,12],[33,8],[40,8],[44,12],[44,18],[30,29],[16,18]],ink);poly(c,[[18,13],[21,10],[26,10],[29,14],[34,10],[39,10],[42,13],[42,17],[30,27],[18,17]],mid);r(c,22,12,4,2,light);r(c,34,12,4,2,light);if(lost)poly(c,[[30,10],[27,17],[32,18],[28,24],[30,28],[35,18],[30,16]],ink);else spark(c,30,18,light);break;
 case 'keep':
  r(c,13,13,30,14,ink);r(c,15,15,26,10,mid);for(const x of [14,22,32,40]){r(c,x,9,5,5,ink);r(c,x+1,10,3,4,light);}r(c,24,19,8,8,ink);r(c,27,21,2,6,gold);r(c,28,5,1,11,light);poly(c,[[29,5],[42,5],[39,9],[29,9]],lost?mid:gold);break;
 case 'flame':
  poly(c,[[29,5],[34,12],[31,17],[39,13],[43,21],[37,28],[21,28],[15,21],[19,14],[20,7],[25,15]],ink);poly(c,[[29,8],[32,14],[28,19],[38,16],[40,21],[35,26],[22,26],[18,21],[21,12],[25,18]],mid);poly(c,[[27,17],[34,21],[31,26],[24,26],[22,21]],gold);r(c,27,22,3,3,sun);break;
 case 'duel':
  for(const [x,col]of [[11,gold],[29,light]]){poly(c,[[x,11],[x+11,8],[x+16,13],[x+16,21],[x+10,26],[x+4,24],[x+1,19]],ink);poly(c,[[x+2,12],[x+11,10],[x+14,14],[x+14,20],[x+10,24],[x+5,22],[x+3,18]],col);r(c,x+6,11,6,2,sun);r(c,x+4,20,8,3,mid);}spark(c,28,9,light);break;
 case 'car':
  r(c,8,24,40,2,mid);for(const x of [8,21,34])r(c,x,27,8,1,gold);
  poly(c,[[12,18],[19,12],[34,12],[41,18],[45,18],[45,24],[11,24]],ink);poly(c,[[14,18],[20,14],[33,14],[38,18],[43,19],[43,22],[13,22]],light);r(c,22,14,10,4,mid);r(c,15,19,26,2,gold);disc(c,18,24,4,ink);disc(c,38,24,4,ink);disc(c,18,24,2,mid);disc(c,38,24,2,mid);break;
 case 'broom':
  poly(c,[[7,23],[14,19],[23,18],[19,27],[14,30],[6,27]],ink);poly(c,[[8,24],[15,21],[20,20],[17,26],[13,28]],gold);r(c,10,24,8,1,light);poly(c,[[20,22],[22,24],[48,11],[46,10]],gold);poly(c,[[22,10],[28,7],[33,10],[34,16],[29,20],[23,18]],ink);r(c,25,11,6,6,mid);r(c,26,8,4,4,gold);poly(c,[[25,17],[34,13],[36,15],[30,21]],light);spark(c,8,14,light);spark(c,43,21,gold);break;
 case 'western':case 'temple':
  if(emblem==='temple'){poly(c,[[8,15],[28,5],[48,15]],mid);r(c,15,14,26,5,light);r(c,20,17,16,9,mid);}else{poly(c,[[8,15],[22,8],[34,8],[48,15]],gold);r(c,16,12,24,3,mid);}
  poly(c,[[12,23],[15,20],[27,25],[24,28]],ink);poly(c,[[44,23],[41,20],[29,25],[32,28]],ink);poly(c,[[14,23],[16,22],[25,25],[24,26]],light);poly(c,[[42,23],[40,22],[31,25],[32,26]],light);disc(c,28,17,5,ink);disc(c,28,17,4,'#b7c3c3');r(c,26,14,2,2,sun);break;
 case 'chess':case 'wizard':
  for(let y=20;y<31;y+=4)for(let x=8;x<48;x+=5)r(c,x,y,5,4,(x/5+y/4)%2<1?mid:base);
  poly(c,[[19,27],[19,23],[23,20],[22,13],[19,9],[19,6],[25,6],[25,10],[31,10],[31,6],[37,6],[37,9],[34,13],[33,20],[37,23],[37,27]],ink);poly(c,[[21,25],[21,23],[25,20],[24,13],[21,8],[23,8],[25,12],[31,12],[33,8],[35,8],[32,13],[31,20],[35,23],[35,25]],light);r(c,25,15,6,7,gold);if(emblem==='wizard'){spark(c,15,9,gold);spark(c,43,11,light);}break;
 case 'claw':
  r(c,27,3,2,8,light);r(c,21,11,14,4,mid);poly(c,[[21,13],[15,17],[15,23],[19,23],[19,18],[24,16]],light);poly(c,[[35,13],[41,17],[41,23],[37,23],[37,18],[32,16]],light);poly(c,[[23,21],[33,21],[36,24],[35,30],[21,30],[20,24]],ink);r(c,23,23,10,5,gold);r(c,27,22,2,7,sun);break;
 }
 // Status is a small corner mark, not a red tint that obscures the art.
 r(c,47,3,6,6,ink);r(c,48,4,4,4,lost?'#cc887d':gold);r(c,49,5,2,2,lost?'#543b42':sun);
}
