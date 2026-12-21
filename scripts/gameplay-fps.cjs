// Run with Wildbound.exe --gameplay-fps-test --mute-audio. The main process
// creates a temporary profile before loading the renderer in this mode.
const fs = require('node:fs');
const path = require('node:path');

async function walk(split, nearby, count,train,cemeteryPair,regional,probe,home,horde,profile,hidden,trail,ordinary,propLimit,graphicsProbe,progressed,holdOceanRoute,hogwarts,travel) {
  await window.wildboundBoot.ready;
  const { Renderer } = await import('./src/render.mjs');
  const { enterWildLands } = await import('./src/wild-lands.mjs');
  const ctx = window.wildboundPolishTest, game = ctx.game;
  // This process exits after one run. A control uses the previous clock
  // with the same current assets, renderer and AI to isolate catch-up cost.
  if(horde?.legacyClock){
    const {FixedClock}=await import('./src/performance.mjs');
    FixedClock.prototype.advancePlay=function(elapsed,update){
      this.remainder+=Math.min(.25,Math.max(0,elapsed));
      let steps=0;
      while(this.remainder+1e-9>=this.step&&steps<15){
        update(this.step,steps===14||this.remainder+1e-9<this.step*2);
        this.remainder-=this.step;steps++;
      }
      return steps;
    };
  }
  let seed = 273;
  game.seed = seed;
  game.random = Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  game.players = [];
  game.addPlayer('keyboard', 'Walker');
  if (split || nearby || train || cemeteryPair || home) game.addPlayer('benchmark', 'Ranger');
  const arena=horde && !horde.house && !nearby&&!train&&!split&&!cemeteryPair;
  if(arena){
    if(horde.roster)game.houseWorldsEnabled=false;
    game.environment='forest';game.mapMode='classic';game.start();game.openingBoard=false;game.scenery=[];game.obstacles=[];game.weather=null;
  }
  const result = arena?{ok:true}:enterWildLands(game,home||horde?.house?{persistent:true,homeStart:true}:hogwarts?{persistent:true}:undefined);
  if (!result.ok) throw Error(result.message);
  if(travel)game.trainTest.profileTravel=true;
  const p = game.players[0];
  const profileFixture=progressed?game.players.map((await import('./scripts/progressed-benchmark.mjs')).equipProgressedBenchmark):null;
  const runner=trail?(await import('./scripts/wilds-run.mjs')).wildsRun(game,p,{ordinary}):null;
  const route=home?(await import('./scripts/home-combat.mjs')).homeCombat(game):null;
  if(arena)Object.assign(p,{x:800,y:1100,ui:null});
  else if(hogwarts){
    const {stopRailwayStream}=await import('./src/railway-stream.mjs');
    const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
    const {hogwartsMap,hogwartsWorldPoint}=await import('./src/hogwarts-layout.mjs');
    const room='hogwarts-floor-1',t=game.trainTest;
    stopRailwayStream(t);t.preparing=false;
    switchWildLandsLayer(game,room);
    Object.assign(p,hogwartsWorldPoint(hogwartsMap(room).ports.find(port=>port.id==='grounds').arrival),
      {ui:null,swimming:false,invuln:999});
    t.previous.clear();t.noticeUntil=0;
  }
  else if(!home&&!horde?.house){
    delete p.trainRide;
    Object.assign(p, { x: 5126, y: trail?5020:5639, ui: null, swimming: false });
  }
  const other = game.players[1];
  if (other&&!home&&!horde?.house) {
    delete other.trainRide;
    if(!cemeteryPair)Object.assign(p, {x:13697,y:2552});
    Object.assign(other, {x:cemeteryPair?5196:13569,y:cemeteryPair?5639:2523,ui:null,swimming:false});
    if(split||regional){
      const {TWILIGHT_EDGE:edge}=await import('./src/wildbound-twilight-edge.mjs');
      // Optional fixed-location comparison. A whale normally moves swimmers
      // to another room after 18 seconds, ending the dual-camera workload.
      if(holdOceanRoute)for(const actor of [p,other])actor.whaleCooldown=Number.MAX_SAFE_INTEGER;
      let diameter=0;
      for(const [x,y] of regional?[[p.x,p.y]]:edge)for(const [u,v] of edge){
        const distance=Math.hypot(u-x,v-y);
        if(distance<=diameter||(!regional&&y>v))continue;
        diameter=distance;
        // Start just inside the two most distant playable shoreline vertices.
        if(!regional)Object.assign(p,{x:x+20,y:y+20});
        Object.assign(other,{x:u+Math.sign(x-u)*20,y:v+Math.sign(y-v)*20});
      }
    }
  }
  const mounted=travel==='car'||travel==='broom';
  if(mounted){
    Object.assign(p,{y:5020,faceX:0,faceY:1,jumpHeight:0,invuln:999});
    if(travel==='car'){
      const {tickHovercarPlayer}=await import('./src/museum-hovercar.mjs');
      // Stage a deployed car. The terrain collision map is still loading here.
      p.inventory[1]={type:'magic_essence',qty:10};
      game.relicHovercars=[{id:'benchmark-car',hover:true,scene:'wilds:surface',
        x:p.x,y:p.y,energyOwner:p.id,carryItem:'futuristic_briefcase',fuelTime:30,
        w:60,h:84,heading:Math.PI,speed:0,engineOn:true,maxSpeed:235,
        acceleration:146,coastDrag:1.9,seats:{}}];
      tickHovercarPlayer(game,p,{},true,0);
      if(!p.vehicleId)throw Error('Failed to board car');
    }else{
      const {useBroom}=await import('./src/broom-mount.mjs');
      p.inventory[0]={type:'flying_broom',qty:1};
      useBroom(game,p,0);
      if(!p.broomMount)throw Error('Failed to mount broom');
    }
  }
  let ride,travelFrame;
  if(train){
    const {trainCars,trainWorld}=await import('./src/train-track.mjs');
    const {trainInteriorBlocked}=await import('./src/train-test.mjs');
    const {markRailwayRide}=await import('./src/railway-dual-service.mjs');
    const t=game.trainTest,cars=trainCars(t);
    if(propLimit){
      const {railwayStream}=await import('./src/railway-stream.mjs');
      const stream=railwayStream(t);
      if(!stream)throw Error('Missing worker for train comparison');
      stream.singlePropDispatch=propLimit===1;
    }
    // Extremes of the walkable interior along the train's longitudinal axis.
    for(const [a,c,sign] of [[p,cars[0],1],[other,cars.at(-1),-1]]){
      search:for(let u=Math.floor(c.length/2)-7;u>=-c.length/2+7;u--){
        for(let v=0;v<=c.width/2-7;v++)for(const y of [v,-v]){
          const x=u*sign;
          if(trainInteriorBlocked(t,c,x,y,a))continue;
          const q=trainWorld(c,x,y);
          Object.assign(a,{x:q.x,y:q.y,trainRide:markRailwayRide(t,{car:c.index,x,y})});
          break search;
        }
      }
      if(!a.trainRide)throw Error('No walkable train interior');
    }
    t.engine=true;t.throttle=.75;delete t.serviceDepartAt;
    ride={start:t.distance,seats:game.players.map(a=>({...a.trainRide})),cars:cars.length,aboard:true};
  }
  game.sky = { elapsed: 100 };
  const r = ctx.renderer = new Renderer(document.getElementById('game-canvas'), ctx.assets);
  // Diagnostic-only graphics A/B, never reads or writes the personal profile.
  const cadence=await import('./src/simulation-cadence.mjs');
  if(graphicsProbe==='adaptive')cadence.setAdaptiveEffects(true);
  if(graphicsProbe.includes('1x'))r.pixelScale=1;
  if(graphicsProbe.includes('outline'))(await import('./src/item-outline.mjs')).setOutlineWidth(0);
  if(graphicsProbe.includes('simple'))r.setDynamicShadows(false);
  if(graphicsProbe.includes('grass')){
    const {GrassFieldRenderer}=await import('./src/grass-field.mjs');
    GrassFieldRenderer.prototype.draw=function(){this.active=false;this.instances=0;return false;};
  }
  if(hidden){
    // Fractional Windows display scaling can round offscreen content up by
    // a CSS pixel. Fix only this diagnostic's layout, then check real pixels.
    r.canvas.style.setProperty('width','1762px','important');
    r.canvas.style.setProperty('height','938px','important');
  }
  const lab=horde&&await import('./scripts/horde.mjs');let crowd,problem;
  const draw = r.draw.bind(r), update = game.update.bind(game);
  let steps = 0, warm = 0, min = p.y, max = p.y, unfocused = 0, finalWaveStart;
  const timestamps = [], samples = [];
  // Time the actual callback containing r.draw, including work before the
  // first simulation tick and after draw returns. Leave callback order,
  // cancellation handles and the RAF clock unchanged in this test window.
  const raf=window.requestAnimationFrame;
  let callback;
  window.requestAnimationFrame=function(fn){
    return raf.call(window,function(now){
      const scope=callback={start:performance.now()};
      try{return fn.call(this,now);}
      finally{
        if(scope.sample)scope.sample.callbackEnd=performance.now();
        callback=null;
      }
    });
  };
  let sim=0,ticks=0,minOther=other?.y,maxOther=other?.y,minDistance=Infinity,maxDistance=0;
  const memory=()=>{
    const t=game.trainTest,s=t?.terrainStream;
    return {heap:performance.memory?.usedJSHeapSize,crowd:crowd?.stats(),ready:s?.ready.size,queue:s?.queue.size,
      readyBytes:s?.readyBytes,localTerrain:t?.streamDisabled===true,streamJob:s?.active,streamErrors:s?.errors?.slice(),nativePixels:t?.nativePropPixels,scenery:game.scenery?.length,
      enemies:game.enemies.length,baseGrass:s?.baseGrass.size,regions:s?.sceneryByCell?.size,
      rooms:game.players.map(actor=>actor.room||null),whaleAge:game.players.map(actor=>actor.whaleHunt?.age??null),
      records:t?.wildNativeWorlds?.size,forest:t?.forestChunks?.size,targets:r.minimapTravelTargets?.length,
      effects:game.effects?.length,shots:game.projectiles?.length,drops:game.drops?.length,
      explored:t?.finalGame?Object.keys(t.finalGame.cells).length:0};
  };
  let initial,previousEnd,largestBurst;
  const startup={draws:0,worstDraw:0,worstInterval:0};
  // Separate offscreen comparison covers the same track from departure
  // through 4,000 units, including every frame with pending scenery.
  const warmTarget=propLimit?0:trail?18:horde?16:probe?18:home?30:90;
  const map=(game.trainTest||{}).mapProbe={ms:0,calls:0};
  let routeTicks=0,finished=false;
  let actors,outlineCopies,restoreCopies;
  if(probe){
    // Test windows only. The outline painter grabs a bound drawImage for
    // incoming art, but sends the two layer copies to ordinary 2D contexts.
    // Identify the actual pen, never infer a layer from size alone.
    const proto=CanvasRenderingContext2D.prototype,copy=proto.drawImage;
    const stats=()=>({calls:0,ms:0,peak:0,pixels:0});
    outlineCopies={color:stats(),coverage:stats(),other:stats()};
    proto.drawImage=function(source,...args){
      if(warm<warmTarget||finished||args.length!==8||!(source instanceof HTMLCanvasElement)||
         source.width!==source.height||this.canvas.width!==source.width||this.canvas.height!==source.height||
         args[0]!==args[4]||args[1]!==args[5]||args[2]!==args[6]||args[3]!==args[7]||
         !(source.width===288||source.width===432))
        return copy.call(this,source,...args);
      const pen=source.getContext('2d');
      if(!pen?.__assembledLayer)return copy.call(this,source,...args);
      const mode=pen.globalCompositeOperation;
      const row=mode==='source-over'?outlineCopies.color:
        mode==='source-atop'||mode==='source-in'?outlineCopies.coverage:outlineCopies.other;
      const begin=performance.now();
      const result=copy.call(this,source,...args);
      const cost=performance.now()-begin;
      row.calls++;row.ms+=cost;row.peak=Math.max(row.peak,cost);row.pixels+=args[2]*args[3];
      return result;
    };
    restoreCopies=()=>{proto.drawImage=copy;};
    const {Animator}=await import('./src/animation.mjs');
    const original=Animator.prototype.drawActor, seen=new Set();
    actors={};r.propStats={};
    Animator.prototype.drawActor=function(c,a,...rest){
      if(warm<warmTarget||finished)return original.call(this,c,a,...rest);
      const name=[a.sprite||a.kind,a.id,a.animationAction||(a.moving?'moving':'idle')].join('/');
      const s=actors[name]??={calls:0,ms:0,idleHits:0,idleMiss:0,repeated:0,allocations:0,poseHits:0};
      const previous=this.onIdleFrame,hits=this.poseHits||0;
      this.onIdleFrame=(key,hit,allocated)=>{
        if(hit)s.idleHits++;
        else {s.idleMiss++;if(seen.has(key))s.repeated++;seen.add(key);}
        if(allocated)s.allocations++;
      };
      const t=performance.now();
      try{return original.call(this,c,a,...rest);}
      finally{
        const ms=performance.now()-t;
        s.calls++;s.ms+=ms;s.poseHits+=(this.poseHits||0)-hits;
        if(c.__shadowSilhouette){s.shadowCalls=(s.shadowCalls||0)+1;s.shadowMs=(s.shadowMs||0)+ms;}
        this.onIdleFrame=previous;
      }
    };
  }
  game.update = (dt, inputs, ...rest) => {
    steps++;
    if(lab&&!crowd&&warm>=3&&!problem){
      try{crowd=lab.spawnHorde(game,horde,r);}catch(error){problem=error;}
    }
    crowd?.step(steps);
    const y = mounted?(warm<warmTarget?0:travel==='car'?-1:1):train||horde?.roster?0:hogwarts?((steps-1)%72<36?-1:1):(steps-1)%120 < 60 ? 1 : -1;
    const before=performance.now();
    const moving=home&&warm>=warmTarget&&!finished;
    const recordsBefore=game.trainTest?.wildNativeWorlds?.size??0;
    const value = update(dt, runner?{keyboard:warm>=warmTarget&&!finished?runner.next():{}}:home?(moving?route.next():{keyboard:{},benchmark:{}}):{ ...inputs, keyboard: { ...inputs?.keyboard, x: 0, y, walkX: 0, walkY: y },
      benchmark:{x:0,y:-y,walkX:0,walkY:-y} }, ...rest);
    const added=(game.trainTest?.wildNativeWorlds?.size??0)-recordsBefore;
    if(added>(largestBurst?.added??0))largestBurst={added,tick:ticks+1,updateMs:performance.now()-before};
    if(runner&&warm>=warmTarget&&!finished)runner.after(dt);
    if(moving){routeTicks++;route.after();}
    sim+=performance.now()-before;ticks++;
    if(train){
      ride.aboard&&=game.players.every((a,i)=>a.trainRide?.car===ride.seats[i].car);
      ride.travel=game.trainTest.distance-ride.start;
    }
    if(mounted&&!(travel==='car'?p.vehicleId:p.broomMount))problem='Lost mount';
    if(other){
      minOther=Math.min(minOther,other.y);maxOther=Math.max(maxOther,other.y);
      const distance=Math.hypot(p.x-other.x,p.y-other.y);
      minDistance=Math.min(minDistance,distance);
      maxDistance=Math.max(maxDistance,distance);
    }
    min = Math.min(min, p.y);
    max = Math.max(max, p.y);
    return value;
  };
  // Leave the app's requestAnimationFrame, fixed clock, input polling,
  // HUD, autosaves and presentation scheduling in control.
  r.draw = (...args) => {
    map.ms=map.calls=0;
    const start=performance.now(),value = draw(...args),end=performance.now();
    const coverage = game.trainTest?.streamCoverage;
    if(hogwarts&&game.trainTest?.design.activeRoom!=='hogwarts-floor-1')problem='Player left Hogwarts';
    if (warm < warmTarget) {
      startup.draws++;
      startup.worstDraw=Math.max(startup.worstDraw,end-start);
      if(previousEnd!==undefined)startup.worstInterval=Math.max(startup.worstInterval,end-previousEnd);
      previousEnd=end;
      const stream=game.trainTest?.terrainStream;
      if(ordinary&&stream?.failed)throw Error("Terrain failed "+JSON.stringify(stream.errors));
      const groundLoaded=stream?.baseGrass.size||game.trainTest?.streamDisabled;
      if(ordinary&&!groundLoaded&&performance.now()-watchdog>75000)throw Error("Ground not ready "+JSON.stringify(memory()));
      if (steps && (hogwarts|| (ordinary ? groundLoaded&&(game.trainTest?.streamDisabled||coverage?.groundReady) : arena||lab&&!game.trainTest?.preparing&&(crowd||coverage?.groundReady)||coverage?.groundReady && (trail||!coverage.propPending)))) warm++;
    } else if (!finished) {
      initial??=memory();
      timestamps.push(end);
      const cameras=r.splitViews?.length>1?[...r.splitRenderers.values()]:[r];
      const costs={};
      for(const view of cameras)for(const [k,v] of Object.entries((view===r?game.trainTest?.drawCosts:view.drawCosts)||{}))
        costs[k]=(costs[k]||0)+v;
      const hits=cameras.reduce((n,v)=>n+(v.animator?.poseHits||0),0);
      if(travel){
        const stream=game.trainTest.terrainStream;
        for(const job of stream?.queue.values()||[]){
          const name='queued_'+job.kind;
          costs[name]=(costs[name]||0)+1;
          if(job.args.prefetch)costs.forecastJobs=(costs.forecastJobs||0)+1;
        }
      }
      samples.push({...(travel?{playerY:p.y}:{}),gameTime:game.time,adaptive:cadence.reduceEffects(game),start,end,sim,ticks,draw:end-start,views:cameras.length,hits,...costs,
        mapMs:map.ms,mapCalls:map.calls,memory:memory(),routeTicks,railTravel:ride?.travel,
        largestBurst,streamStop:game.trainTest?.streamStop});
      if(callback){
        callback.sample=samples.at(-1);
        callback.sample.callbackStart=callback.start;
      }
      if(propLimit){
        if(!game.trainTest.terrainStream||game.trainTest.terrainStream.failed)problem='Lost terrain stream';
        Object.assign(samples.at(-1),{props:coverage?.propPending,groundReady:!!coverage?.groundReady});
      }
      // Include sustained play at peak count, not only the spawn frame.
      if(horde?.mode==='waves'&&crowd?.done())finalWaveStart??=steps;
      finished=propLimit?ride.travel>=4000:runner?runner.stats.elapsed>=10:home?routeTicks>=810:timestamps.length>count&&(horde?.mode!=='waves'||steps-finalWaveStart>=300);
      // An offscreen compositor capture can include only part of a split
      // screen. Read the finished canvas after the last timed draw instead.
      if(finished&&travel)travelFrame=r.canvas.toDataURL('image/png');
      if (!document.hasFocus() || document.hidden) unfocused++;
    }
    sim=ticks=0;largestBurst=undefined;
    return value;
  };
  ctx.show('play');
  if (ctx.paused) ctx.resume();
  const watchdog=performance.now();
  let nextProgress=watchdog+15000,lostDuringWarmup;
  while (!finished) {
    if(trail&&performance.now()-watchdog>220000)throw Error(JSON.stringify({warm,steps,stats:runner.stats,phase:game.phase,frames:samples.length}));
    if(lab&&!crowd&&performance.now()-watchdog>35000)throw Error(JSON.stringify({warm,steps,startup,coverage:game.trainTest?.streamCoverage,preparing:game.trainTest?.preparing,paused:ctx.paused,phase:game.phase}));
    await new Promise(resolve => setTimeout(resolve, 100));
    // A moving train can take minutes to satisfy the scenery-ready gate.
    // Stop an unattended foreground run early instead of timing a hidden
    // window. Never force focus back while someone is using another app.
    const world=game.trainTest;
    if(warm<warmTarget&&!hogwarts&&!trail&&!horde&&world?.streamDisabled&&world.streamStop&&
       !world.terrainStream&&!world.streamCoverage?.groundReady){
      throw Error('Terrain stream stopped during warmup at '+warm+'/'+warmTarget+
        ' after '+startup.draws+' draws '+JSON.stringify(world.streamStop));
    }
    if(warm<warmTarget&&!hidden&&!trail&&!profile&&!horde){
      if(document.hasFocus()&&!document.hidden)lostDuringWarmup=undefined;
      else{
        lostDuringWarmup??=performance.now();
        if(performance.now()-lostDuringWarmup>3000)
          throw Error('Gameplay lost focus during warmup at '+warm+'/'+warmTarget+' after '+startup.draws+' draws');
      }
    }
    // A hard timeout cannot query a blocked renderer. Keep the last known
    // stage in the main process, outside the measured draw and update hooks.
    if(performance.now()>=nextProgress){
      nextProgress=performance.now()+15000;
      const last=samples.at(-1);
      console.info('wildbound-benchmark-progress '+JSON.stringify({
        warm,warmTarget,steps,draws:startup.draws,measured:Math.max(0,samples.length-1),
        routeTicks,railTravel:ride?.travel,paused:ctx.paused,focused:document.hasFocus(),
        propsPending:game.trainTest?.streamCoverage?.propPending,groundReady:game.trainTest?.streamCoverage?.groundReady,
        lastDraw:last?.draw,lastSim:last?.sim,queue:world?.terrainStream?.queue?.size,
        activeKind:world?.terrainStream?.active?.split(':')[0],streamStop:world?.streamStop?.reason
      }));
    }
    const errors=window.wildboundWorldsTest.inspect().errors;
    if(problem)throw problem;
    if(ctx.paused)throw Error('Benchmark paused at '+steps+' steps. Discarding incomplete movement sample.');
    if(unfocused&&!trail&&!profile&&!horde&&!hidden)throw Error('Gameplay lost focus after '+timestamps.length+' draws. Retry this scenario.');
    if(errors.length)throw Error(JSON.stringify(errors));
  }
  restoreCopies?.();
  window.requestAnimationFrame=raf;
  count=timestamps.length-1;
  const intervals = timestamps.slice(1).map((t,i) => t - timestamps[i]).sort((a,b) => a-b);
  const measured=samples.slice(1);

  return {
    travelFrame,maxRecordsPerTick:Math.max(0,...measured.map(s=>s.largestBurst?.added??0)),
    propStats:r.propStats,propLimit,ordinary,trail:runner?.stats,
    simulationRate:(samples.at(-1).gameTime-samples[0].gameTime)*1000/(timestamps.at(-1)-timestamps[0]),
    peakTicks:Math.max(...measured.map(s=>s.ticks)),
    ...window.wildboundWorldsTest.inspect(), steps, travel: max-min, unfocused,ride,
    canvas: [r.canvas.width, r.canvas.height], zoom: r.camera.zoom, shadows: r.dynamicShadows,
    frames: intervals.length, fps: count*1000 / (timestamps.at(-1) - timestamps[0]),
    median: (intervals[Math.floor((count-1)/2)]+intervals[Math.floor(count/2)])/2, p95: intervals[Math.ceil(count*.95)-1], worst: intervals.at(-1),
    overBudget:intervals.filter(v=>v>1000/60).length,
    minDistance,maxDistance,otherTravel:maxOther-minOther,positions:game.players.map(({x,y})=>[x,y]),
    scenario:{split,nearby,train,cemeteryPair,regional,home,progressed,holdOceanRoute,hogwarts},profileFixture,startup,actors,outlineCopies,route:route?.report,
    minViews:Math.min(...samples.map(v=>v.views)),initial,final:memory(),samples,
    over50: intervals.filter(v => v > 50).length, over100: intervals.filter(v => v > 100).length,
    coverage: game.trainTest?.streamCoverage, timestamps,
  };
}

