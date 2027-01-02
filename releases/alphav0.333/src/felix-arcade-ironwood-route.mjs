/** Hand-authored Ironwood campaign route and native paper-map renderer. */
import {drawIronwoodMapTerrain,ironwoodMapPathColor} from "./felix-arcade-ironwood-map-art.mjs";
import {IRONWOOD_MAP_LEFT,IRONWOOD_MAP_RIGHT,IRONWOOD_MARKER_LIFT} from "./felix-arcade-ironwood-map-journey.mjs";
const F=['#223c38','#335546','#53745a','#2b4539','#7d7850','#a18a5a'];
const R=['#293640','#47565b','#70756c','#354447','#89806b','#b19a73'];
const N=['#252c3e','#414158','#5f5366','#383940','#76665e','#99846c'];
const K=['#33283c','#534052','#80605c','#4c3a40','#8b6f5f','#c39a6a'];
export const IRONWOOD_CHAPTERS=Object.freeze(['THE WOODLANDS','THE BROKEN ROAD','THE CURSED ROOTS','THE SIEGE ROAD','THE IRONWOOD KEEP']);
const data=[
 ['bramble-road','BRAMBLE ROAD','Break the bone patrol','The old road is sealed.',0,0,F,[['skeleton','skeleton','slime'],['zombie','skeleton','bat']]],
 ['pine-path','PINE PATH','Ambush among the pines','A runner brings word of the King.',0,1,F,[['slime','skeleton_archer'],['spider','skeleton']]],
 ['wolf-hollow','WOLF HOLLOW','Break the prowling pack','The wolves guard a stolen banner.',0,2,F,[['wolf','bat'],['wolf','spider']]],
 ['rangers-rest','RANGERS REST','Rescue the hidden trail','The ranger marks a way north.',0,3,F,[['slime','bat','wolf'],['zombie','skeleton_archer']]],
 ['fang-grove','FANG GROVE','Defeat the Moonfang Alpha','The pack breaks the King\'s oath.',0,4,F,[['wolf','wolf'],['werewolf']],{type:'werewolf',name:'MOONFANG ALPHA',hp:175}],
 ['stone-ford','STONE FORD','Cross the river ruins','The river hides a broken bridge.',1,0,R,[['skeleton_archer','spider'],['zombie','ghost']]],
 ['ruined-crossing','RUINED CROSSING','Clear the cursed ruins','A drowned soldier knows the way.',1,1,R,[['spider','wolf','ghost'],['imp','zombie','wolf']]],
 ['fallen-abbey','FALLEN ABBEY','Silence the hexed choir','The abbey bells ring without hands.',1,2,R,[['skeleton','ghost'],['skeleton_wizard','skeleton']]],
 ['cinder-steps','CINDER STEPS','Push through the ember patrol','Ash on the stones marks a ritual.',1,3,R,[['imp','imp'],['ghost','wolf']]],
 ['ash-spire','ASH SPIRE','Defeat the Ash Magus','The spell falters; the roots awaken.',1,4,R,[['skeleton','imp'],['skeleton_wizard']],{type:'skeleton_wizard',name:'ASH MAGUS',hp:220}],
 ['roots-night','ROOTS OF NIGHT','Cut through the wardens','Darkness gathers under ancient bark.',2,0,N,[['werewolf','skeleton_wizard','skeleton'],['tree_ent','ghost','spider']]],
 ['mire-trail','MIRE TRAIL','Hold against the marsh beasts','A safe lantern marks the next path.',2,1,N,[['slime','ghost'],['spider','tree_ent']]],
 ['moon-briar','MOON BRIAR','Survive the lunar hunters','Moonlit briars whisper a warning.',2,2,N,[['werewolf','bat'],['wolf','ghost']]],
 ['thorn-court','THORN COURT','Break the ancient briar guard','The forest itself has been bound.',2,3,N,[['tree_ent','spider'],['werewolf','skeleton_wizard']]],
 ['root-heart','ROOT HEART','Defeat the Thorn Ancient','The freed roots open the siege road.',2,4,N,[['tree_ent','ghost'],['tree_ent']],{type:'tree_ent',name:'THORN ANCIENT',hp:310}],
 ['sentry-bridge','SENTRY BRIDGE','Cross the guarded causeway','The King\'s patrol watches the bridge.',1,0,R,[['skeleton','imp'],['werewolf','ghost']]],
 ['smoke-pass','SMOKE PASS','Break the cinder ambush','Smoke reveals the distant towers.',2,1,N,[['imp','imp','bat'],['skeleton','werewolf']]],
 ['watchtower','WATCHTOWER','Clear the outer sentries','An old watchfire points to the keep.',3,0,K,[['skeleton_archer','zombie'],['skeleton_wizard','wolf']]],
 ['siege-yard','SIEGE YARD','Disable the rear guard','The last siege engine lies silent.',3,1,K,[['tree_ent','imp'],['werewolf','skeleton_wizard']]],
 ['outer-gate','OUTER GATE','Defeat the Gatekeeper','The great eye falls; the doors open.',3,2,K,[['werewolf','imp'],['beholder']],{type:'beholder',name:'GATEKEEPER',hp:360}],
 ['banner-hall','BANNER HALL','Fight the oathbound guard','The banners bear a broken crown.',3,3,K,[['skeleton_archer','werewolf'],['skeleton_wizard','zombie']]],
 ['sunken-vault','SUNKEN VAULT','Face the buried guardians','A seal reveals the King\'s true curse.',3,4,K,[['ghost','skeleton'],['tree_ent','imp']]],
 ['iron-stairs','IRON STAIRS','Climb the final defenses','Every step trembles with stone.',3,5,K,[['wolf','werewolf'],['skeleton_wizard','imp']]],
 ['throne-approach','THRONE APPROACH','Break the royal escort','The guardian\'s crown glows beyond.',3,6,K,[['beholder','werewolf','imp']]],
 ['ironwood-keep','IRONWOOD KEEP','Defeat the Ironwood King','Free the kingdom from the stone oath.',3,7,K,[['beholder','werewolf','imp'],['golem']],{type:'golem',name:'IRONWOOD KING',hp:660}]
];
export const IRONWOOD_ROUTE=Object.freeze(data.map((s,i)=>Object.freeze({id:s[0],title:String(i+1).padStart(2,'0')+' '+s[1],short:s[1],sub:s[2],story:s[3],biome:s[4],variant:s[5],palette:s[6],waves:s[7],boss:s[8]||null,chapter:Math.floor(i/5),timeGoal:s[8]?Math.round(18+s[8].hp/35):Math.round(12+s[7].flat().length*1.2),damageGoal:s[8]?22:10})));
export const IRONWOOD_OLD_STAGE_MAP=Object.freeze([0,6,10,24]);
export const IRONWOOD_OLD_SIX_STAGE_MAP=Object.freeze([0,5,10,15,20,24]);
export const ironwoodStageId=(s,i)=>s?.id||'custom-'+i;
export function ironwoodNodes(stages){
 return stages.map((s,i)=>{const col=i%5,x=47+col*72,y=99+(col%2)*19;return {id:ironwoodStageId(s,i),x,y,chapter:Math.floor(i/5),biome:s.biome??Math.min(3,i),label:s.short||s.title.replace(/^\d+\s*/,''),index:i};});
}
export function ironwoodUnlocked(stages,completed){
 const n=stages.findIndex((s,i)=>!completed.has(ironwoodStageId(s,i)));return n<0?stages.length-1:n;
}
export function ironwoodMapDirection(nodes,selected,unlocked,x,y){
 if(!nodes[selected]||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.4)return selected;
 const direction=Math.abs(x)>=Math.abs(y)?Math.sign(x):Math.sign(y);
 return Math.max(0,Math.min(unlocked,selected+direction));
}
const px=Math.round,rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(px(x),px(y),Math.max(1,px(w)),Math.max(1,px(h)));};
function path(c,a,b,color,locked){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);for(let i=9;i<d-7;i+=locked?6:3)rect(c,a.x+dx*i/d-1,a.y+dy*i/d-1,locked?2:3,2,color);}
function pine(c,x,y){rect(c,x-1,y-3,2,6,'#826846');for(let k=0;k<3;k++){rect(c,x-1-k*2,y-12+k*3,3+k*4,4,'#53704f');rect(c,x-1-k,y-12+k*3,2+k*2,1,'#97a671');}}
function ruin(c,x,y){rect(c,x-7,y-8,15,10,'#887968');rect(c,x-5,y-12,4,5,'#b5a486');rect(c,x+3,y-10,4,4,'#b5a486');rect(c,x-5,y-6,4,2,'#cdbf98');rect(c,x+1,y-3,3,5,'#564f47');}
function thorn(c,x,y){rect(c,x-2,y-11,4,14,'#68536b');rect(c,x-7,y-8,6,2,'#68536b');rect(c,x+1,y-9,6,2,'#68536b');rect(c,x-6,y-12,2,5,'#85728a');rect(c,x+5,y-13,2,5,'#85728a');rect(c,x-4,y+1,8,2,'#68536b');}
function keep(c,x,y){rect(c,x-10,y-11,21,14,'#7d6762');rect(c,x-10,y-14,5,4,'#a38a72');rect(c,x-2,y-14,5,4,'#a38a72');rect(c,x+6,y-14,5,4,'#a38a72');rect(c,x-3,y-5,7,8,'#493c3a');rect(c,x-8,y-8,3,2,'#ceaf88');}
export function drawIronwoodMap(c,stages,{completed,ratings={},selected,unlocked,text,marker,markerPose=null,traveling=false,won=false}){
 const all=ironwoodNodes(stages),chapter=markerPose?.chapter??(all[selected]?.chapter||0),nodes=all.filter(n=>n.chapter===chapter),region=IRONWOOD_CHAPTERS[chapter]||'THE ROAD';c.save();c.imageSmoothingEnabled=false;
 rect(c,0,0,384,216,'#20272c');rect(c,7,7,370,202,'#655648');rect(c,10,10,364,196,'#b49b6d');rect(c,13,13,358,190,'#dbca95');
 for(let i=0;i<72;i++){const x=16+((i*71+31)%340),y=70+(i*37%90);rect(c,x,y,4+i%8,1,i%3?'#c7b382':'#d1c08e');}
 text(c,'JOURNEY THROUGH IRONWOOD',192,19,'#56463c',1,'center');
 const chapters=Math.ceil(stages.length/5);
 for(let i=0;i<chapters;i++){const x=37+i*64,done=unlocked>=i*5+4&&completed.has(ironwoodStageId(stages[i*5+4],i*5+4));rect(c,x,33,54,12,i===chapter?'#8f714d':i*5<=unlocked?'#b19d6b':'#c1b084');text(c,(done?'CLEAR ': 'CH ')+(i+1),x+27,36,i===chapter?'#fff0ba':'#69573f',1,'center');}
 text(c,region+(traveling?' / TRAVELLING':' / MOVE TO SELECT'),192,51,'#65523d',1,'center');
 drawIronwoodMapTerrain(c,nodes,stages);
 for(let i=0;i<nodes.length-1;i++)path(c,nodes[i],nodes[i+1],ironwoodMapPathColor(nodes[i].biome,nodes[i].index<unlocked),nodes[i].index>=unlocked);
 const first=nodes[0],last=nodes.at(-1);if(first?.index>0)path(c,{x:IRONWOOD_MAP_LEFT-7,y:first.y},first,ironwoodMapPathColor(first.biome,first.index<=unlocked),first.index>unlocked);if(last&&last.index<all.length-1)path(c,last,{x:IRONWOOD_MAP_RIGHT+7,y:last.y},ironwoodMapPathColor(last.biome,last.index<unlocked),last.index>=unlocked);
 for(const n of nodes){
  const done=completed.has(n.id),locked=n.index>unlocked,sel=n.index===selected;
  const color=locked?'#9a886b':done?'#618260':'#c18b4e';
  rect(c,n.x-9,n.y-9,19,19,'#6f5b48');rect(c,n.x-7,n.y-7,15,15,color);
  rect(c,n.x-5,n.y-5,11,11,locked?'#b3a17b':done?'#a4b77b':'#f3d99b');
  text(c,String(n.index+1),n.x,n.y-3,locked?'#766954':'#4a4834',1,'center');
  if(sel){rect(c,n.x-13,n.y-13,27,2,'#e9bd69');rect(c,n.x-13,n.y+12,27,2,'#e9bd69');rect(c,n.x-13,n.y-13,2,26,'#e9bd69');rect(c,n.x+12,n.y-13,2,26,'#e9bd69');}
  for(let i=0;i<3;i++){const xx=n.x-9+i*7,yy=n.y+15,filled=i<(ratings[n.id]||0),shade=filled?'#8c6a32':'#aca083',face=filled?'#f1ca59':'#c1b18b';rect(c,xx+2,yy,1,1,shade);rect(c,xx,yy+1,5,2,shade);rect(c,xx+1,yy+3,3,1,shade);rect(c,xx+1,yy+4,1,1,shade);rect(c,xx+3,yy+4,1,1,shade);if(filled){rect(c,xx+1,yy+1,3,1,face);rect(c,xx+2,yy+2,1,2,face);}}
 }
 const chosen=all[selected],def=stages[selected];const pose=markerPose??(chosen?{x:chosen.x,y:chosen.y-IRONWOOD_MARKER_LIFT,dir:1,moving:false,distance:0}:null);if(pose)marker?.(pose.x,pose.y,pose);rect(c,21,164,342,35,'#6f5b48');rect(c,23,166,338,31,'#8d7552');
 if(chosen){text(c,chosen.label+'  '+(traveling?'WALKING':completed.has(chosen.id)?'A REPLAY':'A ENTER'),192,168,'#fff2ca',1,'center');text(c,def.story||def.sub,192,179,'#f0e4c2',1,'center');text(c,'STAR: CLEAR  TIME MAX '+Math.ceil(def.timeGoal||60)+'S  DMG MAX '+(def.damageGoal||35),192,190,'#f4d88f',1,'center');}
 c.restore();return true;
}
