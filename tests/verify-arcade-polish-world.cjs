// Full game entry through the actual native lobby, Floo and interaction routes.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const dir=process.env.WILDBOUND_QA_DIR||'/tmp/wb-arcade-world-qa',base=process.env.WILDBOUND_QA_URL||'http://127.0.0.1:8865';fs.mkdirSync(dir,{recursive:true});
const cases=[];function check(name,ok,detail){cases.push({name,ok:!!ok,detail});assert.ok(ok,name+' '+JSON.stringify(detail??''))}
async function held(p,loc,ms=450){const r=await loc.boundingBox();assert.ok(r);await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up()}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.WILDBOUND_CHROMIUM?{executablePath:process.env.WILDBOUND_CHROMIUM}:{}),args:['--no-sandbox','--mute-audio','--disable-dev-shm-usage']});try{
 for(const viewport of [{width:390,height:844},{width:1280,height:720}]){
 const context=await browser.newContext({viewport,hasTouch:true,isMobile:viewport.width===390,deviceScaleFactor:1});
 await context.route('**/*',r=>/\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)/i.test(r.request().url())?r.abort():r.continue());
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{for(const prefix of ['','wildbound-current:']){localStorage.setItem(prefix+'wildbound-sound','off');localStorage.setItem(prefix+'wildbound-music-volume','0');localStorage.setItem(prefix+'wildbound-touch-controls','on');}});
 await p.goto(base+'/index.html?tools=1',{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForFunction(()=>window.wildboundPolishTest?.playableLobby,null,{timeout:90000});await p.locator('[data-start-touch]').click({timeout:15000});await p.waitForTimeout(400);
 await p.evaluate(()=>{const api=wildboundPolishTest,g=api.game,player=g.players[0]||g.addPlayer('keyboard','Arcade QA');api.profiles.assign(player,api.profiles.create('Arcade Polish QA'));player.field??={};player.field.wildboundPorted=true;player.inventory[0]={type:'floo_powder',qty:2};const lobby=api.playableLobby;lobby.sync();const m=lobby.state.members.get(player.id);m.spawned=true;lobby.close(player);m.x=262;m.y=140;m.held={};lobby.state.fireplaceBall.lit=true;lobby.draw();api.updateHud();});
 await p.waitForTimeout(800);
 const interact=p.locator('[data-touch-action="interact"]').filter({visible:true}).first(),destination=p.getByText(/Felix.s Arcade/).first();
 for(let i=0;i<4&&!(await destination.isVisible());i++){await held(p,interact,700);await p.waitForTimeout(500)}
 await destination.click({timeout:15000});
 await p.waitForFunction(()=>wildboundPolishTest.game.trainTest?.design?.activeRoom==='felix-arcade',null,{timeout:25000});await p.waitForFunction(()=>document.querySelector('#loading')?.classList.contains('done'),null,{timeout:45000});
 check(viewport.width+' enters real room via Floo',true);
 await p.waitForTimeout(600);await p.screenshot({path:dir+'/'+viewport.width+'-room.png'});
 const place=async(x,y)=>{await p.evaluate(([x,y])=>{const pl=wildboundPolishTest.game.players[0];pl.x=x;pl.y=y;pl.consumeInput=false;pl.interactUsed=false;},[x,y]);await p.waitForTimeout(220);};
 const open=async(id)=>{const d=p.locator('#felix-arcade-cabinet[open]');for(let n=0;n<3&&!(await d.isVisible());n++){await held(p,interact);await p.waitForTimeout(300)}await d.waitFor({timeout:10000});check(viewport.width+' opens '+id,(await d.getAttribute('data-game'))===id,await d.getAttribute('data-game'));return d};
 const items=await p.evaluate(async()=>{const {FELIX_ARCADE_CABINETS,FELIX_ARCADE_GHOST_MAZE,arcadeCabinetAccess}=await import('/src/felix-arcade-layout.mjs');return [...FELIX_ARCADE_CABINETS,FELIX_ARCADE_GHOST_MAZE].map(c=>({id:c.id,...arcadeCabinetAccess(c)}))});
 for(const {id,x,y} of items){await place(x,y);const d=await open(id);await d.locator('.cab-start').click();await p.waitForTimeout(130);await d.locator('.cab-exit').click();await d.waitFor({state:'detached'});check(id+' exit restores room',await p.evaluate(()=>wildboundPolishTest.game.trainTest.design.activeRoom)==='felix-arcade')}
 await place(140,206);const hockey=await open('air-hockey');await hockey.getByText('1 PLAYER',{exact:true}).click();await p.waitForTimeout(200);await hockey.locator('.ah-exit').click();await hockey.waitFor({state:'detached'});check('hockey exit',true);
 // Named real local scores from the existing profile, not a production save.
 await p.evaluate(async()=>{const {recordArcadeScore}=await import('/src/felix-arcade-persistence.mjs');recordArcadeScore('star-runner',wildboundPolishTest.game.players[0],1290)});
 const boardPlace=await p.evaluate(async()=>{const {FELIX_ARCADE_LEADERBOARD:b}=await import('/src/felix-arcade-layout.mjs');return [b.x,b.y+19]});await place(...boardPlace);const board=await open('leaderboard');
 check('all 13 score cards',await board.locator('.slate-game').count()===13);
 const star=board.locator('[data-game-id="star-runner"]');check('record visible on real chalkboard',(await star.textContent()).includes('1,290'));
 await p.screenshot({path:dir+'/'+viewport.width+'-chalkboard.png'});await star.click();check('rank detail shows same hero',(await board.textContent()).includes('Arcade Polish QA'));await board.locator('.slate-close').click();await board.waitFor({state:'detached'});
 await place(260,150);const before=await p.evaluate(()=>wildboundPolishTest.game.players[0].y);await p.keyboard.down('ArrowDown');await p.waitForTimeout(300);await p.keyboard.up('ArrowDown');const after=await p.evaluate(()=>wildboundPolishTest.game.players[0].y);
 check('movement after cabinet and board restored',after>before+1,{before,after});check('no renderer exceptions',!errors.length,errors);await context.close();
 }
 }finally{await browser.close();fs.writeFileSync(dir+'/receipt.json',JSON.stringify(cases,null,2));console.log(JSON.stringify({passed:cases.filter(c=>c.ok).length,total:cases.length,failed:cases.filter(c=>!c.ok)},null,2));}})().catch(e=>{console.error(e);process.exitCode=1});