// Interactive practice uses the same disposable desktop profile as the
// benchmark. Leave inputs, damage, player controls and clock untouched.
async function practice(total,verify,checkYard){
 await window.wildboundBoot.ready;
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {startHouseHorde}=await import('./src/homestead-board.mjs');
 const ctx=window.wildboundPolishTest,g=ctx.game;
 const {Renderer}=await import('./src/render.mjs');
 g.seed=273;
 g.players=[];g.addPlayer('keyboard','Defender');
 const result=enterWildLands(g,{persistent:true,homeStart:true});
 if(!result.ok)throw Error(result.message);
 const t=g.trainTest;
 t.finalGame={opened:true,cells:{},last:{},neighborhood:false,lionDrawn:true};
 ctx.renderer=new Renderer(document.getElementById('game-canvas'),ctx.assets);
 ctx.show('play');if(ctx.paused)ctx.resume();
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const start=performance.now();
 do{
  await frame();
  const state=window.wildboundWorldsTest.inspect();
  if(state.errors.length||performance.now()-start>60000)
   throw Error(JSON.stringify({state,preparing:t.preparing,ready:t.streamCoverage?.groundReady,paused:ctx.paused}));
 }while(t.preparing||!t.streamCoverage?.groundReady);
 const yard=[];
 let playerShadow=false;
 async function sample(stage){
  playerShadow=false;
  for(let i=0;i<10;i++)await frame();
  yard.push({stage,grass:t.shaderGrass,playerShadow,zoom:ctx.renderer.camera.zoom,
   image:document.getElementById('game-canvas').toDataURL()});
 }
 if(checkYard){
  const animator=ctx.renderer.animator,shadow=animator.drawPlayerShadow.bind(animator);
  animator.drawPlayerShadow=(pen,actor,...args)=>{
   if(actor.id===g.players[0].id)playerShadow=true;
   return shadow(pen,actor,...args);
  };
  const {hordeSites}=await import('./src/zombie-horde.mjs');
  const p=g.players[0],sites=hordeSites(g,p,50);
  Object.assign(p,sites.sort((a,b)=>a.x-b.x)[0]);
  ctx.renderer.trainScene=null;
  await sample('before');
 }
 const siege=startHouseHorde(g,g.players[0].id,total);
 if(!siege.ok)throw Error(siege.message);
 if(checkYard){
  await sample('during');
  // Force a clear in the disposable profile to compare the same camera.
  for(const e of g.enemies)if(e.group===siege.quest.group)e.hp=0;
  siege.quest.done=true;
  await sample('after');
  return {yard,errors:window.wildboundWorldsTest.inspect().errors};
 }
 if(verify)for(let i=0;i<10;i++)await frame();
 return {total,wave:siege.quest.horde.wave,alive:g.enemies.filter(e=>e.group===siege.quest.group&&e.hp>0).length,
  ...window.wildboundWorldsTest.inspect()};
}

