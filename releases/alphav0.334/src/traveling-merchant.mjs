import {normalizeMapleIceCreamMerchant} from './maple-visits.mjs';
import {ITEMS,BACKPACK_SLOTS,canGive,give,sellValue,MARLOW_EQUIPMENT} from './items.mjs';
import {protectedItem} from './field-systems.mjs';
import {drawTorchFlame} from './torch-flame.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {locationClearing} from './location-clearing.mjs';
import {drawCampfire,drawCampfireLabel} from './campfire-art.mjs';
import {emporiumOwlOffer,owlAdoptionReason,purchaseEmporiumOwl} from './owl-companions.mjs';
import {drawWaterActor} from './actor-water-art.mjs';
import {drawPintoHorse} from './pinto-horse-art.mjs';
import {atAlleyCounter} from './diagon-alley.mjs';
import {atZonkoCounter,zonkoMerchant} from './hogsmeade.mjs';
export function merchantSites(g){
 const queue=[[25,25]],seen=new Set(['25:25']),sites=[];
 for(let i=0;i<queue.length;i++){const [tx,ty]=queue[i],x=tx*32+16,y=ty*32+16;
  if(Math.hypot(x-800,y-800)>230&&!g.blocked(x,y,24,false,false,false,0)&&!g.blocked(x+48,y+12,22,false,false,false,0)&&!g.blocked(x-32,y+8,12,false,false,false,0))sites.push({x,y});
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=tx+dx,ny=ty+dy,key=nx+':'+ny;if(nx<2||ny<2||nx>47||ny>47||seen.has(key))continue;seen.add(key);const px=nx*32+16,py=ny*32+16;
   // The table itself occupies the seed cell; exit its immediate area first.
   if(Math.hypot(px-800,py-800)<110||!g.blocked(px,py,8,false,false,true,0))queue.push([nx,ny]);
  }
 }return sites;
}
export function spawnMerchant(g){
 if(g.merchant)return true;
  const sites=merchantSites(g),site=sites[Math.min(sites.length-1,Math.floor(g.random()*sites.length))];
  if(site){const clear=locationClearing(g,site,g.seed||0),{x,y}=clear.center;
  g.merchant={x,y,campX:x,campY:y,faceX:0,faceY:1,step:0,name:'Marlow Moss',stock:[{item:{type:'critter_net',qty:1},price:24},{item:{type:'empty_jar',qty:1},price:4},{item:{type:'critter_cage',qty:1},price:8}],horse:{x:x+48,y:y+12,faceX:-1,faceY:0,step:0},revision:0};
  g.message('Marlow Moss has made camp. “The board takes chances. I take coins.”');return true;
 }return false;
}
export function tickMerchant(g,dt){
 const m=g.merchant;if(!m||g.phase!=='play')return;
 m.campX??=m.x;m.campY??=m.y;
 const trade=g.players.some(p=>p.ui?.shop==='merchant'||(!p.room&&p.hp>0&&Math.hypot(p.x-m.x,p.y-m.y)<70));
 const walk=(a,x,y,speed,radius)=>{const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);a.moving=false;if(d<3)return;const step=Math.min(d,speed*dt),mx=dx/d*step,my=dy/d*step,ox=a.x,oy=a.y;if(!g.blocked(a.x+mx,a.y,radius,false,false,false,0))a.x+=mx;if(!g.blocked(a.x,a.y+my,radius,false,false,false,0))a.y+=my;const moved=Math.hypot(a.x-ox,a.y-oy);if(moved>.001){a.faceX=dx/d;a.faceY=dy/d;a.step=(a.step||0)+moved*.19;a.moving=true;}};
 if(!trade){const t=(g.time||0)*.13;walk(m,m.campX+Math.sin(t)*28,m.campY+Math.cos(t)*20,10,8);}else m.moving=false;
 const h=m.horse;if(h){const gap=Math.hypot(h.x-m.x,h.y-m.y);if(gap>44)walk(h,m.x-(m.faceX||1)*35,m.y-(m.faceY||0)*35,25,14);else h.moving=false;}
}
export function openMerchant(g,p){if(p.fate)return false;const m=g.merchant;if(!m||p.room||Math.hypot(p.x-m.x,p.y-m.y)>65)return false;p.ui={shop:'merchant',panel:'stock',index:0,page:0,notice:'“Mind the horse. She counts your change.”'};return true;}
export const merchantFor=(g,p)=>p.ui?.zonkoMerchant?zonkoMerchant(g,p):p.ui?.sundae?normalizeMapleIceCreamMerchant(g.trainTest?.finalGame?.scoopMerchant):p.ui?.alleyShop?g.trainTest?.alleyMerchants?.[p.ui.alleyShop]:p.ui?.trainTailor?g.trainTest?.tailor:g.merchant;
// Only Marlow's existing free-roaming camp explicitly offers a fish premium.
const vendorFor=(g,p)=>merchantFor(g,p)===g.merchant&&g.merchant?.name==='Marlow Moss'?'marlow':undefined;
export function merchantRows(g,p){
 const mode=p.ui?.panel,owner=p.profileId||p.id;
 return (mode==='pack'?p.inventory:merchantFor(g,p)?.stock||[]).flatMap((entry,index)=>{
  const item=mode==='pack'?entry:entry?.item;
  if(!item||mode!=='pack'&&(mode==='buyback'?entry.seller!==owner:entry.seller!=null))return [];
  return [{index,item,price:mode==='pack'?sellValue(item.type,vendorFor(g,p))*item.qty:entry.price}];
 });
}
export function merchantPurchaseReason(p,item,price,g){
  const owl=emporiumOwlOffer(p,item);
  if(owl)return owlAdoptionReason(g,p,owl,price);
  if((p.coins||0)<price)return 'You need '+(price-(p.coins||0))+' more gold.';
  if(!canGive(p.inventory,item.type,item.qty,BACKPACK_SLOTS,item))return 'Not enough backpack space for this purchase.';
  return '';
}
export function merchantAction(g,p,action){
 const u=p.ui;if(u?.shop!=='merchant')return false;const m=merchantFor(g,p);
 const inReach=m&&(u.zonkoMerchant?atZonkoCounter(g,p):u.sundae?p.scoopShop:u.alleyShop?atAlleyCounter(g,p,u.alleyShop):Math.hypot(p.x-m.x,p.y-m.y)<=100);
 if(!inReach||action==='close'||p.room){p.ui=null;return true;}
 if(m.zonko&&u.panel!=='stock')u.panel='stock';
 const rows=merchantRows(g,p),at=Math.max(0,rows.findIndex(row=>row.index===u.index));
 if(action.startsWith('panel:')||action==='tab'||action==='panel'||action==='panelNext'||action==='panelPrev'){
  const tabs=m.trainTailor||m.buyOnly?['stock']:['stock','pack','buyback'];u.panel=action.startsWith('panel:')?action.slice(6):tabs[(tabs.indexOf(u.panel)+(action==='panelPrev'?2:1))%3];
  if(!tabs.includes(u.panel))u.panel='stock';u.index=merchantRows(g,p)[0]?.index??0;u.page=0;u.notice='';
 }
 else if(action.startsWith('select:')){const n=Number(action.slice(7));if(rows.some(row=>row.index===n))u.index=n;}
 else if(['next','prev','up','down','pageNext','pagePrev'].includes(action)){const step=['next','down','pageNext'].includes(action)?1:-1;u.index=rows[Math.max(0,Math.min(rows.length-1,at+step))]?.index??0;}
 else if(action==='use'){
  if(u.panel==='pack'){
   const item=p.inventory[u.index];if(!item)return true;
   if(ITEMS[item.type]?.libraryBook||ITEMS[item.type]?.libraryCard){u.notice='Return library items directly to the librarian.';return true;}
   if(protectedItem(p,item.type)){u.notice='Unlock this item in Field Kit first.';return true;}
   const price=sellValue(item.type,vendorFor(g,p))*item.qty;m.stock.push({item:structuredClone(item),price,seller:p.profileId||p.id});p.inventory[u.index]=null;p.coins=(p.coins||0)+price;u.notice=`Sold for ${price} gold. Buy it back for exactly ${price}.`;
   if(m.alleyShop&&ITEMS[item.type]?.owlCage){
    const receipt=((g.trainTest.alleyPurchases??={})[p.id]??={spent:0,gold:0,items:[],delta:{}});
    receipt.gold+=price;receipt.delta[item.type]=(receipt.delta[item.type]||0)-item.qty;
   }
  }else{
   const entry=m.stock[u.index];if(!entry)return true;
   if(entry.seller&&entry.seller!==(p.profileId||p.id)){u.notice='Reserved for its original owner.';return true;}
   const reason=merchantPurchaseReason(p,entry.item,entry.price,g);
   if(reason){u.notice=reason;return true;}
   const owl=emporiumOwlOffer(p,entry.item);
   if(owl){
    if(!purchaseEmporiumOwl(g,p,entry.item.type,entry.price))return true;
    u.notice=`${owl.name} is your companion. Open Companion care to give it a name.`;
   }else{
   if(!give(p.inventory,entry.item.type,entry.item.qty,BACKPACK_SLOTS,entry.item))return true;
   p.coins-=entry.price;if(m.alleyShop){const receipt=((g.trainTest.alleyPurchases??={})[p.id]??={spent:0,gold:0,items:[],delta:{}});receipt.baseline??={};receipt.baseline[entry.item.type]??=p.inventory.filter(a=>a?.type===entry.item.type).reduce((n,a)=>n+a.qty,0)-entry.item.qty;receipt.spent+=entry.price;receipt.delta[entry.item.type]=(receipt.delta[entry.item.type]||0)+entry.item.qty;}else if(m.trainTailor&&!m.sundae){const receipt=((g.trainTest.tailorPurchases??={})[p.id]??={spent:0,items:[]});receipt.spent+=entry.price;receipt.items.push(structuredClone(entry.item));}if(entry.seller)m.stock.splice(u.index,1);u.index=Math.min(u.index,Math.max(0,m.stock.length-1));u.page=Math.floor(u.index/8);u.notice=m.zonko?'Wrapped and ready.':m.sundae?'Ice cream added to backpack.':m.trainTailor?'A fine fit. Safe travels to Hogwarts!':'“A fine trade. Try not to get eaten.”';
   }
  }const remaining=merchantRows(g,p);if(!remaining.some(row=>row.index===u.index))u.index=remaining[Math.min(at,remaining.length-1)]?.index??0;
  u.tradeSerial=(u.tradeSerial||0)+1;m.revision++;g.uiRevision=(g.uiRevision||0)+1;g.onSound?.(u.panel==='pack'?'sell':'purchase',p);g.persist?.();
 }return true;
}
export function marlowVisual(m){return {...m,sprite:'player',kind:'player',hp:100,equipment:MARLOW_EQUIPMENT,
 appearance:{...DEFAULT_APPEARANCE,skin:'#c29b73',shirt:'#657c51',pants:'#5a5142',shoes:'#554535',hair:'sidepart',hairColor:'#4e3929',face:'stubble'}};}
export function drawMerchant(c,g,animator){const m=g.merchant;if(!m)return;
 drawWaterActor(c,g,marlowVisual(m),43,pose=>animator.draw(c,pose,g.time,43));
 c.save();c.translate((m.campX??m.x)-32,(m.campY??m.y)+5);c.fillStyle='#644730';c.fillRect(-9,5,20,4);c.fillRect(-3,0,5,12);drawTorchFlame(c,0,0,g.time,m.x);c.restore();
 if(m.horse)drawPackHorse(c,m.horse,g.time);
 c.save();c.textAlign='center';c.font='9px sans-serif';c.fillStyle='#f1e1b9';c.fillText('Marlow Moss · Trade E / Y',m.x,m.y+33);c.restore();
}
export function drawPackHorse(c,horse,time){
 drawPintoHorse(c,{...horse,coat:'pack'},time);
}
