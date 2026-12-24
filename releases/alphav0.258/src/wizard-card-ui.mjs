import {albumFlight} from './guardian-raven.mjs';
import {paintItem} from './item-art.mjs';
import {ITEMS} from './items.mjs';
import {Animator} from './animation.mjs';
import {WIZARD_CARDS} from './wizard-album.mjs';
import {wizardCardActor} from './wizard-cards.mjs';
import {wizardCardIds} from './wizard-card-collection.mjs';

const portraits=new WeakMap(),reading=new WeakMap();
export function speechLine(seconds){
 if(seconds<9)return -1;
 const elapsed=seconds-9;
 return elapsed%31<4.5?Math.floor(elapsed/31)%2:-1;
}
const node=(tag,text='',className='')=>{
 const element=document.createElement(tag);
 element.className=className;
 element.textContent=text;
 return element;
};

export function wizardCardCollectionPopup(panel,game,p,button){
 const view=p.ui.wizardCards,album=p.inventory[view.packIndex];
 const owned=new Set(wizardCardIds(album)),total=WIZARD_CARDS.length;
 const index=Math.min(Math.max(0,view.index||0),total-1);
 const current=WIZARD_CARDS[index],card=owned.has(current.id)?current:null;
 const popup=node('section','','inventory-popover wizard-card-popover');
 popup.setAttribute('role','dialog');
 popup.setAttribute('aria-label','Chocolate Card Collection');
 popup.tabIndex=-1;
 const dispatch=action=>game.inventoryAction(p,action);
 const header=node('header');
 header.append(node('strong','Chocolate Card Collection'));
 const close=button('×','wizard-card-close',()=>dispatch('close'));
 close.setAttribute('aria-label','Close card collection');header.append(close);popup.append(header);
 const slots=node('nav','','wizard-card-slots');slots.setAttribute('aria-label','All wizard card slots');
 let found=0;
 for(const [slot,entry] of WIZARD_CARDS.entries()){
  const collected=owned.has(entry.id);
  if(collected)found++;
  const label=collected?entry.name:'Uncollected';
  const marker=button(collected?String(slot+1):'?','wizard-card-slot-'+slot,()=>dispatch('wizard-card:'+slot));
  marker.className=`wizard-card-slot ${collected?'is-collected':'is-missing'}`;
  marker.dataset.slot=slot;
  marker.setAttribute('aria-label',`Card ${slot+1} · ${label}`);
  marker.title=label;
  if(slot===index)marker.setAttribute('aria-current','true');
  slots.append(marker);
 }
 popup.append(node('small',`${found} / ${total} collected · ${total-found} missing`,'wizard-card-progress'),slots);
 const page=node('article','','wizard-page');
 const frame=node('div','','wizard-frame');
 const previousRead=reading.get(view);
 const now=performance.now()/1000;
 if(previousRead?.index!==index)reading.set(view,{index,start:now});
 const copy=node('div','','wizard-card-copy');
 copy.setAttribute('aria-live','polite');
 if(card){
  const portrait=node('canvas','','wizard-card-portrait');
  portrait.width=132;portrait.height=148;
  portrait.setAttribute('role','img');portrait.setAttribute('aria-label',`Animated portrait of ${card.name}`);
  const bubble=node('div','','wizard-speech');
  bubble.setAttribute('role','status');
  portraits.set(portrait,{card,bubble,start:reading.get(view).start});
  drawWizardCardPortrait(portrait,now);
  frame.append(portrait,bubble);
  copy.append(node('small',card.role,'wizard-role'),node('h3',card.name),node('p',card.description));
  if(ITEMS[card.equipment.chest]?.albumKit){
   const {chest,hand1,gloves,shoulders}=card.equipment;
   const signature=shoulders||gloves||hand1;
   const gear=node('div','Equipped · '+ITEMS[signature].name,'wizard-gear');
   gear.title=[chest,hand1,gloves,shoulders].filter(Boolean).map(id=>ITEMS[id].name).join(' · ');
   const icon=node('canvas');
   icon.width=icon.height=24;
   paintItem(icon.getContext('2d'),signature);
   gear.prepend(icon);
   copy.append(gear);
  }
  const stats=node('div','','wizard-stats');
  for(const [label,value] of Object.entries(card.stats)){
   const row=node('div'),bar=node('i');
   bar.style.setProperty('--rating',value*10+'%');
   row.append(node('span',label),bar,node('b',String(value)));
   row.setAttribute('aria-label',label+' '+value+' of 10');
   stats.append(row);
  }
  copy.append(stats);
 }else{
  const unknown=node('div','?','wizard-card-placeholder');
  unknown.setAttribute('role','img');unknown.setAttribute('aria-label','Uncollected wizard card');
  copy.append(node('h3','Uncollected card'));
  frame.append(unknown);
  copy.append(node('p','Open a Chocolate Frog to discover another portrait.'));
 }
 page.append(frame,copy);popup.append(page);
 const nav=node('nav','','wizard-card-navigation');nav.setAttribute('aria-label','Browse wizard card slots');
 const previous=button('‹','wizard-card-prev',()=>dispatch('prev'));
 const next=button('›','wizard-card-next',()=>dispatch('next'));
 previous.dataset.nav='wizard-card-prev';next.dataset.nav='wizard-card-next';
 previous.setAttribute('aria-label','Previous wizard card');next.setAttribute('aria-label','Next wizard card');
 nav.append(previous,node('span',`${index+1} / ${total}`),next);popup.append(nav);
 popup.addEventListener('wheel',event=>{
  if(!event.deltaY)return;
  event.preventDefault();event.stopPropagation();
  dispatch(event.deltaY>0?'next':'prev');
 },{passive:false});
 popup.addEventListener('keydown',event=>{
  const action={ArrowLeft:'prev',ArrowUp:'prev',PageUp:'prev',ArrowRight:'next',ArrowDown:'next',PageDown:'next',Escape:'close'}[event.key];
  if(!action)return;
  event.preventDefault();event.stopPropagation();dispatch(action);
 });
 panel.querySelector('.item-tooltip')?.remove();
 panel.append(popup);
 if(p.device==='keyboard')popup.focus({preventScroll:true});
}

