// Optional developer report only. No render mutation or GPU readback.
// The short ring spans eight seconds, enough to retain a transient dropout
// just before a player copies the diagnostics report.
const LIMIT=16;
const round=v=>Number.isFinite(v)?Math.round(v*100)/100:null;
const mib=v=>round((v||0)/1048576);
const state=ctx=>!ctx?'none':typeof ctx.isContextLost!=='function'?'unknown':ctx.isContextLost()?'lost':'ok';
const key=v=>v==null?null:String(v).slice(0,100);
export function railwayDiagnosticSnapshot(context,now){
 const {game,renderer,canvas,memory}=context||{},t=game?.trainTest;
 if(!t)return null;
 const stream=t.terrainStream,coverage=t.streamCoverage||{},stage=Object.keys(t.drawCosts||{}).at(-1)||null;
 const view=r=>({camera:r?.camera?[round(r.camera.x),round(r.camera.y),round(r.camera.zoom)]:null,
  canvas:[r?.canvas?.width||0,r?.canvas?.height||0],context:state(r?.ctx),grass:state(r?.railwayGrass?.gl),
  frameEnd:stage});
 const route=s=>({id:key(s?.route?.id),distance:round(s?.distance),speed:round(s?.speed)});
 return {ms:round(now),room:key(t.design?.activeRoom),twilight:!!t.activeTwilightReality,overview:!!t.wildLandsOverview,
  players:(game.players||[]).slice(0,4).map(p=>({x:round(p.x),y:round(p.y),riding:p.trainRide?{car:p.trainRide.car,service:key(p.trainRide.service||t.railService)}:null})),
  routes:{active:key(t.railService),A:route(t.railService==='A'||!t.railServiceState?t:t.railServiceState.A),B:route(t.railService==='B'?t:t.railServiceState?.B)},
  view:view(renderer),splitViews:[...(renderer?.splitRenderers?.values?.()||[])].slice(0,4).map(view),
  preparing:!!t.preparing,disabled:!!t.streamDisabled,stream:{active:key(stream?.active),ready:stream?.ready?.size||0,queue:stream?.queue?.size||0,readyMiB:mib(stream?.readyBytes),failed:!!stream?.failed,stop:key(t.streamStop?.reason)},
  coverage:Object.fromEntries(['groundPending','groundReady','propPending','propFallback','propMissing','grassPending','grassHoles'].map(k=>[k,coverage[k]??null])),
  scenery:game.scenery?.length??null,nativePropMiB:mib((t.nativePropPixels||0)*4),heapMiB:mib(memory?.usedJSHeapSize),
  canvasSize:[canvas?.width||0,canvas?.height||0]};
}
export function createRailwayDiagnosticHistory(){
 let frames=[];
 return {record(context,now){const frame=railwayDiagnosticSnapshot(context,now);if(!frame)return;frames.push(frame);if(frames.length>LIMIT)frames.shift();},
  clear(){frames=[];},text(){return frames.length?'Railway render history (last '+frames.length+' samples, 0.5 s apart; GPU pixels not read):\n'+frames.map(f=>JSON.stringify(f)).join('\n'):'';}};
}
