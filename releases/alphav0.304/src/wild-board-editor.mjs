import {wildBoardCards,boardSites,wildBoardPortal,applyWildBoardPack} from './wild-board-cards.mjs';
import {definitionPack} from './definitions.mjs';

export function mountWildBoardEditor(host,studio){
 const draft=structuredClone({cards:wildBoardCards,sites:boardSites,portal:wildBoardPortal});
 let selected=0;
 host.innerHTML='<h3>Wilds board events</h3><select aria-label="Event card"></select> <button data-add>Duplicate as new card</button><div data-fields></div><details><summary>Destination coordinates and closing effects</summary><textarea rows="12" aria-label="Board destinations"></textarea></details><details><summary>Portal timing, sound and travel rolls</summary><textarea data-portal rows="9"></textarea></details><button data-save>Save deck</button> <button data-export>Export deck</button> <label>Import deck <input type="file" accept=".json"></label><p role="status"></p>';
 const choice=host.querySelector('select'),fields=host.querySelector('[data-fields]'),sites=host.querySelector('textarea'),status=host.querySelector('[role=status]');
 function render(){
  choice.replaceChildren(...draft.cards.map((c,i)=>new Option(c.name,i)));choice.value=selected;
  const c=draft.cards[selected];fields.replaceChildren();
  for(const [key,label,options] of [
   ['name','Card title'],['classic','Classic inspiration'],['verse','Reveal verse'],['site','Destination',Object.keys(draft.sites)],
   ['mode','Objective',['trail','carry','challenge','defeat','survive','rest','mireheart']],['actors','Creature IDs, one per line'],['steps','Objective steps, one per line'],['weather','Weather',['','rain','snow','thunder']],
   ['prop','Objective prop'],['mechanic','Encounter mechanic',['','carriers','throne','toss','hive','impostor','harvest','rest','trade','reflection','ferry','offering','straps','decoy','crown','wards','mirrors','tracks','tribute','deck','tolls','shadow','melody','patrol','winch']],
   ['hazard','Hazard',['','leaks','whiteout','lightning','poison','stampede','ripples','gaze','sandstorm','smoke','frost','wail']],
  ]){
   const row=document.createElement('label'),input=document.createElement(options?'select':'textarea');row.textContent=label;
   if(options)input.append(...options.map(v=>new Option(v||'Clear',v)));
   const list=['actors','steps'].includes(key);input.value=list?c[key].join('\n'):c[key]||'';
   input.oninput=()=>{c[key]=list?input.value.split('\n').map(v=>v.trim()).filter(Boolean):input.value;if(key==='name')choice.selectedOptions[0].textContent=input.value;};
   row.append(input);fields.append(row);
  }
  sites.value=JSON.stringify(draft.sites,null,2);host.querySelector("[data-portal]").value=JSON.stringify(draft.portal,null,2);
  stagingText.value=JSON.stringify(Object.fromEntries(['offsets','limit','formation','pattern'].filter(key=>key in c).map(key=>[key,c[key]])),null,2);
 }
 const staging=document.createElement('details');staging.innerHTML='<summary>Objective positions, timing and clue sequence</summary><p>Offsets are [x, y] pairs from the arrival point, one per step. A clue pattern refers to the three objects from left to right as 0, 1 and 2.</p><textarea rows="8" aria-label="Objective staging"></textarea>';sites.parentElement.after(staging);
 const stagingText=staging.querySelector('textarea');
 function readSites(){
  draft.sites=JSON.parse(sites.value);draft.portal=JSON.parse(host.querySelector("[data-portal]").value);
  const card=draft.cards[selected],data=JSON.parse(stagingText.value||'{}');
  if(data.offsets&&!data.offsets.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite)))throw Error('Each offset needs two numbers.');
  if(data.pattern&&!data.pattern.every(n=>[0,1,2].includes(n)))throw Error('Use 0, 1 or 2 in the clue pattern.');
  for(const key of ['offsets','limit','formation','pattern']){if(data[key]!==undefined)card[key]=data[key];else delete card[key];}
 }
 function run(fn){try{fn();}catch(e){status.textContent=e.message;}}
 choice.onchange=()=>run(()=>{readSites();selected=Number(choice.value);render();});
 host.querySelector('[data-add]').onclick=()=>run(()=>{readSites();const c=structuredClone(draft.cards[selected]);c.id=crypto.randomUUID();c.name+=' copy';selected=draft.cards.push(c)-1;render();});
 host.querySelector('[data-save]').onclick=()=>run(()=>{readSites();applyWildBoardPack(draft);localStorage.setItem('wildbound-design',JSON.stringify(definitionPack(studio.events,studio.items)));studio.onSave();status.textContent='Saved. The Homestead uses this deck on its next draw.';});
 host.querySelector('[data-export]').onclick=()=>run(()=>{readSites();const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='wilds-board.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 host.querySelector('input').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data.cards?.length||!data.sites?.home)throw Error('Expected a Wilds board deck.');Object.assign(draft,data);selected=0;render();status.textContent='Imported draft. Save deck to use it in play.';}catch(err){status.textContent=err.message;}};
 render();
}
