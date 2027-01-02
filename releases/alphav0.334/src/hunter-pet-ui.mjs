import {hasSetSkill} from './items.mjs';
import {companionReserve,switchHunterCompanion,dismissHunterCompanion,switchToScoobyCompanion,tamePet,feedPet,renamePet,restoreHunterPet} from './hunter-pets.mjs';
import {ownsScooby,activeScoobyPet} from './scooby-pet.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {openControllerKeyboard} from './controller-keyboard.mjs';
import {emporiumOwlVariant} from './owl-emporium.mjs';
import {controllerButtonNames,controllerMenuButtons} from './controls.mjs';
import {guardInventoryKeys} from './inventory-input.mjs';

const collars=[['Fern','#79c79c'],['Gold','#d9ad59'],['Rose','#cc7584'],['Glacier','#78b9df'],['Iris','#a58bd5'],['Ember','#dc8860'],['Slate','#565d6a']];
const paw=['............','...kk..kk...','..khhkkhhk..','..kggkkggk..','.kkkggggkkk.','khhgkkkkghhk','kggkkggkkggk','.kkkkggkkkk.','...kgghgk...','..kgghhggk..','..kggggggk..','...kkkkkk...'];
const pawColors={k:'#172a21',g:'#d1ac64',h:'#fae4a3'};

function node(tag,text='',className=''){
 const element=document.createElement(tag);
 if(text)element.textContent=text;
 if(className)element.className=className;
 return element;
}

export function companionMenuIcon(){
 const canvas=node('canvas','','pet-launch-icon');canvas.width=canvas.height=16;
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');
 paw.forEach((row,y)=>[...row].forEach((pixel,x)=>{
  if(pawColors[pixel]){ctx.fillStyle=pawColors[pixel];ctx.fillRect(x+2,y+2,1,1);}
 }));
 return canvas;
}

function portrait(pet,owner,width,height,size,className){
 const canvas=node('canvas','',className);canvas.width=width;canvas.height=height;
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 drawHunterPet(ctx,{...pet,x:width/2,y:Math.floor(height*.72),roostHeight:0,jumpHeight:0,groundHeight:0,owlHeight:0,
  owlPhase:'perch',faceX:.3,faceY:1,animationAction:'idle',moving:false},owner,0,size,{portrait:true});
 return canvas;
}

const species=pet=>emporiumOwlVariant(pet.owlVariant)?.name||String(pet.kind).replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
const healthText=pet=>pet.hp>0?`${Math.ceil(pet.hp)} / ${pet.maxHp} HP`:`Downed · ${Math.ceil(pet.downedRemaining??60)}s to revive`;

function healthBar(pet){
 const bar=node('progress');bar.max=pet.maxHp||1;bar.value=pet.hp;
 bar.setAttribute('aria-label',`${pet.name} health`);return bar;
}

export function petCard(p){
 const pet=p.hunterPet;
 if(!pet)return null;
 const card=node('section','','hunter-pet-card');card.style.setProperty('--pet-color',p.color||'#79c79c');
 const info=node('div','','hunter-pet-status');
 const detail=pet.hp>0?healthText(pet):`Revive · ${Math.ceil(pet.downedRemaining??60)}s`;
 info.append(node('strong',pet.name),node('small',detail),healthBar(pet));
 card.append(portrait(pet,p,48,38,32,'hunter-pet-portrait'),info);
 return card;
}

