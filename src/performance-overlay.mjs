import {gpuProfilingStats} from './gpu-performance.mjs';
import {createRailwayDiagnosticHistory} from './railway-render-diagnostic.mjs';
import {currentExpeditionRoom,expeditionRoom} from './expedition-player-layers.mjs';
import {pointInCell} from './split-screen-motion.mjs';
import {sketchBiome} from './wild-lands-geography.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';

// Diagnostic DOM updates are throttled; no profiling state enters saved games.
// Existing renderer's detail profiler is opt-in. Scope the flag exactly to
// the measured draw (including split children); no save/profile field writes
// and no per-subject timestamps while the diagnostic overlay is off.
export function withPerformanceTravelDetail(game,draw){
 const t=game.trainTest;
 if(!t)return draw();
 const had=Object.hasOwn(t,'profileTravel'),prior=t.profileTravel;
 t.profileTravel=true;
 try{return draw();}finally{if(had)t.profileTravel=prior;else delete t.profileTravel;}
}
const coarseStages=new Set(['setup','props','terrain','ground-stations-track','subjects','effects-hud']);
export function travelDrawDetailLines(costs,views=1){
 const top=Object.entries(costs||{}).filter(([name,time])=>name.endsWith('Ms')&&Number.isFinite(time)&&time>0)
  .sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name,time])=>name.slice(0,-2).replace(/([A-Z])/g,' $1').toLowerCase()+' '+time.toFixed(1)+' ms');
 if(!top.length)return [];
 const title='Draw detail'+(views>1?' (last pane)':'');
 return [title+' · '+top.slice(0,2).join(' · '),...(top.length>2?['  '+top.slice(2).join(' · ')]:[])];
}
const heaviest = costs => Object.entries(costs||{}).filter(([,time])=>Number.isFinite(time))
  .sort(([,a],[,b])=>b-a).slice(0,2).map(([name,time])=>`${name} ${time.toFixed(1)} ms`).join(' · ');

const compass=['N','NE','E','SE','S','SW','W','NW'];
const facing=p=>p.faceX||p.faceY?compass[(Math.round(Math.atan2(p.faceX||0,-(p.faceY||0))/(Math.PI/4))+8)%8]:'—';
const coord=n=>Number.isFinite(n)?String(Math.round(n)):'—';
const label=id=>String(id).split(/[-_]+/).map(word=>word[0]?.toUpperCase()+word.slice(1)).join(' ');

export function sceneDiagnosticLines(game,renderer,isVisible=()=>true){
 const players=game.players||[],train=game.trainTest;
 const lines=players.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>{
  const layer=expeditionRoom(game,p);
  const biome=train?.design?.wildLands&&sketchBiome(p.x,p.y);
  const site=biome&&WILD_LANDS_SITES.find(site=>(site.room||null)===layer&&Math.hypot(site.x-p.x,site.y-p.y)<400);
  const place=site?.name||(layer?label(layer):biome?label(biome):label(game.generatedEnvironment||'World'));
  const where=p.room?`${label(p.room)} x ${coord(p.roomX)} y ${coord(p.roomY)} · world x ${coord(p.x)} y ${coord(p.y)}`:`${place} · x ${coord(p.x)} y ${coord(p.y)}`;
  const ground=(p.jumpHeight||0)+(p.groundHeight||0);
  return `${p.name||'Explorer'} · ${where} · facing ${facing(p)} · z ${coord(ground)} · HP ${coord(p.hp)}/${coord(p.maxHp)}`+
   (p.trainRide?` · carriage ${p.trainRide.car+1}`:p.swimming?' · swimming':p.state?` · ${p.state}`:'');
 });
 if(!renderer?.camera||!renderer.viewport)return lines;
 const {w,h}=renderer.viewport;
 const panes=renderer.splitViews?.length?renderer.splitViews:[{x:0,y:0,w,h,camera:renderer.camera,players}];
 for(const [index,pane] of panes.entries()){
  const {camera}=pane;
  const party=pane.players.filter(p=>!p.room);
  const room=expeditionRoom(game,party[0]);
  const otherLayer=room!==currentExpeditionRoom(game);
  const actors=otherLayer?train?.expeditionRoomActors?.[room||'surface']:game;
  const enemyKinds=new Map();
  let count=0;
  for(const actor of party.length?[...(actors?.enemies||[]),...(actors?.ghosts||[])]:[]){
   if(!(actor.hp>0)||actor.room||actor.friendly||actor.neutral||actor.allyOwner||actor.faction==='ally'||actor.faction==='passive'||actor.faction==='neutral'||actor.controlledBy||actor.hunterPet)continue;
   const x=pane.x+pane.w/2+(actor.x-camera.x)*camera.zoom;
   const elevation=(actor.jumpHeight||0)+(actor.groundHeight||0);
   const y=pane.y+pane.h/2+(actor.y-elevation-16-camera.y)*camera.zoom;
   if(pane.poly?!pointInCell(x,y,pane.poly):x<0||x>=w||y<0||y>=h)continue;
   if(!train&&!isVisible(game,actor))continue;
   const name=actor.kind||'enemy';
   enemyKinds.set(name,(enemyKinds.get(name)||0)+1);
   count++;
  }
  const kinds=[...enemyKinds].sort((a,b)=>b[1]-a[1]).map(([kind,total])=>`${label(kind)} ×${total}`);
  lines.push(`${panes.length===1?'View':`Pane ${index+1}`} · camera x ${coord(camera.x)} y ${coord(camera.y)} · ${camera.zoom.toFixed(2)}× · enemies in view ${count}`+(kinds.length?` · ${kinds.join(', ')}`:''));
 }
 return lines;
}

