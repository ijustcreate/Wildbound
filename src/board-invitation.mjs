import {actionInputLabel} from './action-prompts.mjs';

// One shared panel even when the underlying camera is split.
export function drawBoardInvitation(renderer,g){
 const c=renderer.ctx,{w,h}=renderer.viewport,s=g.trainTest.boardInvitation;
 const party=s.players.map(id=>g.players.find(p=>p.id===id)).filter(Boolean);
 const height=248+party.length*36,scale=Math.min(1.2,(w-14)/442,(h-12)/height);
 c.save();
 const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
 fill('#060f19bd',0,0,w,h);
 c.translate(Math.round(w/2),Math.round((h-height*scale)/2));c.scale(scale,scale);
 const text=(line,y,font,color='#f3dfae',x=0,align='center',width=396)=>{
  c.font=font;c.textAlign=align;c.fillStyle=color;c.fillText(line,x,y,width);
 };
 fill('#120f13',-221,0,442,height);fill('#956338',-218,3,436,height-6);
 fill('#f2c777',-215,6,430,height-12);fill('#192e2d',-213,8,426,height-16);
 for(const x of [-207,195])for(const y of [14,height-26]){
  fill('#af8246',x,y,12,12);fill('#ffe4a3',x+3,y+3,6,6);
 }
 text('W I L D B O U N D',34,'bold 13px Georgia','#e8bd71');
 text('The Rules of the Board',64,'bold 26px Georgia');
 fill('#997444',-146,77,292,1);
 text('When dice strike wood and mist draws near,',101,'italic 17px Georgia');
 text('the streets you know will disappear.',122,'italic 17px Georgia');
 text('What wakes beneath the painted track',143,'italic 17px Georgia');
 text('will follow every player back.',164,'italic 17px Georgia');
 text('Take turns rolling. Face what the cards bring.',189,'600 14px system-ui','#f6efdc');
 text('Reach the center and call WILDBOUND to win.',208,'600 14px system-ui','#f6efdc');
 party.forEach((p,i)=>{
  const y=219+i*36,ready=s.ready.has(p.id);
  fill(ready?'#30634d':'#101e20',-194,y,388,31);
  fill(p.color||'#e9c485',-194,y,4,31);
  text(p.name,y+21,'bold 14px system-ui','#fff2d1',-178,'left',144);
  const key=a=>actionInputLabel(g,p,a);
  text((ready?'Ready':key('interact')+'  Play')+'     '+key('jump')+'  Cancel',y+21,'bold 14px system-ui',ready?'#aff4be':'#ffda87',177,'right',205);
 });
 c.restore();
}