export function openPetCare(game,hero,{returnFocus,ownerDevice=hero.device}={}){
 if(document.querySelector('.pet-care-dialog[open]'))return;
 const target=game.companionCareTarget?.(hero),g=target?.game||game,p=target?.player||hero;
 const dialog=node('dialog','','pet-care-dialog'),padOwned=ownerDevice.startsWith('pad:');
 dialog.dataset.ownerDevice=ownerDevice;
 dialog.setAttribute('aria-labelledby','pet-care-title');
 dialog.addEventListener('keydown',event=>{
  guardInventoryKeys(event);
  if(padOwned&&event.key==='Escape')event.preventDefault();
 },true);
 const heading=node('header','','pet-care-heading'),title=node('h2','Companion care');title.id='pet-care-title';
 heading.append(title,node('small',hero.name,'pet-care-owner'));
 const content=node('div','','pet-care-content'),status=node('p','','pet-care-status');status.setAttribute('role','status');
 const footer=node('footer','','pet-care-footer'),hints=node('small','','pet-care-hints');
 const button=(label,control,action)=>{
  const b=node('button',label);b.type='button';b.dataset.petControl=control;b.onclick=action;return b;
 };
 const close=button('Back','close',()=>dialog.close());close.className='pet-care-close';footer.append(hints,close);
 dialog.updateControllerFamily=(family,buttons=controllerMenuButtons(family))=>{
  dialog.dataset.controllerFamily=family;
  const names=controllerButtonNames(family);
  hints.textContent=`D-pad / Stick · Navigate   ${names[buttons.confirm]} · Select   ${names[buttons.back]} · Back`;
 };
 if(padOwned)dialog.updateControllerFamily(hero.controllerFamily||'generic');
 else hints.textContent='Tab · Navigate   Enter · Select   Esc · Back';

 function showCompanions(){
  const pet=p.hunterPet,reserve=companionReserve(p),scooby=ownsScooby(p),scoobyActive=!pet&&scooby&&p.npcQuests.scoobyPet.active;
  content.replaceChildren();status.textContent='';
  let primary;
  if(pet){
   const active=node('section','','pet-care-active'),profile=node('div','','pet-care-profile'),health=node('small',healthText(pet)),bar=healthBar(pet);
   profile.append(node('h3',pet.name),node('p',species(pet)),health,bar);
   active.append(portrait(pet,p,96,76,65,'pet-care-portrait'),profile);content.append(active);
   const customize=node('section','','pet-care-customize');
   const nameLabel=node('label','Name'),name=node('input');name.value=pet.name;name.maxLength=24;name.dataset.petControl='name';
   if(padOwned){name.dataset.controllerSkip='true';name.tabIndex=-1;name.readOnly=true;}
   nameLabel.append(name);
   const field=node('div','','pet-care-collar-field'),pickers=node('div','','pet-care-collar-pickers');
   const label=node('label','Collar'),collar=node('select');
   label.htmlFor=collar.id='pet-care-collar';collar.dataset.petControl='collar';
   const color=(pet.collar||collars[0][1]).toLowerCase(),options=collars.some(([,hex])=>hex===color)?collars:[['Current color',color],...collars];
   for(const [display,hex] of options){const option=node('option',display);option.value=hex;collar.append(option);}
   collar.value=color;
   const custom=node('input');custom.type='color';custom.dataset.controllerSkip='true';
   custom.setAttribute('aria-label','Custom collar color');custom.title='Custom collar color';
   if(padOwned)custom.tabIndex=-1;
   let customOption=options===collars?null:collar.options[0];
   const refreshColor=()=>{custom.value=collar.value;collar.style.setProperty('--collar-swatch',collar.value);};
   custom.addEventListener('change',()=>{
    const hex=custom.value;
    if(!collars.some(([,value])=>value===hex)){
     if(!customOption){customOption=node('option','Custom color');collar.prepend(customOption);}
     customOption.value=hex;
    }
    collar.value=hex;refreshColor();
   });
   refreshColor();collar.addEventListener('change',refreshColor);
   pickers.append(collar,custom);field.append(label,pickers);
   const keyboard=button(padOwned?'Enter name':'On-screen keyboard','name-keyboard',()=>openControllerKeyboard(name,{title:'Name your companion',returnFocus:keyboard}));
   customize.append(nameLabel,keyboard,field);content.append(customize);
   primary=padOwned?keyboard:name;
   const actions=node('div','','pet-care-actions'),food=pet.kind==='bat'?'fruit':'meat';
   const feed=button(`Feed ${food} · 35% HP`,'feed',async()=>{
    if(g.remoteAuthoritative){
     feed.disabled=true;
     try{status.textContent=await g.serverAction(p,'feedPet');}catch(error){status.textContent=error.message;}
     finally{feed.disabled=pet.hp<=0;}
     return;
    }
    if(feedPet(g,p)){status.textContent=`${pet.name} loved the ${food}.`;health.textContent=healthText(pet);bar.value=pet.hp;}
    else status.textContent=`Stand beside ${pet.name} with ${food} in your bag.`;
   });
   feed.disabled=pet.hp<=0;
   const save=button('Save name & collar','save',async()=>{
    if(g.remoteAuthoritative){
     save.disabled=true;
     try{await g.serverAction(p,'renamePet',{name:name.value,collar:collar.value});dialog.close();}
     catch(error){status.textContent=error.message;save.disabled=false;}
     return;
    }
    if(renamePet(g,p,name.value,collar.value))dialog.close();else status.textContent='Enter a name.';
   });
   name.addEventListener('keydown',event=>{if(!padOwned&&event.key==='Enter'){event.preventDefault();save.click();}});
   actions.append(feed,save,button('Send to reserve','dismiss',()=>{if(dismissHunterCompanion(g,p))showCompanions();}));content.append(actions);
   if(pet.hp<=0)content.append(node('p','Hold Interact beside your pet for 1.6 seconds to revive it.','pet-care-empty'));
  }else if(scoobyActive){
   const active=node('section','','pet-care-active'),profile=node('div','','pet-care-profile'),actor=activeScoobyPet(p)||{kind:'scooby_doo',name:'Scooby',hp:p.npcQuests.scoobyPet.hp??100,maxHp:100};
   profile.append(node('h3','Scooby'),node('p','Active companion · whistle & snacks'));active.append(portrait(actor,p,96,76,65,'pet-care-portrait'),profile);content.append(active);
   const dismiss=button('Send to reserve','dismiss',()=>{if(dismissHunterCompanion(g,p))showCompanions();});content.append(dismiss);primary=dismiss;
  }else if(!reserve.length&&!scooby){
   content.append(node('p','No companions yet. Adopt one or use Ranger gear to tame a wild animal.','pet-care-empty'));
   if(hasSetSkill(p,'tame_pet')){
    const tame=button('Tame nearby animal','tame',async()=>{
     if(g.remoteAuthoritative){try{status.textContent=await g.serverAction(p,'tamePet');}catch(error){status.textContent=error.message;}}
     else if(tamePet(g,p))showCompanions();else status.textContent='Move closer to a tamable animal and try again.';
    });
    content.append(tame);primary=tame;
   }
  }
  if(reserve.length||scooby&&!scoobyActive){
   const section=node('section','','pet-care-reserve'),list=node('div','','pet-care-reserve-list');
   section.append(node('h3','Reserve companions'),list);
   for(const [index,record] of reserve.entries()){
    const swap=button('','switch',()=>{
     if(switchHunterCompanion(g,p,index))showCompanions();
     else status.textContent='Return to your explorer before switching companions.';
    });
    swap.setAttribute('aria-label',`Switch to ${record.name}`);
    const saved=restoreHunterPet(record);
    if(saved)swap.append(portrait(saved,p,40,32,29,'pet-care-reserve-portrait'));
    const info=node('span','','pet-care-reserve-profile');info.append(node('strong',record.name),node('small',species(record)));
    swap.append(info);list.append(swap);primary??=swap;
   }
   if(scooby&&!scoobyActive){
    const swap=button('','switch-scooby',()=>{if(switchToScoobyCompanion(g,p))showCompanions();else status.textContent='Find clear ground and keep Scooby’s whistle before switching.';});
    swap.setAttribute('aria-label','Switch to Scooby');swap.append(portrait({kind:'scooby_doo',name:'Scooby',hp:100,maxHp:100},p,40,32,29,'pet-care-reserve-portrait'));
    const info=node('span','','pet-care-reserve-profile');info.append(node('strong','Scooby'),node('small','Whistle companion'));swap.append(info);list.append(swap);primary??=swap;
   }
   content.append(section);
  }
  content.append(status);
  (primary||close).focus({preventScroll:true});
 }
 dialog.append(heading,content,footer);
 dialog.addEventListener('close',()=>{dialog.remove();returnFocus?.()?.focus({preventScroll:true});},{once:true});
 document.body.append(dialog);dialog.showModal();showCompanions();
 return dialog;
}
