import {readTrainDesign,saveTrainDesign} from './train-design.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {enterWildLands} from './wild-lands.mjs';
import {WILD_LANDS_STOPS,WILD_LANDS_GATES,WILD_LANDS_REDWOOD_DESTINATIONS,wildLandsTravel} from './wild-lands-world.mjs';
import {enterTrainTest,leaveTrainTest,openTrainEditor,requestTrainRoute,repairTrain} from './train-test.mjs';
import {ITEMS,give as giveItem} from './items.mjs';
import {spawnEventTestBoard} from './event-test-board.mjs';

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

export function createGameDebug({getGame,events,items,metrics,onPerformanceChange=()=>{},onTrainEnter=()=>{},onTrainReturn=()=>{}}) {
 let root,status,target,ownerId,returnFocus;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const say=result=>{status.textContent=result.message;status.dataset.error=String(!result.ok);};
 const open=(host=document.body,opener)=>{
  returnFocus=document.activeElement;
  const game=getGame(),requested=opener?.id??opener??host.dataset.debugOwnerId;
  const owner=requested!=null?game.players.find(p=>String(p.id)===String(requested)||p.device===requested):game.players.find(p=>p.device==='keyboard')||game.current||(game.players.length===1?game.players[0]:null);
  ownerId=owner?.id;
  if(!root){
   root=el('section',null,'game-debug-console');root.setAttribute('aria-label','Developer field console');
   root.style.cssText='position:fixed;z-index:1000;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));max-height:80vh;overflow:auto;padding:18px;font:14px system-ui';
   root.append(el('h2','GM field console'),el('p','Testing tools: spawn events, protect the party and create items.'));
   root.append(el('p','Host shortcut after resuming: hold Ctrl+Shift+A and left-click the minimap to move the party.'));
   if(metrics){
    const perf=el('button');perf.dataset.debug='performance';
    const sync=()=>{perf.textContent='On-screen FPS + diagnostics: '+(metrics.enabled?'ON':'OFF');perf.setAttribute('aria-pressed',String(metrics.enabled));};
    perf.onclick=()=>{metrics.enabled=!metrics.enabled;metrics.reset();sync();onPerformanceChange(metrics.enabled);};sync();root.append(perf);
    const reset=el('button','Reset performance samples');reset.dataset.debug='performance-reset';reset.onclick=()=>metrics.reset();root.append(reset);
    root.append(el('p','Drag the Field diagnostics title bar to move it. Copy report includes location, facing, enemies in view, frame timings and renderer errors. Profiling is session-only.'));
   }
   const train=el('button','Preview the railway');train.dataset.debug='train-test';train.onclick=()=>{const result=enterTrainTest(getGame());say(result);if(result.ok){root.remove();onTrainEnter();}};root.append(train);
   const wild=el('button','Preview The Wild Lands');wild.dataset.debug='wild-lands';wild.onclick=()=>{const result=enterWildLands(getGame());say(result);if(result.ok){root.remove();onTrainEnter();}};root.append(wild);
   root.append(el('p','Preview gear and loot are temporary. For a saved adventure, choose The Wilds at the Adventure Board.'));
   const destinations=el('select');destinations.ariaLabel='Wild Lands destination';destinations.dataset.debug='wild-destination';for(const stop of [...WILD_LANDS_STOPS,...WILD_LANDS_GATES,...WILD_LANDS_REDWOOD_DESTINATIONS,...WILD_LANDS_SITES.filter(s=>!s.room)])destinations.add(new Option(stop.name,stop.id));root.append(destinations);
   const travel=el('button','Travel to Wild Lands destination');travel.dataset.debug='wild-travel';travel.onclick=()=>{const result=wildLandsTravel(getGame(),destinations.value);say(result);if(result.ok){root.remove();onTrainEnter();}};root.append(travel);
   const overview=el('button','Wild Lands: toggle world overview');overview.dataset.debug='wild-overview';overview.onclick=()=>{const t=getGame().trainTest;if(!t?.design.wildLands){say({ok:false,message:'Enter The Wild Lands first.'});return;}t.wildLandsOverview=!t.wildLandsOverview;root.remove();onTrainEnter();};root.append(overview);
   const railRouteLabel=el('label','Next train route at shared junction'),railRoute=el('select');railRoute.ariaLabel='Next train route';railRoute.onfocus=()=>{const t=getGame().trainTest;railRoute.replaceChildren();if(t)for(const r of t.design.routes)railRoute.add(new Option(r.name,r.id,false,r.id===(t.pendingRoute||t.design.activeRoute)));};railRoute.onchange=()=>say(requestTrainRoute(getGame(),railRoute.value));railRouteLabel.append(railRoute);root.append(railRouteLabel);
   const colorLabel=el('label','Train color '),color=el('input');color.type='color';color.ariaLabel='Train color';color.value=getGame().trainTest?.design.paint.body||readTrainDesign().paint.body;colorLabel.append(color);root.append(colorLabel);const paint=el('button','Apply train color');paint.dataset.debug='train-color';paint.onclick=()=>{const g=getGame(),saved=readTrainDesign();saved.paint.body=color.value;saved.trackRevision=(saved.trackRevision||0)+1;saveTrainDesign(saved);if(g.trainTest){g.trainTest.design.paint.body=color.value;g.trainTest.design.trackRevision=(g.trainTest.design.trackRevision||0)+1;delete g.trainTest.distantTrain;}say({ok:true,message:'Train color saved and applied to every carriage.'});};root.append(paint);
   const workshop=el('button','Train / track workshop');workshop.onclick=()=>getGame().trainTest?.design.wildLands?say({ok:false,message:'Return from The Wild Lands before editing your saved railway.'}):openTrainEditor(getGame(),root);root.append(workshop);
   const repair=el('button','Repair bridges / reset train');repair.dataset.debug='train-repair';repair.onclick=()=>say(repairTrain(getGame()));root.append(repair);
   const trainReturn=el('button','Return from dev world / train test');trainReturn.dataset.debug='train-return';trainReturn.onclick=()=>{const train=getGame().trainTest;if(train?.persistent){say({ok:false,message:'Use Save and return in Camp to leave The Wild Lands.'});return;}const previousScreen=train?.returnScreen;leaveTrainTest(getGame());root.remove();onTrainReturn(previousScreen);};root.append(trainReturn);
   target=el('p',null,'debug-target');root.append(target);
   const eventLabel=el('label','Event'),event=el('select');event.dataset.debug='event';
   events.forEach((e,i)=>{if(e.retired)return;const o=el('option',`${i+1}: ${e.name||e.kind||e.type}`);o.value=i;event.append(o);});eventLabel.append(event);root.append(eventLabel);
   const tools=el('div',null,'debug-tools'),spawn=el('button','Spawn selected event');spawn.onclick=()=>{const result=getGame().spawnEvent(Number(event.value),{force:true});say({ok:result!==false,message:result===false?'Could not spawn '+(events[event.value]?.name||'event'):'Spawned '+(events[event.value]?.name||'event')+' · dev override ignores level and biome restrictions.'});};tools.append(spawn);
   const patrol=el('button','Spawn Crossfire patrol');patrol.dataset.debug='crossfire-patrol';patrol.onclick=()=>{const index=events.findIndex(e=>e.name==='Crossfire patrol');if(index<0)return;event.value=String(index);spawn.click();};tools.append(patrol);
   const inv=el('label'),check=el('input');check.type='checkbox';check.onchange=()=>{for(const p of getGame().players)p.invincible=check.checked;say({ok:true,message:check.checked?'Party invincibility enabled':'Party invincibility disabled'});};inv.append(check,' Party invincible');tools.append(inv);root.append(tools);
   root.append(el('h3','Event test board'),el('p','A second board at your feet. Each hit spawns the next event, from 1 to the end of the list, including events from other biomes. No dice, pawn movement or turn advance. Respawn to restart.'));
   const boardActions=el('div',null,'debug-tools');
   const board=el('button','Spawn / restart test board');board.dataset.debug='test-board';board.onclick=()=>say(spawnEventTestBoard(getGame(),ownerId));boardActions.append(board);
   const remove=el('button','Remove test board');remove.dataset.debug='remove-test-board';remove.onclick=()=>{getGame().eventTestBoard=null;getGame().persist();say({ok:true,message:'Event test board removed.'});};boardActions.append(remove);root.append(boardActions);
   const itemLabel=el('label','Item'),item=el('select');item.dataset.debug='item';
   Object.entries(items).filter(([,v])=>v).sort((a,b)=>(a[1].name||a[0]).localeCompare(b[1].name||b[0])).forEach(([id,v])=>{const o=el('option',`${v.name||id} (${id})`);o.value=id;item.append(o);});itemLabel.append(item);root.append(itemLabel);
   const amountLabel=el('label','Amount'),amount=el('input');amount.type='number';amount.min='1';amount.max='999';amount.step='1';amount.value='1';amount.dataset.debug='amount';amountLabel.append(amount);root.append(amountLabel);
   const actions=el('div',null,'debug-item-actions');
   for(const [mode,label]of [['inventory','Give to my inventory'],['ground','Spawn on ground']]){
    const b=el('button',label);b.dataset.debugSpawn=mode;b.onclick=()=>say(spawnDebugItem(getGame(),ownerId,item.value,amount.value,mode));actions.append(b);
   }
   root.append(actions);status=el('p','Ready.','debug-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
   const close=el('button','Close');close.onclick=()=>{root.remove();if(returnFocus?.isConnected)returnFocus.focus();};root.append(close);
  }
  target.textContent=owner?'Explorer: '+owner.name+' · board and item target':'No player selected. Reopen this menu from your explorer.';
  const perf=root.querySelector('[data-debug="performance"]');if(perf){perf.textContent='On-screen FPS + diagnostics: '+(metrics.enabled?'ON':'OFF');perf.setAttribute('aria-pressed',String(metrics.enabled));}
  status.textContent='Choose an item, amount and destination.';status.dataset.error='false';
  host.append(root);root.querySelector('select')?.focus();
 };
 return {open};
}
