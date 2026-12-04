// Run the local Electron binary with this script and either "before" or "after".
const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const phase = process.argv.at(-1);
const timingFile = process.env.WILDBOUND_ART_TIMINGS;
if (!['before', 'after'].includes(phase)) throw Error('Expected before or after');
const output = path.join(root, 'docs', 'art', 'direction', phase);
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-art-review-')));
app.commandLine.appendSwitch('mute-audio');

async function capture(verifyScale,frameCount) {
  await wildboundBoot.ready;
  const frame = requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => frame(resolve));
  const load = name => import('./src/' + name + '.mjs');
  const [{Game}, {Renderer}, {generateWorld}, {enterWildLands}, {switchWildLandsLayer}] =
    await Promise.all(['core','render','world','wild-lands','wild-lands-world'].map(load));
  const tools = wildboundPolishTest;
  tools.show('play');
  const images = {}, samples = {};
  for (const [name, room, x, y] of [
    ['forest', null, 620, 550], ['great-hall','castle-greyhaven-1',16678,5532],
    ['halloween-town','holiday-halloween',7875,5090],
  ]) {
    const g = new Game(() => .456, {deferWorld:true});
    if (!room) Object.assign(g, generateWorld(42), {seed:42, generatedEnvironment:'forest', environment:'forest'});
    const p = g.addPlayer('keyboard','Pip');
    g.spriteLibrary = tools.assets.library;
    g.persist = () => {};
    if (room) {
      if (!enterWildLands(g,{persistent:true}).ok) throw Error('Wild Lands entry failed');
      g.trainTest.terrainStream?.worker.terminate();
      delete g.trainTest.terrainStream;
      Object.assign(g.trainTest,{streamDisabled:true,preparing:false,noticeUntil:0,time:20});
      switchWildLandsLayer(g, room);
      p.wildLandsRoom = room;
    }
    Object.assign(p,{x,y:y+24});
    Object.assign(g,{phase:'play',openingBoard:false,time:20,weather:null});
    g.sky.elapsed = 344;
    tools.game = g;
    const r = new Renderer(document.querySelector('#game-canvas'),tools.assets);
    tools.renderer = r;
    r.cameraOverride = {x,y,zoom:1};
    r.cameraFollowSpeed = 5;
    if (!room) g.bloom = 3;
    Object.assign(r.camera,r.cameraOverride);
    const draw = () => {
      g.time += 1/60;
      if (room) g.trainTest.time += 1/60;
      r.draw(g,1/60,{sealCapture:true});
    };
    for (let i=0;i<30;i++) draw();
    images[name] = r.canvas.toDataURL().split(',')[1];
    const times = [];
    for (let i=0;i<frameCount;i++) {
      const t = performance.now();
      draw();
      times.push(performance.now()-t);
    }
    times.sort((a,b)=>a-b);
    samples[name] = {camera:{...r.camera}, width:r.canvas.width,height:r.canvas.height,
      medianMs:times[Math.floor((times.length-1)/2)],p95Ms:times[Math.ceil(times.length*.95)-1],frames:times.length};
    if (verifyScale) {
      for(const [sky,elapsed] of [['dawn',465],['day',160],['dusk',270]]){
        g.sky.elapsed=elapsed;draw();
        images[name+'-'+sky]=r.canvas.toDataURL().split(',')[1];
      }
      g.sky.elapsed=344;
      r.cameraOverride=null;
      const measure=(expected,label)=>{
        for(let i=0;i<4;i++) r.draw(g,1,{sealCapture:true});
        const actual=r.camera.zoom;
        if(Math.abs(actual-expected)>.003) throw Error(name+' '+label+' zoom '+actual+' expected '+expected);
        (samples[name].playZoom??={})[label]=Number(actual.toFixed(3));
      };
      measure(1,'walking');
      if(!room){
        const {applyWorldCamera}=await load('render-settings');
        const probe=new OffscreenCanvas(320,240).getContext('2d');
        let transforms=0;
        for(const density of [1,2])for(const zoom of [1,.85,.78]){
          let last=Infinity;
          for(let step=0;step<24;step++){
            probe.setTransform(density,0,0,density,17.25,9.75);
            applyWorldCamera(probe,{x:600+step/8,y:544+.125*step,zoom},160,120);
            const m=probe.getTransform();
            if(!Number.isInteger(m.e)||!Number.isInteger(m.f)||m.e>last||Math.abs(m.a-density*zoom)>.00001)
              throw Error('Fractional pan changed the pixel grid or world scale');
            last=m.e;transforms++;
          }
        }
        samples[name].pixelGridChecks=transforms;
        const {actorWaterDepth,drawWaterActor}=await load('actor-water-art');
        const {waterAt}=await load('environment');
        const waterSamples={};
        const surface=new OffscreenCanvas(96,96),pen=surface.getContext('2d');
        for(const [label,actor] of [['player',p],['villager',{...p,kind:'player',isPlayer:false}],['monster',{kind:'skeleton',hp:10}]]){
          const levels={};
          for(const kind of ['grass','shallow','water']){
            let sample;
            for(let i=0;i<2500&&!sample;i++){
              const x=(i%50)*32+16,y=Math.floor(i/50)*32+16;
              if(waterAt(g,x,y)!==kind)continue;
              const a={...actor,x,y},depth=actorWaterDepth(g,a);
              if(kind==='grass'||depth>0)sample={a,depth};
            }
            if(!sample)throw Error('Missing '+kind+' water sample');
            pen.setTransform(1,0,0,1,48-sample.a.x,64-sample.a.y);
            let poseY;
            const clipped=drawWaterActor(pen,g,sample.a,43,pose=>{
              poseY=pose.y;r.animator.draw(pen,pose,g.time,43);
            });
            if(clipped!==(kind!=='grass')||!Number.isFinite(poseY))throw Error('Invalid waterline '+label+' '+kind);
            levels[kind]=Number((poseY-sample.a.y).toFixed(2));
          }
          if(!(levels.water>levels.shallow&&levels.shallow>levels.grass))throw Error('Water depth order '+label);
          waterSamples[label]=levels;
        }
        samples[name].waterPoseOffset=waterSamples;
        Object.assign(p,{vehicleId:'camera-probe',vehicleSeat:'driver'});
        measure(.85,'driver');
        Object.assign(p,{vehicleId:null,vehicleSeat:null});
        measure(1,'afterDismount');
        const q=g.addPlayer('pad:0','Rowan');
        const settle=()=>{
          for(let i=0;i<26;i++)r.draw(g,.1);
          return r.splitViews?.map(view=>Number(view.camera.zoom.toFixed(3)))||Number(r.camera.zoom.toFixed(3));
        };
        Object.assign(q,{x:p.x+12,y:p.y});
        const close=settle();
        q.x=p.x+445;const apart=settle();
        q.x=p.x+920;const split=settle();
        q.x=p.x+12;const joined=settle();
        if(close!==1||!(apart<1&&apart>.65)||!Array.isArray(split)||split.length!==2||
          split.some(zoom=>Math.abs(zoom-1)>.003)||joined!==1)
          throw Error('Shared/split scale '+JSON.stringify({close,apart,split,joined}));
        Object.assign(samples[name].playZoom,{close,apart,split,joined});
      }
      if(name==='great-hall'){
        switchWildLandsLayer(g,'diagon');p.wildLandsRoom='diagon';
        const pitch=await load('quidditch-scene');
        if(!pitch.visitQuidditchPitch(g,p,{x:p.x,y:p.y}))throw Error('Pitch entry failed');
        measure(.78,'pitch');
        pitch.leaveQuidditchPitch(g);
        switchWildLandsLayer(g,null);p.wildLandsRoom=null;
        const [{trainCars,trainWorld},{trainInterior},{trainInteraction}]=await Promise.all(
          ['train-track','train-design','train-test'].map(load));
        const train=g.trainTest,cars=trainCars(train);
        let seated=false;
        for(const car of cars){
          for(const seat of trainInterior(train.design,car).filter(o=>o.kind==='seat')){
            Object.assign(p,trainWorld(car,seat.x,seat.y),{ui:null,consumeInput:false,
              trainRide:{car:car.index,x:seat.x,y:seat.y,service:train.railService}});
            trainInteraction(g,p,cars);
            if(p.trainRide?.seat){seated=true;break;}
          }
          if(seated)break;
        }
        if(!seated)throw Error('Could not sit at a native train seat');
        measure(.85,'trainSeat');
        trainInteraction(g,p,cars);
        if(p.trainRide?.seat)throw Error('Could not stand from the train seat');
        measure(1,'trainAisle');
      }
    }
  }
  return {images,samples};
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({width:960,height:640,useContentSize:true,show:false,
    webPreferences:{backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', e => {if (e.level==='error') errors.push(e.message);});
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  const result = await win.webContents.executeJavaScript('('+capture.toString()+')('+(phase==='after'&&!timingFile)+','+(timingFile?180:45)+').catch(e=>({failure:String(e.stack || e)}))');
  if (result.failure) throw Error(result.failure);
  const {images,samples} = result;
  if (errors.length) throw Error(errors.join('\n'));
  if(timingFile){
    fs.writeFileSync(timingFile,JSON.stringify(samples,null,2)+'\n');
    app.quit();return;
  }
  fs.mkdirSync(output,{recursive:true});
  for (const [name,data] of Object.entries(images))
    fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(samples,null,2)+'\n');
  console.log(samples);
  app.quit();
}).catch(e => {console.error(e); app.exit(1);});
