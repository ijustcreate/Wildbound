const {webkit,devices}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve(process.env.QA_OUTPUT||path.join(__dirname,'../test-output/item-outline-removal'));fs.mkdirSync(out,{recursive:true});
const base=process.env.QA_URL||'http://127.0.0.1:8867/index.html?tools=1',checks=[],errors=[];
const check=(name,ok,detail={})=>{checks.push({name,ok:!!ok,detail});if(!ok)throw Error(name+' '+JSON.stringify(detail))};
async function boot(b,legacy){
 const c=await b.newContext({...devices['iPhone 13'],viewport:{width:390,height:844},hasTouch:true});
 await c.route('**/*',r=>/\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)/i.test(r.request().url())||/assets\/(music|sfx|audio)\//i.test(r.request().url())?r.abort():r.continue());
 const p=await c.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',e.message)});
 await p.addInitScript(value=>{localStorage.setItem('wildbound.graphics.outline',String(value));localStorage.setItem('wildbound-sound','off');localStorage.setItem('wildbound-music-volume','0');localStorage.setItem('wildbound-touch-controls','on');localStorage.setItem('outline-qa-other-pref','preserve')},legacy);
 await p.goto(base,{timeout:90000,waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.wildboundPolishTest?.playableLobby&&document.querySelector('#loading')?.classList.contains('done'),undefined,{timeout:120000});
 const saved=await p.evaluate(()=>({legacy:localStorage.getItem('wildbound.graphics.outline'),other:localStorage.getItem('outline-qa-other-pref'),sound:localStorage.getItem('wildbound-sound'),outlineRow:!!document.querySelector('#outline-width,#outline-sample')}));
 check('actual bundled boot ignores legacy '+legacy+'px and clears only obsolete setting',saved.legacy===null&&saved.other==='preserve'&&saved.sound==='off'&&!saved.outlineRow,saved);
 if(await p.locator('[data-start-touch]').isVisible())await p.locator('[data-start-touch]').tap({timeout:15000});
 await p.evaluate(()=>{const a=wildboundPolishTest,g=a.game,p=g.players[0]||g.addPlayer('keyboard','Outline QA');a.profiles.assign(p,a.profiles.create('Outline QA'));const l=a.playableLobby;l.sync();const m=l.state.members.get(p.id);m.spawned=true;l.close(p);p.inventory=Array(32).fill(null);p.inventory[0]={type:'sword',qty:1};p.inventory[1]={type:'potion',qty:3};p.inventory[2]={type:'torch',qty:1};g.openInventory(p);a.updateHud()});
 await p.waitForSelector('.inventory-workbench');await p.waitForTimeout(750);
 const icons=await p.evaluate(()=>[0,1,2].map(i=>document.querySelector('.inventory-window button[data-index="'+i+'"] canvas').toDataURL()));
 return {p,c,icons};
}
(async()=>{let b;try{
 b=await webkit.launch({headless:true,timeout:20000});
 const first=await boot(b,2),p=first.p;
 await p.screenshot({path:path.join(out,'legacy-2px-inventory.png')});
 check('native item selection focus remains visually available',await p.evaluate(()=>{const s=document.querySelector('.inventory-window button.selected');const css=getComputedStyle(s);return !!s&&(css.outlineStyle!=='none'||css.boxShadow!=='none')}));
 await p.locator('.inventory-workbench button[data-action="close"]').tap();
 await p.waitForFunction(()=>!document.querySelector('.inventory-workbench'),undefined,{timeout:10000});
 // Synthetic standard gamepad is fed to the app's real inputFrame; no hardware claim.
 await p.evaluate(()=>{const api=wildboundPolishTest,g=api.game,player=g.players[0];player.device='pad:0';window.qaPad={index:0,id:'Xbox 360 Controller (STANDARD GAMEPAD)',mapping:'standard',connected:true,timestamp:performance.now(),axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.qaPad]});api.pause(undefined,'pad:0');});
 await p.waitForSelector('#settings-dialog[open]',{timeout:10000});
 const step=button=>p.evaluate(i=>{const api=wildboundPolishTest,pad=window.qaPad;const clear=()=>pad.buttons=Array.from({length:17},()=>({pressed:false,value:0}));clear();api.inputFrame();pad.buttons[i]={pressed:true,value:1};api.inputFrame();clear();api.inputFrame();return {tab:document.querySelector('[data-settings-tab][aria-selected="true"]')?.dataset.settingsTab,focus:document.activeElement?.id};},button);
 let state=await p.evaluate(()=>({tab:document.querySelector('[data-settings-tab][aria-selected="true"]')?.dataset.settingsTab,focus:document.activeElement?.id}));
 for(let n=0;n<6&&state.tab!=='graphics';n++)state=await step(5);
 check('simulated pad bumper reaches actual native Graphics tab after removed setting',state.tab==='graphics',state);
 let graphic=await p.evaluate(()=>{const s=document.querySelector('#settings-graphics');return {text:s.innerText,controls:[...s.querySelectorAll('button,input,select')].map(x=>x.id),visible:!s.hidden,focus:document.activeElement?.id}});
 check('Graphics panel omits item outline/preview; remaining controls preserved',graphic.visible&&!/item icon outlines/i.test(graphic.text)&&graphic.controls.includes('fullscreen-button')&&graphic.controls.includes('cel-shading-toggle')&&graphic.controls.includes('dynamic-shadows-toggle')&&graphic.controls.includes('adaptive-effects-toggle'),graphic);
 // Capture native focus transitions over actual controls, not static markup.
 let visited=[graphic.focus];
 for(let n=0;n<4;n++){const st=await step(13);visited.push(st.focus);}
 console.log('GRAPHICS_FOCUS',visited);
 check('simulated pad Down navigates remaining Graphics controls with no missing focus target',visited.includes('cel-shading-toggle')&&visited.includes('dynamic-shadows-toggle')&&visited.includes('adaptive-effects-toggle')&&!visited.some(v=>v==='outline-width'||v==='outline-sample'),visited);
 await p.screenshot({path:path.join(out,'graphics-without-item-outlines.png')});
 const identity=await p.evaluate(async()=>{const m=await import('./src/item-outline.mjs');const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');x.fillStyle='#c0a05f';x.fillRect(2,2,4,4);const before=Array.from(x.getImageData(0,0,8,8).data);const result=m.outlineIcon(c),after=Array.from(x.getImageData(0,0,8,8).data);return {same:result===c&&before.every((v,i)=>v===after[i]),width:m.outlineWidth(),legacySet:m.setOutlineWidth(2)}});
 check('outline compatibility pass is exact pixel identity and cannot re-enable',identity.same&&identity.width===0&&identity.legacySet===0,identity);
 await first.c.close();
 const second=await boot(b,0);check('actual native sword, potion and torch icon pixels identical after legacy 2px vs 0px',first.icons.every((data,i)=>data===second.icons[i]),{icons:first.icons.length});
 await second.p.screenshot({path:path.join(out,'legacy-0px-inventory.png')});
 await second.c.close();
 check('no app renderer/page exceptions',errors.length===0,{errors});
 }catch(e){console.error('FAILED',e);process.exitCode=1;checks.push({name:'exception',ok:false,error:String(e)})}finally{fs.writeFileSync(path.join(out,'outline-native-receipt.json'),JSON.stringify({passed:checks.filter(c=>c.ok).length,total:checks.length,checks,errors},null,2));console.log('RECEIPT',JSON.stringify({passed:checks.filter(c=>c.ok).length,total:checks.length,checks,errors}));await b?.close()}})();
