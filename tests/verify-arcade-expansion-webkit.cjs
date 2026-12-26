// Manual-run integration smoke on the native, muted Wildbound bundle.
// Override WILDBOUND_QA_URL and WILDBOUND_QA_DIR for the local test server.
// Run with Playwright WebKit installed, in a fresh disposable browser context.
const {webkit,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const URL=process.env.WILDBOUND_QA_URL||'http://127.0.0.1:8865/index.html?tools=1';
const dir=process.env.WILDBOUND_QA_DIR||path.resolve('qa-arcade-expansion');fs.mkdirSync(dir,{recursive:true});
const cases=[];
function check(name,condition,detail){cases.push({name,ok:!!condition,detail});assert.ok(condition,name+' '+JSON.stringify(detail||''))}
const allSpecs=[
 ['midnight-hunt',260,120,'MIDNIGHT HUNT',false],
 ['star-runner',157,101,'STAR RUNNER',false],
 ['crystal-stack',360,101,'CRYSTAL STACK',true],
 ['ironwood-siege',432,101,'IRONWOOD SIEGE',true],
 ['underhold',461,166,'UNDERHOLD',true],
 ['burrow-blitz',57,170,'BURROW BLITZ',true],
 ['bubble-burrow',57,212,'BUBBLE BURROW',true],
 ['frog-crossing',463,213,'FROG CROSSING',false],
 ['wilds-duel',156,254,'WILDS DUEL',true],
 ['wildbound-rally',208,252,'WILDBOUND RALLY',true],
 ['prize-claw',359,254,'PRIZE CLAW',true],
];
const specs=allSpecs.filter(([id])=>!process.env.WILDBOUND_QA_GAMES||process.env.WILDBOUND_QA_GAMES.split(',').includes(id));
async function held(p,locator,ms=500){
 const r=await locator.boundingBox();assert.ok(r);
 await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();
}
async function suite(browser,viewport,portrait){
 const context=await browser.newContext(portrait?{...devices['iPhone 13'],viewport,hasTouch:true}:{viewport,hasTouch:true});
 await context.route('**/*',r=>/\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)/i.test(r.request().url())||/assets\/(music|sfx|audio)\//i.test(r.request().url())?r.abort():r.continue());
 const p=await context.newPage(),prefix=portrait?viewport.width+'x'+viewport.height:'desktop',errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('Renderer exception:',e.message)});
 await p.addInitScript(()=>{localStorage.setItem('wildbound-current:wildbound-sound','off');localStorage.setItem('wildbound-current:wildbound-music-volume','0');localStorage.setItem('wildbound-current:wildbound-touch-controls','on');for(const [id,n] of [['midnight-hunt',111],['star-runner',222],['crystal-stack',333],['ironwood-siege',444],['underhold',555],['burrow-blitz',666],['bubble-burrow',777],['frog-crossing',888],['wilds-duel',999],['wildbound-rally',1110],['prize-claw',1221]])localStorage.setItem('wildbound-current:wildbound-felix-arcade-'+id+'-high-score-v1',String(n));});
 await p.goto(URL,{timeout:90000,waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.wildboundPolishTest?.playableLobby,null,{timeout:120000});
 await (portrait?p.locator('[data-start-touch]').tap({timeout:15000}):p.locator('[data-start-touch]').click({timeout:15000}));
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const api=wildboundPolishTest,g=api.game,player=g.players[0]||g.addPlayer('keyboard','Arcade QA');api.profiles.assign(player,api.profiles.create('Arcade Expansion QA'));player.field??={};player.field.wildboundPorted=true;player.inventory[0]={type:'floo_powder',qty:2};const lobby=api.playableLobby;lobby.sync();const m=lobby.state.members.get(player.id);m.spawned=true;lobby.close(player);m.x=262;m.y=140;m.held={};lobby.state.fireplaceBall.lit=true;lobby.draw();api.updateHud();});
 await p.waitForTimeout(1400);
 const interact=p.locator('[data-touch-action="interact"]').filter({visible:true}).first();
 const destination=p.getByText(/Felix.s Arcade/).first();
 for(let tries=0;tries<3&&!(await destination.isVisible());tries++){await held(p,interact,800);await p.waitForTimeout(1000);}
 await (portrait?destination.tap():destination.click());
 await p.waitForFunction(()=>wildboundPolishTest.game.trainTest?.design?.activeRoom==='felix-arcade',null,{timeout:20000});
 await p.waitForFunction(()=>document.querySelector('#loading')?.classList.contains('done'),null,{timeout:45000});
 check(prefix+' enters actual arcade via Floo',true);
 await p.waitForTimeout(900);
 await p.screenshot({path:path.join(dir,prefix+'-room.png')});
 for(const [id,x,y,title,secondary] of specs){const i=allSpecs.findIndex(s=>s[0]===id);
   await p.evaluate(([x,y])=>{const player=wildboundPolishTest.game.players[0];player.x=x;player.y=y;player.consumeInput=false;player.interactUsed=false;},[x,y]);
   await p.waitForTimeout(600);const modal=p.locator('#felix-arcade-cabinet[open]');for(let tries=0;tries<3&&!(await modal.isVisible());tries++){await held(p,interact,500);await p.waitForTimeout(600);}await modal.waitFor({timeout:10000});
   check(prefix+' '+id+' native cabinet identity',await modal.getAttribute('data-game')===id&&await modal.locator('.cab-marquee-name').textContent()===title);
   check(prefix+' '+id+' separate stored best', (await modal.locator('.cab-high').textContent()).includes(String((i+1)*111).padStart(6,'0')));
   const geometry=await modal.evaluate(d=>{
     const shell=d.querySelector('.cab-shell').getBoundingClientRect(),screen=d.querySelector('canvas').getBoundingClientRect();
     const buttons=[...d.querySelectorAll('.cab-face,.cab-coin,.cab-joystick')].map(e=>e.getBoundingClientRect().toJSON());
     const footer=d.querySelector('.cab-footer').getBoundingClientRect();
     return {width:screen.width,height:screen.height,ok:buttons.every(b=>b.x>=shell.x-1&&b.right<=shell.right+1&&b.bottom<=shell.bottom+1&&b.width>=30&&b.height>=26)&&footer.bottom<=shell.bottom+1};
   });
   check(prefix+' '+id+' real 16:9 screen and every control in cabinet',Math.abs(geometry.width/geometry.height-16/9)<.03&&geometry.ok,geometry);
   const start=modal.locator('.cab-start');
   await (portrait?start.tap():start.click());await p.waitForFunction(()=>document.querySelector('#felix-arcade-cabinet .cab-screen-menu')?.hidden);
   check(prefix+' '+id+' A starts',true);
   const canvas=modal.locator('.cab-game-screen');
   if(id==='wildbound-rally')await p.waitForFunction(()=>Number(document.querySelector('#felix-arcade-cabinet')?.dataset.countdown)===0,null,{timeout:45000});
   let before=await canvas.evaluate(c=>c.toDataURL());
   const j=modal.locator('.cab-joystick');const b=await j.boundingBox();
   await p.mouse.move(b.x+b.width*.84,b.y+b.height*.5);await p.mouse.down();await p.waitForTimeout(400);
   check(prefix+' '+id+' physical pointer joystick moves',await j.evaluate(e=>Number(e.style.getPropertyValue('--stick-x'))>.6));
   await p.mouse.up();await p.waitForTimeout(100);
   check(prefix+' '+id+' pointer release neutral',await j.evaluate(e=>Number(e.style.getPropertyValue('--stick-x'))===0));
   if(id!=='midnight-hunt'){
     await held(p,start,id==='wildbound-rally'?2000:450);
     check(prefix+' '+id+' A held releases',!(await start.evaluate(e=>e.classList.contains('cab-held'))));
     if(id==='wildbound-rally')check(prefix+' Rally held A accelerated actual car',Number(await modal.getAttribute('data-speed'))>0,await modal.getAttribute('data-speed'));
     if(secondary){const xBtn=modal.locator('.cab-secondary');check(prefix+' '+id+' X enabled',await xBtn.isEnabled());await (portrait?xBtn.tap():xBtn.click());}
     if(id==='underhold'){const box=await canvas.boundingBox();await p.mouse.click(box.x+box.width*.52,box.y+box.height*.51);}
   }
   await p.waitForTimeout(250);
   await p.screenshot({path:path.join(dir,prefix+'-'+id+'.png')});
   check(prefix+' '+id+' game draws live',before!==await canvas.evaluate(c=>c.toDataURL()));
   await (portrait?modal.locator('.cab-coin').tap():modal.locator('.cab-coin').click());
   await p.waitForFunction(()=>document.querySelector('#felix-arcade-cabinet .cab-mode-paused'));
   check(prefix+' '+id+' coin pauses native engine',true);
   await (portrait?start.tap():start.click());await p.waitForFunction(()=>document.querySelector('#felix-arcade-cabinet .cab-screen-menu')?.hidden);
   await (portrait?modal.locator('.cab-exit').tap():modal.locator('.cab-exit').click());await modal.waitFor({state:'detached'});
   check(prefix+' '+id+' B exits to arcade',await p.evaluate(()=>wildboundPolishTest.game.trainTest.design.activeRoom)==='felix-arcade');
 }
 // A separate native, physical air hockey table (not an upright cabinet).
 if(!process.env.WILDBOUND_QA_SKIP_HOCKEY){
   await p.evaluate(()=>{const hero=wildboundPolishTest.game.players[0];hero.x=140;hero.y=206;hero.consumeInput=false;hero.interactUsed=false;});
   await p.waitForTimeout(600);await held(p,interact,500);
   const hockey=p.locator('#felix-arcade-cabinet[data-game="air-hockey"][open]');
   await hockey.waitFor({timeout:10000});check(prefix+' air hockey native table interaction',true);
   await hockey.getByText('1 PLAYER',{exact:true}).click();
   const rink=hockey.locator('canvas');await rink.waitFor();
   const g=await rink.boundingBox();
   check(prefix+' air hockey correct physical table orientation',portrait?g.height>g.width:g.width>g.height,g);
   let before=await rink.evaluate(c=>c.toDataURL());
   await p.mouse.move(g.x+g.width*.5,g.y+g.height*.77);await p.mouse.down();
   await p.mouse.move(g.x+g.width*.45,g.y+g.height*.6,{steps:6});await p.waitForTimeout(500);await p.mouse.up();
   check(prefix+' air hockey rink advances',before!==await rink.evaluate(c=>c.toDataURL()));
   await p.screenshot({path:path.join(dir,prefix+'-air-hockey.png')});
   await hockey.getByText('MODE',{exact:true}).click();
   await hockey.getByText('2 PLAYERS',{exact:true}).click();
   check(prefix+' air hockey two player mode',await hockey.getByText('PLAYER 2',{exact:true}).count()>0);
   await hockey.locator('.ah-exit').click();await hockey.waitFor({state:'detached'});
   check(prefix+' air hockey exit restores arcade',await p.evaluate(()=>wildboundPolishTest.game.trainTest.design.activeRoom)==='felix-arcade');
 }
 // Verify actual game character can move after all cabinet ownership transitions.
 await p.evaluate(()=>{const hero=wildboundPolishTest.game.players[0];hero.x=260;hero.y=152;hero.consumeInput=false;hero.interactUsed=false;});
 const pos=await p.evaluate(()=>[wildboundPolishTest.game.players[0].x,wildboundPolishTest.game.players[0].y]);
 await p.keyboard.down('ArrowDown');await p.waitForTimeout(450);await p.keyboard.up('ArrowDown');
 const end=await p.evaluate(()=>[wildboundPolishTest.game.players[0].x,wildboundPolishTest.game.players[0].y]);
 check(prefix+' owner movement restored',Math.hypot(end[0]-pos[0],end[1]-pos[1])>2,{pos,end});
 check(prefix+' no renderer errors',!errors.length,errors);
 await context.close();
}
(async()=>{let browser;try{browser=await webkit.launch({headless:true,timeout:30000});await suite(browser,{width:390,height:844},true);await suite(browser,{width:1280,height:720},false);}catch(e){console.error(e);process.exitCode=1;cases.push({ok:false,error:e.stack});}finally{await browser?.close();const result={passed:cases.filter(x=>x.ok).length,total:cases.length,cases};fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}})();
