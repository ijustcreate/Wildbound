import {mountUniversalDialogue,dialogueFooter} from './universal-dialogue.mjs';
import {ITEMS,SLOTS,BACKPACK_SLOTS,count} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {drawHemmingPortrait} from './outfit-keeper-art.mjs';

const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const slotName=s=>s==='hand1'?'Right hand':s==='hand2'?'Left hand':s[0].toUpperCase()+s.slice(1);
export const outfitSelection=p=>Math.max(0,Math.min(2,Number(p.ui?.outfitIndex)||0));
const active=p=>Math.max(0,Math.min(2,Number(p.activeOutfit)||0));
function outfitRecord(p,i){return p.outfits?.[i]||{unlocked:i===0,name:'Set '+(i+1)};}
export function outfitPreview(p,index=outfitSelection(p)){
  const set=outfitRecord(p,index);
  return index===active(p)?{equipment:p.equipment||{},equipmentRolls:p.equipmentRolls||{},equipmentSockets:p.equipmentSockets||{}}:
    {equipment:set.equipment||{},equipmentRolls:set.equipmentRolls||{},equipmentSockets:set.equipmentSockets||{}};
}
function icon(type,cls='item-icon'){
  const c=el('canvas','',cls);c.width=c.height=48;
  if(type){const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;drawItem(ctx,type,24,24,44);}
  c.setAttribute('aria-hidden','true');return c;
}
function actionButton(button,action,label,game,p,selected=false){
  const b=button(label,action,()=>game.inventoryAction(p,action));b.type='button';b.classList.toggle('selected',selected);return b;
}
export function outfitTabs(game,p,button,editor=false){
  const nav=el('nav','','outfit-tabs');nav.setAttribute('aria-label',editor?'Choose outfit to view':'Switch equipped outfit');
  for(let i=0;i<3;i++){
    const set=outfitRecord(p,i),isActive=i===active(p),locked=!set.unlocked,chosen=editor?i===outfitSelection(p):isActive,
      loadout=outfitPreview(p,i),item=locked?'legendary_essence':loadout.equipment.hand1||loadout.equipment.chest||loadout.equipment.head||'armor';
    const b=actionButton(button,editor?'outfitSelect:'+i:'outfitSwitch:'+i,'',game,p,editor?chosen&&p.ui.outfitFocus==='tabs':isActive);
    b.className='outfit-tab'+(chosen?' outfit-chosen':'')+(locked?' outfit-locked':'') +((editor?chosen&&p.ui.outfitFocus==='tabs':p.ui.outfitSwitchFocus&&p.ui.outfitSwitchIndex===i)?' selected':'');
    b.setAttribute('aria-pressed',String(chosen));b.setAttribute('aria-label','Set '+(i+1)+': '+(locked?'Locked. Unlock with one Legendary Essence at Hemming.':set.name+(isActive?', equipped':', stored')));
    b.title=locked?'Unlock at Hemming for 1 Legendary Essence':isActive?'Currently equipped':editor?'View stored set':'Equip '+set.name;
    if(locked&&!editor)b.disabled=true;
    const label=el('span','','outfit-tab-label');label.append(el('b',(i+1)+' · '+(locked?'Locked':set.name)),el('small',locked?'1 Legendary Essence':isActive?'Equipped':editor&&chosen?'Editing · stored':'Stored',locked?'outfit-cost-full':''));if(locked)label.append(el('small','1 Essence','outfit-cost-short'));
    b.append(icon(item,'outfit-tab-icon'),label);nav.append(b);
  }
  return nav;
}
function gearItem(loadout,slot){
  const equipped=loadout.equipment[slot];
  if(equipped==='occupied')return {type:loadout.equipment.hand1,qty:1,roll:loadout.equipmentRolls.hand1,sockets:loadout.equipmentSockets.hand1||[],linked:true};
  return {type:equipped,qty:1,roll:loadout.equipmentRolls[slot],sockets:loadout.equipmentSockets[slot]||[]};
}
function editorSlot(game,p,button,tooltip,mode,index,item,slot){
  const u=p.ui,def=ITEMS[item?.type],gear=mode==='gear',selected=u.outfitFocus===mode&&(gear?u.outfitGearIndex:u.outfitPackIndex)===index;
  const b=actionButton(button,(gear?'outfitGear:':'outfitPack:')+index,'',game,p,selected);
  b.classList.add('outfit-item');if(!def)b.classList.add('empty-slot');if(item?.linked)b.classList.add('two-hand-linked');
  // Distinct persistent target mark while choosing a compatible backpack item.
  if(gear&&u.outfitGearIndex===index&&u.outfitFocus!=='gear')b.classList.add('outfit-target');
  if(!gear&&u.outfitPackIndex===index&&u.outfitFocus!=='pack')b.classList.add('outfit-target');
  b.dataset.mode=mode;b.dataset.index=String(index);if(slot)b.dataset.slot=slot;
  b.setAttribute('aria-label',(slot?slotName(slot)+': ':'')+(def?.name||'Empty')+(item?.qty>1?' x'+item.qty:''));
  if(def){b.append(icon(item.type));if(tooltip)tooltip(b,item);else b.title=def.name;}
  if(!gear&&item?.qty>1)b.append(el('span',String(item.qty),'inventory-quantity'));
  if(gear&&!def)b.append(el('span',slotName(slot),'outfit-slot-label'));
  return b;
}
export function drawOutfitDialogue(panel,game,p,button,controls){
  const portrait=el('canvas','','outfit-dialogue-portrait');
  portrait.width=96;portrait.height=96;portrait.setAttribute('aria-label','Hemming, the goblin fairy tailor');drawHemmingPortrait(portrait,game.time);
  const cast=el('div');cast.append(portrait);
  const heading=el('h2','Hemming'),line=el('p','"Oh, darling. One outfit for every adventure! Let me keep your equipment pressed, polished, and ready."');
  const body=el('div');body.append(el('p','Your first set is free. Unlock two more for one Legendary Essence each.'));
  const next=actionButton(button,'outfitContinue','Manage outfits',game,p,true);
  const choices=el('nav','','outfit-dialogue-actions');choices.append(next,actionButton(button,'outfitBack','Not now',game,p));
  const box=el('section','','outfit-dialogue');
  mountUniversalDialogue(panel,{box,portrait:cast,heading,line,body,choices,footer:dialogueFooter(controls),close:panel.querySelector('[data-action="close"]')});
}
export function drawOutfitEditor(panel,game,p,button,controls,tooltip){
  const u=p.ui,index=outfitSelection(p),set=outfitRecord(p,index),preview=outfitPreview(p,index),locked=!set.unlocked;
  const wallet=el('div','','outfit-wallet');wallet.append(el('span',p.name+' · '+count(p,'legendary_essence')+' Legendary Essence'),el('small','Stored gear uses no backpack space'));
  panel.append(wallet,outfitTabs(game,p,button,true));
  if(locked){
    const body=el('section','','outfit-locked-body');
    body.append(icon('legendary_essence','outfit-unlock-icon'),el('h2','Unlock outfit '+(index+1)));
    const confirm=u.outfitConfirm!==null&&u.outfitConfirm!==undefined;
    if(confirm){
      body.append(el('p','Spend 1 Legendary Essence to unlock this set for '+p.name+'?'));
      const actions=el('nav','','outfit-actions');actions.append(actionButton(button,'outfitUnlockConfirm',controls.accept+' · Unlock',game,p,(u.outfitActionIndex||0)===0),actionButton(button,'outfitBack',controls.close+' · Cancel',game,p,u.outfitActionIndex===1));body.append(actions);
    }else {
      body.append(el('p','Keep an extra set without using backpack space.'),el('strong','Cost: 1 Legendary Essence'));
      const unlock=actionButton(button,'outfitUnlock',controls.accept+' · Unlock outfit',game,p,u.outfitFocus==='actions');unlock.disabled=count(p,'legendary_essence')<1;
      const actions=el('nav','','outfit-actions');actions.append(unlock,actionButton(button,'outfitBack',controls.close+' · Back',game,p));body.append(actions);
    }
    panel.append(body,el('small',u.notice||'Choose an outfit above to return to its equipment.','outfit-help'));return;
  }
  const area=el('section','','outfit-equipment');
  const frame=el('div','','outfit-preview-frame'),scene=el('canvas','','inventory-scene');scene.setAttribute('aria-hidden','true');
  const portrait=el('canvas','','equipment-preview');portrait.width=180;portrait.height=220;portrait.setAttribute('aria-label','Preview '+set.name);
  const spin=(delta,label)=>{const b=button(label,delta<0?'outfit-preview-left':'outfit-preview-right',()=>{u.previewDirection=((u.previewDirection||0)+delta+8)%8;});b.className='preview-turn '+(delta<0?'preview-turn-left':'preview-turn-right');b.setAttribute('aria-label',delta<0?'Rotate preview left':'Rotate preview right');return b;};
  frame.append(scene,portrait,spin(-1,'↶'),spin(1,'↷'));area.append(frame);
  const doll=el('div','','outfit-paper-doll');
  SLOTS.forEach((slot,n)=>doll.append(editorSlot(game,p,button,tooltip,'gear',n,gearItem(preview,slot),slot)));
  area.append(doll);panel.append(area);
  const bag=el('section','','outfit-backpack');const heading=el('header','Inventory · gear to store');heading.append(el('span',p.inventory.filter(Boolean).length+' / '+BACKPACK_SLOTS));bag.append(heading);
  const grid=el('div','','outfit-pack-grid');for(let n=0;n<BACKPACK_SLOTS;n++)grid.append(editorSlot(game,p,button,tooltip,'pack',n,p.inventory[n]));bag.append(grid);panel.append(bag);
  const nav=el('nav','','outfit-actions'),source=u.outfitFocus==='actions'?u.outfitSource:u.outfitFocus;
  const gearSource=source==='gear',primary=gearSource?'outfitWithdraw':'outfitStore',actionIndex=u.outfitActionIndex||0;
  const transfer=actionButton(button,primary,controls.accept+' · '+(gearSource?'Withdraw selected':'Store selected'),game,p,u.outfitFocus==='actions'&&actionIndex===0);
  transfer.disabled=gearSource?!preview.equipment[SLOTS[u.outfitGearIndex||0]]:!ITEMS[p.inventory[u.outfitPackIndex||0]?.type]?.slot;
  const equip=actionButton(button,'outfitEquip',index===active(p)?'Equipped':'Equip '+set.name,game,p,u.outfitFocus==='actions'&&actionIndex===1);equip.disabled=index===active(p);
  const rename=actionButton(button,'outfitRenameOpen','Rename',game,p,u.outfitFocus==='actions'&&actionIndex===2);
  nav.append(transfer,equip,rename,actionButton(button,'outfitBack',controls.close+' · Back',game,p,u.outfitFocus==='actions'&&actionIndex===3));
  panel.append(nav,el('small',u.notice||'Select a gear or backpack slot · '+controls.tabs+': outfit / bag · '+controls.close+': close','outfit-help'));
  if(u.outfitRenaming){
    const overlay=el('div','','outfit-rename-overlay'),form=el('form','','outfit-rename-form'),label=el('label','Outfit name');
    const input=el('input');input.type='text';input.maxLength=20;input.value=set.name;input.setAttribute('aria-label','Outfit name');label.append(input);
    const save=el('button','Save');save.type='submit';const cancel=el('button','Cancel');cancel.type='button';cancel.onclick=()=>game.inventoryAction(p,'outfitBack');
    form.append(label,save,cancel);form.onsubmit=e=>{e.preventDefault();game.inventoryAction(p,'outfitRename:'+input.value);};form.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();game.inventoryAction(p,'outfitBack');}};
    overlay.append(form);panel.append(overlay);queueMicrotask(()=>{if(input.isConnected){input.focus();input.select();}});
  }
}