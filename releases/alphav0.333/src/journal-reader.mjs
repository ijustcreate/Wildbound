import {recordJournal} from './adventure-journal.mjs';
import {PaperSurfaceRenderer,CanvasPaperSurfaceRenderer} from './journal-paper.mjs';
import {rigSubject} from './rig-subjects.mjs';
import {drawItem} from './item-art.mjs';

const chapters=['Creatures','Bosses','Places','Items','Secrets','Party'];
const headings=['Field guide','Boss encounters','Passport','Rare finds','Secrets','Party awards'];
const hints=['Approach a creature','Meet a boss','Explore a new place','Collect rare gear','Open a hidden cache','Join the party'];
const ink='#432e26',green='#235647',rust='#9c4130',gold='#b37c39';
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function label(c,str,x,y,size,color=ink,width=390){
 c.font='bold '+size+'px Georgia';c.fillStyle=color;c.fillText(str,x,y,width);
}
function stamp(c,name,x,y){
 const n=[...name].reduce((a,b)=>a+b.charCodeAt(0),0);
 c.save();c.translate(x,y);c.rotate((n%7-3)*.055);
 const hue=[green,rust,'#315777'][n%3];
 for(const s of [29,25]){
  c.lineWidth=2;c.strokeStyle=hue;c.strokeRect(-s,-s,s*2,s*2);
 }
 c.scale(3,3);
 const motifs=[
 ['......xx....','.....xxxx...','....xx..xx..','..x.x....x..','.xxx...x..x.','xxxxxxx...xx','....xxx.....','xxxxxxxxxxxx'],
 ['.....xx.....','....xxxx....','...xxxxxx...','..xxxxxxxx..','....xxxx....','..xxxxxxxx..','.xxxxxxxxxx.','.....xx.....'],
 ['xx..x..x..xx','xxxxxxxxxxxx','.xxxxxxxxxx.','.xx..xx..xx.','.xxxxxxxxxx.','.xxxx..xxxx.','.xxx....xxx.','xxxx....xxxx']];
 motifs[Math.floor(n/3)%3].forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='x')box(c,i-6,j-4,1,1,hue);}));
 c.restore();
}
function illustrate(c,k,row,x,y){
 if(k===3)return drawItem(c,row.art,x,y,62);
 const rig=row.art&&rigSubject(row.art);
 if(!rig)return stamp(c,row.name,x,y);
 c.save();c.beginPath();c.rect(x-40,y-39,80,78);c.clip();c.translate(x,y+22);
 const actor={kind:row.art,x:0,y:0,faceX:.3,faceY:1,step:0,state:'idle',hp:1,maxHp:1,attack:0};
 rig.draw(c,actor,.3,rig.data);
 c.restore();
}
function leaf(j,k,page,left){
 const canvas=document.createElement('canvas');canvas.width=460;canvas.height=600;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const paper=c.createLinearGradient(left?460:0,0,left?0:460,0);
 for(const [v,color] of [[0,'#ab8051'],[.07,'#e9ca91'],[.25,'#f9e6bb'],[.9,'#f6dfad'],[1,'#dfbb82']])paper.addColorStop(v,color);
 box(c,0,0,460,600,paper);
 c.strokeStyle='#b38a50';c.lineWidth=2;c.strokeRect(17,17,426,566);
 for(const x of [17,443])for(const y of [17,583])box(c,x-4,y-4,9,9,rust);
 c.textAlign='center';
 label(c,left?'W I L D B O U N D':'C H A P T E R   '+(k+1),230,58,18,rust);
 label(c,left?'Adventure Journal':headings[k],230,106,37,green);
 box(c,45,125,370,2,gold);
 c.textAlign='left';
 if(left){
  chapters.forEach((name,i)=>{
   const y=148+i*66;
   if(k===i)box(c,36,y,388,57,green);
   label(c,['I','II','III','IV','V','VI'][i],55,y+38,23,i===k?'#f3cf88':rust);
   label(c,name,118,y+38,28,i===k?'#ffefc5':ink);
   c.textAlign='right';label(c,j[name.toLowerCase()].length,403,y+38,24,i===k?'#f3cf88':green);c.textAlign='left';
  });
 }else{
  const rows=j[chapters[k].toLowerCase()];
  if(!rows.length){
   stamp(c,headings[k],230,282);c.textAlign='center';
   label(c,hints[k],230,363,25,green);
  }
  rows.slice(page*4,page*4+4).forEach((r,i)=>{
   const y=185+i*99;
   if(k===5){
    const far=r.distance>0&&rows.every(a=>r.distance>=a.distance);
    const fallen=r.deaths>0&&rows.every(a=>r.deaths>=a.deaths);
    label(c,r.name,44,y-6,26,ink,165);
    label(c,[far?'Trailblazer':'',fallen?'Floor inspector':''].filter(Boolean).join(' + '),214,y-6,19,rust,203);
    label(c,Math.round(r.distance)+' px traveled   /   '+r.deaths+(r.deaths===1?' fall':' falls'),44,y+26,21,green);
   }else{
    illustrate(c,k,r,82,y);
    label(c,r.name,133,y-2,26,ink,282);
    label(c,r.detail,133,y+27,20,green,280);
   }
   box(c,44,y+47,372,1,'#bf9963');
  });
 }
 c.textAlign='center';label(c,left?'Select a chapter':'Page '+(page+1)+' of '+Math.max(1,Math.ceil(j[chapters[k].toLowerCase()].length/4)),230,562,19,rust);
 return canvas;
}
let surface;
function paperRenderer(){
 if(!surface){
  try{surface=new PaperSurfaceRenderer();}catch{surface=null;}
  if(!surface?.ready)surface=new CanvasPaperSurfaceRenderer();
 }
 return surface;
}
export function showJournal(root,g){
 const j=recordJournal(g),body=root.querySelector('.debug-body'),view=document.createElement('section');
 view.className='journal-reader';body.style.display='none';
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=1000;canvas.height=680;canvas.style.cssText='display:block;width:100%;max-height:calc(100dvh - 200px);object-fit:contain;cursor:pointer';
 view.style.cssText='overflow:auto;text-align:center;background:#132723;padding:6px';
 view.append(canvas);body.after(view);
 const button=(name,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;view.append(b);return b;
 };
 let k=0,page=0,turning=false;
 const spread=()=>[leaf(j,k,page,true),leaf(j,k,page,false)];
 let pages=spread();
 function draw(old,dir=1,t=1){
  box(c,0,0,1000,680,'#132723');
  box(c,18,20,964,650,'#522f24');box(c,26,27,948,632,gold);box(c,31,32,938,621,'#763e2a');
  box(c,40,48,920,600,'#b8925f');
  for(let n=0;n<3;n++)box(c,42,644+n*3,916,1,'#e9ca93');
  c.drawImage(old&&dir>0?old[0]:pages[0],40,40);
  c.drawImage(old&&dir<0?old[1]:pages[1],500,40);
  if(!old)return;
  const paper=paperRenderer(),theta=t*Math.PI;
  paper.begin(1000,680);
  paper.surface(old[dir>0?1:0],pages[dir>0?0:1],dir,32,8,(u,v)=>{
   const bend=theta-.36*Math.sin(theta)*u,depth=180*u*Math.sin(bend);
   return {x:500+dir*u*460*Math.cos(bend),y:40+600*v+(v-.5)*depth*.33,
    depth,light:.76+.24*Math.abs(Math.cos(bend))};
  });
  paper.composite(c);
 }
 function move(next,n=0){
  if(turning||next<0||next>=chapters.length||next===k&&page===n)return;
  const old=pages,dir=next===k?Math.sign(n-page):Math.sign(next-k);
  k=next;page=n;pages=spread();sync();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return draw();
  turning=true;
  const start=performance.now();
  function frame(now){
   const t=Math.min(1,Math.max(0,(now-start)/490));
   if(t===1||!view.isConnected){turning=false;draw();return;}
   draw(old,dir,t*t*(3-2*t));requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }
 const count=i=>Math.max(1,Math.ceil(j[chapters[i].toLowerCase()].length/4));
 const prev=button('‹ Previous',()=>page?move(k,page-1):k&&move(k-1,count(k-1)-1));
 const next=button('Next ›',()=>page+1<count(k)?move(k,page+1):move(k+1));
 button('Back to console',()=>{view.remove();body.style.display='';body.querySelector('[data-debug=journal]').focus();});
 function sync(){
  prev.disabled=!k&&!page;next.disabled=k===5&&page+1===count(k);
  canvas.setAttribute('aria-label','Adventure Journal, '+headings[k]+', page '+(page+1));
 }
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect(),s=Math.min(r.width/1000,r.height/680);
  const x=(e.clientX-r.left-r.width/2)/s+500,y=(e.clientY-r.top-r.height/2)/s+340;
  if(x>=76&&x<=464&&y>=188&&y<584)move(Math.floor((y-188)/66));
  else if(x>500&&x<960)next.click();
 };
 sync();draw();next.focus();
}
