import {drawVendingCabinet} from './vending-art.mjs';
import {vendingPose} from './vending-motion.mjs';
import { drawRobotPortrait } from "./robot-art.mjs";
import { BACKPACK_SLOTS, ITEMS, sellValue } from "./items.mjs";
import { drawItem } from "./item-art.mjs";
import { controllerButtonNames } from "./controls.mjs";
import {ROBOT_COLUMNS,robotStockPage,robotBuybackIndices,robotBuying} from './robot-shop.mjs';
import {ensureVendingStock} from './shops.mjs';
const node = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function icon(type) {
  const c = node("canvas");
  c.width = c.height = 24;
  c.className = "item-icon";
  drawItem(c.getContext("2d"), type, 12, 12, 24);
  return c;
}
export function shopPanel(panel, game, p, button,tooltip) {
  const owner = game.shopOwner(p),
    u = p.ui;
  if (u.shop === "robot") {
    const purchased=robotBuying(u),indices=robotBuybackIndices(owner);
    // Another player can buy from the same robot while this panel remains open.
    if(purchased&&!indices.includes(u.robotIndex))u.robotIndex=indices[0]??0;
    panel.classList.add('scrap-shop');
    const intro=node('div',null,'robot-intro'),portrait=node('canvas',null,'robot-portrait');
    portrait.width=96;portrait.height=80;portrait.setAttribute('aria-label','SCRAP-9 portrait');drawRobotPortrait(portrait,game.time);
    const greeting=node('div');greeting.append(node('p','Sold items stay here. Buy back at the same price.'));intro.append(portrait,greeting);panel.append(intro);
    const {page,pages,start,rows}=robotStockPage(indices,u.robotIndex);
    const chest=node('div',null,'robot-chest-grids');chest.style.setProperty('--robot-rows',rows);
    const slot=(view,index,item,selected,ordinal=index)=>{
      const def=ITEMS[item?.type],b=button('','robot-'+view+'-'+(index<0?'empty-'+ordinal:index),()=>game.inventoryAction(p,'robotSelect:'+view+':'+index));
      b.className='robot-item-slot';b.dataset.index=index;b.dataset.view=view;b.classList.toggle('selected',selected);b.classList.toggle('empty-slot',!item);
      b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',(view==='sell'?'Backpack':'Sold stock')+' slot '+(ordinal+1)+': '+(def?.name||'Empty')+(item?' ×'+item.qty+' · '+sellValue(item.type)*item.qty+' gold':''));
      if(item){const c=icon(item.type);c.width=c.height=48;drawItem(c.getContext('2d'),item.type,24,24,42);b.append(c);if(item.qty>1)b.append(node('span',String(item.qty),'inventory-quantity'));b.style.setProperty('--rarity',def?.color||'#82917b');b.dataset.mode='shop';b.dataset.tooltipExtra='Stack ×'+item.qty+' · '+sellValue(item.type)*item.qty+' gold '+(view==='sell'?'to sell':'to buy back');if(tooltip)tooltip(b,item);else b.title=def?.name||item.type;}
      return b;
    };
    const buyback=node('section',null,'robot-buyback robot-chest-section'),buybackHead=node('header');buyback.classList.toggle('active',purchased);buyback.setAttribute('aria-label','Sold items available for buyback');
    const chooseBuyback=button('Sold items · '+indices.length,'robot-view-buyback',()=>game.inventoryAction(p,'robotView:buyback'));chooseBuyback.setAttribute('aria-pressed',String(purchased));buybackHead.append(chooseBuyback);
    if(pages>1){const pager=node('nav',null,'robot-buyback-pager');for(const [label,direction]of [['‹','prev'],['›','next']]){const b=button(label,'robot-page-'+direction,()=>game.inventoryAction(p,'robotPage:'+direction));b.setAttribute('aria-label',direction+' buyback page');pager.append(b);}pager.prepend(node('span',(page+1)+' / '+pages));buybackHead.append(pager);}
    buyback.append(buybackHead);const strip=node('div',null,'robot-buyback-slots');
    for(let n=0;n<rows*ROBOT_COLUMNS;n++){const index=indices[start+n],item=owner.robotStock[index];const b=slot('buyback',index??-1,item,purchased&&(u.robotIndex===index||!indices.length&&n===0),start+n);b.disabled=!item;strip.append(b);}buyback.append(strip);chest.append(buyback);
    const backpack=node('section',null,'robot-backpack robot-chest-section');backpack.classList.toggle('active',!purchased);backpack.setAttribute('aria-label','Your inventory');const packHead=button('Your inventory','robot-view-sell',()=>game.inventoryAction(p,'robotView:sell'));packHead.append(node('span',p.inventory.filter(Boolean).length+' / '+BACKPACK_SLOTS));packHead.setAttribute('aria-pressed',String(!purchased));backpack.append(packHead);
    const grid=node('div',null,'robot-backpack-slots');grid.style.setProperty('--robot-columns',ROBOT_COLUMNS);for(let i=0;i<BACKPACK_SLOTS;i++)grid.append(slot('sell',i,p.inventory[i],!purchased&&u.index===i));backpack.append(grid);chest.append(backpack);panel.append(chest);
    const item=purchased?owner.robotStock[u.robotIndex]:p.inventory[u.index],price=item?sellValue(item.type)*item.qty:0;
    const actions=node('footer',null,'robot-actions'),n=controllerButtonNames(p.controllerFamily||'generic'),accept=p.device==='keyboard'?'Enter':n[0],splitKey=p.device==='keyboard'?'2':n[3];
    const sell=button((!purchased?accept+' · ':'')+'Sell'+(!purchased&&item?' · '+price+'g':''),'robotSell',()=>game.inventoryAction(p,'robotSell'));sell.disabled=purchased||!item||p.field?.favorites?.includes(item.type);
    const back=button((purchased?accept+' · ':'')+'Buy back'+(purchased&&item?' · '+price+'g':''),'robotBuyback',()=>game.inventoryAction(p,'robotBuyback'));back.disabled=!purchased||!item||(p.coins||0)<price;
    const split=button(splitKey+' · Split','split',()=>game.inventoryAction(p,'split'));split.disabled=purchased||!(item?.qty>1);actions.append(sell,back,split);panel.append(actions,node('p',u.notice||(item?(ITEMS[item.type]?.name||item.type)+' · '+(purchased?'Buy back':'Sell stack')+' for '+price+' gold.':'Select an item. Sold items stay in buyback.'),'storage-notice'));
    if(u.split){const pop=node('div',null,'scrap-split');const amount=node('input');amount.type='number';amount.min=1;amount.max=Math.max(1,(item?.qty||1)-1);amount.value=u.split.amount;amount.oninput=()=>u.split.amount=Math.max(1,Math.min(Number(amount.max),Number(amount.value)||1));
      pop.append(node('strong','Split stack'),amount,button('Confirm split','split-confirm',()=>game.inventoryAction(p,'use')),button('Cancel','split-cancel',()=>game.inventoryAction(p,'close')));panel.append(pop);}
  } else {
    panel.classList.add('vending-refresh');
    panel.querySelector('header').textContent='BETWEEN-MART';
    const catalog=node('div',null,'vending-catalog');
    const machine = node("div", null, "vending-machine"),
      canvas = node("canvas");
    canvas.className = "vending-canvas";
    canvas.width = 360;
    canvas.height = 520;
    machine.append(canvas);
    const slots = node("div", null, "vending-slots");
    ensureVendingStock(owner).forEach((item, i) => {
      const b = button(
        '',
        "vend-" + i,
        () => game.purchaseVending(p, i),
      );
      const label=node('div',null,'vending-label');label.append(node('strong',ITEMS[item.type].name+(item.bundle>1?' x'+item.bundle:''),'vending-item-name'),node('span',item.price+' gold','vending-price'),node('small',item.qty?'x'+item.qty:'Sold out','vending-stock'));b.append(icon(item.type),label);b.classList.toggle('vending-sold-out',!item.qty);
      b.classList.toggle("selected", (!u.vendingView||u.vendingView==='catalog') && u.index === i);
      b.setAttribute('aria-disabled',String(!item.qty||(p.coins||0)<item.price));
      b.setAttribute('aria-label',ITEMS[item.type].name+' · '+item.price+' gold · '+item.qty+' in stock');
      b.dataset.mode='shop';b.dataset.tooltipExtra=(item.bundle||1)+' per purchase · '+item.price+' gold · '+item.qty+' in stock';
      tooltip?.(b,{type:item.type,qty:item.bundle||1});
      slots.append(b);
    });
    machine.append(slots);catalog.append(machine);
    const tray = node("div", null, "vending-tray");
    const orders = (p.vendingOrders || []).filter(
      (o) => o.owner === (owner.profileId || owner.id),
    );
    for (const order of orders.filter((o) => o.ready)) {
      const b = button("Collect", "collect-" + order.id, () =>
        game.collectVending(p, order.id),
      );
      b.prepend(icon(order.type));if(order.qty>1)b.append(node("span","x"+order.qty,"vending-order-qty"));b.dataset.mode='shop';tooltip?.(b,{type:order.type,qty:order.qty});
      b.classList.toggle('selected',u.vendingView==='tray'&&u.vendingOrderId===order.id);
      b.setAttribute('aria-pressed',String(u.vendingView==='tray'&&u.vendingOrderId===order.id));
      b.setAttribute('aria-label','Collect '+ITEMS[order.type].name+(order.qty>1?' ×'+order.qty:''));
      b.title = "Collect " + ITEMS[order.type].name + (order.qty>1?" ×"+order.qty:"");
      tray.append(b);
    }
    if (!orders.some((o) => o.ready))
      tray.append(
        node("span", orders.length ? "Dispensing…" : "COLLECTION TRAY"),
      );
    const falling = node("canvas", null, "vending-falling");
    falling.width = 360;
    falling.height = 520;
    machine.append(falling);
    machine.append(tray);
    const collectAll=button('Collect all','vending-collect-all',()=>game.inventoryAction(p,'collectAll'));
    collectAll.className='vending-collect-all';collectAll.classList.toggle('selected',u.vendingView==='collectAll');
    collectAll.setAttribute('aria-disabled',String(!orders.some(o=>o.ready)));
    panel.append(
      catalog,
      collectAll,
      node(
        "p",
        (u.notice?.startsWith('Dispensing')&&orders.some(o=>o.ready)?'Ready to collect. Move down to the tray or use quick collect.':u.notice) ||
          "Select a slot, then collect the falling item from the tray.",
        "storage-notice",
      ),
    );
    drawVending(canvas, game, p);
  }
  panel.append(
    node(
      "small",
      (() => {
        if (p.device === 'keyboard') return u.shop === "robot" ? "Arrows: select · Enter: confirm · 2: split · Tab: backpack / buyback · Esc: room" : "Arrows: select · Down from bottom row: tray · Enter: buy / collect · 2: quick collect · Esc: room";
        const n = controllerButtonNames(p.controllerFamily || 'generic');
        return u.shop === "robot" ? `D-pad: select · ${n[0]}: confirm · ${n[3]}: split · LB / RB: backpack / buyback · ${n[1]}: room` : `D-pad: select · ↓ from bottom row: tray · ${n[0]}: buy / collect · ${n[3]}: quick collect · ${n[1]}: room`;
      })(),
    ),
  );
}
export function drawVending(canvas, game, p) {
  if (!canvas) return;
  const c = canvas.getContext("2d"),
    owner = game.shopOwner(p);
  if (!owner) return;
  c.imageSmoothingEnabled = false;
  c.clearRect(0,0,360,520);
  const orders=(p.vendingOrders||[]).filter(o=>!o.ready&&o.owner===(owner.profileId||owner.id));
  drawVendingCabinet(c,ensureVendingStock(owner),game.time,true,orders);
  drawFalling(canvas, orders);
}

function drawFalling(canvas, orders) {
  const overlay = canvas.parentElement?.querySelector(".vending-falling");
  if (!overlay) return;
  const c = overlay.getContext("2d");
  c.clearRect(0, 0, 360, 520);
  c.imageSmoothingEnabled = false;
  for (const order of orders) {
    if (order.ready) continue;
    const pose=vendingPose(order.slot,order.elapsed);
    if(pose.stage==='push'||pose.stage==='chute')continue;
    c.save();
    // Falling behind the gold shelf trim, then appearing in the collection tray.
    c.beginPath();
    if(pose.stage==='fall')c.rect(30,58,269,342);
    else c.rect(36,430,283,45);
    c.clip();c.globalAlpha=pose.alpha??1;
    c.translate(Math.round(pose.x),Math.round(pose.y));c.rotate(pose.angle);
    drawItem(c,order.type,0,0,Math.round(30*pose.scale));
    c.restore();
  }
}
