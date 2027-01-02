import {drawBoard} from './board.mjs';
import {drawBoardEmblem} from './board-emblem.mjs';
import {drawAnimalPawn} from './board-art.mjs';
import {drawForestTree} from './forest-tree-art.mjs';
const W=176,H=238;
const pixel=(c,color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function disc(c,x,y,r,ink){
 for(let j=-r;j<=r;j++){const n=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));pixel(c,ink,x-n,y+j,n*2+1,1);}
}
function polygon(c,color,pts){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function die(c,x,y,n,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 const r=(ink,a,b,w,h)=>pixel(c,ink,a,b,w,h);
 r('#332920',-1,1,15,14);r('#785338',0,4,13,12);r('#bd8f56',1,4,12,10);r('#f5db9f',0,0,12,12);
 r('#fff4cb',1,0,10,1);r('#fff4cb',0,1,1,9);r('#dbad72',11,1,1,10);r('#b0804d',1,11,10,1);
 const p=[[2,2],[8,8],[8,2],[2,8],[5,5],[2,5],[8,5]],ids=n===3?[0,1,4]:n===5?[0,1,2,3,4]:n===6?[0,1,2,3,5,6]:[4];
 for(const i of ids){const [a,b]=p[i];r('#634033',a,b,2,2);r('#956747',a,b,1,1);}
 c.restore();
}
const lion=[
 '....mm...mm.....','...mmGmmmGmm....','..mGGGggGGGGm...','.mGgggGGGgggGm..',
 '.mGggFFFGgggGm..','mGggFFfFFggGgm..','mGgFfKfKfFgGGm..','mGgFFfffFFgGGm..',
 '.mGGFffNFFgGm...','.mGgFCCCFFgGm...','..mGgCWCggGm....','...mGGggGGm.....',
 '....mmmmmm......','.....mmmm.......'
];
function lionIcon(c,x,y){
 const colors={m:'#623a30',G:'#ab6435',g:'#d38d43',F:'#edb85f',f:'#ffd991',K:'#392927',N:'#4a302d',C:'#f6dfb3',W:'#fff3d1'};
 for(const [j,row] of lion.entries())for(let i=0;i<row.length;i++)if(colors[row[i]])pixel(c,colors[row[i]],x+i*1.6,y+j*1.6,2,2);
}
export function drawRulesIcon(c,type,x,y){
 if(type==='discovery'){drawBoardEmblem(c,type,x+9,y+1,4);return;} // exact original center seal.
 if(type==='dice'){die(c,x-5,y-10,5,1);die(c,x+8,y-3,3,1);return;}
 if(type==='lion'){lionIcon(c,x-4,y-12);return;}
 // A small golden enamel warning sign, matching the other board icons.
 polygon(c,'#6b4429',[[x+9,y-13],[x+20,y-7],[x+20,y+7],[x+9,y+13],[x-2,y+7],[x-2,y-7]]);
 polygon(c,'#e5a85a',[[x+9,y-11],[x+18,y-6],[x+18,y+6],[x+9,y+11],[x,y+6],[x,y-6]]);
 pixel(c,'#fff2b8',x+2,y-6,2,7);pixel(c,'#704126',x+7,y-7,4,10);pixel(c,'#704126',x+7,y+5,4,3);
}
let landscape;
function backdrop(){
 if(landscape)return landscape;
 landscape=document.createElement('canvas');landscape.width=W;landscape.height=H;
 const c=landscape.getContext('2d');c.imageSmoothingEnabled=false;
 const sky=['#102535','#142e3c','#1b3a46','#28515a','#396765','#5c8271'];
 for(let i=0;i<6;i++)pixel(c,sky[i],0,i*24,W,24);
 // Fine deterministic hand-pixelled horizon, stars and warm harvest moon.
 for(let i=0;i<75;i++){const x=(i*67+17)%W,y=(i*i*13+9)%105;pixel(c,i%8===0?'#e3c88e':'#a3b7b0',x,y,1,1);}
 for(const [x,y] of [[43,27],[125,49],[151,18]]){pixel(c,'#d7d9ba',x-2,y,5,1);pixel(c,'#f7e6b6',x,y-2,1,5);}
 for(const [r,color] of [[39,'#52726d'],[33,'#7d9177'],[26,'#dfbd82'],[23,'#f7d79a'],[21,'#ffefba']])disc(c,89,48,r,color);
 for(const [x,y,r] of [[79,39,4],[96,48,5],[84,62,3],[101,30,2]])disc(c,x,y,r,'#e9cc94');
 polygon(c,'#365a5b',[[0,95],[25,76],[44,83],[63,68],[89,91],[115,71],[142,83],[176,66],[176,151],[0,151]]);
 polygon(c,'#25464a',[[0,113],[25,92],[48,108],[72,94],[96,112],[123,88],[146,102],[176,91],[176,151],[0,151]]);
 // Reuse the native game's hand-pixelled tree species and trunk rigs.
 const tree=(x,y,size,kind,seed)=>drawForestTree(c,{kind:'tree',treeType:kind,x,y,rootY:y,size,seed,procedural:true},0,{time:0,sky:{elapsed:330},weather:{type:'clear'},players:[]});
 for(const [x,y,z,t,s] of [[15,135,42,'pine',43],[45,142,50,'pine',98],[130,140,45,'pine',77],[164,133,54,'pine',89]])tree(x,y,z,t,s);
 pixel(c,'#17343977',0,75,W,84);
 for(const [x,y,z,t,s] of [[5,168,66,'oak',117],[174,162,69,'maple',139],[29,167,43,'pine',43],[148,168,47,'pine',82]])tree(x,y,z,t,s);
 pixel(c,'#10292788',0,142,W,96);
 polygon(c,'#183b36',[[0,166],[28,157],[74,168],[111,155],[156,163],[176,156],[176,238],[0,238]]);
 for(let i=0;i<150;i++){const x=(i*61+3)%W,y=164+(i*83)%72;pixel(c,['#21473d','#31594b','#3d6251','#152f2d'][i%4],x,y,1+i%4,1);}
 for(const [x,y] of [[9,207],[21,225],[150,213],[169,228],[35,230],[134,233]]){pixel(c,'#7aa28b',x,y-4,1,5);pixel(c,'#426e53',x-2,y-1,5,1);pixel(c,'#d5bd73',x,y-5,2,2);}
 // Sturdy timber board table, with copper trim and legs in the clearing.
 pixel(c,'#0c1f23',17,209,142,8);pixel(c,'#0f2427',28,211,120,7);
 for(const x of [27,139]){pixel(c,'#3c2b24',x,183,11,33);pixel(c,'#9a653c',x+2,183,7,32);pixel(c,'#d3a062',x+2,183,2,27);}
 pixel(c,'#533724',11,115,154,88);pixel(c,'#bc854c',11,115,154,5);
 pixel(c,'#774a2e',11,196,154,9);pixel(c,'#d0a163',14,196,148,2);
 for(let i=15;i<161;i+=13)pixel(c,'#98643e',i,202,9,1);
 return landscape;
}
const preview={environment:'forest',generatedEnvironment:'forest',players:[],current:null,roll:null,event:null};
export function drawInvitationIllustration(c){
 c.save();c.beginPath();c.rect(0,0,W,H);c.clip();c.drawImage(backdrop(),0,0);
 c.save();c.translate(88,155);c.scale(.51,.46);drawBoard(c,preview,0);c.restore();
 // Actual board lion pawn, and two bevelled physical dice in the foreground.
 drawAnimalPawn(c,44,182,'lion',0,'#c6a35e',23);
 die(c,79,184,5,1.1);die(c,94,191,3,1.05);
 for(const [x,y] of [[19,122],[157,119],[115,107],[66,111]]){pixel(c,'#d9ebc0',x-2,y,5,1);pixel(c,'#f5e0a0',x,y-2,1,5);}
 c.restore();
}