module.exports = async ({ window, testOutput, app }) => {
  // Keep the normal frame loop and real focus measurements. A diagnostic
  // must never replace a desktop acceptance report or activate the window.
  const hidden=process.argv.includes('--diagnostic-hidden');
  if(hidden){
    testOutput=path.join(testOutput,'hidden');
    fs.mkdirSync(testOutput,{recursive:true});
  }
  const split=process.argv.includes('--far'),nearby=process.argv.includes('--near');
  const probe=process.argv.includes('--actor-probe'),home=process.argv.includes('--home-combat');
  const profile=process.argv.includes('--cpu-profile'),count=probe?48:process.argv.includes('--quick')?120:360;
  const train=process.argv.includes('--train'),cemeteryPair=process.argv.includes('--cemetery-pair'),regional=process.argv.includes('--regional');
  const arg=name=>process.argv.find(v=>v.startsWith('--'+name+'='))?.split('=')[1];
  const travel=arg('travel-profile')||'';
  if(travel&&(!(train?['train']:['walk','car','broom']).includes(travel)||split||nearby||cemeteryPair||home||arg('horde')||arg('roster')||process.argv.some(x=>['--hogwarts','--ordinary','--wilds-run'].includes(x))))throw Error('Use --train --travel-profile=train or solo --travel-profile=walk|car|broom');
  const graphicsProbe=arg('fps-graphics')||'';
  if(graphicsProbe&&!/^(?:adaptive|1x|simple|grass|1x-simple|1x-simple-grass|1x-simple-grass-outline)$/.test(graphicsProbe))throw Error('Invalid graphics probe');
  const ordinary=process.argv.includes('--ordinary');
  const progressed=process.argv.includes('--progressed');
  const holdOceanRoute=(split||regional)&&process.argv.includes('--hold-ocean-route');
  const trail=ordinary||process.argv.includes('--wilds-run');
  const roster=arg('roster');
  const propLimit=Number(arg('train-props')||0);
  if(propLimit&&(!hidden||!train||![1,6].includes(propLimit)))throw Error('Use --train-props=1 or 6 only with --train --diagnostic-hidden');
  const horde=arg('horde')||roster?{roster,wide:process.argv.includes('--wide'),house:!roster&&!process.argv.includes('--arena')&&!nearby&&!train&&!split&&!cemeteryPair,count:Math.min(500,Math.max(0,Number(arg('horde')??100)||0)),mode:['mixed','burst','attack','waves'].includes(arg('mode'))?arg('mode'):'hunt'}:null;
  const hogwarts=process.argv.includes('--hogwarts');
  if(hogwarts&&(split||nearby||home||horde||train||cemeteryPair||regional||trail))throw Error('Hogwarts requires a solo indoor walk');
  const file = path.join(testOutput, arg('play-siege')?'siege-check.json':'gameplay-fps'+(horde?(horde.house?'-house-':'-horde-')+horde.count+'-'+horde.mode+(roster?'-custom':'')+(horde.wide?'-wide':''):'')+(hogwarts?'-hogwarts':ordinary?'-ordinary':trail?'-wilds-run':home?'-home-combat':train?'-train':cemeteryPair?'-cemetery-pair':split?'-far':nearby?'-near':'')+(regional?'-regional':'')+(profile?'-profile':'')+(probe?'-actors':'')+(graphicsProbe?'-'+graphicsProbe:'')+(progressed?'-progressed':'')+(holdOceanRoute?'-held':'')+(travel?'-travel-'+travel:'')+'.json');
  if(roster&&process.argv.includes('--legacy-clock'))horde.legacyClock=true;
  let lastProgress;
  const prefix='wildbound-benchmark-progress ';
  window.webContents.on('console-message',({message})=>{
    if(typeof message!=='string'||!message.startsWith(prefix)||message.length>1024)return;
    try{lastProgress=JSON.parse(message.slice(prefix.length));}catch{return;}
    console.log('Benchmark progress',JSON.stringify(lastProgress));
  });
  const fail = error => {
    fs.writeFileSync(file, JSON.stringify({error:String(error),lastProgress}));
    app.exit(1);
  };
  window.webContents.once('render-process-gone',(_event,details)=>fail('Gameplay renderer exited: '+details.reason));
  const timeout = setTimeout(() => fail('Gameplay timed out'), probe?(hidden?150000:90000):300000);
  try {
    await window.webContents.executeJavaScript('globalThis.__wildboundOutlineStats={}');
    if(process.argv.includes('--pose-probe'))await window.webContents.executeJavaScript('globalThis.__wildboundPoseProbe={}');
    // Offscreen windows do not have the Windows title bar or frame.
    if(hidden)window.setContentSize(1762,938);
    else window.setSize(1775, 975);
    if(!hidden){
      if(window.isMinimized())window.restore();
      window.show();
      if(process.argv.includes('--fps-pin'))window.setAlwaysOnTop(true);
      window.focus();
      window.webContents.focus();
    }else if(window.isVisible()||arg('play-siege')||process.argv.includes('--bake-siege')){
      throw Error('Hidden diagnostics require an invisible gameplay benchmark window');
    }
    if(process.argv.includes('--bake-siege')){
      const dir=path.join(app.getAppPath(),'assets','siege');
      fs.mkdirSync(dir,{recursive:true});
      const sheets=await window.webContents.executeJavaScript("import('./scripts/bake-siege.mjs').then(m=>m.bake())");
      for(const [name,data] of Object.entries(sheets.images))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
      fs.writeFileSync(path.join(app.getAppPath(),'src','siege-frames.mjs'),'export default '+JSON.stringify(sheets.meta,null,2)+';\n');
      app.exit(0);return;
    }
    if(arg('play-siege')){
      const n=Number(arg('play-siege')),verify=process.argv.includes('--check-siege');
      if(![10,25,50,75,100].includes(n))throw Error('Invalid siege size');
      const checkYard=process.argv.includes('--check-yard');
      const report=await window.webContents.executeJavaScript('('+practice.toString()+')('+n+','+verify+','+checkYard+')');
      if(checkYard){
        for(const {stage,image} of report.yard)
          fs.writeFileSync(path.join(testOutput,'yard-'+stage+'.png'),Buffer.from(image.split(',')[1],'base64'));
        console.log(testOutput,report.yard.map(({image,...sample})=>sample),report.errors);
        return app.exit(window.webContents.isAudioMuted()&&!report.errors.length&&report.yard.every(s=>s.grass&&s.playerShadow)?0:1);
      }
      if(verify){
        fs.writeFileSync(path.join(testOutput,'siege-check.png'),(await window.webContents.capturePage()).toPNG());
        fs.writeFileSync(path.join(testOutput,'siege-check.json'),JSON.stringify(report));
        app.exit(report.screen==='play'&&!report.errors.length&&report.alive===(n===100?25:n)&&window.webContents.isAudioMuted()?0:1);
      }
      return;
    }
    const dbg=window.webContents.debugger;
    if(profile){
      dbg.attach('1.3');await dbg.sendCommand('Profiler.enable');await dbg.sendCommand('Profiler.start');
    }
    const origin=await window.webContents.executeJavaScript('performance.now()');
    if(roster&&(horde.mode==='waves'||train||split||nearby||cemeteryPair||home))throw Error('Custom roster requires a single arena');
    const report = await window.webContents.executeJavaScript('('+walk.toString()+')('+[split,nearby,horde&&arg('frames')?Math.max(10,Number(arg('frames'))||60):count,train,cemeteryPair,regional,probe,home,JSON.stringify(horde),profile,hidden,trail,ordinary,propLimit,JSON.stringify(graphicsProbe),progressed,holdOceanRoute,hogwarts,JSON.stringify(travel)].join(',')+')');
    if(travel){
      report.travelMode=travel;
      const axis=train?'railTravel':'playerY';
      report.measuredDistance=Math.abs(report.samples.at(-1)[axis]-report.samples[0][axis]);
      fs.writeFileSync(file+'.png',Buffer.from(report.travelFrame.split(',')[1],'base64'));
      delete report.travelFrame;
    }
    if(horde||trail||hogwarts)fs.writeFileSync(file+'.png',(await window.webContents.capturePage()).toPNG());
    report.origin=origin;
    if(horde){
      report.roster=roster;
      report.legacyClock=!!horde.legacyClock;
      report.minAlive=Math.min(...report.samples.map(s=>s.memory.crowd.alive));
      report.minVisible=Math.min(...report.samples.map(s=>s.memory.crowd.visible));
    }
    if(profile){
      const data=await dbg.sendCommand('Profiler.stop');dbg.detach();
      fs.writeFileSync(file+'.cpuprofile',JSON.stringify(data.profile));
    }
    report.version = app.getVersion();
    report.outlineBackend='direct';
    report.outlineCounters=await window.webContents.executeJavaScript('globalThis.__wildboundOutlineStats');
    if(process.argv.includes('--pose-probe'))report.poseMisses=await window.webContents.executeJavaScript('globalThis.__wildboundPoseProbe');
    report.graphicsBackend = app.getGPUFeatureStatus();
    report.graphicsDevice = await app.getGPUInfo('basic');
    if(hidden){
      report.diagnosticHidden=true;
      report.offscreen=window.webContents.isOffscreen();
    }
    report.muted = window.webContents.isAudioMuted();
    fs.writeFileSync(file, JSON.stringify(report,null,2));
    const validWindow=hidden?report.offscreen&&!window.isVisible()&&!window.isFocused()&&report.canvas.join('x')===(graphicsProbe.includes('1x')?'881x469':'1762x938'):!report.unfocused;
    // Reject runs that never progressed beyond the placeholder terrain.
    const validTerrain=!ordinary||report.final.localTerrain||report.final.baseGrass>0&&report.final.readyBytes>0;
    app.exit(report.muted && (!['car','broom'].includes(travel)||report.measuredDistance>100) && validWindow && validTerrain && (trail?report.trail.forward>850&&report.trail.sideways<.5&&report.trail.longestStop<1&&(ordinary||report.trail.aggro>0):horde?(!roster||report.minVisible===horde.count)&&report.final.crowd.alive===horde.count&&(!horde.wide||report.final.crowd.visible===horde.count):train?report.ride.aboard&&report.ride.travel>32:report.travel > 32) &&
      (!regional||report.minViews===2&&report.minDistance>10000)&&
      (!split || (report.minViews===2 && report.minDistance>24000 && report.otherTravel>32)) &&
      report.screen === 'play' && !report.errors.length ? 0 : 1);
  } catch (error) { fail(error); }
  finally { clearTimeout(timeout); }
};
