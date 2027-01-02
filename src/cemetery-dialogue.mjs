// Convert the cemetery's single authored lines to the same universal player-
 // owned conversation model as other quest NPCs. The caller commits existing
 // quest/reward state once on open; drawing or replying never repeats it.
const roomOf=(g,p)=>p.wildLandsRoom!==undefined?p.wildLandsRoom:(g.trainTest?.design.activeRoom||null);
const nameFor=a=>a.name||'Cemetery resident';
export function openCemeteryDialogue(g,p,person,text){
 if(!person||p.ui||p.hp<=0)return false;
 const actor={id:person.id,name:nameFor(person),x:person.x,y:person.y,face:person.face||1,faceX:person.faceX??person.face??1,faceY:person.faceY??0,
  home:!!person.home,asleep:!!person.asleep,duet:!!person.duet,searching:!!person.searching,moving:false,tending:false,hp:1,sprite:'player'};
 const prefix=actor.name+': ';
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:'cemetery:'+String(actor.id),index:0,cemeteryResident:{actor,text:String(text||'').startsWith(prefix)?text.slice(prefix.length):text,room:roomOf(g,p),twilight:!!p.twilightReality}};
 Object.assign(p,{consumeInput:true,interactUsed:true,charge:0,moving:false,menuRepeat:0});
 return true;
}
export function validCemeteryDialogue(g,p){
 const u=p.ui,dialogue=u?.cemeteryResident,a=dialogue?.actor;
 return !!(u?.shop==='npc-dialogue'&&a&&p.hp>0&&!p.room&&u.ownerDevice===p.device&&
  roomOf(g,p)===dialogue.room&&!!p.twilightReality===dialogue.twilight&&Math.hypot(a.x-p.x,a.y-p.y)<110);
}
export function cemeteryDialogueView(g,p){
 if(!validCemeteryDialogue(g,p))return null;
 const {actor,text}=p.ui.cemeteryResident;
 const title=actor.id==='keeper'?'Cemetery keeper':actor.id==='dog'?'Silas’s faithful dog':'Cemetery spirit';
 return {npc:{...actor,title},title,text,choices:[{label:actor.id==='dog'?'Step away':'Goodbye',action:'close'}]};
}
export function cemeteryDialogueAction(g,p,action){
 if(!p.ui?.cemeteryResident)return false;
 if(!validCemeteryDialogue(g,p)||['close','use','choice:0'].includes(action)){p.ui=null;p.consumeInput=true;return true;}
 if(['next','prev','up','down'].includes(action))p.ui.index=0;
 return true;
}
