// A physical confirm cannot be inherited across an opening conversation or
// replayed through both use and interact aliases. DOM click remains separate.
const sessions=new WeakMap();
const directions=['next','prev','down','up'];
export function dispatchDialogueInput(g,p,input={},old={},interactConfirm=false){
 const u=p.ui;if(u?.shop!=='npc-dialogue'){sessions.delete(p);return false;}
 const held=!!input.use||!!input.interact,wasHeld=!!old.use||!!old.interact;
 let state=sessions.get(p);if(state?.ui!==u){state={ui:u,released:!held&&!wasHeld};sessions.set(p,state);}
 if(!held)state.released=true;
 const edge=k=>!!input[k]&&!old[k];
 const confirm=state.released&&!wasHeld&&(edge('use')||interactConfirm&&edge('interact'));
 if(held)state.released=false;
 if(edge('close')){g.inventoryAction?.(p,'close');return true;}
 const direction=directions.find(edge);if(direction){g.inventoryAction?.(p,direction);return true;}
 if(confirm){g.inventoryAction?.(p,'use');return true;}
 for(const action of ['panel','offhand','sockets','store','drop','dropOne','pick','split'])if(edge(action)){g.inventoryAction?.(p,action);break;}
 return true;
}
