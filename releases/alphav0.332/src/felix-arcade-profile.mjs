/** Local-only arcade initials selection. Initials are labels, not authentication. */
import {readArcadeSave,arcadeInitialsSlots,arcadeLastInitials,rememberArcadeInitials,IRONWOOD_SAVE_WORDS,displayArcadeSlot} from './felix-arcade-persistence.mjs';
export function initialArcadeProfile(gameId,hero){
 const last=arcadeLastInitials(gameId,hero);
 if(gameId==='ironwood-siege'||gameId==='midnight-hunt'){const code=last||'AAA';rememberArcadeInitials(gameId,hero,code);return code;}
 return last??(readArcadeSave(gameId,hero)?'legacy':null);
}
export function showArcadeProfileEditor({container,gameId,hero,current,onChoose,onBack,party=false,purpose="select",allowedSlots=null}){
 const continuation=purpose==='continue';
 const ironwood=gameId==='ironwood-siege',hunt=gameId==='midnight-hunt',letterCode=ironwood||hunt,words=false,vocab=Array.from({length:26},(_,i)=>String.fromCharCode(65+i));
 const root=document.createElement('section');root.className='cab-profile-editor'+(ironwood?' cab-profile-ironwood-code':hunt?' cab-profile-hunt-code':'');
 const heading=document.createElement('strong');heading.textContent=continuation?'CONTINUE · ENTER SAVE CODE':ironwood?'ENTER THREE-LETTER CODE':'ENTER INITIALS';root.append(heading);
 const note=document.createElement('small');note.textContent=continuation?'Three letters · this game and character':ironwood?'Local save code (not a secure password)':'Local save · this character';root.append(note);
 const values=words?(current||'').split('-'):(current||'').split('');
 const letters=values.length===3&&values.every(s=>vocab.includes(s))?values:words?['ASH','FOX','OAK']:['A','A','A'];
 const code=()=>letters.join(words?'-':'');
 const row=document.createElement('div');row.className='cab-profile-letters';root.append(row);
 const actions=document.createElement('div');actions.className='cab-profile-actions';root.append(actions);
 const message=document.createElement('small');message.className='cab-profile-message';message.setAttribute('aria-live','polite');root.append(message);
 const buttons=[],letterButtons=[],max=8;let selection=0,typed='';
 const focus=()=>{buttons.forEach((b,i)=>{b.classList.toggle('cab-selected',selection===i);b.setAttribute('aria-current',String(selection===i));});if(!party){buttons[selection]?.focus({preventScroll:true});if(letterCode)buttons[selection]?.scrollIntoView?.({block:'nearest'});}};
 const info=()=>{const id=code(),slots=allowedSlots??arcadeInitialsSlots(gameId,hero),exists=slots.includes(id);use.textContent=continuation?'Load '+displayArcadeSlot(id):exists?'Load '+displayArcadeSlot(id):'Use '+displayArcadeSlot(id);use.disabled=continuation?!exists:!exists&&slots.length>=max;message.textContent=exists?'Saved adventure found':continuation?'No resumable save with this code':use.disabled?'Eight local saves already exist':'New save slot';letterButtons.forEach((b,i)=>b.textContent=letters[i]);};
 const cycle=(i,n)=>{letters[i]=vocab[(vocab.indexOf(letters[i])+n+vocab.length)%vocab.length];typed='';info();};
 function add(parent,text,cls,fn,selectable=true){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',fn);parent.append(b);if(selectable){const i=buttons.length;buttons.push(b);b.addEventListener('focus',()=>{selection=i;buttons.forEach((v,k)=>v.classList.toggle('cab-selected',k===i));});}return b;}
 for(let i=0;i<3;i++){
  const col=document.createElement('div');col.className='cab-profile-letter';row.append(col);
  add(col,'▲','cab-profile-step',()=>{selection=i;cycle(i,1);focus()},false);
  const b=add(col,letters[i],'cab-profile-character',()=>{selection=i;cycle(i,1);focus()});b.setAttribute('aria-label',(words?'Word ':'Initial ')+(i+1)+(words?', cycle word':', cycle letter'));letterButtons.push(b);
  add(col,'▼','cab-profile-step',()=>{selection=i;cycle(i,-1);focus()},false);
 }
 const finish=id=>{if(continuation){if(!allowedSlots?.includes(id)){message.textContent='No resumable save with this code';return;}if(onChoose(id)===false){message.textContent='Save not readable · original preserved';return;}rememberArcadeInitials(gameId,hero,id);return;}if(rememberArcadeInitials(gameId,hero,id))onChoose(id);else{message.textContent='Local storage unavailable; no save selected';}};
 const use=add(actions,'Use '+displayArcadeSlot(code()),'cab-profile-use',()=>{if(!use.disabled)finish(code());});
 if(!continuation&&!letterCode&&(readArcadeSave(gameId,hero)||current==='legacy'))add(actions,'Legacy','cab-profile-use',()=>finish('legacy'));
 if(letterCode||continuation){const saved=allowedSlots??arcadeInitialsSlots(gameId,hero);for(const id of saved.filter(id=>id!==current||id!==code()))add(actions,'Load '+id,'cab-profile-use cab-profile-saved',()=>finish(id));}
 if(current!=null||continuation)add(actions,'Back','cab-profile-back',onBack);
 container.append(root);info();if(continuation){const direct=buttons.findIndex(b=>b!==use&&b.textContent==='Load '+current);selection=!use.disabled?buttons.indexOf(use):direct>=0?direct:0;}focus();
 return {activate:()=>buttons[selection]?.click(),navigate:(n,v)=>{
  if(v&&Math.abs(v.y)>Math.abs(v.x)&&selection<3){cycle(selection,v.y>0?-1:1);return;}
  typed='';do{selection=(selection+n+buttons.length)%buttons.length;}while(n&&buttons[selection]?.disabled&&buttons.some(b=>!b.disabled));focus();
 },type:(key)=>{const i=Math.min(selection,2),k=key.toUpperCase();if(words){if(selection>=3){selection=0;typed='';}const index=Math.min(selection,2);let next=typed+k,match=vocab.find(w=>w.startsWith(next));if(!match){next=k;match=vocab.find(w=>w.startsWith(next));}if(match){typed=next;letters[index]=match;info();focus();}return;}letters[i]=k;selection=Math.min(i+1,3);info();focus();},
 keyboardNext:(enter=false)=>{if(!words||selection>=3||enter&&!typed)return false;typed='';if(enter&&selection===2){selection=3;focus();use.click();return true;}selection=Math.min(selection+1,3);focus();return true;},
 back:()=>{if(current!=null||continuation){onBack();return true;}return false;}};
}
