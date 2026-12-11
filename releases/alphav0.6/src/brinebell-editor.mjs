import {appearanceControls} from './appearance.mjs';
import {BRINEBELL_CAST,BRINEBELL_ERRANDS} from './brinebell-data.mjs';

export function mountBrinebellEditor(root,draft,changed,items){
  const section=document.createElement('section');section.className='event-builder-section';root.append(section);
  const h=document.createElement('h3');h.textContent='Brinebell town';section.append(h);
  const label=document.createElement('p');label.textContent='Edit residents, daily work and home anchors, dialogue, sheep timing, and errands. Use Live Edit for buildings, props, boats, sheep posts, and walking routes. Individual body parts and motion are in Animation Studio.';section.append(label);
  function field(parent,text,obj,key,type='text'){
    const row=document.createElement('label'),input=document.createElement(type==='textarea'?'textarea':'input');
    row.textContent=text;row.style.cssText='display:flex;flex-direction:column;margin:8px 0';
    if(type!=='textarea')input.type=type;input.value=obj[key]??'';
    input.onchange=()=>{obj[key]=type==='number'?Number(input.value):input.value;changed();};row.append(input);parent.append(row);
  }
  field(section,'Days for full fleece',draft.settings,'woolDays','number');
  field(section,'Apple follow time in seconds',draft.settings,'followSeconds','number');
  const picker=document.createElement('select'),content=document.createElement('div');
  picker.setAttribute('aria-label','Brinebell resident');
  for(const npc of draft.cast)picker.append(new Option(npc.name,npc.id));section.append(picker,content);
  const show=()=>{
    content.replaceChildren();const npc=draft.cast.find(n=>n.id===picker.value);
    field(content,'Name',npc,'name');field(content,'Trade',npc,'title');field(content,'Greeting override',npc,'greeting','textarea');
    const outfit=document.createElement('label'),custom=document.createElement('input');
    custom.type='checkbox';custom.checked=!!npc.customOutfit;outfit.append(custom,' Use a custom explorer outfit');content.append(outfit);
    const art=document.createElement('div');art.hidden=!custom.checked;content.append(art);appearanceControls(art,npc.appearance,changed);
    custom.onchange=()=>{npc.customOutfit=custom.checked;art.hidden=!custom.checked;changed();};
    field(content,'Work X',npc.work,'x','number');field(content,'Work Y',npc.work,'y','number');
    field(content,'Home X',npc.home,'x','number');field(content,'Home Y',npc.home,'y','number');
    const q=draft.errands[npc.key];if(!q)return;
    field(content,'Quest name',q,'name');field(content,'Quest dialogue',q,'text','textarea');
    if(q.item){field(content,'Required item ID',q,'item');field(content,'Required quantity',q,'qty','number');}
    field(content,'Reward item ID or gold',q,'reward');field(content,'Reward quantity',q,'amount','number');
  };
  picker.onchange=show;show();
}
