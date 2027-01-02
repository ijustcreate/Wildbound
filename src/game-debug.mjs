import {damageDebug,setDamageDebug} from './damage-range-debug.mjs';
import {startHouseHorde} from './homestead-board.mjs';
import {siegeSizes} from './zombie-horde.mjs';
import {showJournal} from './journal-reader.mjs';
import {feedbackControls} from './desktop-feedback.mjs';
import {readTrainDesign,saveTrainDesign} from './train-design.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {WILD_LANDS_STOPS,WILD_LANDS_GATES,WILD_LANDS_REDWOOD_DESTINATIONS,wildLandsTravel} from './wild-lands-world.mjs';
import {openTrainEditor,requestTrainRoute,repairTrain} from './train-test.mjs';
import {ITEMS,give as giveItem} from './items.mjs';
import {spawnEventTestBoard,removeEventTestBoard} from './event-test-board.mjs';

export function spawnDebugItem(game,ownerId,type,amount,destination='inventory') {
 const p=game.players.find(p=>String(p.id)===String(ownerId));
 const qty=Number(amount);
 if(!p)return {ok:false,message:'No explorer is associated with this menu. Reopen it from your player.'};
 if(!ITEMS[type])return {ok:false,message:'Unknown item.'};
 if(!Number.isInteger(qty)||qty<1||qty>999)return {ok:false,message:'Choose a whole amount from 1 to 999.'};
 if(!['inventory','ground'].includes(destination))return {ok:false,message:'Choose inventory or ground.'};
 if(destination==='inventory'){
  if(!giveItem(p.inventory,type,qty))return {ok:false,message:'Backpack full. Nothing added. Free space or choose Spawn on ground.'};
 }else game.dropLoot(p.x,p.y+28,type,qty,'Dev console · '+p.name,true);
 game.uiRevision=(game.uiRevision||0)+1;game.persist();
 const where=destination==='inventory'?p.name+'’s backpack':p.room?'the ground outside your storage portal':'the ground near '+p.name;
 return {ok:true,message:`Spawned ${qty} × ${ITEMS[type].name} in ${where}.`};
}

