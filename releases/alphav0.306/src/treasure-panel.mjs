import {ITEMS,RARITIES,rollText,tierName,count} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {workshopRows,offerFor,workshopGearStats,workshopSelectedGear,workshopSalvageOutput,openedRegions} from './treasure-workshop.mjs';

export function drawTreasurePanel(panel,g,p,el,button,controls){
 panel.classList.toggle('workbench-window',p.ui.mode!=='prizes');
 if(p.ui.mode==='prizes')return drawVictoryPrizePanel(panel,g,p,el,button,controls,workshopRows(g,p),offerFor(g.trainTest,p));
 return drawWorkshopPanel(panel,g,p,el,button,controls);
}

function drawVictoryPrizePanel(panel,g,p,el,button,controls,rows,offer){
 const u=p.ui,click=action=>g.inventoryAction(p,action);
 panel.replaceChildren();
 const header=el('header','','prize-header');
 header.append(el('strong','Victory chest'),el('span',p.name),button('×','close',()=>click('close')));panel.append(header);
 const surface=el('div','','victory-prize-containers');
 const chest=el('section','','victory-prize-chest');chest.setAttribute('aria-label','Your victory rewards');
 const chestHead=el('div','','victory-prize-heading');chestHead.append(el('strong','Your rewards'));
 const reward=el('small',offer?'Choose 1 • '+offer.coins+' gold':'Personal prize claimed');
 if(offer){const icon=el('canvas');icon.width=icon.height=24;icon.style.verticalAlign='middle';icon.style.marginRight='4px';icon.setAttribute('aria-hidden','true');drawItem(icon.getContext('2d'),'gold',12,12,24);reward.prepend(icon);}
 chestHead.append(reward);chest.append(chestHead);
 const grid=el('div','','victory-prize-grid');
 rows.forEach((row,i)=>{
  const item=row.item,d=ITEMS[item?.type],b=button('','treasure-row-'+i,()=>{if(u.index!==i)click('select:'+i);click('use');});
  b.className='victory-prize-slot'+(u.index===i?' selected':'');b.setAttribute('aria-label',row.label+' — '+(row.detail||''));b.title=row.detail||row.label;
  b.style.setProperty('--rarity',RARITIES[d?.rarity]||RARITIES.common);if(d){const icon=el('canvas');icon.width=icon.height=48;drawItem(icon.getContext('2d'),item.type,24,24,44);b.append(icon);}
  b.append(el('span',row.action==='bonus'?'Shared essence':row.label,'victory-prize-name'));grid.append(b);
 });
 if(!rows.length)grid.append(el('p','No rewards left for this explorer.','victory-empty-rewards'));
 chest.append(grid);
 const row=rows[u.index];
 if(row)chest.append(el('p',row.label+' • '+(row.detail||''),'victory-prize-detail'));
 surface.append(chest);
 const bag=el('section','','victory-prize-pack'),bagHead=el('div','','victory-prize-heading');
 bagHead.append(el('strong','Your inventory'),el('small',p.inventory.filter(Boolean).length+' / 32'));bag.append(bagHead);
 const pack=el('div','','victory-prize-pack-grid');pack.setAttribute('aria-label','Backpack inventory, 32 slots');
 for(let i=0;i<32;i++){
  const item=p.inventory[i],d=ITEMS[item?.type],slot=el('button','','victory-prize-pack-slot'+(!item?' empty-slot':''));
  slot.type='button';slot.style.setProperty('--rarity',RARITIES[d?.rarity]||RARITIES.common);
  slot.setAttribute('aria-label','Backpack slot '+(i+1)+': '+(d?.name||'empty')+(item?' ×'+item.qty:''));slot.title=item?(d?.name||item.type)+': '+(d?.description||''):'Empty backpack slot';
  if(item){const icon=el('canvas');icon.width=icon.height=48;drawItem(icon.getContext('2d'),item.type,24,24,44);slot.append(icon);if(item.qty>1)slot.append(el('small',String(item.qty),'inventory-quantity'));}
  slot.onclick=()=>{const detail=bag.querySelector('.victory-pack-detail');if(detail)detail.textContent=item?(d?.name||item.type)+' • '+(rollText(item)||d?.description||''):'Empty backpack slot';};pack.append(slot);
 }
 bag.append(pack,el('small','Inventory preview • close chest to manage items','victory-pack-detail'));surface.append(bag);panel.append(surface);
 const footer=el('footer','','prize-footer');
 if(!offer&&g.trainTest.homeChest.offers.length)footer.append(el('small','Remaining prizes belong to other explorers.'));
 if(u.notice)footer.append(el('strong',u.notice));
 const claim=button(offer?'Claim selected':'Take selected','victory-claim',()=>click('use'));claim.disabled=!row;footer.append(claim,el('small',controls.select+' select • '+controls.accept+' claim • '+controls.close+' close'));panel.append(footer);
}

