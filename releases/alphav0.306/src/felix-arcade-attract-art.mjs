// Native 17x9 gameplay vignettes for the actual arcade cabinet glass.
// Each uses the game's own genre, silhouettes and palette rather than a
// generic theme dot. No play simulation, audio, input, downloads or RAF.
const mod=(v,n)=>(v%n+n)%n,CACHE=new Map();
const ink='#151c2c',cream='#e9e4c4',gold='#ecc66d',cyan='#93d8d6',teal='#6caeaa',red='#e68a83',pink='#dca0ca',green='#a5cf81';
function painter(width,height,bg){
 const pixels=Array(width*height).fill(bg),put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<width&&y>=0&&y<height)pixels[y*width+x]=c;};
 const box=(x,y,w,h,col)=>{for(let v=0;v<h;v++)for(let u=0;u<w;u++)put(x+u,y+v,col);};
 const sprite=(x,y,rows,colors)=>{for(let v=0;v<rows.length;v++)for(let u=0;u<rows[v].length;u++){const c=colors[rows[v][u]];if(c)put(x+u,y+v,c);}};
 const line=(x,y,xx,yy,c)=>{const n=Math.max(1,Math.abs(xx-x),Math.abs(yy-y));for(let i=0;i<=n;i++)put(x+(xx-x)*i/n,y+(yy-y)*i/n,c);};
 return {width,height,pixels,put,box,sprite,line};
}
const hero=(a,x,y,color=cream)=>a.sprite(x,y,['.h.','hhh','.b.','b.b'],{h:color,b:cyan});
const ship=(a,x,y,col=cyan,flip=false)=>a.sprite(x,y,flip?['ccc','.c.']:['.c.','ccc'],{c:col});
const dragon=(a,x,y,col,flip=false,wave=false)=>a.sprite(x,y,flip?(wave?['.c.','ccc','c.c']:['c.c','ccc','.c.']):(wave?['c.c','ccc','.c.']:['.c.','ccc','c.c']),{c:col});
const car=(a,x,y,col)=>a.sprite(x,y,['.c.','cwc','cbc'],{c:col,w:cream,b:'#2f3142'});
const forest=(a,t,night=false)=>{const {box,put}=a;box(0,0,17,9,night?'#1b2534':'#334e49');box(0,6,17,3,night?'#29383b':'#5b6a46');for(const x of [1,5,13,16]){box(x,2,1,5,'#755742');box(x-1,1,3,3,night?'#344a43':'#71945d');put(x,1,green);}box(0,8,17,1,night?'#475343':'#b29960');};
function drawMini(id,t){
 const a=painter(id==='ghost-maze'?22:id==='prize-claw'?15:17,id==='ghost-maze'?8:id==='prize-claw'?15:9,ink),{put,box,line,sprite}=a;
 const n=mod(t,16),s=mod(t,8);
 switch(id){
 case 'star-runner':{
  box(0,0,17,9,'#10192c');for(const [x,y]of [[1,1],[8,0],[15,2],[12,5],[2,6]])put(x,mod(y+Math.floor(n/8),8),'#526581');
  for(const x of [3,8,13])ship(a,x-1,1,gold,true);for(const x of [5,11])ship(a,x-1,3,red,true);
  ship(a,mod(n,8)+4,7,cyan);const d=mod(n,8);ship(a,3+d,Math.min(5,2+Math.floor(d/2)),pink,true);put(mod(n,8)+5,6-mod(n,4),cream);break;
 }
 case 'midnight-hunt':{
  box(0,0,17,9,'#263638');for(const [x,y]of [[1,1],[14,1],[1,7],[15,7]]){box(x,y,2,2,'#4c654e');put(x,y,green);}
  const hx=7+Math.round(Math.sin(n*.39)),hy=4;hero(a,hx,hy-1,'#e8d09c');
  for(const [x,y]of [[3+Math.floor(s/3),2],[14-Math.floor(s/3),3],[4,7],[12,7-Math.floor(s/4)]])sprite(x,y,['gg','g.'],{g:'#abc09b'});
  line(hx+2,hy, hx+4,hy-1-mod(s,2),gold);put(10,2,cyan);put(12,5,'#9bd69d');break;
 }
 case 'crystal-stack':{
  box(4,0,9,9,'#20263d');line(3,0,3,8,'#58647b');line(13,0,13,8,'#58647b');
  for(const [x,y,c]of [[4,8,pink],[5,8,pink],[6,8,gold],[7,8,gold],[8,8,cyan],[9,8,cyan],[10,8,red],[11,8,red],[4,7,pink],[5,7,pink],[6,7,gold],[10,7,red],[11,7,red],[4,6,teal],[11,6,green]])put(x,y,c);
  const y=mod(Math.floor(n/2),5);sprite(7,y,['aaa','..a'],{a:n<8?green:cyan});sprite(14,2,['pp','pp'],{p:pink});break;
 }
 case 'ironwood-siege':{
  forest(a,t);const x=2+Math.floor(s/4);hero(a,x,3,cream);hero(a,10-Math.floor(s/3),3,'#d9caba');
  if(s>3)line(x+2,4,x+5,3,gold);else line(x+2,4,x+3,4,cream);box(12,7,3,1,'#7f6442');break;
 }
 case 'ember-vanguard':{
  box(0,0,17,9,'#263b4d');for(let x=0;x<17;x+=5)box(x,1,3,1,'#4c6c71');box(0,7,17,2,'#77665a');box(1,7,4,1,'#b7a47b');box(10,4,7,1,'#8c9b8b');box(12,1,1,3,'#657b83');box(11,2,3,1,'#a9b0a0');
  const x=2+Math.floor(s/3);hero(a,x,3,'#e6b57d');line(x+2,4,x+4,4,cream);put(6+mod(n,7),4,gold);sprite(12,5,['rrr','.r.'],{r:red});put(9-mod(s,4),5,red);break;
 }
 case 'burrow-blitz':{
  box(0,0,17,9,'#8b5e4d');box(0,0,17,2,'#6e9364');box(0,1,17,1,'#b1ab71');box(3,2,2,7,'#332837');box(3,4,12,2,'#332837');box(9,6,2,3,'#332837');box(1,7,10,2,'#332837');for(let y=2;y<8;y++)put(3,y,'#c09a6f');
  const x=4+mod(s,7);sprite(x,4,['yh','.b'],{y:gold,h:cream,b:cyan});sprite(12-Math.floor(s/3),4,['rr','r.'],{r:red});put(8,7,gold);put(16,7,'#b98862');break;
 }
 case 'bubble-burrow':{
  box(0,0,17,9,'#253051');box(0,8,6,1,'#a487b8');box(8,8,9,1,'#a487b8');box(2,5,6,1,'#9c83bc');box(10,3,6,1,'#9c83bc');
  const x=2+Math.floor(s/3);sprite(x,6,['bb','b.'],{b:green});sprite(12,1,['rr','rr'],{r:red});const bx=5+Math.floor(s/3),by=5-Math.floor(s/2);sprite(bx,by,['.c.','c.c','.c.'],{c:cyan});sprite(9,5-mod(n,3),['.c.','c.c','.c.'],{c:'#c1b7f3'});break;
 }
 case 'underhold':{
  box(0,0,17,9,'#30343e');for(const y of [0,4,8])box(0,y,17,1,'#6e6f72');for(const x of [0,6,12,16])box(x,0,1,9,'#6e6f72');box(6,2,1,2,'#30343e');box(12,6,1,2,'#30343e');box(8,4,3,1,'#30343e');
  box(2,1,3,2,'#925d50');box(8,1,3,2,'#a9874c');put(9,2,gold);
  hero(a,6+Math.floor(s/3),5,'#b5c49c');sprite(14,2,['rr','r.'],{r:red});put(4,6,gold);put(15,7,'#c56f58');break;
 }
 case 'frog-crossing':{
  box(0,0,17,3,'#3b7181');for(const q of [0,8])box(mod(q+Math.floor(n/2),16),1,5,1,'#b89c6b');box(0,3,17,1,'#78a06c');box(0,4,17,4,'#424852');for(let x=0;x<17;x+=4)put(x,6,'#b7a684');box(mod(n*2,18)-1,4,3,1,red);box(mod(17-n,18)-1,7,4,1,cream);box(0,8,17,1,'#749065');const fy=7-mod(s,7);sprite(7,fy,['g.g','.g.'],{g:'#a8ed75'});break;
 }
 case 'wilds-duel':{
  box(0,0,17,9,'#384256');box(0,7,17,2,'#8a6c6b');box(0,0,7,1,green);box(10,0,7,1,red);box(1,2,15,1,'#5b596b');
  const lx=3+Math.floor(s/5),rx=11-Math.floor(s/5);hero(a,lx,3,'#e8bd86');hero(a,rx,3,'#b4c4ed');if(s>=3&&s<6){line(lx+2,4,lx+5,4,gold);put(lx+5,3,cream);}else if(s>=6){line(rx+1,5,rx-2,5,red);put(rx-2,4,cream);}break;
 }
 case 'wildbound-rally':{
  box(0,0,17,9,'#70885f');const road=[7,6,5,5,6,7,8,8,9];for(let y=0;y<9;y++){const x=road[y];box(x-3,y,7,1,'#454656');put(x-4,y,'#cfbc86');put(x+4,y,'#cfbc86');if((y+n)%3===0)put(x,y,'#e5d59e');}
  car(a,6+Math.floor(s/4),5,red);car(a,4+Math.floor(s/3),mod(n,4),cyan);break;
 }
 case 'sky-squadron-planes':{
  box(0,0,17,9,'#42637a');box(0,0,3,9,'#617c68');box(14,0,3,9,'#617c68');for(const [x,y]of [[1,mod(n,7)],[15,mod(n+4,7)]]){box(x-1,y,3,2,'#9ba1a1');put(x,y-1,cream);}
  const px=6+Math.floor(s/3),ex=4+mod(n,7);sprite(px-1,5,['.c.','ccc','.c.','.c.'],{c:'#e8dba6'});sprite(ex-1,0,['.r.','.r.','rrr','.r.'],{r:'#a6ccdf'});put(px,4-mod(s,3),gold);put(ex,4+mod(s,3),red);break;
 }
 case 'sky-squadron':{
  box(0,0,17,9,'#294c61');box(0,0,3,9,'#5a795b');box(14,0,3,9,'#607c61');for(const [x,y]of [[1,mod(n,7)],[15,mod(n+4,7)]]){box(x-1,y,3,2,'#b49c72');put(x-1,y-1,cream);}
  dragon(a,6+Math.floor(s/3),6,cyan,false,s%4===0);dragon(a,4+mod(n,7),1,red,true,s%4===2);put(8,5-mod(s,3),gold);put(9,3+mod(s,3),red);break;
 }
 case 'prize-claw':{
  box(0,0,15,15,'#315263');box(0,0,15,1,'#729997');box(0,13,15,2,'#253d4a');
  for(const [x,y,c]of [[1,11,pink],[5,12,green],[9,11,gold],[12,12,cyan]])sprite(x,y,['c.c','ccc','.c.'],{c});
  const x=mod(n,8)<5?2+Math.floor(mod(n,8)*2):10,y=n<8?3:n<12?3+(n-8):7-(n-12);
  line(x,1,x,y,cream);sprite(x-1,y,['.c.','c.c','c.c'],{c:'#d7e2d3'});if(n>=11&&n<=14)sprite(x-1,y+3,['c.c','ccc'],{c:gold});put(1,2,'#9fc4c0');break;
 }
 case 'legendary-frontier':{
  box(0,0,17,9,'#394855');box(0,4,17,5,'#555b45');for(const yy of [4,6,8])box(0,yy,17,1,'#817650');
  for(const [x,col] of [[0,cyan],[14,red]]){box(x,1,3,6,col);put(x,0,col);put(x+2,0,col);box(x+1,4,1,3,'#26343f');}
  const lx=4+mod(s,4),rx=11-mod(s,4);sprite(lx,2,['c.','cc'],{c:cyan});sprite(rx,2,['.r','rr'],{r:red});put(7+mod(s,4),3,gold);
  sprite(4+mod(s,2),6,['cc','c.'],{c:cream});put(6,8,'#91d3ed');put(12,6,pink);break;
 }
 case 'arcade-chess':{
  box(0,0,17,9,'#344c47');box(4,0,9,9,'#bd9667');
  for(let yy=0;yy<8;yy++)for(let xx=0;xx<8;xx++)put(4+xx,yy,((xx+yy)%2)?'#7e8170':'#d2c69d');
  // Miniature opposing ranks and a moving highlighted piece; brass frame
  // and checkered board identify the game even at the rear inset scale.
  for(const xx of [4,6,8,10]){put(xx,0,'#51465a');put(xx+1,1,'#67576f');put(xx,7,'#f2e8c3');put(xx+1,6,'#f2e8c3');}
  const move=[[8,6],[7,5],[6,4],[8,3],[10,4],[10,5],[9,6],[8,6]][s];put(move[0],move[1],gold);if(s===3||s===4)put(move[0]+1,move[1],cyan);
  put(1,3,'#e9ce8c');put(2,3,'#e9ce8c');put(1,4,'#a38c62');put(14,3,'#e1cf9f');put(15,3,'#e1cf9f');break;
 }
 case 'ghost-maze':{
  box(0,0,22,8,'#182e48');for(const [x,y,w,h]of [[0,0,22,1],[0,7,22,1],[0,1,1,6],[21,1,1,6],[3,3,7,1],[12,3,7,1],[6,1,1,3],[15,4,1,3],[4,5,5,1],[12,5,6,1]])box(x,y,w,h,'#587ca9');
  for(let x=2;x<21;x+=2)put(x,1,gold);for(let x=2;x<21;x+=2)put(x,6,gold);for(const x of [2,10,20])put(x,4,gold);
  const px=2+mod(n,8);sprite(px,1,['gg','g.'],{g:'#f6dd79'});sprite(18-mod(s,6),5,['rr','r.'],{r:'#ef7664'});sprite(11,1,['cc','cc'],{c:'#a3c9d9'});break;
 }
 default:{box(2,2,13,5,'#445969');put(8,4,cream);}
 }
 return a;
}
export function arcadeAttractFrame(id,tick=0){
 const key=id+':'+mod(Math.floor(tick),16);let frame=CACHE.get(key);
 if(!frame){const a=drawMini(id,mod(Math.floor(tick),16));frame=Object.freeze({width:a.width,height:a.height,pixels:Object.freeze(a.pixels)});CACHE.set(key,frame);}
 return frame;
}

