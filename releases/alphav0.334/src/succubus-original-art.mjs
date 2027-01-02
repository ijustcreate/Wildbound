import {projectPoint,facingIndex,playerPose,limb,ellipse} from './player-motion.mjs';
import {attachmentPose} from './succubus-attachments.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const P={ink:'#27172c',deep:'#39233e',shade:'#53334f',cloth:'#674360',rose:'#a86076',light:'#d397a2',skin:'#c98c91',skinDark:'#945d70',skinLight:'#e8b9af',metal:'#b69a84',shine:'#edcfa8',eye:'#b5f8db',wing:'#69445b',wingDark:'#483047',wingLight:'#a36e82'};
const pt=(x,y)=>({x,y}),mix=(a,b,t)=>pt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t),poly=(c,ps,col)=>pixelPolygon(c,ps,col),line=(c,a,b,col,w=1)=>pixelLine(c,a,b,col,w);
function fill(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function band(c,a,b,w,col,lit){limb(c,a,b,w+1.4,P.ink);limb(c,a,b,w,col);if(lit)limb(c,{x:a.x-.6,y:a.y-.5},{x:b.x-.6,y:b.y-.5},Math.max(1,w*.28),lit);}
function plate(c,a,b,w1,w2,base=P.cloth,highlight=P.rose){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;const v=(q,w)=>pt(q.x+nx*w,q.y+ny*w);poly(c,[v(a,-w1-1),v(a,w1+1),v(b,w2+1),v(b,-w2-1)],P.ink);poly(c,[v(a,-w1),v(a,w1),v(b,w2),v(b,-w2)],base);poly(c,[v(a,-w1),v(a,0),v(b,-w2*.25),v(b,-w2)],highlight);}
function wing(c,r,m,t){const dx=t.x-r.x,dy=t.y-r.y,span=Math.hypot(dx,dy)||1,nx=-dy/span,ny=dx/span;const low=(u,h)=>pt(r.x+dx*u+nx*h,r.y+dy*u+ny*h),p1=low(.28,7),p2=low(.52,3),p3=low(.68,12),p4=low(.83,4),tip=t;poly(c,[r,m,tip,p4,p3,p2,p1],P.ink);poly(c,[r,mix(r,m,.96),mix(r,tip,.94),p4,p3,p2,p1],P.wingDark);poly(c,[r,m,tip,p4,p2],P.wing);poly(c,[r,m,p2],P.wingLight);for(const e of [m,tip,p3,p1])line(c,r,e,P.deep,1.3);line(c,r,m,P.rose,1.4);line(c,m,tip,P.light,1);line(c,m,pt(m.x+Math.sign(dx),m.y-2),P.shine,1);}
function tail(c,p){let prev=p.tailBase;for(let i=1;i<=12;i++){const t=i/12,u=1-t,q=pt(u*u*p.tailBase.x+2*u*t*p.tailMid.x+t*t*p.tailTip.x,u*u*p.tailBase.y+2*u*t*p.tailMid.y+t*t*p.tailTip.y);line(c,prev,q,P.ink,3);line(c,prev,q,P.rose,1);prev=q;}const q=p.tailTip;poly(c,[pt(q.x-3,q.y-1),pt(q.x+3,q.y-2),pt(q.x+1,q.y+4)],P.ink);poly(c,[pt(q.x-1,q.y),pt(q.x+2,q.y-1),pt(q.x+1,q.y+2)],P.light);}
const F=['...kkkkk...','..kdhhhdk..','.kdhhhhhdk.','.khhhhhhkk.','.khssshhsk.','kssbssbsssk','ksessssessk','ksssnssssk.','.kssnnsssk.','.kssmmsssk.','..kddd k...'.replace(' ',''),'...kkk.....'];
const S=['....kkkk...','...kdhhhk..','..khhhhhhk.','..khhhhhhk.','..ksshhhhk.','.kssshhhhk.','.kebsshhhk.','kssnsshhhk.','.ksssssssk.','.kmsssssk..','..kddddk...','...kkkk....'];
const T=['...kkkkk...','..kdhhhdk..','.khhhhhhhk.','.khhhhhhhk.','.khhsshhsk.','.khssbsssek','.kssssnsssk','..kssnnssk.','..kssmsssk.','...kddddk..','....kkkk...'];
const B=['...kkkkk...','..kdhhhdk..','.khhhhhhhk.','.khhhhhhhk.','.khhh dhhhk'.replace(' ',''),'.khhhhhhhk.','.khhddhhhk.','.khhhhhhhk.','.khhhhhhhk.','..khhhh k..'.replace(' ',''),'...kdddk...'];
const fit=r=>r.map(s=>s.padEnd(11,'.').slice(0,11)),flip=r=>fit(r).map(x=>x.split('').reverse().join('')),heads=[fit(F),fit(T),fit(S),fit(B),fit(B),flip(B),flip(S),flip(T)];
function head(c,h,d){const x=Math.round(h.x),y=Math.round(h.y),rear=d>=3&&d<=5;const col={k:P.ink,d:'#6e476a',h:'#4d324e',s:P.skin,b:'#783f5d',e:P.eye,n:P.skinLight,m:'#974d65'};const rows=heads[d];for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){let q=col[rows[yy][xx]];if(q)fill(c,x-5+xx,y-6+yy,1,1,q);}
 // Swept obsidian horns; visible outer edges and two short highlight facets.
 const sides=d===2?[-1]:d===6?[1]:[-1,1];for(const s of sides){poly(c,[pt(x+s*3,y-4),pt(x+s*5,y-8),pt(x+s*4,y-12),pt(x+s*7,y-9),pt(x+s*7,y-5),pt(x+s*4,y-3)],P.ink);line(c,pt(x+s*4,y-9),pt(x+s*6,y-7),P.rose,1);}
 if(!rear){fill(c,x-1,y-4,2,1,P.metal);fill(c,x,y-4,1,1,P.shine);}
}
export function drawOriginalSuccubus(c,a,time,model,supplied=null){
 const d=facingIndex(a.faceX,a.faceY),pose=supplied||playerPose(a,time,model),positions=attachmentPose(pose,a,time,model),p=Object.fromEntries(Object.entries(positions).map(([k,v])=>[k,projectPoint(v,d)])),q=[];
 const add=(z,fn)=>q.push({z,fn});const avg=(a,b)=>(a.depth+b.depth)*.5;
 if(p.tailBase&&p.tailMid&&p.tailTip)add(p.tailBase.depth-.6,()=>tail(c,p));
 for(const side of ['L','R']){
  const r=p['wingRoot'+side],m=p['wingMid'+side],t=p['wingTip'+side];if(r&&m&&t)add((r.depth+m.depth+t.depth)/3-.25,()=>wing(c,r,m,t));
  const hip=p['hip'+side],k=p['knee'+side],ft=p['foot'+side],sh=p['shoulder'+side],el=p['elbow'+side],ha=p['hand'+side];
  add(avg(hip,k),()=>plate(c,hip,k,2.7,1.65,P.deep,P.cloth));
  add(avg(k,ft),()=>{plate(c,k,ft,2,1.9,P.shade,P.rose);ellipse(c,ft.x,ft.y,2.4,1.6,P.ink);fill(c,ft.x-1,ft.y-1,3,1,P.metal);});
  add(avg(sh,el),()=>{band(c,sh,el,2.4,P.skinDark,P.skin);ellipse(c,sh.x,sh.y,3.1,2.1,P.ink);ellipse(c,sh.x,sh.y-.5,2.2,1.4,P.rose);});
  add(avg(el,ha),()=>{plate(c,el,ha,1.8,2,P.deep,P.rose);ellipse(c,ha.x,ha.y,1.8,1.8,P.skin);fill(c,ha.x-1,ha.y-1,1,1,P.skinLight);});
 }
 add(p.chest.depth,()=>{plate(c,p.chest,p.pelvis,4.2,2.8,P.deep,P.cloth);const m=mix(p.chest,p.pelvis,.65);poly(c,[pt(p.chest.x-3,p.chest.y),pt(p.chest.x+3,p.chest.y),pt(m.x+1,m.y),pt(m.x,m.y+3),pt(m.x-1,m.y)],P.rose);line(c,pt(p.chest.x-2,p.chest.y+1),pt(m.x,m.y+1),P.metal,1);line(c,pt(p.chest.x+2,p.chest.y+1),pt(m.x,m.y+1),P.metal,1);ellipse(c,m.x,m.y,1.2,1.4,P.eye);});
 add(p.pelvis.depth+.24,()=>{const h=p.pelvis;poly(c,[pt(h.x-4,h.y-1),pt(h.x+4,h.y-1),pt(h.x+5,h.y+7),pt(h.x+1,h.y+5),pt(h.x,h.y+9),pt(h.x-2,h.y+5),pt(h.x-5,h.y+7)],P.ink);poly(c,[pt(h.x-3,h.y),pt(h.x+3,h.y),pt(h.x+3,h.y+5),pt(h.x,h.y+7),pt(h.x-3,h.y+5)],P.shade);line(c,pt(h.x-3,h.y),pt(h.x+3,h.y),P.metal,1);});
 add(p.head.depth+.35,()=>head(c,p.head,d));
 if(p.handR){const h=p.handR,el=p.elbowR,attacking=['whip','attack','swipe_big'].includes(a.animationAction)||a.attack>0;add(h.depth+.15,()=>{const dx=h.x-el.x,dy=h.y-el.y,l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l;let prev=h;for(let i=1;i<=8;i++){const q=pt(h.x+x*i*(attacking?2.1:1.1)+Math.sin(i*.65)*1.8,h.y+y*i*(attacking?2.1:1.1)+Math.sin(i*.7)*2.3);line(c,prev,q,P.ink,2);line(c,prev,q,P.rose,1);prev=q;}fill(c,h.x-1,h.y-1,2,2,P.metal);});}
 q.sort((a,b)=>a.z-b.z);for(const layer of q)layer.fn();return p;
}
