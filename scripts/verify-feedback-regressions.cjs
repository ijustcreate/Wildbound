const {app,BrowserWindow}=require('electron')
const path=require('node:path'),fs=require('node:fs')
const base=path.resolve(__dirname,'..')
const out=path.join(base,'test-output','feedback-regressions')
fs.mkdirSync(out,{recursive:true})
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')))
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,useContentSize:true,webPreferences:{backgroundThrottling:false}})
 w.webContents.setAudioMuted(true)
 const run=fn=>w.webContents.executeJavaScript('('+fn.toString()+')()')
 await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||base,'index.html'))
 await w.webContents.executeJavaScript('wildboundBoot.ready')
 const sprites=await run(async()=>{
   const {drawWarlock}=await import('./src/warlock-motion.mjs')
   const {drawBanshee}=await import('./src/banshee-motion.mjs')
   const {defaultNightMotion}=await import('./src/night-rigs.mjs')
   const {RIG_SUBJECTS}=await import('./src/rig-subjects.mjs')
   const model=defaultNightMotion('hunter')
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=224
   const c=canvas.getContext('2d',{willReadFrequently:true})
   const checks={}
   for(const [name,draw,actions] of [
     ['necromancer',drawWarlock,['walk','cast','hurt','death']],
     ['banshee_queen',drawBanshee,['idle','walk','draw','ranged','hurt','death']],
     ['hunter',(ctx,actor,t)=>RIG_SUBJECTS.hunter.draw(ctx,actor,t,model),['idle','walk','hurt','death']]
   ]){
     checks[name]=0
     for(let d=0;d<8;d++)for(const animationAction of actions){
       c.clearRect(0,0,224,224)
       c.save();c.translate(112,140)
       draw(c,{kind:name,hp:80,faceX:Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),animationAction,playerFrame:3},.6)
       c.restore()
       const pixels=c.getImageData(0,0,224,224).data
       let opaque=0
       for(let j=3;j<pixels.length;j+=4)if(pixels[j])opaque++
       if(opaque<80)throw Error(name+' '+animationAction+' facing '+d+' only '+opaque+' pixels')
       checks[name]++
     }
   }
   return checks
 })
 console.log(JSON.stringify(sprites))
 for(const [width,height] of [[1280,800],[900,640],[390,844]]){
   w.setContentSize(width,height)
   await new Promise(resolve=>setTimeout(resolve,180))
   const grid=await run(async()=>{
     const {Game}=await import('./src/core.mjs'),{HeroUI}=await import('./src/hero-ui.mjs')
     const g=new Game(()=>.5),p=g.addPlayer('keyboard','Tester')
     document.body.classList.toggle('touch-input-enabled',innerWidth<600)
     document.querySelectorAll('dialog[open]').forEach(d=>d.close())
     document.querySelector('.lobby-landing')?.remove()
     document.querySelector('#hero-overlays')?.remove()
     const root=document.createElement('div')
     root.id='hero-overlays'
     root.style.cssText='position:fixed;inset:0;z-index:99000;background:#13251f'
     document.body.append(root)
     const ui=new HeroUI(root)
     g.phase='lobby'
     g.victoryRewards=['potion','broom_speed_potion','lantern','reedwatch_ward_lantern','nightcourt_cloak','dracula_waistcoat','hat','hat','potion'].map(type=>({type,qty:1}))
     g.openInventory(p,'victory');p.ui.loot=true;p.ui.panel='chest';p.ui.index=0
     ui.draw(g,null)
     const slots=()=>[...root.querySelectorAll('button[data-mode="chest"]')]
     const first=slots()[0].getBoundingClientRect()
     const columns=slots().filter(el=>Math.abs(el.getBoundingClientRect().top-first.top)<1).length
     if(columns!==8||!first.width)throw Error('Measured '+columns+' columns at '+innerWidth)
     g.inventoryAction(p,'down');ui.draw(g,null)
     if(p.ui.index!==columns||!slots()[columns].classList.contains('selected'))throw Error('Down missed second row')
     g.inventoryAction(p,'up');ui.draw(g,null)
     if(p.ui.index!==0||!slots()[0].classList.contains('selected'))throw Error('Up missed first row')
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     const bounds=root.querySelector('.hero-panel').getBoundingClientRect()
     if(bounds.left<0||bounds.top<0||bounds.right>innerWidth+1||bounds.bottom>innerHeight+1)throw Error('Panel outside window '+innerWidth+' '+JSON.stringify(bounds))
     return {width:innerWidth,height:innerHeight,columns}
   })
   console.log(JSON.stringify(grid))
   fs.writeFileSync(path.join(out,width+'.png'),(await w.webContents.capturePage()).toPNG())
 }
 app.exit(0)
}).catch(e=>{console.error(e);app.exit(1)})
