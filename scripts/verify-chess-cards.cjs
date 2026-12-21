const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','wizard-chess',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'cards.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 w.setContentSize(990,620);
 await run(`(async()=>{
  const {unitCard}=await import('./src/wildbound-chess-card.mjs');
  const host=document.createElement('div');host.className='wildbound-chess wb-endless';
  host.style='display:grid;grid-template-columns:1fr 1fr;gap:18px 0;padding:18px 0;overflow:visible';
  document.body.replaceChildren(host);
  for(const role of 'pnbrqk')for(const undead of [false,true]){
    const card=unitCard(host,true);
    const piece=undead?role:role.toUpperCase(),team={color:undead?'Crimson':'Azure',undead};
    const render=t=>card.show(piece,team,4,undead?3:0,undead?1:0,t);
    const frames=new Set();
    for(let i=0;i<16;i++){
      render(i*145);frames.add(host.lastElementChild.querySelector('canvas').toDataURL());
    }
    if(frames.size<2)throw Error('stationary portrait '+piece);
    render(0);
  }
 })()`);
 await shot('unit-gallery');
 for(const skin of ['monster','court','coven']){
 const court=skin==='court',coven=skin==='coven';
 await run(`(async()=>{
  const {unitCard}=await import('./src/wildbound-chess-card.mjs');
  const {drawSoldier}=await import('./src/wildbound-chess-armies.mjs');
  const host=document.querySelector('.wb-endless');host.replaceChildren();
  for(const [i,role] of [...'pnbrqk'].entries())for(const black of [false,true]){
    const card=unitCard(host,true);
    const piece=black?role:role.toUpperCase(),team={court:${court},coven:${coven},monster:${!court&&!coven},color:black?'Crimson':'Jade',undead:false};
    const frames=new Set();
    for(let f=0;f<=16;f++){
      card.show(piece,team,4,0,0,145*f,false,[8,1,2,0,3,4][i]);
      frames.add(host.lastElementChild.querySelector('canvas').toDataURL());
    }
    if(frames.size<2)throw Error('stationary portrait '+piece);
  }
  if(${court}&&!host.textContent.includes('Panther'))throw Error('panther queen portrait label');
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');
  sheet.width=960;sheet.height=8*100;c.imageSmoothingEnabled=false;
  for(let row=0;row<8;row++)for(let col=0;col<12;col++){
    c.fillStyle=(col+row)%2?'#9785a1':'#e1cd9e';c.fillRect(col*80,row*100,80,100);
    c.save();c.scale(2,2);
    const pose=col<6?{idle:.3}:{clip:row%2?'walk':'attack',phase:.46,strike:.9};
    drawSoldier(c,{piece:'pnbrqk'[col%6],direction:row,x:col*40+20,y:row*50+40,...pose},
      {court:${court},coven:${coven},monster:${!court&&!coven},undead:false,color:col<6?'Jade':'Crimson'});
    c.restore();
  }
  if(${court||coven}){
    const sample=document.createElement('canvas'),ctx=sample.getContext('2d');
    sample.width=160;sample.height=110;
    for(const piece of 'pnbrqk')for(const clip of ['walk','run','attack','block','hurt','death']){
      for(let f=0;f<8;f++){
        ctx.clearRect(0,0,160,110);
        const spell=piece==='b'&&clip==='attack'?{flight:f/8,dx:40,dy:0,charge:1}:null;
        drawSoldier(ctx,{piece,clip,phase:f/8,direction:f,x:52,y:75,spell},{court:${court},coven:${coven},color:'Azure'});
        if(!ctx.getImageData(0,0,160,110).data.some(x=>x))throw Error('blank '+piece+' '+clip);
      }
    }
  }
  window.sheet=sheet;
 })()`);
 fs.writeFileSync(path.join(out,coven?'coven.png':court?'court.png':'monsters.png'),Buffer.from(await run("sheet.toDataURL().split(',')[1]"),'base64'));
 if(court){
   const data=await run(`(async()=>{
     const {drawSoldier}=await import('./src/wildbound-chess-armies.mjs');
     const atlas=document.createElement('canvas'),g=atlas.getContext('2d');
     atlas.width=8*152;atlas.height=7*124;g.imageSmoothingEnabled=false;
     const missing=[];
     for(const [row,clip] of ['idle','walk','run','attack','block','hurt','death'].entries()){
       for(let direction=0;direction<8;direction++){
         const x=direction*152,y=row*124;
         g.fillStyle=(direction+row)%2?'#9785a1':'#e1cd9e';g.fillRect(x,y,152,124);
         g.save();g.translate(x+76,y+99);g.scale(4,4);
         drawSoldier(g,{piece:'Q',x:0,y:0,direction,idle:.2,phase:.46,clip:row?clip:undefined},
           {court:true,color:direction%2?'Crimson':'Jade'});
         g.restore();
         const pixels=g.getImageData(x,y,152,124).data;
         let gold=0;
         for(let i=0;i<pixels.length;i+=4)if(pixels[i]>178&&pixels[i+1]>120&&pixels[i]-pixels[i+2]>80)gold++;
         if(gold<4)missing.push(clip+' facing '+direction);
       }
     }
     return {image:atlas.toDataURL().split(',')[1],missing};
   })()`);
   fs.writeFileSync(path.join(out,'panther-tiara.png'),Buffer.from(data.image,'base64'));
   if(data.missing.length)throw Error('missing tiara in '+data.missing.join(', '));
 }
 await shot(coven?'coven-cards':court?'court-cards':'monster-cards');
 }
 w.setContentSize(390,530);
 await run(`(()=>{
    const host=document.querySelector('.wb-endless');host.style.gridTemplateColumns='1fr';
    for(const item of host.querySelectorAll('.wb-unit-card')){
      const box=item.getBoundingClientRect(), text=item.querySelector('.wb-unit-bio').getBoundingClientRect();
      if(text.top<box.top-1||text.bottom>box.bottom+1||item.scrollWidth>item.clientWidth+5)throw Error('card overflow '+item.textContent);
    }
 })()`);
 await shot('unit-small');
 const emotes=await run(`(async()=>{
   const {drawReaction}=await import('./src/wildbound-chess-armies.mjs');
   const {cheerBubble}=await import('./src/wildbound-chess-crowd.mjs');
   const board=document.createElement('canvas');
   board.width=1008;board.height=216;
   const c=board.getContext('2d');c.scale(3,3);
   c.fillStyle='#38493d';c.fillRect(0,0,336,72);
   for(let i=0;i<9;i++){
     const x=20+i*37;
     drawReaction(c,[x-10,32],410,i*8,0);
     cheerBubble(c,x,36,{icon:i,t:.5});
     if(i<7)cheerBubble(c,x+37,59,{icon:i,boo:true,t:.5});
   }
   return board.toDataURL().split(',')[1];
 })()`);
 fs.writeFileSync(path.join(out,'emotes.png'),Buffer.from(emotes,'base64'));
 console.log('Five armies, animated portraits, Wild Court and Dusk Coven combat');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
