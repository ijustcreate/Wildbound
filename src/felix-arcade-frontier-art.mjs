import {FRONTIER_UNITS as U,FRONTIER_CARDS as CARDS,FRONTIER_STAGES as STAGES,FRONTIER_LANES as LANES} from './felix-arcade-frontier-data.mjs';
const W=384,H=216,R=Math.round;
const themes={
 meadow:{sky:'#bbbead',far:'#667f73',hill:'#496e60',ground:'#77936a',road:'#b2ab7e',edge:'#506c53',light:'#ddca99'},
 forest:{sky:'#80988b',far:'#4a6d61',hill:'#2f514c',ground:'#526d4e',road:'#8a9169',edge:'#354e43',light:'#d6c598'},
 snow:{sky:'#b8ced4',far:'#7898a6',hill:'#647e91',ground:'#91a8ae',road:'#bac2bc',edge:'#637d88',light:'#eaf0d6'},
 ash:{sky:'#b58775',far:'#82645f',hill:'#604a53',ground:'#817665',road:'#b99a76',edge:'#5d564c',light:'#f0c18d'},
 void:{sky:'#51486a',far:'#565073',hill:'#352f58',ground:'#656078',road:'#8d8498',edge:'#49445e',light:'#c4b6db'}
};
function rect(c,x,y,w,h,col){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(R(x),R(y),Math.max(1,R(w)),Math.max(1,R(h)))}
function stroke(c,x,y,w,h,col){rect(c,x,y,w,1,col);rect(c,x,y+h-1,w,1,col);rect(c,x,y,1,h,col);rect(c,x+w-1,y,1,h,col)}
function text(c,s,x,y,size=8,col='#f3e1b2',align='left'){c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';rect(c,0,0,0,0,'');c.fillStyle='#202936';c.fillText(String(s),R(x)+1,R(y)+1);c.fillStyle=col;c.fillText(String(s),R(x),R(y));}
function poly(c,points,col){c.fillStyle=col;c.beginPath();c.moveTo(R(points[0][0]),R(points[0][1]));for(const [x,y]of points.slice(1))c.lineTo(R(x),R(y));c.closePath();c.fill()}
function ellipse(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function crystal(c,x,y,scale=1,color='#9bd5cb'){poly(c,[[x,y-11*scale],[x+5*scale,y-3*scale],[x+3*scale,y+1*scale],[x-4*scale,y],[x-6*scale,y-4*scale]],'#384955');poly(c,[[x,y-9*scale],[x+4*scale,y-3*scale],[x+1*scale,y],[x-3*scale,y-2*scale],[x-4*scale,y-4*scale]],color);poly(c,[[x,y-9*scale],[x+1*scale,y-3*scale],[x-3*scale,y-2*scale]],'#e2efd2')}
function tower(c,x,y,w,h,faction,snow=false){
 const shade='#4a5157',deep='#353e48',wall=faction>0?'#8d9690':'#817b82',bright=faction>0?'#b5b9a8':'#b4a2aa';
 rect(c,x-2,y+4,w+6,h+3,deep);rect(c,x,y+4,w,h,wall);rect(c,x+w-5,y+4,5,h,shade);rect(c,x+1,y+4,2,h,bright);
 for(let j=10;j<h;j+=8){rect(c,x+3,y+j,w-8,1,shade);for(let k=5+(j%16);k<w-7;k+=10)rect(c,x+k,y+j,1,6,shade)}
 rect(c,x-2,y+1,w+4,4,deep);rect(c,x-1,y,w+2,2,bright);
 for(let i=0;i<w+3;i+=7){rect(c,x-1+i,y-5,5,6,deep);rect(c,x+i,y-5,4,2,snow?'#e2ebe4':bright);}
 rect(c,x+w/2-2,y+9,4,10,deep);rect(c,x+w/2-1,y+9,2,7,faction>0?'#d3d7ad':'#e6b191');
}
function castle(c,side,t,theme){
 const x=side>0?0:344,wall=side>0?'#828e8a':'#7f737b',accent=side>0?'#77ad88':'#ad686d',snow=theme==='snow';
 // Broad buttresses and an offset stone face keep the keep readable at tiny scale.
 rect(c,x-2,44,42,124,'#34434b');
 rect(c,x+1,46,38,119,wall);rect(c,x+26,45,13,120,'#586068');
 for(let y=51;y<166;y+=8){rect(c,x+2,y,35,1,'#505a5d');for(let k=4+(y%16);k<33;k+=13)rect(c,x+k,y,1,6,'#5c6464')}
 tower(c,x+2,35,17,47,side,snow);tower(c,x+19,38,19,48,side,snow);
 for(const [i,y]of LANES.entries()){
  const gx=side>0?19:345;
  rect(c,gx,y-21,19,23,'#283943');rect(c,gx+2,y-18,15,20,'#35464d');rect(c,gx+4,y-16,11,19,'#1e2933');
  rect(c,gx-1,y-22,21,3,'#aeafa1');rect(c,gx+2,y-19,2,15,'#9a9d93');
  rect(c,gx+14,y-17,2,15,'#646b67');rect(c,gx+5,y-16,2,16,'#56615e');
 }
 rect(c,x+12,12,2,24,'#333d42');const f=Math.sin(t*2.3+(side<0?1:0))*2;poly(c,[[x+13,13],[x+29,15+f],[x+25,21+f],[x+13,20]],accent);rect(c,x+14,14,8,1,'#e7d8ac');
}
function terrain(c,theme,t,lane){
 const p=themes[theme];rect(c,0,0,W,172,p.sky);
 poly(c,[[0,42],[22,25],[51,39],[88,15],[135,42],[172,28],[214,40],[260,18],[300,34],[343,16],[384,38],[384,66],[0,66]],p.far);
 poly(c,[[0,48],[51,36],[105,51],[151,35],[196,48],[243,34],[300,50],[350,30],[384,45],[384,65],[0,65]],p.hill);
 // Distant scrub and rocky silhouettes give the three roads real depth.
 for(let i=0;i<9;i++){const x=45+(i*43)%286,y=47+(i%3)*2;poly(c,[[x-5,y],[x,y-9-(i%3)*3],[x+6,y]],p.hill);rect(c,x-1,y-1,2,4,p.edge);}
 rect(c,0,52,W,119,p.ground);rect(c,0,50,W,2,p.edge);
 for(let i=0;i<3;i++){
  const y=LANES[i];rect(c,0,y-14,W,29,p.edge);rect(c,1,y-12,W-2,25,p.road);
  if(i===lane){rect(c,40,y-12,304,1,'#e8d7a2');rect(c,40,y+12,304,1,'#e8d7a2');}
  for(let k=0;k<18;k++){const x=42+(k*71+i*37)%300,dy=(k*17+i*4)%21-10;rect(c,x,y+dy,2+(k%4),1,k%3===0?p.edge:p.light);}
  // Pixel-native irregular verge and wheel-worn dirt rather than ruler
  // straight strips. Lane boundaries stay visibly traversable and clear.
  for(let k=0;k<13;k++){const x=53+(k*59+i*17)%284,sz=3+(k%3);rect(c,x,y-13,sz,1,p.ground);rect(c,x+2,y+13,sz,1,p.ground);if(k%3===0){rect(c,x,y-14,1,3,p.edge);rect(c,x+sz,y+12,1,3,p.edge);}if(k%4===0){rect(c,x,y+6,sz,1,p.edge);rect(c,x+1,y+7,2,1,p.light);}}

 }
 // Small clusters between lanes; scenery remains below combat and labels.
 for(let i=0;i<15;i++){const x=50+(i*61)%285,y=84+(i%2)*42;rect(c,x,y,4,2,p.edge);rect(c,x+1,y-2,2,3,p.light);if(i%3===0){rect(c,x-3,y+3,6,1,p.edge);rect(c,x-2,y+2,2,1,p.light);rect(c,x+4,y-3,1,3,p.edge)}}
 for(const y of LANES){ellipse(c,82,y+4,10,4,'#485b54');crystal(c,82,y,1.1,theme==='void'?'#c4a9db':'#91cdbf');crystal(c,76,y+2,.62);}
 castle(c,1,t,theme);castle(c,-1,t+.7,theme);
}
function unit(c,q,atlas,drawSprite,time){
 const d=U[q.type],x=q.x,y=LANES[0]+42*(q.lanePos??q.lane)+2,scale=q.boss?1.42:q.type==='guard'||q.type==='golem'?1.05:.83,face=(q.facing??q.side)>0?6:2;
 ellipse(c,x,y+2,q.boss?14:8,q.boss?3:2,'#3648498a');
 const active=q.attack>0||q.workerState==='mine',action=active?'attack':q.moving?'walk':'idle',frame=Math.floor(q.age*(active?9:q.moving?(q.type==='miner'?8:q.boss?4:7):3))%4;
 if(!atlas||!drawSprite(c,atlas,{id:d.art,x,y,direction:face,action,frame,scale,flash:q.hit>0})){
  rect(c,x-5,y-15,10,13,'#27333d');rect(c,x-4,y-14,8,9,d.color);rect(c,x-3,y-3,3,4,'#272f36');rect(c,x+2,y-3,3,4,'#272f36');rect(c,x-3,y-20,7,6,'#a99a80');
 }
 // Original class equipment reads independently of the reused native body.
 if(q.side>0){const f=q.type;c.save();if(face===2){c.translate(2*x,0);c.scale(-1,1);}
  if(f==='guard'){rect(c,x+2,y-15,9,12,'#2d4355');rect(c,x+3,y-14,7,10,'#87b5c8');rect(c,x+5,y-12,3,6,'#d5dcba');}
  else if(f==='archer'){poly(c,[[x+4,y-19],[x+10,y-12],[x+4,y-6],[x+7,y-12]],'#d6b279');rect(c,x+4,y-18,1,11,'#513f3a');}
  else if(f==='mage'){rect(c,x+7,y-20,2,19,'#574c65');crystal(c,x+8,y-20,.6,'#d2a7e7');}
  else if(f==='miner'){rect(c,x-7,y-11,6,7,'#795b45');rect(c,x-6,y-10,4,4,q.workerState==='return'?'#9ce0d0':'#b3936d');rect(c,x+6,y-16,2,11,'#9b7e52');rect(c,x+3,y-16,7,2,'#d4d2ba');}
  else{rect(c,x+7,y-13,2,7,'#d9d5bd');rect(c,x+5,y-7,5,1,'#836846');}
  c.restore();rect(c,x-3,y-21*scale,6,2,'#80ba85');
  if(q.type==='miner'&&q.workerCargo>0){crystal(c,x,y-25,.56,'#a4fae2');rect(c,x-3,y-32,6,1,'#e8fff0');}
  if(q.ward>0){rect(c,x-8,y-13,1,14,'#e4e9bd');rect(c,x+7,y-13,1,14,'#e4e9bd');}
  if(q.type!=='miner'&&q.energy>=99)rect(c,x-3,y-25*scale,6,1,'#f9df90');
 }else{rect(c,x-3,y-22*scale,6,2,q.boss?'#f2c773':'#cf776f');}
 if(q.boss||q.hp<q.maxHp){const width=q.boss?27:14,yy=y-26*scale;rect(c,x-width/2,yy,width,3,'#453e49');rect(c,x-width/2+1,yy+1,Math.max(1,(width-2)*q.hp/q.maxHp),1,q.side>0?'#b0d98a':'#dd8174');}
}
function meter(c,x,y,w,value,max,col,reverse=false){rect(c,x,y,w,8,'#3e414b');const n=(w-2)*Math.max(0,value)/max;if(n>0)rect(c,reverse?x+w-1-n:x+1,y+1,n,6,col);stroke(c,x,y,w,8,'#c3b99d')}
function card(c,f,i,m){
 const id=CARDS[i],d=U[id],x=3+i*76,selected=m.selection===i,can=m.ore>=d.cost;
 rect(c,x,185,74,29,selected?'#3c4e52':'#243540');stroke(c,x,185,74,29,selected?'#e6d2a0':'#556d70');rect(c,x+1,186,72,1,d.color);c.save();c.translate(0,6);
 // The class glyph is designed from its role, not a letter-only menu.
 if(id==='miner')crystal(c,x+9,193,.7,'#9bd5cb');
 else if(id==='guard'){rect(c,x+4,184,11,12,'#647a90');rect(c,x+5,185,9,10,'#a8c6cf');rect(c,x+8,187,3,6,'#efe1b0');}
 else if(id==='mage'){rect(c,x+8,183,2,15,'#846caa');crystal(c,x+9,184,.55,'#d6a8ea')}
 else if(id==='archer'){poly(c,[[x+5,183],[x+14,190],[x+5,197],[x+10,190]],'#d5b37c');rect(c,x+5,184,1,12,'#d4d5c5')}
 else{rect(c,x+8,183,2,12,'#dcd6b8');rect(c,x+4,193,10,2,'#a98c63')}
 text(c,d.name.toUpperCase(),x+18,182,6,selected?'#ffdfa0':'#d8e0cf');
 text(c,d.role,x+18,189,6,d.color);text(c,d.cost+' G',x+18,197,7,can?'#e9d390':'#cb8274');c.restore();
}
function title(c,m,drawSprite){
 const t=m.attract||0,p=themes.meadow;rect(c,0,0,W,H,'#30444e');
 rect(c,0,0,W,120,'#b1beae');ellipse(c,192,77,62,62,'#d8cca5');poly(c,[[0,91],[36,40],[72,79],[104,37],[157,84],[201,60],[253,87],[305,37],[353,54],[384,27],[384,172],[0,172]],'#677f75');
 poly(c,[[0,110],[45,76],[100,106],[146,86],[202,121],[266,82],[320,109],[384,65],[384,186],[0,186]],'#426b62');
 rect(c,0,150,W,66,'#516d58');rect(c,0,177,W,39,'#2a3c44');
 tower(c,12,80,62,98,1);tower(c,315,84,62,94,-1);rect(c,11,179,362,2,'#c0a781');
 // Layered poster silhouettes: small banner troops on the distant ridge,
 // and big actual native sprite portraits in the foreground clash.
 for(const [x,type,side]of [[83,'guard',1],[166,'archer',1],[220,'mageEnemy',-1],[302,'golem',-1]])unit(c,{x,lane:2,type,side,hp:U[type].hp,maxHp:U[type].hp,age:t,hit:0,attack:.1},m.atlas,drawSprite,t);
 for(const [x,y,art,dir,scale]of [[119,167,'hero',6,2.2],[166,166,'skeleton_wizard',6,1.60],[254,167,'werewolf',2,2.16],[292,166,'golem',2,1.72]]){
  ellipse(c,x,y+2,scale*9,scale*2.2,'#253d40');
  drawSprite(c,m.atlas,{id:art,x,y,direction:dir,action:'attack',frame:Math.floor(t*3)%4,scale});
 }
 // Native poster kit: broad guard shield, a raised crystal spell and enemy
 // claw glints. These foreground shapes are original decorative game art.
 poly(c,[[123,139],[139,141],[137,158],[130,164],[122,157]],'#263f4b');
 poly(c,[[125,141],[137,143],[135,156],[130,160],[124,155]],'#93b7c3');
 rect(c,128,145,3,11,'#d9d9b2');rect(c,125,149,10,2,'#d9d9b2');
 crystal(c,184,134,1.2,'#c6a7e3');
 for(let i=0;i<3;i++)poly(c,[[237,142+i*4],[230,144+i*4],[235,145+i*4]],'#f1cc9e');
 rect(c,44,8,296,64,'#1d3039f2');stroke(c,44,8,296,64,'#d2b78c');stroke(c,49,12,286,56,'#637b77');rect(c,52,14,280,1,'#b1c19e');
 text(c,'LEGENDARY',192,16,25,'#ffe3a5','center');text(c,'F R O N T I E R',192,44,16,'#bce1c8','center');
 text(c,'THREE LANES. TEN KEEPS. ONE FRONTIER.',192,187,8,'#e7d1a4','center');text(c,'A RECRUIT   X TACTICS   TAP HERO TO COMMAND',192,200,7,'#b8d2c2','center');
}
export function drawFrontierFrame(c,m,drawSprite){
 c.imageSmoothingEnabled=false;c.globalAlpha=1;
 if(m.mode==='title'){title(c,m,drawSprite);return;}
 const d=STAGES[m.stageIndex];terrain(c,d.theme,m.time,m.lane);
 const ids=new Set(m.selectedIds||[]);
 // World-space selection, destination marks, and hover cursor don't cover
 // sprite silhouettes or the tactical deck. Depth follows actual lane travel.
 for(const q of m.units)if(ids.has(q.id)){const y=LANES[0]+42*(q.lanePos??q.lane)+4;ellipse(c,q.x,y,10,3,'#b5e5a0');ellipse(c,q.x,y,8,2,'#536d5a');if(q.order==='move'||q.targetLane!==q.lane){const tx=q.orderX??q.x,ty=LANES[q.targetLane]+3;const dx=tx-q.x,dy=ty-y,n=Math.min(22,Math.ceil(Math.hypot(dx,dy)/10));for(let j=1;j<n;j++)rect(c,q.x+dx*j/n,y+dy*j/n,2,1,'#dfd7a0');stroke(c,tx-4,ty-3,9,6,'#e8dc9e');}}
 for(const q of [...m.units].sort((a,b)=>(a.lanePos??a.lane)-(b.lanePos??b.lane)||a.x-b.x))unit(c,q,m.atlas,drawSprite,m.time);
 for(const q of m.units)if(ids.has(q.id)){const y=LANES[0]+42*(q.lanePos??q.lane)+2,sy=y-(q.type==='guard'?29:24);poly(c,[[q.x-3,sy-3],[q.x+3,sy-3],[q.x,sy]],'#f8dfa1');}
 for(const s of m.shots){const y=LANES[s.lane]-11;rect(c,s.x-(s.dir??s.side)*5,y,5,1,s.color);if(s.speed<120){ellipse(c,s.x,y,3,3,s.color);rect(c,s.x-1,y-1,2,2,'#e9e8c8')}else rect(c,s.x,y-1,3,3,'#e0d2a5');}
 for(const e of m.effects){c.globalAlpha=Math.min(1,e.t*5);const y=LANES[e.lane]-8;for(let i=0;i<5;i++){const a=i*1.256;rect(c,e.x+Math.cos(a)*(7-e.t*12),y+Math.sin(a)*(7-e.t*12),2,2,e.color);}}c.globalAlpha=1;
 // HUD never crosses lane or selection card bounds.
 rect(c,0,0,W,33,'#1c3039');rect(c,0,32,W,1,'#b7ad91');
 text(c,'ALLY KEEP',5,2,7,'#a9d9a6');meter(c,5,13,95,m.home,m.maxHp,'#8cc889');
 text(c,'FOE KEEP',379,2,7,'#e0a49a','right');meter(c,284,13,95,m.keep,m.enemyMaxHP,'#d68a80',true);text(c,Math.ceil(m.home)+'/'+m.maxHp,53,13,6,'#f5ecd1','center');text(c,Math.ceil(m.keep)+'/'+m.enemyMaxHP,331,13,6,'#f5ecd1','center');
 text(c,'SECTOR '+m.stage+'/10',192,1,8,'#f3db9e','center');text(c,d.name,192,11,7,'#bdd7c7','center');text(c,m.goal==='defense'?(m.holdTime>0?'DEFEND '+Math.ceil(m.holdTime)+'S':'CLEAR REMAINING'):'SIEGE THE KEEP',192,22,6,'#e5d2a7','center');
 crystal(c,8,28,.63);text(c,Math.floor(m.ore)+' GEMS',17,22,7,'#ead4a3');text(c,'SCORE '+m.score,378,22,7,'#ead4a3','right');
 if(d.boss&&!m.bossDefeated){text(c,m.bossSpawned?'BOSS L'+(m.bossLane+1):'BOSS SOON',278,22,6,'#efb68f','right');}
 for(let i=0;i<3;i++){const y=LANES[i];rect(c,42,y-8,7,15,i===m.lane?'#f2d7a0':'#516d65');text(c,String(i+1),45,y-5,7,i===m.lane?'#182a35':'#e0e9ca','center');if(m.gatherCd[i]>0)rect(c,74,y+6,14*m.gatherCd[i]/2.8,1,'#e7c98a');}
 rect(c,0,168,W,48,'#172b34');
 const cmds=['ONE','TYPE','ALL','ADV','HOLD','BACK','FORM','POWER'];
 for(let i=0;i<cmds.length;i++){const x=i*48+1,sel=(i===0&&m.scope==='one'||i===1&&m.scope==='type'||i===2&&m.scope==='all'),power=i===7&&m.units.some(q=>ids.has(q.id)&&q.energy>=99);rect(c,x,169,46,14,sel?'#59725c':power?'#846647':'#2f4852');stroke(c,x,169,46,14,sel?'#ebd69d':power?'#f8d894':'#5f7777');text(c,sel&&m.selectedCount?cmds[i]+' '+m.selectedCount:cmds[i],x+23,173,7,sel||power?'#fff0bd':'#d6e6d8','center');}
 for(let i=0;i<CARDS.length;i++)card(c,CARDS[i],i,m);
 if(m.tactical){const x=m.cursorX,y=m.cursorY;rect(c,x-6,y,4,1,'#fff2bf');rect(c,x+3,y,4,1,'#fff2bf');rect(c,x,y-6,1,4,'#fff2bf');rect(c,x,y+3,1,4,'#fff2bf');if(m.selectedCount>0)text(c,m.selectedCount+' READY',7,34,6,'#e7e5b1');}
 if(m.notice&&m.phase==='fight'){rect(c,105,34,174,12,'#23333bcf');text(c,m.notice,192,36,7,'#f7e0aa','center');}
 if(m.phase==='between'||m.mode==='paused'||m.mode==='won'||m.mode==='lost'){
  rect(c,0,34,W,135,'#14232bb9');rect(c,56,54,272,95,'#243841');stroke(c,56,54,272,95,'#c3aa84');
  const label=m.mode==='won'?'FRONTIER LIBERATED':m.mode==='lost'?'KEEP LOST':m.mode==='paused'?'PAUSED':'SECTOR SECURED';
  text(c,label,192,62,17,'#f4d9a3','center');text(c,'SCORE '+m.score,192,85,10,'#c4dbcb','center');
  if(m.phase==='between'&&m.mode==='playing'){
   for(let i=0;i<10;i++){rect(c,80+i*23,105,19,9,i<m.stage?'#95cf9b':'#53666a');if(i%2===1)rect(c,88+i*23,107,3,5,'#d9b779');}
   text(c,'VETERANS +5% POWER / +4% HEALTH',192,116,6,'#c4dbcb','center');text(c,'A ADVANCE TO '+(m.stage+1)+'/10',192,129,8,'#f4d9a3','center');
  }else text(c,m.mode==='paused'?'START TO RESUME':'A / START NEW CAMPAIGN',192,121,9,'#e4d3a3','center');
 }
}
