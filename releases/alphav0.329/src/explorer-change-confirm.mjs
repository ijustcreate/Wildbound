// An expedition owns its current explorers. Changing an existing character is
// a deliberate save-and-return operation, never an in-place profile assignment.
export function canChangeActiveExplorer(game,player,{screen,role}={}){
 return screen==='play'&&game?.phase==='play'&&role!=='client'&&
   !(game.trainTest&&!game.trainTest.persistent)&&
   !!player?.profileId&&!!player.device&&!String(player.device).startsWith('net:')&&
   !!game.players?.includes(player);
}

export function createExplorerChangeConfirmation({document:doc=globalThis.document,canRequest,hold,release,saveAndReturn,afterReturn}){
 const d=doc.createElement('dialog');d.id='change-explorer-dialog';
 d.setAttribute('aria-labelledby','change-explorer-title');d.setAttribute('aria-describedby','change-explorer-copy');
 Object.assign(d.style,{width:'calc(100vw - 36px)',maxWidth:'420px',maxHeight:'calc(100vh - 30px)',boxSizing:'border-box',overflow:'auto',padding:'20px',border:'3px solid #90623d',borderRadius:'8px',background:'#f1e4bd',color:'#30251a'});
 const title=doc.createElement('h2');title.id='change-explorer-title';title.textContent='Change explorer?';Object.assign(title.style,{fontSize:'25px',margin:'0 0 12px',lineHeight:'1.15'});
 const copy=doc.createElement('p');copy.id='change-explorer-copy';Object.assign(copy.style,{fontSize:'17px',lineHeight:'1.4',margin:'0 0 10px'});
 const checkpoint=doc.createElement('p');checkpoint.textContent='Your current checkpoint will be saved. Your character, equipment and saves will not be deleted.';Object.assign(checkpoint.style,{fontSize:'15px',lineHeight:'1.35',margin:'0 0 14px'});
 const status=doc.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');Object.assign(status.style,{fontSize:'15px',lineHeight:'1.35',margin:'0 0 10px'});
 const actions=doc.createElement('div');Object.assign(actions.style,{display:'flex',flexDirection:'column',gap:'8px'});
 const cancel=doc.createElement('button'),confirm=doc.createElement('button');
 for(const b of [cancel,confirm]){b.type='button';Object.assign(b.style,{width:'100%',minHeight:'42px',padding:'8px 12px',whiteSpace:'normal',lineHeight:'1.25',fontSize:'16px',fontWeight:'bold',border:'1px solid #7d623b',borderRadius:'5px'});}
 cancel.textContent='Cancel · Keep playing';cancel.className='primary';cancel.style.background='#335b42';cancel.style.color='#fff1c9';cancel.autofocus=true;
 confirm.textContent='Save, end game and change explorer';confirm.style.background='#e3c38b';confirm.style.color='#38261d';
 const hint=doc.createElement('small');hint.textContent='↑ / ↓ select · Enter confirm · Esc back';Object.assign(hint.style,{display:'block',marginTop:'12px',fontSize:'13px',color:'#513f2e'});
 actions.append(cancel,confirm);d.append(title,copy,checkpoint,status,actions,hint);
 doc.body.append(d);
 let context=null,busy=false,axis=[0,0],active=cancel;
 const mark=b=>{
   if(b!==cancel&&b!==confirm)return;
   active=b;
   for(const button of [cancel,confirm]){
     button.classList.toggle('menu-focus',button===b);
     button.style.outline=button===b?'3px solid #8e582b':'none';
     button.style.outlineOffset='2px';
   }
 };
 const focus=b=>{if(!b?.disabled){mark(b);b.focus();}};
 d.addEventListener('focusin',e=>mark(e.target));
 const setBusy=value=>{busy=value;cancel.disabled=confirm.disabled=value;d.setAttribute('aria-busy',String(value));};
 const finishCancel=()=>{if(!context||busy)return false;const current=context;context=null;d.close();release(current);if(current.focus?.isConnected&&!current.focus.disabled)focus(current.focus);return true;};
 const accept=async()=>{
   if(!context||busy)return false;
   const current=context;
   if(current.player.profileId!==current.profileId||current.player.device!==current.device||!canRequest(current.game,current.player)){status.textContent='The expedition changed. Nothing was changed or deleted. Cancel to return.';focus(cancel);return false;}
   setBusy(true);status.textContent='Saving your expedition…';
   try{
     const saved=await saveAndReturn(current.game,current.player);
     if(!saved)throw Error('The expedition changed before it could be saved.');
     context=null;d.close();setBusy(false);
     // The saved lobby is already safe if the optional picker can't open.
     try{afterReturn(current);}catch(error){console.error('Could not open saved lobby explorer picker',error);}
     return true;
   }catch(error){
     status.textContent='Could not save the expedition. You can retry or cancel. '+(error?.message||error);
     setBusy(false);focus(cancel);return false;
   }
 };
 cancel.onclick=finishCancel;confirm.onclick=accept;
 d.addEventListener('cancel',event=>{event.preventDefault();finishCancel();});
 d.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finishCancel();}
   else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();e.stopPropagation();if(!busy&&!e.repeat)focus(active===cancel?confirm:cancel);
   }else if(['Enter',' '].includes(e.key)){
     e.preventDefault();e.stopPropagation();if(!busy&&!e.repeat)(active===confirm?accept():finishCancel());
   }
 });
 d.stepExplorerChangeController=(pad,previous=[],buttons={confirm:0,back:1})=>{
   if(!context||busy||d.dataset.ownerDevice!=='pad:'+pad.index)return;
   const edge=i=>!!pad.buttons[i]?.pressed&&!previous[i];
   const x=Math.abs(pad.axes?.[0]||0)>.65?Math.sign(pad.axes[0]):0,y=Math.abs(pad.axes?.[1]||0)>.65?Math.sign(pad.axes[1]):0;
   const move=[12,13,14,15].some(edge)||x!==0&&x!==axis[0]||y!==0&&y!==axis[1];axis=[x,y];
   if(edge(buttons.back)){finishCancel();return;}
   // A simultaneous direction and confirmation is only allowed to select a
   // new focus. The next deliberate confirm press performs the action.
   if(move){focus(active===cancel?confirm:cancel);return;}
   if(edge(buttons.confirm))(active===confirm?accept():finishCancel());
 };
 d.updateControllerFamily=(_,buttons)=>{hint.textContent='D-pad select · Confirm button · Back button';};
 return {dialog:d,request(game,player){
   if(context||busy||d.open||!canRequest(game,player))return false;
   context={game,player,device:player.device,profileId:player.profileId,focus:doc.activeElement};
   d.dataset.ownerDevice=player.device;
   copy.textContent='Changing '+(player.name||'your explorer')+' will end the current game of Wildbound.'+' You and any other explorers will return to the lobby together to choose characters.';
   status.textContent='';hint.textContent=player.device==='keyboard'?'↑ / ↓ select · Enter confirm · Esc back':'D-pad select · Confirm button · Back button';
   hold(context);axis=[0,0];
   try{d.showModal();focus(cancel);return true;}
   catch(error){const failed=context;context=null;release(failed);throw error;}
 },cancel:finishCancel,confirm:accept};
}
