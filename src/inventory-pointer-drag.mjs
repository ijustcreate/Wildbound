const slotSelector='.hero-panel :is(.storage-slots,.item-grid) button[data-mode]';
const location=button=>({mode:button.dataset.mode,index:Number(button.dataset.index),...(button.dataset.slot?{slot:button.dataset.slot}:{})});
const itemAt=(game,p,from)=>from.mode==='gear'?p.equipment[from.slot]:(from.mode==='pack'?p.inventory:game.storageFor(p))?.[from.index];

export function installInventoryPointerDrag(root){
 let drag=null,suppressClickUntil=0;
 const clear=()=>{
  if(!drag)return;
  const d=drag;drag=null;
  clearInterval(d.scrollTimer);
  d.ghost?.remove();d.target?.classList.remove('drop-target');
  if(root.hasPointerCapture?.(d.id))root.releasePointerCapture(d.id);
 };
 root.addEventListener('pointerdown',event=>{
  if(drag||event.button!==0||event.isPrimary===false)return;
  const button=event.target.closest?.(slotSelector),panel=button?.closest('.hero-panel');
  if(!button||button.disabled||button.classList.contains('empty-slot')||event.pointerType==='mouse'&&!panel.classList.contains('chest-redesign'))return;
  const game=panel.inventoryGame,p=panel.hero,from=location(button),ref=itemAt(game,p,from);
  if(!ref||!p.ui||p.ui.shop||p.ui.carry)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,button,panel,game,p,ui:p.ui,from,ref,snapshot:JSON.stringify(ref)};
 });
 root.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  if(drag.p.ui!==drag.ui||!drag.panel.isConnected){clear();return;}
  if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8)return;
  event.preventDefault();
  if(!drag.ghost){
   root.setPointerCapture?.(event.pointerId);
   const ghost=document.createElement('canvas'),icon=drag.button.querySelector('canvas');
   ghost.width=ghost.height=48;ghost.className='inventory-drag-ghost';
   if(icon)ghost.getContext('2d').drawImage(icon,0,0,48,48);
   document.body.append(ghost);drag.ghost=ghost;
   drag.scrollTimer=setInterval(()=>{
    if(drag&&(drag.p.ui!==drag.ui||!drag.panel.isConnected)){clear();return;}
    if(!drag?.scroll||Date.now()-drag.edgeSince<180)return;
    const box=drag.scroll.getBoundingClientRect(),y=drag.pointerY;
    if(y<box.top+24)drag.scroll.scrollTop-=10;
    else if(y>box.bottom-24)drag.scroll.scrollTop+=10;
   },40);
  }
  drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';
  drag.target?.classList.remove('drop-target');
  const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest(slotSelector);
  drag.target=hit?.closest('.hero-panel')===drag.panel?hit:null;
  drag.target?.classList.add('drop-target');
  const scroll=drag.panel.querySelector('.storage-containers')||(drag.panel.classList.contains('portrait-inventory')?drag.panel.querySelector('.storage-layout'):hit?.closest('.item-grid'));
  drag.scroll=scroll;drag.pointerY=event.clientY;
  if(scroll){const box=scroll.getBoundingClientRect();if(event.clientY<box.top+24||event.clientY>box.bottom-24)drag.edgeSince??=Date.now();else delete drag.edgeSince;}
 },{passive:false});
 root.addEventListener('pointerup',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  const d=drag;
  if(d.ghost){
   event.preventDefault();suppressClickUntil=Date.now()+450;
   const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest(slotSelector);
   if(d.p.ui===d.ui&&hit?.closest('.hero-panel')===d.panel&&itemAt(d.game,d.p,d.from)===d.ref&&JSON.stringify(d.ref)===d.snapshot)
    d.game.moveInventoryItem(d.p,d.from,location(hit));
  }
  clear();
 });
 root.addEventListener('pointercancel',clear);
 root.addEventListener('lostpointercapture',event=>{if(drag&&event.target===root&&event.pointerId===drag.id)clear();});
 globalThis.addEventListener?.('blur',clear);
 root.addEventListener('click',event=>{if(Date.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
}
