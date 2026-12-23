const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(run.stdout||'');console.error(run.stderr||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-swim-equipped-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;window.Worker=undefined;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {drawSwimmer}=await import('./src/swim-render.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const {hasHeldTorch}=await import('./src/torch-flame.mjs');
   const {carriedLight}=await import('./src/night-cycle.mjs');
   const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Swim pose test');
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
   const facings=new Set(),checks=[],ok=(name,value)=>{if(!value)throw Error(name);checks.push(name)};
   ok('live Wild Lands entry',enterWildLands(g,{persistent:true}).ok);
   g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
   Object.assign(p,{x:7690,y:7900,faceX:0,faceY:1,equipment:{hand1:'sword',hand2:'torch'}});
   for(let i=0;i<100&&p.y<8100;i++)g.update(.05,{keyboard:{y:1}});
   ok('normal actual surface swim',p.swimming&&p.diveDepth<.12&&p.y>=8100);
   const world=document.createElement('canvas');world.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(world);
   const renderer=new Renderer(world,assets);renderer.dynamicShadows=false;renderer.cameraOverride={x:p.x,y:p.y,zoom:1};renderer.trainScene=null;
   drawTrainTest(renderer,g,.016);
   const sample=document.createElement('canvas');sample.width=sample.height=100;
   const c=sample.getContext('2d'),sheet=document.createElement('canvas');sheet.width=800;sheet.height=400;const out=sheet.getContext('2d');
   out.fillStyle='#2f6470';out.fillRect(0,0,800,400);
   const actor={...p,x:50,y:65,hp:100,swimming:true,diveDepth:0,underWildIce:false,attack:0,hit:0,charge:0,animationAction:null,moving:true};
   for(let d=0;d<8;d++){
    const pose={...actor,id:10000+d,faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),locomotionVisualDirection:d,locomotionHeadDirection:d};
    const render=(row,who,surface=true)=>{
     c.clearRect(0,0,100,100);
     if(surface)drawSwimmer(c,who,1.25,a=>renderer.animator.draw(c,a,1.25,43));else renderer.animator.draw(c,who,1.25,43);
     const data=c.getImageData(0,0,100,100).data;
     out.drawImage(sample,d*100,row*100);out.fillStyle='#518895';out.fillRect(d*100,row*100+65,100,1);
     return data;
    };
    const bare=render(0,{...pose,equipment:{}});
    const held=render(1,pose);
    facings.add(Array.from(held).join(',')); const idle=render(2,{...pose,moving:false});
    let differences=0,high=0;for(let y=0;y<65;y++)for(let x=0;x<100;x++){
     const i=(y*100+x)*4;if(held[i+3]>10&&[0,1,2,3].some(j=>held[i+j]!==bare[i+j])){differences++;if(y<36)high++;}
    }
    ok('raised gear native facing '+d,differences>20&&high>3);
    ok('idle/tread pose visible '+d,idle.some((v,i)=>i%4===3&&v>30));
    const cold={...pose,underWildIce:true,diveDepth:.7};
    render(3,cold,false);ok('no lit torch/light under ice '+d,!hasHeldTorch(cold)&&carriedLight(cold)===null);
    const points=[];c.clearRect(0,0,100,100);
    renderer.animator.drawActor(c,{...pose,y:pose.y+20},1.25,43,null,point=>points.push(point));
    ok('actual held flame anchor above surface '+d,points.length===1&&points[0].y<pose.y-7);
    points.length=0;renderer.animator.drawActor(c,cold,1.25,43,null,point=>points.push(point));
    ok('no underwater flame draw '+d,points.length===0);
   }
   ok('eight unique actual facing renders: '+facings.size,facings.size===8); return {checks,sheet:sheet.toDataURL('image/png'),world:world.toDataURL('image/png')};
  })()`);
  const out=path.join(root,'test-output','swim-equipped');fs.mkdirSync(out,{recursive:true});
  for(const key of ['sheet','world'])fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result[key].split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