// Exact monitor-face projection inherited from the cabinet's authored voxel
// surface. Reuse its back inset as a secondary demo monitor for rear-facing
// machines, without changing their silhouette, position or collision.
export function arcadeAttractProjected(o,frame){
 const result=new Map(),add=(x,y,col)=>result.set(Math.round(x)+':'+Math.round(y),{x:Math.round(x),y:Math.round(y),col});
 if(o.kind==='cocktail'){for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++)add(x-11,y-23,frame.pixels[y*frame.width+x]);return [...result.values()];}
 if(o.kind!=='cabinet')return [];
 const a=(o.dir|0)*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
 if(Math.abs(co)<.5)return [];
 const rear=co<0,claw=o.id==='prize-claw';
 const width=rear?15:frame.width,height=rear?8:frame.height;
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const frameX=Math.round(col*(frame.width-1)/Math.max(1,width-1)),frameY=Math.round(row*(frame.height-1)/Math.max(1,height-1));
  const x=(col-(width-1)/2)*(rear?-1:1),z=(rear?38:39)-row;
  const face=rear?-9.5:z<28?9.5:8-Math.floor((z-28)/5)+.5;
  add(x*co-face*si,(x*si+face*co)*.57-z,frame.pixels[frameY*frame.width+frameX]);
 }
 // A tiny reflected glass corner never obscures the primary characters.
 if(claw&&!rear)add(-6*co-6*si,(-6*si+6*co)*.57-38,'#7caaa8');
 return [...result.values()];
}
