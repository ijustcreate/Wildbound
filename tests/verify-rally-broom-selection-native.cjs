const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','rally-broom-selection-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-rally-broom-selection-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:740,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const checks=[],errors=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const js=s=>w.webContents.executeJavaScript(s),write=(n,u)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(u.split(',')[1],'base64')),cap=async n=>write(n,await js('qa.dialog().querySelector("canvas").toDataURL()'));
 try{
  await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));for(let i=0;i<80&&!await js('!!window.qa').catch(()=>false);i++)await new Promise(r=>setTimeout(r,50));
  const sheets=await js("(async()=>{const {createRallyBroomArt,rallyBroomDesign,rallyBroomType}=await import('../src/felix-arcade-rally-broom.mjs');const {DEFAULT_APPEARANCE}=await import('../src/appearance.mjs');const hero={appearance:{...DEFAULT_APPEARANCE,hairColor:'#b66543',skin:'#e5b08b'}},a=createRallyBroomArt(hero),c=document.createElement('canvas');c.width=480;c.height=240;const p=c.getContext('2d');p.fillStyle='#29453e';p.fillRect(0,0,480,240);p.font='10px monospace';p.textAlign='center';for(let i=0;i<8;i++){const x=(i%4)*120+60,y=Math.floor(i/4)*120+54;a.drawCarry(p,{index:2,x,y,heading:i*Math.PI/4,maxWidth:115,maxHeight:92});p.fillStyle='#f6dfa3';p.fillText('Facing '+i,x,y+55);}const facings=c.toDataURL();p.fillStyle='#29453e';p.fillRect(0,0,480,240);const hashes=[];for(let i=0;i<12;i++){const x=(i%6)*80+40,y=Math.floor(i/6)*120+39;a.drawIcon(p,{index:i,x,y:y+50,maxWidth:72,maxHeight:20});a.drawCarry(p,{index:i,x,y,heading:Math.PI/2,maxWidth:75,maxHeight:76});p.fillStyle='#f6dfa3';p.fillText(rallyBroomDesign(i).short,x,y+69);const d=document.createElement('canvas');d.width=100;d.height=40;const q=d.getContext('2d');a.drawIcon(q,{index:i,x:50,y:20,maxWidth:90,maxHeight:25});hashes.push(d.toDataURL());}const distinct=new Set(hashes).size;return {facings,all:c.toDataURL(),distinct};})()");
  write('carry-facings',sheets.facings);write('all-models',sheets.all);ok(sheets.distinct===12,'all 12 broom model/trim card images distinct');
  await js('qa.hero.inventory=[{type:"nimbus_2000",qty:1}];qa.hero.appearance={hairColor:"#dd985d"};qa.open("wildbound-rally");qa.advance(5);qa.click(".cab-theme-choice");qa.advance(5);qa.click(".cab-front-choice");qa.advance(5);qa.click(".cab-menu-confirm");qa.advance(5)');
  ok(await js('qa.dialog().dataset.rallyStage==="garage"&&qa.hero.coins===1000'),'desktop selection free');await cap('desktop-garage');
  const pointer=(x,y)=>js("(()=>{const c=qa.dialog().querySelector('canvas'),r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*"+x+"/384,clientY:r.top+r.height*"+y+"/216,bubbles:true}));qa.advance(3)})()");
  await pointer(352,177);await cap('desktop-grand');
  await js('qa.click(".cab-menu-confirm");qa.advance(60);qa.close()');
  ok(await js('(()=>{const d=qa.save("wildbound-rally",qa.hero,"AAA")||qa.save("wildbound-rally");return d?.visualTheme==="brooms"&&d.selected===11&&qa.hero.inventory[0].qty===1&&qa.hero.coins===999})()'),'desktop pointer selects Grand, same underlying profile saved');
  w.setContentSize(390,844);await js('qa.guest.inventory=[{type:"firebolt",qty:1}];qa.guest.appearance={hairColor:"#e0b08a"};qa.open("wildbound-rally",qa.guest);qa.advance(4)');
  const pad=(buttons=[],previous=[])=>js("(()=>{const d=qa.dialog(),p={index:1,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:"+JSON.stringify(buttons)+".includes(i),value:"+JSON.stringify(buttons)+".includes(i)?1:0}))};d.stepFelixArcadeController(p,Array.from({length:17},(_,i)=>"+JSON.stringify(previous)+".includes(i)),{confirm:0,back:1});qa.advance(4);})()");
  const tap=async i=>{await pad([i]);await pad([],[i]);};
  await pad();await tap(13);await tap(0);ok(await js('qa.dialog().dataset.rallySkin==="brooms"'),'portrait controller chooses broom skin');
  if(await js('qa.dialog().querySelector(".cab-theme-choice").getAttribute("aria-current")==="true"'))await tap(12);await tap(0);if(await js('qa.dialog().dataset.rallyStage==="format"'))await tap(0);
  ok(await js('qa.dialog().dataset.rallyStage==="garage"&&qa.guest.coins===1000'),'portrait controller reaches chooser before credit: '+await js('JSON.stringify({stage:qa.dialog().dataset.rallyStage,skin:qa.dialog().dataset.rallySkin,coins:qa.guest.coins})'));await cap('portrait-garage');
  await tap(15);await tap(13);await cap('portrait-grip');
  ok(await js("(()=>{const el=qa.dialog().querySelector('canvas'),r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()"),'portrait chooser fits viewport');
  await tap(0);await js('qa.advance(60);qa.close()');
  ok(await js('(()=>{const d=qa.save("wildbound-rally",qa.guest,"AAA")||qa.save("wildbound-rally",qa.guest);return d?.visualTheme==="brooms"&&d.selected===7&&qa.guest.inventory[0].qty===1&&qa.guest.coins===999})()'),'portrait D-pad selects Grip and launches matching saved profile');
  console.log({checks,errors});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));app.exit(errors.length?1:0);
 }catch(e){console.error(e);fs.writeFileSync(path.join(out,'error.json'),JSON.stringify({checks,errors,error:String(e.stack||e)},null,2));app.exit(1)}
});