import {controllerButtonNames,controllerMenuButtons} from './controls.mjs';
import {drawInvitationIllustration,drawRulesIcon} from './board-invitation-art.mjs';

const gold='#efc477',cream='#fff0ca',ink='#101e21';
const rules=[
 ['dice','Roll the Dice','Take turns moving along the trail.'],
 ['lion','Face the Cards','Defend the house or follow a clue.'],
 ['discovery','Reach the Center','Call “Wildbound!” to win.'],
 ['warning','Finish the game','Once a game of Wildbound starts,','it isn’t finished until you reach the end.']
];

const PARTY_HEADER=271,PARTY_ROW=278;
// Keep the illustration and typography at their authored logical size but
// reserve meaningful world space around the centered dialog.
export function boardInvitationLayout(viewport,partyCount,profile=globalThis.wildboundHandheld){
 const {w,h}=viewport,compact=w/h<1.12,width=compact?308:494,height=286+partyCount*38;
 const handheld=profile?.enabled===true&&profile.panelWidth===720&&profile.panelHeight===480;
 const scale=handheld?Math.max(.1,Math.min(1,(w-8)/width,(h-8)/height)):Math.max(.1,Math.min(.95,(w-16)/width,(h-16)/height,w*(compact?.90:.72)/width,h*.73/height));
 return {compact,width,height,scale,left:Math.round((w-width*scale)/2),top:Math.round((h-height*scale)/2)};
}
export function boardInvitationLabels(p){
 if(p.device==='keyboard')return {accept:'E',cancel:'J'};
 const names=controllerButtonNames(p.controllerFamily||'generic'),menu=controllerMenuButtons();
 return {accept:names[menu.confirm],cancel:names[menu.back]};
}
export function boardInvitationPointer(renderer,g,clientX,clientY){
 const s=g.trainTest?.boardInvitation;if(!s||!renderer?.viewport||!renderer.canvas)return false;
 const rect=renderer.canvas.getBoundingClientRect(),v=renderer.viewport,L=boardInvitationLayout(v,s.players.length);
 const x=((clientX-rect.left)*v.w/rect.width-L.left)/L.scale,y=((clientY-rect.top)*v.h/rect.height-L.top)/L.scale;
 // Mouse/touch may control the local keyboard explorer, or the only
 // participant in a solo session. Never consent on behalf of a second pad.
 const players=s.players.map(id=>g.players.find(p=>p.id===id)).filter(Boolean);
 const p=players.find(p=>p.device==='keyboard')||(players.length===1?players[0]:null);
 if(!p)return false;
 const row=PARTY_ROW+players.indexOf(p)*38;
 if(y<row+4||y>row+30)return false;
 const command=x>=L.width-104&&x<=L.width-20?'cancel':x>=L.width-194&&x<=L.width-110?'accept':null;
 if(!command||command==='accept'&&s.ready.has(p.id))return false;
 s.pointer={id:p.id,command};return true;
}
export function drawBoardInvitation(renderer,g){
 const c=renderer.ctx,{w,h}=renderer.viewport,s=g.trainTest.boardInvitation;
 const party=s.players.map(id=>g.players.find(p=>p.id===id)).filter(Boolean);
 const {compact,width,height,scale,left,top}=boardInvitationLayout({w,h},party.length);
 c.save();c.imageSmoothingEnabled=false;
 const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
 const text=(line,x,y,font,color=cream,limit=width,align='left')=>{
  c.font=font;c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(line,x,y,limit);
 };
 fill('#050d1799',0,0,w,h);
 c.translate(left,top);c.scale(scale,scale);
 fill('#050c10',-2,1,width+4,height+3);
 fill('#815336',0,0,width,height);fill(gold,0,0,width,height-3);
 fill('#122729',2,2,width-4,height-7);
 for(const x of [6,width-10])for(const y of [6,height-13])fill(gold,x,y,4,4);
 if(!compact){
  fill('#957342',13,13,178,240);
  c.save();c.translate(14,14);drawInvitationIllustration(c);c.restore();
 }
 const x=compact?22:210;
 text('W I L D B O U N D',x,29,'bold 10px system-ui',gold);
 text('Rules of the Board',x,57,'bold 25px Georgia',cream,260);
 fill('#786443',x,68,260,1);
 rules.forEach(([type,title,detail,more],i)=>{
  const y=92+44*i;
  drawRulesIcon(c,type,x,y);
  text(title,x+34,y,'bold 14px system-ui');
  text(detail,x+34,y+16,'12px system-ui','#c0d7cc',226);
  if(more)text(more,x+34,y+30,'12px system-ui','#c0d7cc',226);
 });
 const small='bold 10px system-ui';
 text(party.length>1?'PARTY  /  '+s.ready.size+' OF '+party.length+' READY':'SOLO GAME',16,PARTY_HEADER,small,gold);
 if(party.length>1)text('Everyone must be ready',width-16,PARTY_HEADER,'11px system-ui','#c0d7cc',158,'right');
 party.forEach((p,i)=>{
  const y=PARTY_ROW+i*38,ready=s.ready.has(p.id);
  fill(ready?'#21483b':ink,14,y,width-28,34);
  fill(p.color||gold,14,y,3,34);
  text(p.name,25,y+22,'bold 14px system-ui',cream,width-228);
  const button=(action,label,left,primary)=>{
   const key=boardInvitationLabels(p)[action];
   fill(primary?gold:'#304348',left,y+4,84,26);
   fill(primary?'#55371e':ink,left+4,y+8,30,18);
   text(key,left+19,y+21,small,cream,27,'center');
   text(label,left+58,y+21,'bold 12px system-ui',primary?ink:cream,45,'center');
  };
  if(ready)text('✓ Ready',width-188,y+22,'bold 13px system-ui','#96ecc2');
  else button('accept','Play',width-194,true);
  button('cancel','Cancel',width-104,false);
 });
 c.restore();
}
