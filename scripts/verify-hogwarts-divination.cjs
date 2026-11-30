const {app, BrowserWindow} = require('electron');
const {mkdirSync, mkdtempSync, writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const baseline = process.env.WILDBOUND_DIVINATION_BASELINE?.split(',').map(Number);
const output = path.join(root, 'test-output', 'hogwarts-divination-furnishings', baseline ? 'before' : source === root ? 'source' : 'packaged');
mkdirSync(output, {recursive:true});
app.setPath('userData', mkdtempSync(path.join(tmpdir(), 'wildbound-divination-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async () => {
  const win = new BrowserWindow({show:false,width:1180,height:800,useContentSize:true,
    webPreferences:{offscreen:true,backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {if (event.level === 'error') errors.push(event.message);});
  const timeout = setTimeout(() => app.exit(2), 110000);
  try {
    await win.loadFile(path.join(source, 'index.html'), {query:{tools:'1'}});
    let failure = await win.webContents.executeJavaScript(`(${playtest})(${JSON.stringify(baseline || null)})`).then(() => null, error => error);
    if (!failure && !baseline) {
      try {
        await win.webContents.executeJavaScript('divinationWaitForPaint()');
        const dialogue = await win.webContents.capturePage();
        writeFileSync(path.join(output, '06-personal-reading.png'), dialogue.toPNG());
        await win.webContents.executeJavaScript('divinationFurnishings()');
        await win.webContents.executeJavaScript('divinationWaitForPaint()');
        const fortune = await win.webContents.capturePage();
        writeFileSync(path.join(output, '09-crystal-fortune.png'), fortune.toPNG());
        await win.webContents.executeJavaScript('divinationFinish()');
      } catch (error) {failure = error;}
    }
    const {captures = {},...report} = await win.webContents.executeJavaScript('window.divinationReview || {}');
    for (const [name, data] of Object.entries(captures)) {
      writeFileSync(path.join(output, `${name}.png`), Buffer.from(data, 'base64'));
    }
    const result = {source, muted:win.webContents.isAudioMuted(), errors, ...report, ...(failure?{failure:failure.message}:{})};
    writeFileSync(path.join(output, 'report.json'), JSON.stringify(result, null, 2));
    if (failure) throw failure;
    if (errors.length) throw Error(errors.join('\n'));
    console.log(JSON.stringify(result));
    app.exit(0);
  } catch (error) {
    console.error(error.stack, errors);
    app.exit(1);
  } finally {clearTimeout(timeout);}
});

async function playtest(baseline) {
  await wildboundBoot.ready;
  const nextFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => nextFrame(resolve));
  window.divinationWaitForPaint = () => new Promise(resolve => nextFrame(() => nextFrame(() => resolve())));
  const {Game} = await import('./src/core.mjs');
  const {Renderer} = await import('./src/render.mjs');
  const {enterWildLands} = await import('./src/wild-lands.mjs');
  const {switchWildLandsLayer} = await import('./src/wild-lands-world.mjs');
  const {hogwartsMap,hogwartsLocalPoint,hogwartsWorldPoint} = await import('./src/hogwarts-layout.mjs');
  const {hogwartsCastActors,hogwartsCastRoute,hogwartsCastSpeech} = await import('./src/hogwarts-cast.mjs');
  const {trainPrompt} = await import('./src/train-test.mjs');
  const {npcDialogueView} = await import('./src/npc-quests.mjs');

  const tools = wildboundPolishTest;
  const game = new Game(() => .38, {deferWorld:true});
  const hero = game.addPlayer('keyboard', 'Tower Explorer');
  game.phase = 'play'; game.openingBoard = false; game.persist = () => {};
  game.enemies = []; game.spriteLibrary = tools.assets.library;
  const checks = [], captures = {}, utterances = [], stops = [];
  window.divinationReview = {checks,captures,utterances,stops};
  const check = (condition, label) => {if (!condition) throw Error(label); checks.push(label);};
  check(enterWildLands(game, {persistent:true}).ok, 'Started the normal Wild Lands expedition.');
  const train = game.trainTest;
  train.terrainStream?.worker.terminate(); delete train.terrainStream;
  train.streamDisabled = true; train.preparing = false;
  game.sky.elapsed = 130;
  tools.game = game; tools.show('play');
  const loading = document.querySelector('#creature-motion-loading');
  if (loading && !loading.hidden) await new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (loading.hidden) {observer.disconnect(); resolve();}
    });
    observer.observe(loading, {attributes:true, attributeFilter:['hidden']});
  });
  const renderer = new Renderer(document.querySelector('#game-canvas'),tools.assets);
  tools.renderer = renderer;

  const f3 = 'hogwarts-floor-3', tower = 'hogwarts-divination';
  const world = (x,y) => hogwartsWorldPoint({x,y});
  const at = ({x,y}) => Object.assign(hero,world(x,y),{room:null,swimming:false,jumpHeight:0,ui:null});
  const tick = () => game.update(.05, {keyboard:{}});
  const draw = () => {renderer.draw(game,.032,{sealCapture:true}); tools.heroUI.draw(game,renderer);};
  const key = (code, value) => {
    for (const type of ['keydown','keyup']) {
      document.body.dispatchEvent(new KeyboardEvent(type,{code,key:value,bubbles:true,cancelable:true}));
      game.update(.05, tools.inputFrame());
    }
  };
  const focus = (x,y,zoom) => {
    game.portalTransition = null; train.noticeUntil = 0;
    renderer.cameraOverride = {...world(x,y),zoom}; renderer.camera = {...renderer.cameraOverride};
    renderer.trainScene = null; draw();
  };
  const shot = (name,x,y,zoom) => {
    focus(x,y,zoom);
    captures[name] = renderer.canvas.toDataURL().split(',')[1];
  };
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function walk(x,y) {
    const target = world(x,y);
    game.moveActor(hero,target.x-hero.x,target.y-hero.y);
    check(distance(hero,target) < 2, `Walked to ${x}, ${y} in ${train.design.activeRoom}.`);
  }

  switchWildLandsLayer(game,f3);
  if (baseline) {
    const [x,y] = baseline;
    at({x:x+30,y:y+8}); shot('01-floor-three-before',x,y-26,2.25);
    return;
  }
  const floor = hogwartsMap(f3), entry = floor.ports.find(port => port.id === 'divination-up');
  const upperStair = floor.ports.find(port => port.id === 'observation-down');
  check(entry?.to === tower, 'Floor 3 exposes the Divination ladder.');
  at(upperStair.arrival);
  const route = hogwartsCastRoute({...upperStair.arrival, story:f3, radius:8}, {...entry.arrival,story:f3});
  check(route?.waypoints.length && !route.transfer, 'Observation landing connects to the Divination ladder on foot.');
  for (const point of route.waypoints) {
    const dest = world(point.x,point.y);
    game.moveActor(hero,dest.x-hero.x,dest.y-hero.y);
  }
  check(distance(hero,world(entry.x,entry.y)) < 37, 'Walked close enough to use the ladder.');
  check(/DIVINATION/.test(trainPrompt(game,hero)), 'The live interaction prompt identifies the Divination Tower.');
  shot('01-floor-three-ladder',entry.x,entry.y-26,2.25);
  key('KeyE','e');
  check(train.design.activeRoom === tower, 'E climbs the ladder into the separate Divination Tower.');
  check(hogwartsMap(tower).name === 'Divination Tower', 'The room has a named castle map.');
  const {DIVINATION_WALK_UP_OMENS} = await import('./src/hogwarts-divination-lesson.mjs');
  const exit = hogwartsMap(tower).ports.find(port => port.id === 'divination-down');
  check(distance(hero,world(exit.arrival.x,exit.arrival.y)) < 12, 'The clear classroom landing matches the return hatch.');
  const hole = world(exit.x,exit.y);
  check(game.blocked(hole.x,hole.y,8), 'The open hatch does not allow the player to walk over its gap.');
  shot('02-classroom',342,217,.92);
  const sample = (x,y) => {
    const point = world(x,y), {camera,canvas,ctx,pixelScale} = renderer;
    const px = Math.round(canvas.width/2 + (point.x-camera.x)*camera.zoom*pixelScale);
    const py = Math.round(canvas.height/2 + (point.y-camera.y)*camera.zoom*pixelScale);
    return ctx.getImageData(px-13,py-13,26,26).data;
  };
  const regions = [[162,132],[179,138],[142,105]];
  const first = regions.map(([x,y]) => sample(x,y));
  game.time += 1.27; draw();
  const second = regions.map(([x,y]) => sample(x,y));
  game.time -= 1.27;
  check(first.every((region,index) => region.some((channel,pixel) => Math.abs(channel-second[index][pixel])>18)),
    'The crystal, table candle, and hearth visibly animate in the game renderer.');
  walk(280,304); walk(280,209);
  const chairSide = world(240,265);
  const table = world(164,265);
  check(!game.blocked(chairSide.x,chairSide.y,8) && game.blocked(table.x,table.y,8),
    'Walking lanes are clear and the table footprint is solid.');
  walk(280,265); walk(240,265); walk(280,265);
  walk(280,255);

  const professor = () => hogwartsCastActors(game).find(actor => actor.residentId === 'sybill_trelawney');
  check(professor()?.name.includes('Trelawney'), 'Professor Trelawney is standing in the classroom.');
  const students = ['lavender_brown','parvati_patil','padma_patil'];
  check(students.every(id => hogwartsCastActors(game).some(actor => actor.residentId === id)),
    'The three students have live actors in the lesson.');
  let movingFrames = 0, previous = professor(), progress = 0, clear = true, successive = true;
  const unique = new Set();
  for (let frame = 0; frame < 1940; frame++) {
    tick();
    const actor = professor();
    if (!actor) throw Error('Professor left the active lesson.');
    const travel = distance(actor,previous);
    clear &&= !game.blocked(actor.x,actor.y,7);
    successive &&= travel < 8;
    previous = actor;
    progress += travel;
    if (actor.moving && travel > .1) movingFrames++;
    const speech = hogwartsCastSpeech(game);
    if (!speech?.text || unique.has(speech.text)) continue;
    unique.add(speech.text);
    utterances.push({name:speech.name,text:speech.text,time:train.time});
    if (!speech.name.includes('Trelawney')) continue;
    const stop = hogwartsLocalPoint(actor);
    stops.push(stop);
    if (stops.length <= 2) shot(`0${stops.length+2}-roaming-lesson`,280,stop.y-20,2.16);
  }
  check(progress > 120 && movingFrames > 25 && successive,
    `Trelawney walks continuously between predictions (${Math.round(progress)} pixels over ${movingFrames} moving frames).`);
  check(clear, 'Trelawney stays on the walkable floor and steers around furniture.');
  check(utterances.filter(line => line.name.includes('Trelawney')).length >= 5, 'Trelawney delivers varied predictions aloud.');
  check(['Lavender Brown','Parvati Patil','Padma Patil'].every(name => utterances.some(line => line.name === name)),
    'Each of the three students answers aloud during the lesson.');
  check(utterances.some(line => DIVINATION_WALK_UP_OMENS.includes(line.text)), 'Trelawney also calls out an unsolicited omen to the nearby player.');
  check(stops.some((stop,index) => stops.slice(0,index).filter(other => distance(other,stop)>28).length >= 3),
    'The roaming lesson visibly uses distinct stops across the room.');
  check(hero.hp === hero.maxHp, 'The prophecies leave the player unharmed.');

  const teacher = professor();
  const point = hogwartsLocalPoint(teacher);
  const stand = [[0,25],[25,0],[0,-25],[-25,0]].map(([dx,dy]) => ({x:point.x+dx,y:point.y+dy})).find(position => {
    const target = world(position.x,position.y);
    return !game.blocked(target.x,target.y,8);
  });
  check(stand, 'The player has space to approach the professor.');
  at(stand);
  check(trainPrompt(game,hero).includes('TALK TO PROFESSOR SYBILL TRELAWNEY'), 'The professor offers the standard Talk prompt.');
  shot('05-professor',point.x,point.y-23,2.8);
  key('KeyE','e');
  check(hero.ui?.hogwartsResident === 'sybill_trelawney', 'E opens the native resident dialogue with Trelawney.');
  draw();
  const panel = tools.heroUI.panels.get(hero.id);
  const topics = [/tea leaves/i, /crystal ball/i, /card/i];
  const readings = new Set();
  for (const topic of topics) {
    const choices = [...panel.querySelectorAll('.npc-dialogue-choice')];
    const button = choices.find(choice => topic.test(choice.textContent));
    check(button, 'Personal reading choice is visible for '+topic.source+'.');
    button.click(); draw();
    const reading = npcDialogueView(game,hero).text;
    check(reading && !readings.has(reading), 'Received a distinct reading for '+topic.source+'.');
    readings.add(reading);
    if (readings.size < topics.length) {
      const back = [...panel.querySelectorAll('.npc-dialogue-choice')].find(choice => /back/i.test(choice.textContent));
      if (back) {back.click(); draw();}
      else {key('Escape','Escape'); key('KeyE','e'); draw();}
    }
  }
  check(panel.querySelector('.npc-dialogue h2')?.textContent.includes('Trelawney'), 'The real dialogue panel renders the professor and her reading.');
  key('ArrowDown','ArrowDown'); key('ArrowDown','ArrowDown'); draw();
  const selected = panel.querySelector('.npc-dialogue-choice.selected');
  const scroll = panel.querySelector('.npc-dialogue-body');
  check(selected && /card/i.test(selected.textContent) && selected.getBoundingClientRect().bottom <= scroll.getBoundingClientRect().bottom+1,
    'Keyboard selection scrolls the third reading fully into view.');
  key('Enter','Enter'); draw();
  check(npcDialogueView(game,hero).title === 'Card reading' && !readings.has(npcDialogueView(game,hero).text),
    'Enter requests another card and returns a different prophecy.');
  window.divinationFurnishings = async () => {
    key('Escape','Escape');
    check(!hero.ui, 'Escape closes the reading.');
    const {activeDivinationSeat,divinationCrystalActive,nearbyDivinationFixture} = await import('./src/hogwarts-divination-interactions.mjs');
    const {HOGWARTS_CRYSTAL_FORTUNES} = await import('./src/hogwarts-crystal-fortunes.mjs');
    const map = hogwartsMap(tower);
    const seats = [...map.tables.flatMap(table => table.chairs),map.furniture.wingback];
    const balls = [...map.tables,map.furniture.readingTable];
    const pool = new Set(HOGWARTS_CRYSTAL_FORTUNES);
    check(seats.length === 13 && new Set(seats.map(seat => seat.id)).size === 13, 'Thirteen distinct classroom seats are present.');
    check(balls.length === 7 && new Set(balls.map(ball => ball.id)).size === 7, 'All six tables and the professor’s desk have crystal balls.');
    check(HOGWARTS_CRYSTAL_FORTUNES.length === 50 && pool.size === 50, 'The crystal draws from 50 original fortunes.');

    const poseDraw = renderer.animator.draw;
    let pose = null;
    renderer.animator.draw = function(ctx,actor,...args) {
      if (actor.id === hero.id) pose = actor;
      return poseDraw.call(this,ctx,actor,...args);
    };
    const directions = [[0,1],[1,0],[-1,0],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
    function reach(fixture, prompt) {
      const origin = hogwartsLocalPoint(hero);
      const offered = () => {
        const nearby = nearbyDivinationFixture(game,hero);
        return (nearby?.seat ?? nearby?.crystal)?.id === fixture.id && prompt.test(trainPrompt(game,hero));
      };
      for (const radius of [20,23,26,29,32,35,38,41]) {
        for (const [dx,dy] of directions) {
          const local = {x:Math.round(fixture.x+dx*radius),y:Math.round(fixture.y+dy*radius)};
          const target = world(local.x,local.y);
          if (game.blocked(target.x,target.y,8)) continue;
          at(local);
          const reachable = offered();
          at(origin);
          if (!reachable) continue;
          const route = hogwartsCastRoute({...origin,story:tower,radius:8},{...local,story:tower});
          if (!route || route.transfer) continue;
          for (const point of route.waypoints) {
            const dest = world(point.x,point.y);
            game.moveActor(hero,dest.x-hero.x,dest.y-hero.y);
          }
          if (distance(hero,target)<2 && offered()) return;
          at(origin);
        }
      }
      throw Error(`The player could not walk up to ${fixture.id}.`);
    }

    for (const [index,seat] of seats.entries()) {
      reach(seat,/SIT ON (CHAIR|POUFFE)/);
      key('KeyE','e');
      check(activeDivinationSeat(game,hero)?.id === seat.id, `E sits in ${seat.id}.`);
      pose = null;
      if (index === 0) shot('07-seated-classroom',seat.x+20,seat.y-23,1.94);
      else if (seat === map.furniture.wingback) {
        for (let frame = 0; frame < 150 && hogwartsCastSpeech(game); frame++) tick();
        shot('08-seated-wingback',seat.x,seat.y-24,2.3);
      }
      else focus(seat.x,seat.y-24,2.1);
      check(pose?.animationAction === 'train_sit' && !pose.moving && distance(pose,world(seat.x,seat.y))<30,
        `The renderer uses the seated player pose in ${seat.id}.`);
      check(trainPrompt(game,hero).includes('STAND UP'), `The stand prompt appears at ${seat.id}.`);
      if (index === 1) key('KeyJ','j');
      else if (index === 2) key('KeyD','d');
      else key('KeyE','e');
      check(!activeDivinationSeat(game,hero) && !game.blocked(hero.x,hero.y,8), `Standing from ${seat.id} leaves the player on clear floor.`);
      tick();
    }
    renderer.animator.draw = poseDraw;

    const received = [];
    window.divinationReview.fortunes = received;
    let seed = 831239;
    game.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
    for (const [index,ball] of balls.entries()) {
      reach(ball,/READ THE CRYSTAL BALL/);
      const desk = ball === map.furniture.readingTable;
      focus(ball.x,ball.y-27,2.05);
      const sparkTime = game.time;
      const lightX = ball.x+(desk?14:index===2?7:-4), lightY = ball.y-(index===2?49:51);
      const dim = sample(lightX,lightY);
      key('KeyE','e');
      const initial = npcDialogueView(game,hero);
      check(hero.ui?.hogwartsCrystal === ball.id && initial?.title === 'Crystal gazing' && pool.has(initial.text),
        `E opens an authored crystal fortune at ${ball.id}.`);
      check(divinationCrystalActive(game,ball.id) && balls.every(other => other === ball || !divinationCrystalActive(game,other.id)),
        `The interaction lights only the orb at ${ball.id}.`);
      const nextTime = game.time;
      game.time = sparkTime; draw();
      const bright = sample(lightX,lightY);
      game.time = nextTime;
      check(dim.some((channel,pixel) => Math.abs(channel-bright[pixel])>16), `The native orb at ${ball.id} changes pixels when read.`);
      const crystalPanel = tools.heroUI.panels.get(hero.id);
      check(crystalPanel?.querySelector('.npc-dialogue h2')?.textContent.includes('Crystal Ball') &&
        [...crystalPanel.querySelectorAll('.npc-dialogue-choice')].some(button => /Read another fortune/i.test(button.textContent)),
        `The reading and repeat choice appear in the native dialogue at ${ball.id}.`);
      key('Enter','Enter'); draw();
      const repeat = npcDialogueView(game,hero);
      check(pool.has(repeat.text) && repeat.text !== initial.text, `Enter reads a different fortune at ${ball.id}.`);
      received.push({id:ball.id,first:initial.text,second:repeat.text});
      if (index === 0) {
        const leave = [...crystalPanel.querySelectorAll('.npc-dialogue-choice')].find(button => /Step away/i.test(button.textContent));
        check(leave, 'The crystal dialogue has a visible Step away choice.');
        leave.click(); draw();
        check(!hero.ui, 'The native Step away choice closes the crystal dialogue.');
      } else if (index < balls.length-1) {
        key('Escape','Escape');
        check(!hero.ui, `Escape closes the reading at ${ball.id}.`);
      }
      if (index < balls.length-1) {
        for (let frame = 0; frame < 38; frame++) tick();
        check(!divinationCrystalActive(game,ball.id), `The pulse fades after stepping away from ${ball.id}.`);
      }
    }
    check(new Set(received.flatMap(({first,second}) => [first,second])).size > 8,
      'Reading around the classroom produces varied fortunes from the shared pool.');
  };
  window.divinationFinish = () => {
    key('Escape','Escape');
    check(!hero.ui, 'Escape closes the professor’s desk crystal reading.');
    walk(280,hogwartsLocalPoint(hero).y);
    walk(exit.x,exit.y-26);
    check(/DESCEND|RETURN/.test(trainPrompt(game,hero)), 'The return hatch has a working prompt.');
    key('KeyE','e');
    check(train.design.activeRoom === f3, 'The playable hatch returns to Floor 3.');
    check(distance(hero,world(entry.arrival.x,entry.arrival.y)) < 15, 'The return lands by the same ladder.');
  };
}
