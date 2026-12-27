// Run against a local source server. This intentionally uses a disposable
// browser context, never a real user's profile or saved world.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir=process.env.WILDBOUND_QA_DIR||'/tmp/wb-arcade-checkpoints';
const base=process.env.WILDBOUND_QA_URL||'http://127.0.0.1:8865';
const cases=[];
function check(label,condition,detail){cases.push({label,ok:!!condition,detail});assert.ok(condition,label+' '+JSON.stringify(detail??''));}
const games=['midnight-hunt','star-runner','crystal-stack','ironwood-siege','underhold','burrow-blitz','bubble-burrow','frog-crossing','wilds-duel','wildbound-rally','prize-claw','ghost-maze'];
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.env.WILDBOUND_CHROMIUM?{executablePath:process.env.WILDBOUND_CHROMIUM}:{}),args:['--no-sandbox','--mute-audio','--disable-dev-shm-usage']});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:720}]){
   const context=await browser.newContext({viewport,hasTouch:true});const errors=[];
   await context.route('**/*',r=>/\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)/i.test(r.request().url())?r.abort():r.continue());
   let p=await context.newPage();p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(base+'/tests/felix-arcade-checkpoints.browser.html');await p.waitForFunction(()=>window.qa);
   for(const id of games){
    const start=await p.evaluate(id=>{const q=window.qa;return q.open(id)},id);check(viewport.width+' '+id+' opens',start);
    const before=await p.evaluate(()=>qa.mode());check(id+' initial mode',before===(id==='prize-claw'?'playing':'title'),before);
    const d=p.locator('#felix-arcade-cabinet');
    const r=await d.evaluate(el=>{const c=el.querySelector('canvas').getBoundingClientRect(),shell=el.querySelector('.cab-shell').getBoundingClientRect(),footer=el.querySelector('.cab-footer').getBoundingClientRect(),deck=el.querySelector('.cab-control-deck').getBoundingClientRect();return {aspect:c.width/c.height,footer:footer.bottom<=shell.bottom+1,deck:deck.bottom<=shell.bottom+1,w:shell.width,h:shell.height}});
    check(id+' fits physical cabinet',Math.abs(r.aspect-16/9)<.04&&r.footer&&r.deck&&r.w<=viewport.width&&r.h<=viewport.height,r);
    if(id==='prize-claw'){
     check(id+' no splash',await p.evaluate(()=>qa.dialog().querySelector('.cab-screen-menu').hidden&&!qa.dialog().querySelector('.cab-front-choice')));
     await p.screenshot({path:dir+'/'+viewport.width+'-'+id+'.png'});
     await p.evaluate(()=>{qa.click('.cab-coin');qa.advance(2)});check(id+' pauses',await p.evaluate(()=>qa.mode())==='paused');
     check(id+' direct reopen free',await p.evaluate(()=>{const gold=qa.hero.coins;qa.close();return qa.open('prize-claw')&&qa.mode()==='playing'&&qa.hero.coins===gold&&qa.save('prize-claw')?.kind==='prize-claw'}));await p.evaluate(()=>qa.close());continue;
    }
    await p.evaluate(()=>{if(qa.dialog().querySelector('.cab-profile-use'))qa.click('.cab-profile-use');qa.click('.cab-start');if(qa.mode()==='title'&&qa.dialog().dataset.heroChoosing==='true')qa.click('.cab-start');qa.advance(160);if(qa.mode()==='upgrade'){qa.click('.cab-choice');qa.advance(4)}});
    check(id+' plays',await p.evaluate(()=>qa.mode())==='playing',await p.evaluate(()=>qa.mode()));
    await p.evaluate(()=>{qa.click('.cab-coin');qa.advance(2)});
    check(id+' pauses',await p.evaluate(()=>qa.mode())==='paused');
    await p.screenshot({path:dir+'/'+viewport.width+'-'+id+'.png'});
    await p.evaluate(()=>qa.close());
    const saved=await p.evaluate(id=>qa.save(id,qa.hero,['ironwood-siege','midnight-hunt','underhold'].includes(id)?'AAA':undefined),id);
    check(id+' saves to owner',!!saved);
    check(id+' other account is isolated',await p.evaluate(id=>qa.save(id,qa.guest,['ironwood-siege','midnight-hunt','underhold'].includes(id)?'AAA':undefined),id)===null);
    await p.reload();await p.waitForFunction(()=>window.qa);
    check(id+' reload preserved snapshot',!!await p.evaluate(id=>qa.save(id,qa.hero,['ironwood-siege','midnight-hunt','underhold'].includes(id)?'AAA':undefined),id));
    await p.evaluate(id=>qa.open(id),id);
    if(id==='wilds-duel')await p.evaluate(()=>qa.click('.cab-start'));
    if(['midnight-hunt','underhold','crystal-stack','ironwood-siege','frog-crossing','bubble-burrow'].includes(id)){check(id+' opens title offering Continue and New Game',await p.evaluate(id=>qa.mode()==='title'&&[...qa.dialog().querySelectorAll('.cab-start-choice')].map(b=>b.textContent).join(',')===(['ironwood-siege','bubble-burrow','midnight-hunt'].includes(id)?'New Game,Continue':'Continue,New Game'),id));await p.evaluate(id=>{const choices=qa.dialog().querySelectorAll('.cab-start-choice');choices[['ironwood-siege','bubble-burrow','midnight-hunt'].includes(id)?1:0].click();qa.advance()},id);}
    check(id+' restored run',await p.evaluate(()=>qa.mode())===(['midnight-hunt','underhold','crystal-stack','ironwood-siege','frog-crossing','bubble-burrow'].includes(id)?'playing':'paused'),await p.evaluate(()=>qa.mode()));
    await p.evaluate(id=>{if(!['midnight-hunt','underhold','crystal-stack','ironwood-siege','frog-crossing','bubble-burrow'].includes(id))qa.click('.cab-start');if(qa.mode()==='upgrade')qa.click('.cab-choice');qa.advance(5);qa.close()},id);
    check(id+' restored and exited',await p.evaluate(()=>!qa.isOpen()));
   }
   // A real second local player accepts the cabinet invitation. Each board
   // has an independent engine and checkpoint keyed by the selected character.
   await p.evaluate(()=>{qa.write('crystal-stack',qa.hero,null);qa.write('crystal-stack',qa.guest,null);qa.open('crystal-stack',qa.hero,true);qa.click('.cab-invite-yes');qa.click('.cab-start');qa.click('.cab-party-start-choice');qa.advance(200);qa.close();});
   check('co-op owner receives own save',!!await p.evaluate(()=>qa.save('crystal-stack',qa.hero)));
   check('co-op guest receives own save',!!await p.evaluate(()=>qa.save('crystal-stack',qa.guest)));
   await p.evaluate(()=>qa.open('crystal-stack',qa.guest));check('guest reopens own title',await p.evaluate(()=>qa.mode())==='title');await p.evaluate(()=>qa.click('.cab-start-choice'));check('guest explicitly continues own run',await p.evaluate(()=>qa.mode())==='playing');await p.evaluate(()=>qa.close());
   await p.evaluate(()=>{qa.record('star-runner',qa.hero,700);qa.record('star-runner',qa.guest,950);});
   check('leaderboard ranks named account',await p.evaluate(()=>qa.leaderboard().find(r=>r.gameId==='star-runner').playerName)==='Hero B');
   check('no renderer errors at '+viewport.width,errors.length===0,errors);
   await context.close();
  }
 }finally{await browser.close();fs.writeFileSync(dir+'/receipt.json',JSON.stringify(cases,null,2));console.log(JSON.stringify({passed:cases.filter(c=>c.ok).length,total:cases.length,failed:cases.filter(c=>!c.ok)},null,2));}
})().catch(e=>{console.error(e);process.exitCode=1});
