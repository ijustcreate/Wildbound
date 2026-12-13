const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(
    path.join(root, 'node_modules/electron/dist/electron.exe'), [__filename, '--mute-audio'],
    {cwd: root, env, encoding: 'utf8', timeout: 180000}
  );
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  process.exit(result.status ?? 1);
}
const {app, BrowserWindow} = require('electron');
const out = path.join(root, 'test-output/station-art', process.env.WILDBOUND_STATION_REPORT ||
  (process.env.WILDBOUND_VERIFY_APP ? 'packaged' : 'source'));
fs.mkdirSync(out, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(out, 'profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => app.exit(1), 170000);
app.whenReady().then(async () => {
  const window = new BrowserWindow({show: false, width: 1320, height: 900, webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  try {
    await window.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP || root, 'index.html'));
    await window.webContents.executeJavaScript('wildboundBoot.ready');
    const result = await window.webContents.executeJavaScript(`(async () => {
      window.requestAnimationFrame = () => 0;
      window.Worker = undefined;
      const {Game} = await import('./src/core.mjs');
      const {Assets} = await import('./src/assets.mjs');
      const {Renderer} = await import('./src/render.mjs');
      const {enterWildLands} = await import('./src/wild-lands.mjs');
      const {defaultTrainDesign} = await import('./src/train-design.mjs');
      const {stationEntrance, stationEntrances, stationAssetHouse} = await import('./src/station-building.mjs');
      const {defaultRailwayStation, railwayStations, stationHouse, drawStationGround,
        stationSubjects, drawStationSubject, stationBlocked, stationDeckAt, stationPlatformSamples,
        drawStationLights} = await import('./src/railway-station.mjs');
      const {drawTrainTest} = await import('./src/train-world-art.mjs');
      const {PLAYER_RENDER_SIZE} = await import('./src/render-settings.mjs');

      const checks = [];
      const ok = (value, label) => {
        if (!value) throw Error(label);
        checks.push(label);
      };
      const assets = new Assets();
      await assets.load();
      const game = new Game(() => .5);
      const player = game.addPlayer('keyboard', 'Station scout');
      game.persist = () => {};
      game.onSound = () => {};
      game.start();
      game.openingBoard = false;
      game.spriteLibrary = assets.library;
      ok(enterWildLands(game).ok, 'Enter actual Wild Lands');
      const t = game.trainTest;
      const hero = game.players[0];
      t.preparing = false;
      const d = t.design;
      const worlds = railwayStations(d);
      ok(worlds.length >= 8, 'Wild Lands railway stops are available');

      const main = document.createElement('canvas');
      main.style.cssText = 'width: 1320px; height: 900px';
      main.style.position = 'fixed';
      document.body.append(main);
      const renderer = new Renderer(main, assets);
      renderer.dynamicShadows = false;
      const images = {};
      const city = worlds[0].station;
      t.notice = '';
      t.noticeUntil = 0;
      const pose = (x, y) => Object.assign(hero,{x, y, faceX: 0, faceY: 1, groundHeight: 0, moving: false});
      const style = await import('./src/station-polish.mjs');
      const tileWidth = 580;
      const tileHeight = 400;

      function drawSample(ctx, world, interior, night, scale, w, h, doorway=stationEntrance(world.station)) {
        const s = world.station;
        const door = doorway;
        const actor = interior
          ? {x: door.x - door.nx * 25, y: door.y - door.ny * 25}
          : {x: door.x + door.nx * 50, y: door.y + door.ny * (door.side==='north'?53:46)};
        ctx.save();
        ctx.fillStyle = night ? '#283b43' : '#425b43';
        ctx.fillRect(0, 0, w, h);
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);
        ctx.translate(-s.x, -s.y + 18);
        drawStationGround(ctx, world, 1);
        const figures = [...stationSubjects(world, 1, t.stationCats), {...actor, depth: actor.y, reviewHero: true}];
        for (const obj of figures.sort((a,b) => a.depth - b.depth)) {
          if (obj.reviewHero) {
            renderer.animator.draw(ctx, {...hero, x: actor.x, y: actor.y, faceX: 0, faceY: 1, moving: false}, 1, PLAYER_RENDER_SIZE);
          } else {
            drawStationSubject(ctx, world, obj, 1, renderer, [actor], game);
          }
        }
        if (night) {
          ctx.fillStyle = '#1a254969';
          ctx.fillRect(s.x - w/2/scale, s.y - h/2/scale - 18, w/scale, h/scale);
        }
        drawStationLights(ctx, world, 1, night);
        ctx.restore();
      }

      const {wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
      const {wildWaterTileMask}=await import('./src/wild-lands-art.mjs');
      const probe=document.createElement('canvas').getContext('2d');
      const waterTile=(x,y)=>wildWaterTileMask(Math.floor(x/32)*32,Math.floor(y/32)*32,d,t);
      const wetPixel=(x,y)=>{
        const tile=waterTile(x,y);
        return !!tile&&probe.isPointInPath(tile.wet,x,y);
      };
      const waterfront=stationSubjects(d,1,t.stationCats).find(p=>p.stationProp&&p.kind==='lantern'&&
        wildLandsSurfaceAt(d,p.x,p.y-16)!=='grass'&&stationDeckAt(d,p.x,p.y-16)>0&&wetPixel(p.x,p.y+26)&&wetPixel(p.x,p.y+45));
      ok(waterfront,'Locate a platform lantern above real water');
      const {x:wx,y:wy}=waterfront;
      ok(!wetPixel(wx,wy-16)&&!wetPixel(wx,wy+4),'Platform paving and fascia exclude reflections');
      const shore=[waterTile(wx,wy+12),waterTile(wx,wy+18)].some(tile=>tile?.shore.some(
        ([x,y,nx,ny])=>Math.abs(x-wx)<8&&Math.abs(y-wy-15)<6&&ny>.65));
      ok(shore,'Wave normals point into open water at the outer platform face');
      const {spriteStackPropReady}=await import('./src/sprite-stack-props.mjs');
      for(let i=0;i<80&&!spriteStackPropReady('lantern');i++)await new Promise(r=>setTimeout(r,25));
      ok(spriteStackPropReady('lantern'),'Loaded the actual lantern sprite stack');
      pose(wx+24,wy-28);
      renderer.cameraOverride={x:wx,y:wy,zoom:2};
      renderer.trainScene=null;
      drawTrainTest(renderer,game,.016);
      ok(renderer.waterInteractions.stats.kinds?.lantern>0,'Actual scene mirrors the waterfront lantern');
      images['waterfront-lantern']=main.toDataURL();

      const {trainInteraction,trainPrompt}=await import('./src/train-test.mjs');
      const {tickStationCats,nearbyStationTreat,stationPoint}=await import('./src/railway-station.mjs');
      const {drawCampsite,campsitePrompt}=await import('./src/wild-campsite.mjs');
      const fire={kind:'wild_campsite',x:hero.x+16,y:hero.y,seed:51,fireUntil:0};
      game.scenery.push(fire);
      const fireCanvas=document.createElement('canvas');fireCanvas.width=160;fireCanvas.height=160;
      const firePen=fireCanvas.getContext('2d');
      function fireImage(){firePen.clearRect(0,0,160,160);firePen.save();firePen.translate(80-fire.x,100-fire.y);
        drawCampsite(firePen,fire,game.time,game,false);firePen.restore();return fireCanvas.toDataURL();}
      const unlit=fireImage();
      ok(campsitePrompt(game,hero,fire,game.time).includes('LIGHT FIRE')&&trainInteraction(game,hero),'Light a prompted scenery camp through railway Interact');
      ok(fire.fireUntil>game.time&&fireImage()!==unlit,'Lit camp draws visible flame');
      const home=worlds[0].station.cats[0],catSpot=stationPoint(worlds[0],home);
      pose(catSpot.x,catSpot.y);tickStationCats(t,.016,game.players,game.time);
      hero.inventory.push({type:'meat',qty:2});
      const nearby=nearbyStationTreat(t,hero);
      if(!nearby)throw Error('No reachable station cat at its home');
      ok(trainPrompt(game,hero).includes('Give meat treat')&&trainInteraction(game,hero),'Feed a station cat using its displayed interaction');
      const cat=nearby.cat;
      ok(cat.treatHearts>0&&hero.catTreatUntil>game.time&&hero.inventory.at(-1).qty===1,'One meat triggers crouch and hearts');
      const origin={x:cat.x,y:cat.y};
      pose(catSpot.x+26,catSpot.y);
      for(let i=0;i<30;i++)tickStationCats(t,.03,game.players,game.time+i*.03);
      ok(Math.hypot(cat.x-origin.x,cat.y-origin.y)>2,'Fed cat approaches its player');
      pose(catSpot.x+310,catSpot.y);tickStationCats(t,.03,game.players,game.time+1);
      ok(!cat.treatFollow,'Cat releases its follower state outside the feeding area');
      const artRevisions = new Set();
      for (const [i, world] of worlds.entries()) {
        const s = world.station, door = stationEntrance(s);
        if(s.visualId==='graveyard')ok(!s.props.some(p=>p.kind==='owl_crate'),'Cemetery has no owl cage or interaction');
        for(const prop of s.props.filter(p=>['trunks','brazier'].includes(p.kind))){
          ok([-26,26].every(dx=>[-12,4].every(dy=>stationDeckAt(world,prop.x+dx,prop.y+dy)>0)),
            s.name+' '+prop.kind+' stands on paving');
          if(prop.kind==='brazier')ok(s.props.every(p=>p.kind!=='trunks'||Math.hypot(p.x-prop.x,p.y-prop.y)>=100),
            s.name+' keeps luggage away from flames');
        }
        if(s.cats.length){
          const sim={design:world,time:0};
          ok(s.cats.every(cat=>!stationBlocked(world,cat.x,cat.y,5)),s.name+' cats start clear of furniture');
          const observer={x:s.x,y:s.y,hp:10};
          for(let frame=0;frame<240;frame++)tickStationCats(sim,.05,[observer],frame*.05);
          ok(s.cats.every(cat=>sim.stationCats.get(cat.id).step>2),s.name+' cats wander without treats');
        }
        const toward = (n) => ({x:door.x+door.nx*n,y:door.y+door.ny*n});
        ok(world._stationContext.angle === 0, s.name + ' keeps the upright building projection');
        ok([-23,-12,0,12,23].every(n => {const p=toward(n);return !stationBlocked(d,p.x,p.y,7);}), s.name + ' doorway has a traversable center lane');
        if(s.platform==='A'){
          const doors=stationEntrances(s);
          ok(doors.some(entry=>entry.side==='north')&&doors.some(entry=>entry.side==='south'),
            'Wilds Junction keeps north and south hall doors');
          for(const entry of doors){
            ok([-23,-12,0,12,23].every(n=>!stationBlocked(d,entry.x+entry.nx*n,entry.y+entry.ny*n,7)),
              'Wilds Junction '+entry.side+' door has a traversable full-width lane');
            ok([-55,55].every(n=>stationBlocked(d,entry.x+entry.ny*n,entry.y-entry.nx*n,7)),
              'Wilds Junction '+entry.side+' door remains flanked by solid wall');
          }
        }
        if(s.platformOnly)ok(!stationBlocked(d,s.x-s.w/2+4,s.y-s.h/2+4,7),s.name+' open shelter has no building collision');
        else ok(stationBlocked(d,s.x-s.w/2+4,s.y-s.h/2+4,7), s.name + ' retains solid wall corners');
        const samples = stationPlatformSamples(world);
        const mid = samples[Math.floor(samples.length / 2)];
        ok(stationDeckAt(d,(mid.near.x+mid.far.x)/2,(mid.near.y+mid.far.y)/2) === s.floorHeight,
          s.name + ' paint uses the playable platform deck');
        const house = stationAssetHouse(world, stationHouse(world));
        if(s.platformOnly){
          ok(!house.furniture.length&&!house.walls.length,s.name+' north platform remains an open transfer stop');
          continue;
        }
        ok(house.furniture.length >= 5 && house.walls.length >= 10,
          s.name + ' retains native assets for damage and collision');
        const shell = stationSubjects(world, 1, t.stationCats).find(subject => subject.stationLocal?.stationBuilding);
        const sample = document.createElement('canvas');
        sample.width = s.w + 80;
        sample.height = s.h + 120;
        const pen = sample.getContext('2d', {willReadFrequently: true});
        const shellVisible = position => {
          pen.resetTransform();
          pen.clearRect(0, 0, sample.width, sample.height);
          pen.translate(sample.width / 2 - s.x, sample.height / 2 + 35 - s.y);
          drawStationSubject(pen, world, shell, 1, renderer, [position], game);
          return pen.getImageData(0, 0, sample.width, sample.height).data.some((v, j) => j % 4 === 3 && v > 0);
        };
        ok(shellVisible(toward(64)) && !shellVisible(toward(10)),
          s.name + ' cuts the roof away before the doorway covers the player');
        if (style.stationVisualTheme) artRevisions.add(style.stationVisualTheme(s).id);
      }
      if (style.stationVisualTheme) ok(artRevisions.size >= 8, 'Eight or more distinct station art identities');

      for (const interior of [false, true]) {
        const sheet = document.createElement('canvas');
        sheet.width = tileWidth * 2;
        sheet.height = tileHeight * Math.ceil(worlds.length / 2);
        const ctx = sheet.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        for (const [i, world] of worlds.entries()) {
          const x = i % 2 * tileWidth, y = Math.floor(i / 2) * tileHeight;
          ctx.save();
          ctx.translate(x,y);
          ctx.beginPath();
          ctx.rect(0,0,tileWidth,tileHeight);
          ctx.clip();
          drawSample(ctx, world, interior, false, 1, tileWidth, tileHeight);
          ctx.fillStyle = '#273b34';
          ctx.fillRect(0,tileHeight-30,tileWidth,30);
          ctx.fillStyle = '#e6d9a7';
          ctx.font = '14px system-ui';
          ctx.fillText(world.station.name, 14,tileHeight-10);
          ctx.restore();
        }
        images[interior ? 'station-interiors' : 'station-exteriors'] = sheet.toDataURL();
      }
      const junction=worlds.find(world=>world.station.platform==='A');
      if(junction)for(const door of stationEntrances(junction.station))for(const interior of [false,true]){
        const sample=document.createElement('canvas');sample.width=760;sample.height=500;
        drawSample(sample.getContext('2d'),junction,interior,false,1.1,760,500,door);
        images['junction-'+door.side+(interior?'-inside':'-outside')]=sample.toDataURL();
      }
      const legacy = defaultTrainDesign();
      if (!legacy.station) legacy.station = defaultRailwayStation(legacy);
      const standalone = document.createElement('canvas');
      standalone.width = 760;
      standalone.height = 500;
      drawSample(standalone.getContext('2d'), legacy, false, false, 1.1, 760, 500);
      images.lakewood = standalone.toDataURL();
      ok(!stationBlocked(legacy,stationEntrance(legacy.station).x,stationEntrance(legacy.station).y,6),
        'Legacy Lakewood doorway remains open');

      const door = stationEntrance(city);
      for (const interior of [false,true]) {
        const sign = interior ? -1 : 1;
        pose(door.x + sign * door.nx * 30, door.y + sign * door.ny * 30);
        renderer.cameraOverride = {x:city.x,y:city.y+12,zoom:1.12};
        renderer.trainScene = null;
        drawTrainTest(renderer,game,.016);
        images[interior ? 'jungle-live-interior' : 'jungle-live-exterior'] = main.toDataURL();
      }
      const dark = document.createElement('canvas');
      dark.width = 760;
      dark.height = 500;
      drawSample(dark.getContext('2d'), worlds[0], false, true, 1.1, 760, 500);
      images['jungle-night-lighting'] = dark.toDataURL();
      return {images,checks};
    })()`);
    for (const [name, source] of Object.entries(result.images)) {
      fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(source.split(',')[1], 'base64'));
    }
    const summary = {passed:result.checks.length, checks:result.checks, muted:window.webContents.isAudioMuted(), errors};
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(summary,null,2));
    console.log(JSON.stringify(summary));
    if (errors.length) throw Error(errors.join('\n'));
    clearTimeout(deadline);
    app.exit(0);
  } catch (error) {
    console.error(error.stack, errors);
    clearTimeout(deadline);
    app.exit(1);
  }
});