// Workbench is intentionally distinct from victory treasure selection.
function drawWorkshopPanel(panel,g,p,el,button,controls){
 const u=p.ui,rows=workshopRows(g,p),mode=u.mode;
 const click=action=>g.inventoryAction(p,action),root=mode==='workshop',detail=mode.endsWith('-detail'),gear=detail?workshopSelectedGear(p):null;
 const chosen=gear||(mode==='improve'||mode==='salvage'?rows[u.index]?.item:null);
 const titles={workshop:'Garage workbench',craft:'Craft ammunition',improve:'Choose gear to improve',salvage:'Choose gear to salvage','improve-detail':'Improve gear','salvage-detail':'Salvage gear',collection:'Regional treasures'};
 function icon(type,size=36){const canvas=el('canvas');canvas.width=canvas.height=48;canvas.className='bench-icon';canvas.style.width=size+'px';canvas.style.height=size+'px';if(ITEMS[type])drawItem(canvas.getContext('2d'),type,24,24,39);return canvas;}
 function quantity(item,owned=false){const name=item.type==='arrow'&&item.qty!==1?'Arrows':ITEMS[item.type].name;const span=el('span','','bench-token'+(owned&&count(p,item.type)<item.qty?' short':''));
  span.append(icon(item.type,22),el('span',owned?item.qty+' '+name+'  /  '+count(p,item.type)+' owned':item.qty+' '+name));return span;}
 function resources(label,items,owned=false){const row=el('div','','bench-resource-line');row.append(el('b',label,'bench-label'),...items.map(i=>quantity(i,owned)));return row;}
 function statline(item,next=false){const st=workshopGearStats(item),line=el('div','','bench-stat');
  if(st.current!=null){line.append(el('span',st.label),el('strong',String(st.current)));if(next&&st.next!=null){line.append(el('span','→','bench-arrow'),el('strong',String(st.next),'bench-increase'));}}
  else line.append(el('span','Mount · salvage only'));return line;}
 function readout(item,preview=false){const d=ITEMS[item.type],st=workshopGearStats(item),box=el('section','','bench-readout');
  const header=el('div','','bench-item-title'),name=el('div');
  const label=el('strong',d.name);if(d.rarity)label.style.color=RARITIES[d.rarity];
  const slotLabel={hand1:'Main hand',hand2:'Off hand',head:'Head',body:'Body',legs:'Legs',feet:'Feet',hands:'Hands',neck:'Neck',ring:'Ring',back:'Back'}[d.slot]||d.slot||'Mount';
  name.append(label,el('small',[tierName(d.rarity),slotLabel,st.rank?'Temper +'+st.rank:''].filter(Boolean).join(' · ')));
  header.append(icon(item.type,48),name);box.append(header);
  box.append(statline(item,detail&&mode==='improve-detail'&&!u.confirm));
  if(st.affixes)box.append(el('small',st.affixes,'bench-affixes'));
  if(item.sockets?.length)box.append(el('small','Socketed: '+item.sockets.map(type=>ITEMS[type]?.name||type).join(', '),'bench-affixes'));
  if(preview)box.append(el('small',mode==='improve'?'Choose to view exact upgrades.':'Choose to review the returned materials.','bench-hint'));
  return box;
 }
 panel.replaceChildren();panel.dataset.workbenchMode=mode;
 const top=el('header','','bench-header');
 const back=button(root?'×':'‹','bench-back',()=>click('close'));back.className='bench-back';back.setAttribute('aria-label',root?'Close workbench':'Back');
 const heading=el('div','','bench-heading');heading.append(el('strong',titles[mode]||'Garage workbench'),el('small',root?p.name:'Garage workbench'));
 top.append(heading,back);
 const materials=el('div','','bench-materials');
 for(const type of ['relic_dust','magic_essence','legendary_essence']){
  const mat=el('span','','bench-material');mat.append(icon(type,24),el('span',ITEMS[type].name),el('b',String(count(p,type))));materials.append(mat);
 }
 panel.append(top,materials);
 const body=el('section','','bench-body');
 panel.append(body);
 if(detail&&gear)body.append(readout(gear));
 else if((mode==='improve'||mode==='salvage')&&chosen)body.append(readout(chosen,true));
 else if(mode==='collection')body.append(el('p','Compass progress: '+openedRegions(g.trainTest).length+' discovered · '+(g.trainTest.treasureHistory?.wins||0)+' victories.','bench-hint'));
 else if(mode==='craft')body.append(el('p','Turn relic dust into arrows.','bench-hint'));
 if(u.confirm){const alert=el('div','','bench-warning');
  alert.append(el('strong',u.confirm.kind==='salvage'?'Permanently destroy this item?':'Replace this ancient item?'),el('small','Nothing is consumed until you choose Confirm. Cancel keeps your item.'));
  if(u.confirm.kind==='salvage'&&gear)alert.append(resources('You recover',workshopSalvageOutput(gear)));
  body.append(alert);
 }
 const list=el('section','','bench-list'+(root?' bench-home':mode==='improve'||mode==='salvage'?' bench-gear':''));
 body.append(list);
 if(!rows.length)list.append(el('p',mode==='improve'?'No eligible unequipped gear to improve.':'No eligible unequipped gear to salvage.','bench-empty'));
 rows.forEach((row,i)=>{
  const b=button('','treasure-row-'+i,()=>{if(u.index!==i)click('select:'+i);click('use');});
  b.className='bench-row'+(u.index===i?' selected':'')+(row.reason?' unavailable':'')+(row.progression?' progression':'')+(row.action==='confirm'?' danger':'');
  b.setAttribute('aria-selected',String(u.index===i));if(row.reason)b.setAttribute('aria-disabled','true');
  const main=el('div','','bench-row-main');if(row.item&&ITEMS[row.item.type])main.append(icon(row.item.type,root?34:mode==='improve'||mode==='salvage'?32:36));
  const text=el('div','','bench-row-text');const label=el('strong',row.label);
  if(row.action==='gear'&&ITEMS[row.item?.type]?.rarity)label.style.color=RARITIES[ITEMS[row.item.type].rarity];
  text.append(label);
  if(row.action==='gear')text.append(el('small',tierName(ITEMS[row.item.type].rarity)+' · '+(row.stat.rank?'+'+row.stat.rank+' · ':'')+(row.stat.current==null?'Mount':row.stat.label+' '+row.stat.current)));
  else if(row.detail)text.append(el('small',row.detail));
  main.append(text);
  if(root)main.append(el('span','›','bench-chevron'));
  b.append(main);
  if(row.cost?.length)b.append(resources('Cost',row.cost,true));
  if(row.output?.length&&!u.confirm)b.append(resources(row.action==='arrows'?'You receive':'You recover',row.output));
  if(row.reason)b.append(el('small',row.reason,'bench-reason'));
  list.append(b);
 });
 const footer=el('footer','','bench-footer');
 if(u.notice)footer.append(el('strong',u.notice,'bench-notice'));
 const touch=globalThis.document?.body?.classList.contains('touch-input-enabled')&&p.device==='keyboard';
 footer.append(el('small',touch?'Tap to choose · '+(root?'× close':'‹ back'):controls.select+' select · '+controls.accept+' '+(u.confirm?'choose':mode==='craft'?'craft':'choose')+' · '+controls.close+' '+(root?'close':'back')));
 panel.append(footer);
 const selected=list.querySelector('.selected');if(selected&&body.scrollHeight>body.clientHeight){
  const y=selected.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop;
  if(y+selected.offsetHeight>body.scrollTop+body.clientHeight)body.scrollTop=y+selected.offsetHeight-body.clientHeight+4;
 }
}
