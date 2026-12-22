import {ITEMS,RARITIES,rollText,tierName,count} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {workshopRows,offerFor} from './treasure-workshop.mjs';

export function drawTreasurePanel(panel,g,p,el,button,controls){
 const u=p.ui,rows=workshopRows(g,p),offer=offerFor(g.trainTest,p);
 const click=action=>g.inventoryAction(p,action);
 panel.replaceChildren();
 const title={prizes:'Victory chest',workshop:'Garage workbench',craft:'Improve gear',collection:'Regional treasures'}[u.mode];
 const top=el('header','','prize-header');
 top.append(el('strong',title),el('span',p.name),button('×','close',()=>click('close')));
 const gear=p.inventory[u.slot];
 const subtitle=u.mode==='prizes'?(offer?'Choose one · '+offer.coins+' gold · '+offer.marks+' event marks':'Your prize has been collected.'):
  u.mode==='collection'?'Discovered caches are marked ✓':u.mode==='craft'?[ITEMS[gear?.type]?.name,rollText(gear)].filter(Boolean).join(' · '):
  count(p,'relic_dust')+' relic dust · '+count(p,'magic_essence')+' magic essence · Bring unequipped gear';
 const list=el('section','','prize-list');
 panel.append(top,el('p',subtitle,'prize-info'),list);
 rows.forEach((row,i)=>{
  const d=ITEMS[row.item?.type],b=button('','treasure-row-'+i,()=>{
   if(u.index!==i)click('select:'+i);
   click('use');
  });
  b.className='prize-row'+(u.index===i?' selected':'');
  if(d){
   const icon=el('canvas');icon.width=icon.height=48;
   drawItem(icon.getContext('2d'),row.item.type,24,24,40);b.append(icon);
  }
  const body=el('span'),name=el('strong',row.label);
  if(d?.slot&&d.rarity){name.style.color=RARITIES[d.rarity];name.append(el('small',' · '+tierName(d.rarity)));}
  body.append(name);
  if(row.detail)body.append(el('small',row.detail));
  b.append(body);list.append(b);
 });
 const footer=el('footer','','prize-footer');
 if(u.mode==='prizes'&&!offer&&g.trainTest.homeChest.offers.length)footer.append(el('small','Remaining choices belong to other explorers.'));
 if(u.notice)footer.append(el('strong',u.notice));
 footer.append(el('small',controls.select+' select · '+controls.accept+' '+(u.confirm?'confirm':'choose')+' · '+controls.close+' back'));
 panel.append(footer);
 const selected=list.querySelector('.selected');
 if(selected)list.scrollTop=Math.max(0,selected.offsetTop-list.clientHeight/2+selected.offsetHeight/2);
}
