// The party defeat menu must work even on a kiosk that cannot reliably expose
// DOM focus/geometry. Track the logical choice explicitly, synchronizing the
// same visible focus class for controller, keyboard and mouse.
export function createDefeatNavigation(dialog,{back,busy=()=>false}={}){
 let selected=null,states=new Map();
 const controls=()=>Array.from(dialog.querySelectorAll('.defeat-actions button')).filter(b=>!b.disabled&&!b.hidden&&!b.closest('[hidden]'));
 function select(button,moveFocus=true){
  const available=controls();
  if(!available.includes(button))button=available[0]||null;
  selected=button;
  for(const b of dialog.querySelectorAll('.defeat-actions button'))b.classList.toggle('menu-focus',b===selected);
  if(selected&&moveFocus){selected.focus({preventScroll:true});selected.scrollIntoView?.({block:'nearest'});}
  return selected;
 }
 const axis=pad=>Math.abs(pad.axes?.[1]||0)>.6?Math.sign(pad.axes[1]):0;
 const engaged=pad=>!!axis(pad)||pad.buttons.some(b=>b.pressed);
 const key=pad=>pad.index+'|'+(pad.id||'');
 const snapshot=pad=>({y:axis(pad),engaged:engaged(pad)});
 function reset(pads=[]){
  states=new Map(Array.from(pads).filter(Boolean).map(p=>[key(p),{...snapshot(p),blocked:engaged(p)}]));
  const help=dialog.querySelector('.defeat-help');if(help)help.textContent='D-pad / ↑ ↓ choose · Confirm / Enter select';
  select(dialog.querySelector('#defeat-continue'));
 }
 function move(delta){
  const a=controls();if(!a.length)return;
  const i=a.indexOf(selected);
  select(a[i<0?0:(i+delta+a.length)%a.length]);
 }
 function confirm(){
  if(busy())return;
  const a=controls();
  if(!a.includes(selected)){select(a[0]);return;}
  selected.click();
 }
 function step(pad,previous,buttons,labels){
  if(!dialog.open)return false;
  const k=key(pad),y=axis(pad),state=states.get(k)||{y:0,blocked:false};
  states.set(k,state);
  const pressed=i=>!!pad.buttons[i]?.pressed&&!previous?.[i];
  const active=engaged(pad);
  const help=dialog.querySelector('.defeat-help');
  if(active&&help){help.textContent='D-pad / stick choose · '+(labels?.[buttons.confirm]||'Confirm')+' select'+(!dialog.querySelector('#defeat-confirm').hidden?' · '+(labels?.[buttons.back]||'Back')+' back':'');}
  if(state.blocked){if(!active)state.blocked=false;state.y=y;return true;}
  const up=pressed(12)||(y<0&&state.y>=0),down=pressed(13)||(y>0&&state.y<=0);
  state.y=y;
  if(busy())return true;
  // Simultaneous direction + confirm must only move, never select a newly
  // focused destructive choice. Back wins over confirm.
  if(pressed(buttons.back)){back?.();return true;}
  if(up!==down){move(up?-1:1);return true;}
  if(up&&down)return true;
  if(pressed(buttons.confirm))confirm();
  return true;
 }
 dialog.addEventListener('focusin',event=>{
  if(controls().includes(event.target))select(event.target,false);
 });
 dialog.addEventListener('keydown',event=>{
  if(!dialog.open)return;
  const direction=event.key==='ArrowUp'?-1:event.key==='ArrowDown'?1:0;
  const accept=event.key==='Enter'||event.key===' ';
  if(!direction&&!accept)return;
  event.preventDefault();event.stopPropagation();
  if(busy())return;
  if(direction)move(direction);
  else if(!event.repeat)confirm();
 });
 return {reset,select,step};
}
