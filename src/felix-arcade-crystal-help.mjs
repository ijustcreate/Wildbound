/** Crystal Stack help, original native mini-board artwork. The demonstrations
 * only draw scripted presentation frames; no engine, audio, credit or save
 * instance is created, and the sole presentation timer is disposed on Back.
 */
import {crystalStackCells} from './felix-arcade-crystal-stack.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

const WIDTH=120,HEIGHT=62,FRAMES=16,CELL=6;
const ink='#0b1620',paper='#f6e1b3',mint='#a6edd0',warn='#ffc49a';
// Same seven native Crystal Stack gem material ramps, intentionally
// simplified at the tiny tutorial scale instead of downscaling a game board.
const gems={
 I:['#16416a','#4da5cf','#bce9ff'],O:['#742739','#dc674d','#ffc49a'],
 T:['#40295f','#ab80ce','#e7c8ff'],S:['#135847','#49a67d','#a6edd0'],
 Z:['#78512e','#d7a04d','#ffe1a3'],J:['#633055','#c25788','#ffb9d4'],
 L:['#26396e','#6769cc','#c0c8ff']
};
const fill=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function label(c,s,x,y,color=paper){drawPixelChatText(c,s,Math.round(x-pixelChatTextWidth(s)/2),Math.round(y),color);}
function tile(c,x,y,type,ghost=false){
 const [shade,mid,light]=gems[type]||gems.T;
 if(ghost){fill(c,x+1,y+1,4,1,light);fill(c,x+1,y+4,4,1,light);fill(c,x+1,y+2,1,2,light);fill(c,x+4,y+2,1,2,light);return;}
 fill(c,x+1,y,4,6,shade);fill(c,x,y+1,6,4,shade);fill(c,x+1,y+1,4,4,mid);
 fill(c,x+1,y+1,4,1,light);fill(c,x+1,y+2,1,2,light);fill(c,x+4,y+4,1,1,shade);
}
function well(c,x,y,cols=10,rows=7){
 fill(c,x-2,y-2,cols*CELL+4,rows*CELL+4,'#456965');fill(c,x-1,y-1,cols*CELL+2,rows*CELL+2,ink);
 for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){
  fill(c,x+i*CELL,y+r*CELL,CELL-1,CELL-1,(r+i)%2?'#1b3038':'#1c3239');
 }
 return {x,y,cols,rows};
}
const normal=(type,turn=0)=>{const cells=crystalStackCells(type,turn),minX=Math.min(...cells.map(a=>a[0])),minY=Math.min(...cells.map(a=>a[1]));return cells.map(([x,y])=>[x-minX,y-minY]);};
function piece(c,w,type,turn,x,y,ghost=false){for(const [cx,cy]of normal(type,turn)){const px=x+cx,py=y+cy;if(px>=0&&px<w.cols&&py>=0&&py<w.rows)tile(c,w.x+px*CELL,w.y+py*CELL,type,ghost);}}
function row(c,w,y,gap=[],offset=0){const types=['S','J','L','O','T','Z','I'];for(let x=0;x<w.cols;x++)if(!gap.includes(x))tile(c,w.x+x*CELL,w.y+y*CELL,types[(x+offset)%types.length]);}
function arrow(c,x,y,d=1,color=mint){fill(c,x-6,y-1,9,3,color);for(let i=0;i<3;i++){const dx=d===1?3+i:-3-i;fill(c,x+dx,y-(3-i),1,(3-i)*2+1,color);}}
function downArrow(c,x,y,color=mint){fill(c,x-1,y-5,3,8,color);for(let i=0;i<3;i++)fill(c,x-(3-i),y+2+i,(3-i)*2+1,1,color);}
function star(c,x,y,color=paper){fill(c,x-2,y,5,1,color);fill(c,x,y-2,1,5,color);}
function base(c,title){
 fill(c,0,0,WIDTH,HEIGHT,'#152632');fill(c,0,0,WIDTH,1,'#536b65');fill(c,0,HEIGHT-1,WIDTH,1,'#334f50');
 fill(c,1,10,WIDTH-2,1,'#365257');label(c,title,WIDTH/2,2,paper);
}
function move(c,p){
 base(c,'MOVE + ROTATE');const w=well(c,30,15,10,7);
 row(c,w,6,[2,3,4,5,6,7],0);
 const x=[2,2,1,0,0,1,3,4,5,6,6,6,5,4,3,2][p],turn=p>=8&&p<14?1:0;
 piece(c,w,'T',turn,x,1);piece(c,w,'T',turn,x,turn===1?3:4,true);
 if(p<6)arrow(c,14,33,-1);else if(p<8||p>=14)arrow(c,106,33,1);else{fill(c,100,26,11,1,mint);fill(c,110,26,1,9,mint);fill(c,106,32,8,1,mint);fill(c,108,34,4,1,mint);fill(c,110,35,1,2,mint);label(c,'TURN',105,42,mint);}
}
function drop(c,p){
 base(c,'SLOW / SOFT / HARD');const a=well(c,18,15,5,6),b=well(c,72,15,5,6);
 const ypos=Math.min(4,Math.floor(p/3));piece(c,a,'O',0,1,ypos);if(p<12)piece(c,a,'O',0,1,4,true);
 if(p<6){piece(c,b,'I',0,.0,0);piece(c,b,'I',0,0,5,true);}
 else{piece(c,b,'I',0,0,5);if(p<9)for(let i=0;i<4;i++)fill(c,b.x+i*CELL+2,b.y+5,2,24,'#4da5cf');}
 downArrow(c,10,31,warn);downArrow(c,64,31,mint);label(c,'SOFT',33,53,mint);label(c,'HARD',87,53,mint);
}
function hold(c,p){
 base(c,'HOLD / SWAP');const w=well(c,76,14,5,7),held=well(c,7,22,5,4);
 const swapped=p>=7;
 piece(c,held,swapped?'T':'J',swapped?0:1,1,1);
 piece(c,w,swapped?'J':'T',swapped?1:0,1,1);piece(c,w,swapped?'J':'T',swapped?1:0,1,4,true);
 arrow(c,56,30,swapped?1:-1,p===6||p===7?paper:mint);arrow(c,56,36,swapped?-1:1,mint);label(c,'X',56,19,paper);label(c,'HOLD',22,49,mint);
}
function clear(c,p,quad=false){
 base(c,quad?'4 ROWS: PRISM':'COMPLETE A ROW');const w=well(c,30,15,10,7),flash=p>=8&&p<11,finished=p>=11;
 if(!finished){
  if(quad){
   for(let r=3;r<=6;r++)row(c,w,r,[5],r);
   piece(c,w,'I',1,5,Math.min(3,Math.floor(p/2)));
   if(flash)for(let r=3;r<=6;r++)fill(c,w.x,w.y+r*CELL+2,w.cols*CELL,2,quad&&p===9?'#c0c8ff':'#fff4d2');
  }else{
   row(c,w,6,[3,4,5,6],2);piece(c,w,'I',0,3,Math.min(6,Math.floor(p*.85)));
   if(flash)fill(c,w.x,w.y+6*CELL+2,w.cols*CELL,2,'#fff4d2');
  }
  downArrow(c,18,31,mint);
 }else{
  const t=p-11;for(let i=0;i<(quad?8:4);i++){const x=w.x+7+(i*13)%49,y=w.y+7+(i*9+t*3)%29;star(c,x,y,quad?['#ffe1a3','#e7c8ff','#bce9ff'][i%3]:mint);}
  label(c,quad?'PRISM!':'CLEAR!',60,35,quad?'#ffe1a3':mint);
 }
}
function ceiling(c,p){
 base(c,'WATCH THE TOP');const w=well(c,30,15,10,7);const types=['J','O','S','T','L','I','Z'];
 for(let x=0;x<w.cols;x++){
  const height=[3,4,3,5,5,4,6,5,3,4][x]+(p>=8&&x===6?1:0);
  for(let r=w.rows-height;r<w.rows;r++)tile(c,w.x+x*CELL,w.y+r*CELL,types[(x+r+7)%7]);
 }
 if(p<8)piece(c,w,'O',0,4,0);
 fill(c,w.x-1,w.y-2,w.cols*CELL+2,p>=8&&p%3!==0?2:1,'#dc674d');
 label(c,'TOP',15,16,warn);label(c,'!',15,27,warn);
 if(p>=8){fill(c,27,34,66,10,'#281e32');label(c,'TOP OUT!',60,35,'#ffb9a0');}
}
const lessons=[
 {title:'Move and rotate',draw:move,caption:'Stick / arrows: move. A / Z: rotate.'},
 {title:'Slow, soft, hard drop',draw:drop,caption:'Up slows. Down soft. Y / Space hard.'},
 {title:'Hold or swap',draw:hold,caption:'X: hold / swap, once per piece.'},
 {title:'Line clear',draw:(c,p)=>clear(c,p),caption:'Fill a horizontal row to clear it.'},
 {title:'Prism bonus',draw:(c,p)=>clear(c,p,true),caption:'Four rows together = Prism. Chain clears for combos.'},
 {title:'Watch the top',draw:ceiling,caption:'Keep the stack below the ceiling.'},
];
export const crystalHelpLessons=Object.freeze(lessons.map(({title,caption})=>Object.freeze({title,caption})));
let atlases=null;
function helpAtlases(){
 if(atlases)return atlases;
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;const p=c.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;
 atlases=lessons.map(l=>Array.from({length:FRAMES},(_,i)=>{l.draw(p,i);return c.toDataURL('image/png');}));
 return atlases;
}
export function createCrystalStackHelp(device){
 const grid=document.createElement('div');grid.className='cab-crystal-help-grid';grid.dataset.frame='0';
 Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'5px',margin:'0 0 7px',minHeight:'0'});
 const atlas=helpAtlases(),images=[];let cols=2,layoutFrame=0;const layout=()=>{const next=grid.clientWidth>=424?3:2;if(next===cols)return;cols=next;grid.style.gridTemplateColumns="repeat("+cols+",minmax(0,1fr))";};const resize=typeof ResizeObserver==="function"?new ResizeObserver(()=>{if(layoutFrame)return;layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;layout();});}):null;resize?.observe(grid);
 for(const [i,lesson]of lessons.entries()){
  const item=document.createElement('section');item.className='cab-crystal-lesson';item.setAttribute('aria-label',lesson.title);
  Object.assign(item.style,{background:'#172a34',border:'1px solid #526e6e',borderBottomColor:'#0e1c24',padding:'2px',minWidth:'0'});
  const img=document.createElement('img');img.src=atlas[i][0];img.alt=lesson.title+' animated demonstration';img.setAttribute('aria-hidden','true');
  Object.assign(img.style,{display:'block',width:'min(100%,144px)',maxWidth:'100%',height:'auto',imageRendering:'pixelated',margin:'0 auto'});
  const text=document.createElement('p');text.textContent=lesson.caption;Object.assign(text.style,{margin:'2px 1px 1px',color:'#d8ecdf',font:'600 11px/1.14 system-ui,sans-serif',textAlign:'center'});
  item.append(img,text);grid.append(item);images.push(img);
 }
 // All control families remain readable. Touch uses the cabinet's
 // on-screen stick and A / X / Y buttons, not unsupported swipe gestures.
 grid.setAttribute('aria-label','Crystal Stack visual controls and scoring');
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 let frame=0,timer=null,disposed=false;
 const paint=(n)=>{frame=n;grid.dataset.frame=String(n);for(let i=0;i<images.length;i++)images[i].src=atlas[i][n];};
 if(reduced)paint(9);
 else timer=setInterval(()=>{if(!grid.isConnected){if(timer!==null)clearInterval(timer);timer=null;return;}if(document.visibilityState!=='hidden')paint((frame+1)%FRAMES);},170);
 return {element:grid,dispose(){disposed=true;resize?.disconnect();if(layoutFrame)cancelAnimationFrame(layoutFrame);if(timer!==null)clearInterval(timer);timer=null;}};
}