let animator;
export function drawWizardCardPortrait(canvas,time){
 const entry=portraits.get(canvas);
 if(!entry)return;
 const {card,bubble,start}=entry;
 const line=card.lines[speechLine(time-start)]||'';
 if(bubble.textContent!==line)bubble.textContent=line;
 const c=canvas.getContext('2d');
 const {width,height}=canvas;
 c.imageSmoothingEnabled=false;

 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const [sky,haze,ridge]=card.stats.Power>=9?['#261f50','#af6594','#493160']:
  card.stats.Wit>=9?['#14284a','#549abb','#254063']:['#122843','#46a69e','#224256'];
 rect(0,0,width,height,'#171627');
 rect(2,2,128,144,'#dbaf69');
 rect(4,4,124,140,'#31233c');
 const dusk=c.createLinearGradient(0,8,0,115);
 dusk.addColorStop(0,sky);dusk.addColorStop(1,haze);
 rect(7,7,118,134,dusk);
 for(let y=-13;y<=13;y++){
  const dx=Math.floor(Math.sqrt(169-y*y));
  const edge=Math.abs(y+2)>12?91+dx:Math.min(91+dx,97-Math.floor(Math.sqrt(144-(y+2)**2)));
  if(edge>=91-dx)rect(91-dx,32+y,edge-91+dx+1,1,'#ffe7ac');
 }
 for(let i=0;i<38;i++){
  const x=10+(i*61)%111,y=12+(i*23)%73;
  if(x>75&&y<49)continue;
  c.globalAlpha=.55+.35*Math.sin(time*1.7+i);
  rect(x,y,1,1,'#fff3d6');
  if(i%6===0){rect(x-2,y,5,1,'#ffe6a2');rect(x,y-2,1,5,'#ffe6a2');}
 }
 c.globalAlpha=1;
 for(let x=7;x<125;x+=2){
  const y=84+Math.round(8*Math.sin(x*.14)+5*Math.sin(x*.29));
  rect(x,y,2,120-y,ridge);
 }
 for(const x of [14,26,104,116]){
  const base=x===14||x===116?61:81;
  rect(x-4,base,9,120-base,sky);
  for(let j=0;j<7;j++)rect(x-j,base-14+j*2,1+2*j,2,sky);
  for(let j=0;j<3;j++)rect(x-2,base+5+j*9,2,4,'#edb873');
 }
 rect(7,111,118,30,'#19192f');
 rect(7,111,118,1,'#c98d72');
 for(const [y,w,color] of [[130,92,ridge],[127,84,'#cea26b'],[121,82,'#514161'],[125,52,'#211d35']])
  rect(66-w/2,y,w,6,color);
 const poseTime=card.id==='medivh'?Math.max(0,time-start):time;
 const actor=wizardCardActor(card,poseTime);
 if(card.id==='medivh')actor.guardianFlight=albumFlight(poseTime);
 const size=card.id==='medivh'?94:card.id==='merlin'?80:ITEMS[card.equipment.chest]?.albumKit?102:92;
 (animator??=new Animator()).draw(c,{...actor,x:width/2,y:129},poseTime,size);
 c.fillStyle='#e1c584';
 for(const [x,y] of [[8,8],[width-13,8],[8,height-13],[width-13,height-13]]){
  c.fillRect(x+2,y,1,5);c.fillRect(x,y+2,5,1);
 }
}
