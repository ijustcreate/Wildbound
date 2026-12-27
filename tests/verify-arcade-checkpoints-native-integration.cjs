const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output','arcade-checkpoints-native-integration');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-checkpoint-integration-')));
const games=['midnight-hunt','star-runner','crystal-stack','ironwood-siege','underhold','burrow-blitz','bubble-burrow','frog-crossing','wilds-duel','wildbound-rally','prize-claw','ghost-maze','sky-squadron'];
const cases=[],errors=[];
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const js=x=>w.webContents.executeJavaScript(x),waitQa=async()=>{for(let i=0;i<400;i++){try{if(await js('typeof window.qa!=="undefined"'))return;}catch{}await new Promise(r=>setTimeout(r,50));}throw Error('fixture QA API did not load after 20s');},check=(name,ok,detail)=>{cases.push({name,ok:!!ok,detail});if(!ok)console.error('FAIL',name,detail);};
 try{
 for(const [width,height] of [[1280,720],[390,844]]){
 w.setContentSize(width,height);await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));await waitQa();await js('localStorage.clear()');
 for(const id of games){
  const prefix=width+' '+id,key=['ironwood-siege','midnight-hunt','underhold'].includes(id)?'AAA':null;
  try{
   check(prefix+' opens',await js(`qa.open('${id}')`));check(prefix+' initial mode',await js(`qa.mode()==='${id==='prize-claw'?'playing':'title'}'`));
   const fit=await js(`(()=>{const e=qa.dialog(),c=e.querySelector('canvas').getBoundingClientRect(),shell=e.querySelector('.cab-shell').getBoundingClientRect(),footer=e.querySelector('.cab-footer').getBoundingClientRect(),deck=e.querySelector('.cab-control-deck').getBoundingClientRect();return {aspect:c.width/c.height,footer:footer.bottom<=shell.bottom+1,deck:deck.bottom<=shell.bottom+1,w:shell.width,h:shell.height}})()`);
   check(prefix+' cabinet fits',Math.abs(fit.aspect-16/9)<.04&&fit.footer&&fit.deck&&fit.w<=width+1&&fit.h<=height+1,fit);
   if(id==='prize-claw'){
    check(prefix+' no splash',await js("qa.dialog().querySelector('.cab-screen-menu').hidden&&!qa.dialog().querySelector('.cab-front-choice')"));
    await js("qa.click('.cab-coin');qa.advance(2)");check(prefix+' pauses',await js("qa.mode()==='paused'"));
    check(prefix+' direct reopen free',await js("(()=>{const gold=qa.hero.coins;qa.close();const open=qa.open('prize-claw');return open&&qa.mode()==='playing'&&qa.hero.coins===gold&&qa.save('prize-claw')?.kind==='prize-claw'})()"));await js('qa.close()');continue;
   }
   await js(`(()=>{if(qa.dialog().querySelector('.cab-profile-use'))qa.click('.cab-profile-use');const newGame=[...qa.dialog().querySelectorAll('.cab-start-choice')].find(b=>b.textContent==='New Game');if(newGame){newGame.click();qa.advance()}else qa.click('.cab-start');if('${id}'==='wildbound-rally'){for(let i=0;i<2&&qa.mode()==='title';i++)qa.click('.cab-start');}else if(qa.mode()==='title'&&qa.dialog().dataset.heroChoosing==='true')qa.click('.cab-start');qa.advance(160);if(qa.mode()==='upgrade'){qa.click('.cab-choice');qa.advance(4)}})()`);
   check(prefix+' plays',await js("qa.mode()==='playing'"),await js('qa.mode()'));
   await js("qa.click('.cab-coin');qa.advance(2)");check(prefix+' pauses',await js("qa.mode()==='paused'"),await js('qa.mode()'));
   if(id==='frog-crossing'){
    const quick=await js(`(()=>{const gold=qa.hero.coins;qa.close();qa.open('frog-crossing');const paused=qa.mode()==='paused';qa.click('.cab-start');const resumed=qa.mode()==='playing'&&qa.hero.coins===gold;qa.close();return {paused,resumed};})()`);
    check(prefix+' accidental quick reopen pauses and resumes free',quick.paused&&quick.resumed,quick);
   }else await js('qa.close()');const read=(who)=>`qa.save('${id}',qa.${who},${key?JSON.stringify(key):'undefined'})`;
   check(prefix+' saves owner',!!await js(read('hero')));check(prefix+' guest isolated',await js(read('guest')+'===null'));
   await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));await waitQa();
   check(prefix+' reload preserved',!!await js(read('hero')));await js(`qa.open('${id}')`);
   await js(`(()=>{if(qa.mode()==='title'){if('${id}'==='wilds-duel'){const c=[...qa.dialog().querySelectorAll('.cab-duel-option')].find(b=>b.textContent==='CONTINUE'&&!b.hidden);if(c){c.click();qa.advance()}}else{const c=[...qa.dialog().querySelectorAll('.cab-start-choice')].find(b=>b.textContent==='Continue');if(c){c.click();qa.advance()}}}if(qa.mode()==='paused')qa.click('.cab-start');qa.advance(3);if(qa.mode()==='upgrade')qa.click('.cab-choice');})()`);
   if(id==='frog-crossing'){
    const title=await js(`qa.mode()==='title'&&[...qa.dialog().querySelectorAll('.cab-start-choice')].map(b=>b.textContent).join(',')==='New Game'`);
    check(prefix+' ordinary reload shows only New Game',title,await js('qa.mode()'));
   }else check(prefix+' resumes',await js("qa.mode()==='playing'"),await js('qa.mode()'));
   await js('qa.close()');check(prefix+' exits',await js('!qa.isOpen()'));
  }catch(e){check(prefix+' unexpected exception',false,e.message);try{await js('if(window.qa&&qa.isOpen())qa.close()')}catch{}}
 }
 // Air hockey owns a separate host. The same profile/slot is read after
 // closing and re-opening, and Continue must be visible with no Gold.
 await w.loadFile(path.join(root,'tests/felix-arcade-air-hockey.browser.html'));await waitQa();
 try{
  await js(`(()=>{qa.open();const b=[...document.querySelectorAll('.ah-choice')].find(b=>b.textContent.includes('1 PLAYER'));b.click();qa.tick(70);qa.close();qa.open();})()`);
  check(width+' Air Hockey saved Continue',await js("[...document.querySelectorAll('.ah-choice')].some(b=>b.textContent.includes('CONTINUE'))"));
  check(width+' Air Hockey resumes free',await js(`(()=>{const before=qa.world().players[0].coins;const b=[...document.querySelectorAll('.ah-choice')].find(b=>b.textContent.includes('CONTINUE'));b.click();qa.tick(3);return qa.world().players[0].coins===before&&document.querySelector('#felix-arcade-cabinet').dataset.match==='solo'})()`));await js('qa.close()');
 }catch(e){check(width+' Air Hockey exception',false,e.message)}
 }
 const result={passed:cases.filter(c=>c.ok).length,total:cases.length,cases,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:result.passed,total:result.total,errors,failures:cases.filter(c=>!c.ok)}));app.exit(result.passed===result.total&&!errors.length?0:1);
 }catch(e){console.error(e);app.exit(1)}
});
