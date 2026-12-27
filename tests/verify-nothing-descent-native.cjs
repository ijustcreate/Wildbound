const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','nothing-descent');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-nothing-descent-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:640,height:400,useContentSize:true,frame:false,transparent:true,webPreferences:{offscreen:true,backgroundThrottling:false,preload:path.join(root,'wildbound-desktop-overlay-preload.cjs')}});
 w.webContents.setAudioMuted(true);const errors=[],checks=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const check=(ok,name,detail)=>{checks.push({ok:!!ok,name,detail});if(!ok)throw Error(name+' '+JSON.stringify(detail))};
 const run=s=>w.webContents.executeJavaScript(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
 try {
 await w.loadFile(path.join(root,'src/wildbound-desktop-overlay.html'));
 await run(`(()=>{window.fakeGeometry={supported:true,content:{x:0,y:0,width:640,height:400},frame:{x:0,y:0,width:640,height:400},displays:[{x:0,y:0,width:640,height:400}],windows:[],icons:[]};
 window.frames=[];window.desktop={nothingDesktop:{onGeometry:f=>f(fakeGeometry),onDrag(){},geometry:async()=>fakeGeometry,overlay:f=>frames.push(f)}};})()`);
 const report=await run(`(async()=>{
      const {Game}=await import('./core.mjs'),{enterWildLands}=await import('./wild-lands.mjs'),
        {Animator}=await import('./animation.mjs'),{syncNothingDesktopFrame,NOTHING_PORTAL,NOTHING_SHORE,nothingHoleAt}=await import('./wildbound-desktop-portal.mjs'),
        {desktopExplorerScale}=await import('./wildbound-desktop-platforms.mjs');
      const g=new Game(()=>.42,{deferWorld:true}),hero=g.addPlayer('keyboard','Nothing QA');
      if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wilds entry failed');g.trainTest.preparing=false;g.trainTest.streamDisabled=true;g.persist=()=>{};
      hero.equipment.hand1='torch';hero.inventory.unshift({type:'torch',qty:1});
      const canvas=document.querySelector('canvas'),animator=new Animator({}),renderer={canvas,animator,viewport:{w:320,h:200},camera:{...NOTHING_PORTAL,zoom:1}};
      const step=input=>g.update(1/60,{keyboard:input});
      syncNothingDesktopFrame(g,renderer,true);
      const x=NOTHING_PORTAL.x-93;let y=NOTHING_SHORE.y;
      while(y>NOTHING_PORTAL.y&&!nothingHoleAt(x,y-1))y--;
      Object.assign(hero,{x,y:y+2});step({});
      const surface={x:hero.x,y:hero.y};
      for(let i=0;i<75&&!hero.nothingDesktop;i++)step({jump:i<20,y:-1});
      if(!hero.nothingDesktop||hero.nothingDesktop.mode==='below')throw Error('Not native descent');
      const state=hero.nothingDesktop,entry={x:state.x,y:state.y,fallTime:state.fallTime??null};
      const samples=[],packetFrames=[];
      for(const n of [0,8,16,24,36]){
        const prev=samples.at(-1)?.tick||0;
        for(let i=prev;i<n;i++)step({});
        await new Promise(r=>setTimeout(r,45));syncNothingDesktopFrame(g,renderer,true);
        const packet=frames.at(-1)?.actors?.[0];
        if(!packet)throw Error('Missing actor packet');
        const image=new Image();image.src=packet.stamp;await image.decode();const raster=document.createElement('canvas');raster.width=image.width;raster.height=image.height;const c=raster.getContext('2d');c.drawImage(image,0,0);
        const d=c.getImageData(0,0,raster.width,raster.height).data;
        let min=999,max=-1,strong=0,edge=0;for(let yy=0;yy<raster.height;yy++)for(let xx=0;xx<raster.width;xx++){const a=d[(yy*raster.width+xx)*4+3];if(a>190){min=Math.min(min,yy);max=Math.max(max,yy);strong++}if(a>10&&(xx===0||yy===0||xx===raster.width-1||yy===raster.height-1))edge++;}
        samples.push({tick:n,scale:packet.sizeFactor,fallTime:state.fallTime??null,y:state.y,size:raster.width,bodyHeight:max-min+1,renderedBodyHeight:(max-min+1)*packet.sizeFactor,strongPixels:strong,stampEdgePixels:edge,lightCount:packet.heldLights?.length||0});packetFrames.push(packet);
      }
      // Verification uses the exact rendered actor packet, not a drawn sprite
      // stand-in. Reposition its anchor on a synthetic desktop with one
      // open aperture and an overlapping ghost in each depth order.
      window.qaPackets=packetFrames;
      step({interact:true});if(!hero.ui)throw Error('Native Interact failed');hero.ui.panel='pack';hero.ui.index=0;g.inventoryAction(hero,'nothing-shore');
      return {surface,entry,samples,returned:!hero.nothingDesktop,returnedDry:!nothingHoleAt(hero.x,hero.y)};
    })()`);
 check(report.returned&&report.returnedDry,'native Game jump and explicit return preserve dry shore',report);
 const samples=report.samples,scales=samples.map(s=>s.scale);
 check(scales[0]===1&&scales.at(-1)===.72&&scales.every((s,i)=>!i||s<scales[i-1]),'entry shrinks progressively',scales);
 check(samples.at(-1).y>samples[0].y+25&&samples.at(-1).renderedBodyHeight<samples[0].renderedBodyHeight*.84,'footpoint descends and actual native body shrinks',samples);
 check(samples.every(s=>s.stampEdgePixels===0&&s.lightCount===1),'held light is not clipped or included in body raster',samples);
 const packets=await run('window.qaPackets');
 const [entry,,mid,,landed]=packets;
 const frame={bounds:{x:0,y:0,width:640,height:400},actors:[],items:[],shots:[],impacts:[],ghosts:[],ghostLoot:[],breaches:[],content:{x:440,y:40,width:180,height:300},frame:{x:432,y:25,width:196,height:330},holes:[[[0,85],[180,85],[180,250],[0,250]]],windows:[],protectedRects:[]};
 async function paint(args,screenshot){w.webContents.send('wildbound-nothing:paint',{...frame,...args});await wait(350);fs.writeFileSync(path.join(out,screenshot+'.png'),(await w.webContents.capturePage()).toPNG());}
 await paint({actors:[{...entry,x:130,y:260},{...mid,x:310,y:260},{...landed,x:490,y:260}]},'entry-scale');
 await paint({actors:[{...landed,x:250,y:240}]},'torch-glow');
 const edge=await run(`(()=>{const cv=document.querySelector('canvas'),c=cv.getContext('2d'),d=c.getImageData(0,0,cv.width,cv.height).data,s=devicePixelRatio;let beyond=0;for(let y=0;y<165*s;y++)for(let x=170*s;x<320*s;x++)if(d[(Math.floor(y)*cv.width+Math.floor(x))*4+3]>4)beyond++;return beyond;})()`);
 check(edge>30,'full light extends beyond its previous body stamp',edge);
 await paint({actors:[{...landed,x:430,y:220}]},'torch-aperture');
 await paint({actors:[{...landed,x:220,y:170},{...landed,x:410,y:240}],ghosts:[{x:220,y:182,seed:2,age:8,faceX:1,hp:23},{x:410,y:195,seed:2,age:8,faceX:-1,hp:23}]},'ghost-depth');
 const depth=await run(`(async()=>{const {desktopBodyDepthOrder}=await import('./wildbound-desktop-body-visibility.mjs');return desktopBodyDepthOrder([{depth:70,id:'hero-front'},{depth:20,id:'ghost'},{depth:12,id:'hero-back'}]).map(o=>o.id)})()`);
 check(depth.join(',')==='hero-back,ghost,hero-front','native footer depth order independent of insertion',depth);
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({report,checks,errors,muted:w.webContents.isAudioMuted()},null,2));
 app.exit(errors.length?1:0);
 }catch(e){console.error(e);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,error:String(e)},null,2));app.exit(1);}
});
