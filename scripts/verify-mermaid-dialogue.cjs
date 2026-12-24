const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
const out=path.join(root,'test-output','mermaid-dialogue-'+Date.now());fs.mkdirSync(out,{recursive:true});
app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s),wait=ms=>new Promise(r=>setTimeout(r,ms)),report=[];
 try{
 await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
 const setup=await run(`(async()=>{
  await wildboundBoot.ready;window.requestAnimationFrame=()=>0;
  const {Game}=await import('./src/core.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{Animator}=await import('./src/animation.mjs'),{HeroUI}=await import('./src/hero-ui.mjs'),{LAGOON_MERMAID_PROFILES,interactLagoonMermaid}=await import('./src/lagoon-mermaids.mjs'),{drawLagoonMermaidPortrait}=await import('./src/lagoon-mermaid-art.mjs'),{npcDialogueView,npcDialogueAction}=await import('./src/npc-quests.mjs'),{npcDialoguePanel,drawNpcDialoguePortraits}=await import('./src/npc-dialogue-ui.mjs');
  const assert=(ok,label)=>{if(!ok)throw Error(label)};
  const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.persist=()=>{};
  assert(enterWildLands(g).ok,'Wild Lands entry failed');g.trainTest.preparing=false;g.openingBoard=false;
  const host=document.createElement('div');host.id='hero-overlays';host.style.cssText='position:fixed;inset:0;background:radial-gradient(ellipse at 50% 30%,#416a6c,#102e3a);';
  document.body.replaceChildren(host);
  const hero=new HeroUI(host),animator=new Animator(),tailColors=['439a78','65afa0','5386a4','7778a7'];
  const scan=(canvas,style)=>{const c=canvas.getContext('2d'),{width:W,height:H}=canvas,a=c.getImageData(0,0,W,H).data;let l=W,t=H,r=-1,b=-1,tail=0;const rgb=parseInt(tailColors[style],16);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){if(a[i+3]>150){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);if((a[i]*65536+a[i+1]*256+a[i+2])===rgb)tail++}}return {l,t,r,b,tail,W,H}};
  const pixels=[];
  // Sample the entire motion cycle, both display scales, and verify opaque
  // tail pigment as well as a full silhouette with margins on every edge.
  for(const actor of LAGOON_MERMAID_PROFILES)for(const W of [200,120])for(let frame=0;frame<24;frame++){
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=Math.round(W*1.1);
   drawLagoonMermaidPortrait(canvas.getContext('2d'),actor,frame/8,W,canvas.height);
   const b=scan(canvas,actor.mermaidStyle);assert(b.l>1&&b.t>1&&b.r<W-2&&b.b<canvas.height-2,'portrait boundary '+actor.name+' '+JSON.stringify(b));
   assert(b.tail>12&&(b.r-b.l)>W*.54&&(b.b-b.t)>canvas.height*.48,'full-body tail missing '+actor.name+' '+JSON.stringify(b));pixels.push({actor:actor.name,frame,...b});
  }
  const button=(_,id,fn)=>{const e=document.createElement('button');e.dataset.action=id;e.onclick=fn;return e};
  const locations=[[17345,5424],[17410,5424],[17546,5454],[17473,5460]];
  function open(i){p.ui=null;Object.assign(p,{x:locations[i][0],y:locations[i][1],room:null,swimming:false});assert(interactLagoonMermaid(g,p),'interaction failed '+i);return render(i)}
  function render(i){const view=npcDialogueView(g,p);assert(view.npc?.name===LAGOON_MERMAID_PROFILES[i].name,'wrong speaker');
   const panel=document.createElement('section');panel.className='hero-panel npc-dialogue-session npc-dialogue-compact';const header=document.createElement('header'),close=button('','close',()=>{});panel.append(header,close);host.replaceChildren(panel);
   npcDialoguePanel(panel,g,p,button);drawNpcDialoguePortraits(panel,g,p,animator);
   const bounds={width:innerWidth,height:innerHeight},layout=new Map([[p.id,{x:8,y:8,width:Math.min(520,innerWidth-16),height:innerHeight-16,side:'left'}]]);
   const box=hero.panelBox(panel,p,g,bounds,layout);hero.applyPanelBox(panel,p,g,box,false,false);
   const actual=[...panel.querySelectorAll('.npc-dialogue-choice')];assert(actual.length===view.choices.length,'wrong choices');
   const r=panel.getBoundingClientRect(),body=panel.querySelector('.ud-content'),copy=panel.querySelector('.ud-copy');
   assert(r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,'outside viewport');assert(copy.scrollHeight<=copy.clientHeight+2||view.text.length>220,'clipped text');
   for(const b of actual){b.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});const br=b.getBoundingClientRect(),cr=body.getBoundingClientRect();assert(br.bottom<=cr.bottom+3&&br.top>=cr.top-3,'unreachable choice '+b.textContent)}
   body.scrollTop=0;const canvas=panel.querySelector('.npc-dialogue-portrait'),pixels=scan(canvas,LAGOON_MERMAID_PROFILES[i].mermaidStyle);assert(pixels.tail>12,'tail absent from real dialogue UI');
   if(panel.classList.contains('ud-narrow'))assert(actual.every(b=>b.getBoundingClientRect().height>=44),'tiny touch targets');
   return {name:view.npc.name,text:view.text,choices:view.choices.map(c=>c.label),phone:panel.classList.contains('ud-narrow'),pixels,rect:r.toJSON()};
  }
  window.mermaidAudit={open,render,g,p,npcDialogueAction};return {frames:pixels.length,pixels};
 })()`);
 for(const screen of [{name:'desktop',w:1280,h:850},{name:'phone',w:390,h:700}]){
  w.setContentSize(screen.w,screen.h);await wait(160);
  for(let i=0;i<4;i++){
   const r=await run(`mermaidAudit.open(${i})`);report.push({screen:screen.name,...r});
   await wait(100);fs.writeFileSync(path.join(out,screen.name+'-'+r.name+'.png'),(await w.webContents.capturePage()).toPNG());
  }
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({frames:setup.frames,pixels:setup.pixels,report,errors},null,2));
 console.log(JSON.stringify({out,frames:setup.frames,panels:report.length,errors}));app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'capture-error.txt'),String(e.stack));console.error(e.stack);app.exit(1)}
});