export function createGameDebug({getGame,events,items,metrics,onPerformanceChange=()=>{},onTrainEnter=()=>{}}) {
 let root,status,target,ownerId,returnFocus;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const say=result=>{status.textContent=result.message;status.dataset.error=String(!result.ok);};
 const close=()=>{
  root?.remove();
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 };
 const open=(host=document.body,opener)=>{
  returnFocus=document.activeElement;
  const game=getGame(),requested=opener?.id??opener??host.dataset.debugOwnerId;
  const owner=requested!=null?game.players.find(p=>String(p.id)===String(requested)||p.device===requested):game.players.find(p=>p.device==='keyboard')||game.current||(game.players.length===1?game.players[0]:null);
  ownerId=owner?.id;
  if(!root){
   root=el('section',null,'game-debug-console');
   const heading=el('h2','Developer Console');heading.id='debug-console-title';
   root.setAttribute('aria-labelledby',heading.id);
   const header=el('header',null,'debug-header'), closeButton=el('button','Close','debug-close');
   closeButton.type='button';closeButton.onclick=close;
   target=el('p',null,'debug-target');
   const title=el('div');title.append(heading,target);
   header.append(title,closeButton);
   const body=el('div',null,'debug-body');
   const tabs=el('nav',null,'debug-tabs');
   tabs.setAttribute('role','tablist');
   tabs.setAttribute('aria-label','Developer tools');
   const group=(name,key=name.toLowerCase())=>{
    const section=el('section',null,'debug-group'),tab=el('button',name);
    tab.type='button';tab.dataset.debugTab=key;tab.id='debug-tab-'+key;
    section.id='debug-panel-'+key;
    section.setAttribute('role','tabpanel');section.setAttribute('aria-labelledby',tab.id);
    tab.setAttribute('role','tab');tab.setAttribute('aria-controls',section.id);
    tab.onclick=()=>{
     for(const button of tabs.children){
      button.setAttribute('aria-selected',String(button===tab));
      button.tabIndex=button===tab?0:-1;
     }
     for(const panel of body.children)panel.hidden=panel!==section;
     body.scrollTop=0;
    };
    tab.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight','ArrowDown'].includes(e.key))return;
     e.preventDefault();
     if(e.key==='ArrowDown'){section.querySelector('button,select,input')?.focus();return;}
     const next=e.key==='ArrowLeft'?tab.previousElementSibling||tabs.lastElementChild:tab.nextElementSibling||tabs.firstElementChild;
     next.click();next.focus();
    };
    tabs.append(tab);body.append(section);
    return section;
   };
   const diagnostics=group('Diagnostics');
   const journal=el('button','Adventure Journal · Test');
   journal.dataset.debug='journal';
   journal.onclick=()=>showJournal(root,getGame());
   diagnostics.append(journal);
   for(const [side,name] of [['player','Player damage areas'],['enemy','Enemy / hazard damage areas']]){
    const b=el('button');b.dataset.debug='damage-'+side;
    b.onclick=()=>{setDamageDebug(side,!damageDebug[side]);b.textContent=name+': '+(damageDebug[side]?'ON':'OFF');b.setAttribute('aria-pressed',String(damageDebug[side]));};
    b.textContent=name+': '+(damageDebug[side]?'ON':'OFF');b.setAttribute('aria-pressed',String(damageDebug[side]));diagnostics.append(b);
   }
   diagnostics.append(el('p','Turquoise: player attack tests. Coral: enemy / hazard tests. Solid outlines show combat predicates, dashed outlines show scenery checks, crosses indicate actual damage contact (including status damage). Cover, height, defenses and target filters may still reject hits.'));

   feedbackControls(diagnostics);
   if(metrics){
    const perf=el('button');perf.dataset.debug='performance';
    const sync=()=>{perf.textContent='On-screen FPS + diagnostics: '+(metrics.enabled?'ON':'OFF');perf.setAttribute('aria-pressed',String(metrics.enabled));};
    perf.onclick=()=>{metrics.enabled=!metrics.enabled;metrics.reset();sync();onPerformanceChange(metrics.enabled);};sync();diagnostics.append(perf);
    const reset=el('button','Reset performance samples');reset.dataset.debug='performance-reset';reset.onclick=()=>metrics.reset();diagnostics.append(reset);
    diagnostics.append(el('p','Drag the diagnostics title bar to move it. Copy report includes location, enemies, frame timings and renderer errors.'));
   }
   const travelGroup=group('Travel');
   travelGroup.append(el('h3','Wild Lands'));
   const destinationLabel=el('label','Destination'),destinations=el('select');destinations.dataset.debug='wild-destination';for(const stop of [...WILD_LANDS_STOPS,...WILD_LANDS_GATES,...WILD_LANDS_REDWOOD_DESTINATIONS,...WILD_LANDS_SITES.filter(s=>!s.room)])destinations.add(new Option(stop.name,stop.id));destinationLabel.append(destinations);travelGroup.append(destinationLabel);
   const travel=el('button','Travel to destination');travel.dataset.debug='wild-travel';travel.onclick=()=>{const result=wildLandsTravel(getGame(),destinations.value);say(result);if(result.ok){root.remove();onTrainEnter();}};travelGroup.append(travel);
   const overview=el('button','Toggle world overview');overview.dataset.debug='wild-overview';overview.onclick=()=>{const t=getGame().trainTest;if(!t?.design.wildLands){say({ok:false,message:'Enter The Wild Lands first.'});return;}t.wildLandsOverview=!t.wildLandsOverview;root.remove();onTrainEnter();};travelGroup.append(overview);
   travelGroup.append(el('p','As host, hold Ctrl+Shift+A and click the minimap after resuming to move the party.'));
   const eventsGroup=group('Events & party','events');
   const eventLabel=el('label','Event'),event=el('select');event.dataset.debug='event';
   events.forEach((e,i)=>{if(e.retired)return;const o=el('option',`${i+1}: ${e.name||e.kind||e.type}`);o.value=i;event.append(o);});eventLabel.append(event);eventsGroup.append(eventLabel);
   const tools=el('div',null,'debug-tools'),spawn=el('button','Spawn selected event');spawn.onclick=()=>{const result=getGame().spawnEvent(Number(event.value),{force:true});say({ok:result!==false,message:result===false?'Could not spawn '+(events[event.value]?.name||'event'):'Spawned '+(events[event.value]?.name||'event')+' · dev override ignores level and biome restrictions.'});};tools.append(spawn);
   const patrol=el('button','Spawn Crossfire patrol');patrol.dataset.debug='crossfire-patrol';patrol.onclick=()=>{const index=events.findIndex(e=>e.name==='Crossfire patrol');if(index<0)return;event.value=String(index);spawn.click();};tools.append(patrol);
   const inv=el('label',null,'debug-checkbox'),check=el('input');check.type='checkbox';check.onchange=()=>{for(const p of getGame().players)p.invincible=check.checked;say({ok:true,message:check.checked?'Party invincibility enabled':'Party invincibility disabled'});};inv.append(check,' Party invincible');eventsGroup.append(tools,inv);
   const siege=el('label','Homestead zombies'),sizes=el('select'),start=el('button','Start zombie siege');
   sizes.dataset.debug='zombie-count';start.dataset.debug='zombie-siege';
   for(const n of siegeSizes)sizes.add(new Option(n===100?'100 · 4 waves of 25':String(n),String(n)));
   siege.append(sizes);eventsGroup.append(siege,start,el('p','Start near the Wild Lands house. Watch for red-scarf runners. At 25 or more, The Bellkeeper joins the last wave. Waves arrive every 15 seconds or when the previous wave falls.'));
   start.onclick=()=>say(startHouseHorde(getGame(),ownerId,Number(sizes.value)));
   const boardActions=el('div',null,'debug-tools');
   const board=el('button','Spawn / restart test board');board.dataset.debug='test-board';board.onclick=()=>say(spawnEventTestBoard(getGame(),ownerId));boardActions.append(board);
   const remove=el('button','Remove test board');remove.dataset.debug='remove-test-board';remove.onclick=()=>{removeEventTestBoard(getGame());getGame().persist();say({ok:true,message:'Event test board removed.'});};boardActions.append(remove);eventsGroup.append(boardActions,el('p','Hit the test board to spawn events in order. Players keep their current turn.'));
   const itemsGroup=group('Items');
   const itemLabel=el('label','Item'),item=el('select');item.dataset.debug='item';
   Object.entries(items).filter(([,v])=>v).sort((a,b)=>(a[1].name||a[0]).localeCompare(b[1].name||b[0])).forEach(([id,v])=>{const o=el('option',`${v.name||id} (${id})`);o.value=id;item.append(o);});itemLabel.append(item);itemsGroup.append(itemLabel);
   const amountLabel=el('label','Amount'),amount=el('input');amount.type='number';amount.min='1';amount.max='999';amount.step='1';amount.value='1';amount.dataset.debug='amount';amountLabel.append(amount);itemsGroup.append(amountLabel);
   const actions=el('div',null,'debug-item-actions');
   for(const [mode,label]of [['inventory','Give to my inventory'],['ground','Spawn on ground']]){
    const b=el('button',label);b.dataset.debugSpawn=mode;b.onclick=()=>say(spawnDebugItem(getGame(),ownerId,item.value,amount.value,mode));actions.append(b);
   }
   itemsGroup.append(actions);
   const railway=travelGroup;
   railway.append(el('h3','Railway'));
   const railRouteLabel=el('label','Next train route at shared junction'),railRoute=el('select');railRoute.onfocus=()=>{const t=getGame().trainTest;railRoute.replaceChildren();if(t)for(const r of t.design.routes)railRoute.add(new Option(r.name,r.id,false,r.id===(t.pendingRoute||t.design.activeRoute)));};railRoute.onchange=()=>say(requestTrainRoute(getGame(),railRoute.value));railRouteLabel.append(railRoute);
   const colorLabel=el('label','Train color'),color=el('input');color.type='color';color.value=getGame().trainTest?.design.paint.body||readTrainDesign().paint.body;colorLabel.append(color);
   const paint=el('button','Apply train color');paint.dataset.debug='train-color';paint.onclick=()=>{const g=getGame(),saved=readTrainDesign();saved.paint.body=color.value;saved.trackRevision=(saved.trackRevision||0)+1;saveTrainDesign(saved);if(g.trainTest){g.trainTest.design.paint.body=color.value;g.trainTest.design.trackRevision=(g.trainTest.design.trackRevision||0)+1;delete g.trainTest.distantTrain;}say({ok:true,message:'Train color saved and applied to every carriage.'});};
   const workshop=el('button','Train / track workshop');workshop.onclick=()=>getGame().trainTest?.design.wildLands?say({ok:false,message:'Return from The Wild Lands before editing your saved railway.'}):openTrainEditor(getGame(),root);
   const repair=el('button','Repair bridges / reset train');repair.dataset.debug='train-repair';repair.onclick=()=>say(repairTrain(getGame()));
   railway.append(railRouteLabel,colorLabel,paint,workshop,repair);
   status=el('p','Ready.','debug-status');status.setAttribute('role','status');
   root.append(header,tabs,body,status);
  }
  root.querySelector('.journal-reader')?.remove();
  root.querySelector('.debug-body').style.display='';
  target.textContent=owner?'Explorer: '+owner.name+' · board and item target':'No player selected. Reopen this menu from your explorer.';
  const perf=root.querySelector('[data-debug="performance"]');if(perf){perf.textContent='On-screen FPS + diagnostics: '+(metrics.enabled?'ON':'OFF');perf.setAttribute('aria-pressed',String(metrics.enabled));}
  for(const [side,name] of [['player','Player damage areas'],['enemy','Enemy / hazard damage areas']]){const b=root.querySelector('[data-debug="damage-'+side+'"]');if(b){b.textContent=name+': '+(damageDebug[side]?'ON':'OFF');b.setAttribute('aria-pressed',String(damageDebug[side]));}}
  status.textContent='Ready.';status.dataset.error='false';
  host.append(root);
  root.querySelector('[data-debug-tab]').click();
  root.querySelector('.debug-body').scrollTop=0;
  root.querySelector('.debug-close').focus({preventScroll:true});
 };
 return {open,close};
}