export function performanceLines(metrics,{game={},screen='',paused=false,canvas,renderer,memory,errors=[],views=1,version,isVisible}={}) {
  const frame=metrics.stats('frame'),fmt=n=>Number.isFinite(n)?n.toFixed(1):'—';
  const lines=['PERFORMANCE · '+screen+(paused?' · paused':'')];
  const fps=frame?1000/frame.mean:0;
  lines.push(frame?`${fps<10?fmt(fps):Math.round(fps)} FPS · ${fmt(frame.mean)} ms/frame`:'FPS · collecting samples…');
  if(frame)lines.push(`Frame median ${fmt(frame.median)} · p95 ${fmt(frame.p95)} · p99 ${fmt(frame.p99)} · max ${fmt(frame.max)} ms · >33ms ${frame.over33}/${frame.count} · >50ms ${frame.over50??0}`);
  if(version||game.seed!=null)lines.push([version&&`Build v${version}`,game.seed!=null&&`Seed ${game.seed}`,game.difficulty&&label(game.difficulty)].filter(Boolean).join(' · '));
  if(game.phase==='play')lines.push([game.trainTest?.design?.wildLands?'Wild Lands':game.adventureMode&&label(game.adventureMode),game.weather?.type&&label(game.weather.type),Number.isFinite(game.time)&&`Session ${Math.floor(game.time)} s`].filter(Boolean).join(' · '));
  lines.push(...sceneDiagnosticLines(game,renderer,isVisible));
  for(const [key,label] of [['cpu','Frame CPU'],['simulation','Update'],['world','World draw'],['liveEdit','Editor overlay'],['inventory','Inventory'],['animation','Animation/draw call'],['saveCapture','Save capture CPU'],['saveSubmit','Save submit CPU'],['save','Save round trip']]) {
    const s=metrics.stats(key);if(s)lines.push(`${label}: ${fmt(s.mean)} / ${fmt(s.p95)} ms`);
  }
  const counts=['players','enemies','arrows','spells','effects','loot','pickups','traps','scenery','environmentParticles'].filter(k=>Array.isArray(game[k])).map(k=>`${k} ${game[k].length}`);
  if(counts.length)lines.push(counts.join(' · '));
  const train=game.trainTest;
  if(train){
    lines.push(`Train ${Math.round(train.speed||0)} px/s · ${views} ${views===1?'view':'views'}`);
    const stream=train.streamCoverage;
    if(stream)lines.push(`Chunk work queued · ground ${stream.groundPending||0} · props ${stream.propPending||0} · grass ${stream.grassPending||0}`);
    const update=heaviest(train.updateCosts),draw=heaviest(Object.fromEntries(Object.entries(train.drawCosts||{}).filter(([name])=>coarseStages.has(name))));
    if(update)lines.push(`Last train update · ${update}`);
    if(draw)lines.push(`Last train draw · ${draw}`);
    lines.push(...travelDrawDetailLines(train.drawCosts,views));
  }
  if(canvas)lines.push(`Canvas ${canvas.width}×${canvas.height} · backing pixels`);
  if(memory?.usedJSHeapSize)lines.push(`JS heap ${fmt(memory.usedJSHeapSize/1048576)} / ${fmt(memory.jsHeapSizeLimit/1048576)} MiB`);
  lines.push(`Renderer errors: ${errors.length}${errors.length?' · '+String(errors.at(-1)).slice(0,100):''}`);
  for(const gpu of gpuProfilingStats())lines.push(gpu.count
    ? `GPU ${gpu.pass}: median ${fmt(gpu.median)} / p95 ${fmt(gpu.p95)} / p99 ${fmt(gpu.p99)} / max ${fmt(gpu.max)} ms · ${gpu.count} samples`
    : `GPU ${gpu.pass}: ${gpu.status}`);
  lines.push('GPU elapsed queries: WebGL only; Canvas2D compositor not exposed.');
  lines.push('CPU timings mean / p95 · rolling 240 samples · CPU ≠ GPU');
  return lines;
}
export function createPerformanceOverlay(metrics) {
  const panel=document.createElement('section');panel.id='performance-overlay';
  panel.setAttribute('popover','manual');
  panel.setAttribute('aria-label','Live performance diagnostics');panel.hidden=true;
  panel.style.cssText='position:fixed;inset:auto;left:8px;bottom:8px;z-index:1100;pointer-events:none;margin:0;padding:0;box-sizing:border-box;width:min(372px,calc(100vw - 16px));max-height:50vh;overflow:hidden;font:11px/1.45 monospace;color:#d1f5dd;background:rgba(5,17,22,.94);border:1px solid #78ad98;border-radius:4px;';
  const header=document.createElement('header'),handle=document.createElement('div'),copy=document.createElement('button'),report=document.createElement('pre');
  header.style.cssText='display:flex;align-items:center;justify-content:space-between;min-height:29px;background:#17342f;border-bottom:1px solid #4c735e;';
  handle.textContent='⠿ Field diagnostics';
  handle.title='Drag to move this overlay';
  handle.style.cssText='flex:1;align-self:stretch;display:flex;align-items:center;cursor:move;pointer-events:auto;touch-action:none;user-select:none;padding:0 8px;color:#f2e0ac;font-weight:bold;';
  copy.type='button';copy.textContent='Copy report';
  copy.style.cssText='pointer-events:auto;padding:3px 7px;margin:3px 4px 3px 0;border:1px solid #6a947c;border-radius:3px;color:#ddf3de;background:#0d221e;font:inherit;cursor:pointer;';
  report.style.cssText='margin:0;padding:8px 10px;max-height:calc(50vh - 36px);overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;pointer-events:auto;';
  header.append(handle,copy);panel.append(header,report);document.body.append(panel);
  let last=-Infinity,lastDialog=null,position,drag,copyTimer;
  const railwayHistory=createRailwayDiagnosticHistory();
  function setPosition(left,top){
    position={left:Math.max(0,Math.min(left,innerWidth-panel.offsetWidth)),top:Math.max(0,Math.min(top,innerHeight-panel.offsetHeight))};
    Object.assign(panel.style,{left:position.left+'px',top:position.top+'px',bottom:'auto'});
  }
  handle.onpointerdown=e=>{
    if(e.button!==0)return;
    const rect=panel.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top};
    handle.setPointerCapture(e.pointerId);e.preventDefault();
  };
  handle.onpointermove=e=>{if(drag?.id===e.pointerId)setPosition(e.clientX-drag.x,e.clientY-drag.y);};
  handle.onlostpointercapture=()=>{drag=null;};
  window.addEventListener('resize',()=>{if(position&&!panel.hidden)setPosition(position.left,position.top);});
  copy.onclick=async()=>{
    clearTimeout(copyTimer);
    const history=railwayHistory.text();
    try{
      await navigator.clipboard.writeText(`Wildbound diagnostics · ${new Date().toISOString()}\n${report.textContent}${history&&!report.textContent.includes("Railway render history")?"\n\n"+history:""}`);
      copy.textContent='Copied';
    }catch{
      if(history&&!report.textContent.includes('Railway render history'))report.textContent+='\n\n'+history;
      const range=document.createRange(),selection=getSelection();
      range.selectNodeContents(report);selection.removeAllRanges();selection.addRange(range);
      copy.textContent='Press Ctrl+C';
    }
    copyTimer=setTimeout(()=>{copy.textContent='Copy report';},2500);
  };
  return {panel,tick(now,context){
    panel.hidden=!metrics.enabled;if(!metrics.enabled){if(panel.matches(':popover-open'))panel.hidePopover();if(last!==-Infinity)railwayHistory.clear();last=-Infinity;return;}
    const dialog=document.querySelector('dialog[open]');
    if(panel.showPopover){
      if(dialog!==lastDialog&&panel.matches(':popover-open'))panel.hidePopover();
      if(!panel.matches(':popover-open'))panel.showPopover();
    }
    lastDialog=dialog;
    if(now-last<500)return;last=now;railwayHistory.record(context,now);
    report.textContent=performanceLines(metrics,context).join('\n');
    if(position)setPosition(position.left,position.top);
  }};
}
