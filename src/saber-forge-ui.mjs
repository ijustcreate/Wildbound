import {ITEMS} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {npcDialogueAction} from './npc-quests.mjs';
import {openControllerKeyboard} from './controller-keyboard.mjs';
import {cleanSaberName,SABER_NAME_LIMIT} from './saber-forge-data.mjs';

const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;};
function icon(type,size=48){
 const canvas=el('canvas','','saber-item');canvas.width=canvas.height=size;
 drawItem(canvas.getContext('2d'),type,size/2,size/2,size);
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',ITEMS[type].name);return canvas;
}
export function saberForgePanel(panel,g,p,view,button){
 const u=p.ui,{color,path,materials,reason}=view.forge;
 const box=el('section','','saber-forge');box.setAttribute('role','dialog');box.setAttribute('aria-label','Create a custom lightsaber');
 const action=(id,label,cls='')=>{
  const index=view.choices.findIndex(c=>c.action===id),choice=view.choices[index];
  const b=button(label,`npc-choice-${index}`,()=>{
   if(p.ui!==u||choice.disabled)return;
   u.index=index;npcDialogueAction(g,p,id);
  });
  b.type='button';b.className='npc-dialogue-choice '+cls;b.dataset.index=index;
  b.classList.toggle('selected',index===u.index);b.disabled=!!choice.disabled;
  b.setAttribute('aria-current',String(index===u.index));return b;
 };
 const controls=panel.npcDialogueControls;
 const help=()=>el('small',`${controls.select} · Move   ${controls.accept} · Select   ${controls.close} · Close`,'saber-controls');
 const scroll=el('div','','saber-forge-scroll');
 const work=el('div','','saber-work');
 const preview=el('section','','saber-preview');
 const blade=icon('sister_saber_'+color.toLowerCase(),96);
 const bladeName=el('strong',cleanSaberName(u.saberName)||path.name,'saber-preview-name');
 const def=ITEMS['sister_saber_'+color.toLowerCase()];
 const identity=el('div','','saber-identity');identity.append(el('small','YOUR BLADE','saber-eyebrow'),bladeName,el('small',color+' · '+path.title));
 const attributes=el('div','','saber-attributes');attributes.append(el('p',path.bonus,'saber-bonus'),el('small',`${def.damage} damage · ${def.reach} reach · Ignites on hit`));
 preview.append(blade,identity,attributes,el('p',path.lore,'saber-lore'));
 // The native weapon icon is enlarged exactly 2x, preserving the approved pixels.
 const recipe=el('section','','saber-recipe');recipe.append(el('h3','1 · Place materials'),el('small',`${materials.filter(m=>m.placed).length} / 2 placed`,'saber-recipe-count'));
 const slots=el('div','','saber-materials');
 for(const m of materials){
  const b=action('material:'+m.type,'','saber-material');b.classList.toggle('placed',m.placed);
  const socket=el('div','','saber-socket');socket.append(icon(m.type,32));
  const ask=!m.owned&&m.type==='legendary_essence';
  b.append(socket,el('strong',ITEMS[m.type].name),el('span',m.placed?'✓ Placed':m.owned?'Select to place':ask?'Missing · Ask Daka':'Missing'),el('small','In backpack: '+m.owned));
  b.setAttribute('aria-label',(m.placed?'Remove ':m.owned?'Place ':ask?'Ask Daka about ':'Missing ')+ITEMS[m.type].name);b.setAttribute('aria-pressed',String(m.placed));slots.append(b);
 }
 recipe.append(slots,el('small','Uses one of each on creation. Nothing is spent until then.','saber-reserve-help'));
 work.append(preview);const options=el('div','','saber-options');options.append(recipe);scroll.append(options);work.append(scroll);
 const palette=el('section','','saber-palette');palette.append(el('h3','2 · Choose a crystal'));
 const swatches=el('div','','saber-swatches');swatches.setAttribute('role','group');swatches.setAttribute('aria-label','Blade color');
 for(const [name,hex] of Object.entries(view.crystals)){
  const b=action('crystal:'+name,'','saber-swatch');b.style.setProperty('--saber-color',hex);
  b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(name===color));b.title=name;
  b.append(el('span',name===color?'✓':''),el('small',name));swatches.append(b);
 }
 palette.append(swatches);options.append(palette);
 const naming=el('div','','saber-naming'),label=el('label','3 · Name your blade');
 const input=el('input');input.type='text';input.maxLength=SABER_NAME_LIMIT;input.value=u.saberName||'';input.placeholder=path.name;
 input.dataset.action='saber-name';input.setAttribute('aria-label','Blade name');input.autocomplete='off';
 const limit=el('small',`${Array.from(input.value).length} / ${SABER_NAME_LIMIT} · Leave blank for ${path.name}`);
 input.oninput=()=>{u.saberName=cleanSaberName(input.value);bladeName.textContent=u.saberName||path.name;limit.textContent=`${Array.from(u.saberName).length} / ${SABER_NAME_LIMIT} · Leave blank for ${path.name}`;};
 input.onchange=()=>{input.value=cleanSaberName(input.value);input.oninput();};
 const edit=action('name','Rename','saber-edit-name');
 label.append(input);naming.append(label,edit,limit);options.append(naming);
 const links=el('div','','saber-links');links.append(action('back','Back to Daka'));options.append(links);
 const footer=el('footer','','saber-forge-footer');
 const status=el('p',u.notice||reason||'Both materials are placed. Your blade is ready to create.','saber-status');status.setAttribute('role','status');
 const summary=el('div','','saber-summary');summary.append(el('strong',color+' · '+path.bonus,'saber-compact-bonus'),status);
 footer.append(summary,action('bind','Create custom saber','saber-create'),help());
 box.append(work,footer);panel.append(box);
 if(u.editSaberName){delete u.editSaberName;queueMicrotask(()=>{if(p.ui===u&&input.isConnected)openControllerKeyboard(input,{title:'Name your blade',returnFocus:edit});});}
}
