"""Real source renderer in muted Chromium + separate guest pages + actual HTTP/WS room.
Cannot replace native Electron/physical handheld and Safari acceptance.
"""
import os,subprocess,re,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
server=subprocess.Popen(["node","scripts/lan-browser-test-host.cjs"],cwd=root,stdout=subprocess.PIPE,text=True)
bridge="""(() => {
let handler=null;
window.desktop={
 testMode:true,loadProfiles:async()=>null,saveProfiles:async()=>true,loadHouseDesigns:async()=>null,loadLocationDesigns:async()=>null,loadLiveEdits:async()=>null,saveSession:async()=>true,saveSessionJson:async()=>true,
 roomInterfaces:async()=>[{name:'Loopback QA',address:'127.0.0.1'}],hostRoom:()=>fetch('/__qa/room').then(r=>r.json()),stopRoom:()=>fetch('/__qa/stop'),onRoom:fn=>handler=fn,
 sendRoom:data=>fetch('/__qa/send',{method:'POST',body:JSON.stringify(data)}).catch(()=>{})
};
setInterval(async()=>{if(!handler)return;try{for(const d of await fetch('/__qa/events').then(r=>r.json()))handler(d);}catch(e){console.error(e)}},30);
})();"""
errors=[];results=[]
def poll(page, expr, timeout=120000):
 deadline=time.monotonic()+timeout/1000
 while time.monotonic()<deadline:
  if page.evaluate("()=>Boolean("+expr+")"):return
  page.wait_for_timeout(250)
 raise AssertionError("Timed out: "+expr)
def check(cond,label):
 if not cond: raise AssertionError(label)
 results.append(label); print('PASS',label,flush=True)
try:
 uri=server.stdout.readline().strip().split('=',1)[1]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage'])
  host=browser.new_context(viewport={'width':960,'height':640})
  host.add_init_script(bridge)
  hp=host.new_page(); hp.on("pageerror",lambda e:errors.append('host: '+str(e)));hp.on("console",lambda m: print("HOST",m.text,flush=True) if "LAN remote camera" in m.text else None)
  hp.goto(uri+'/?tools',wait_until='domcontentloaded',timeout=120000)
  poll(hp,"window.wildboundPolishTest && window.wildboundWorldsTest?.inspect().ready",timeout=120000)
  check(True,'real source app boot')
  hp.evaluate("""()=>{const t=window.wildboundPolishTest;const p=t.game.addPlayer('keyboard','Host QA');t.profiles.assign(p,t.profiles.create('Host QA'));t.playableLobby.keepSelectedPlayers(t.game.players);t.playableLobby.sync();}""")
  hp.wait_for_timeout(500)
  hp.locator('#lan-room-button').click(timeout=10000)
  hp.locator('#room-host').click()
  poll(hp,"document.getElementById('room-address').value.startsWith('http')",timeout=15000)
  link=hp.locator('#room-address').input_value()
  check('/join#' in link,'actual host menu produced private pairing link')
  hp.screenshot(path=str(root/'test-output-link-room.png'))
  hp.locator('#room-close').click()
  guest=browser.new_context(viewport={'width':720,'height':480})
  gp=guest.new_page(); gp.on("pageerror",lambda e:errors.append('guest: '+str(e)))
  gp.goto(link,wait_until='domcontentloaded');gp.locator('#join-submit').click()
  gp.locator('#choose').wait_for(state='visible',timeout=10000)
  poll(gp,"document.getElementById('char-title').textContent==='New explorer'",timeout=10000)
  check(hp.evaluate("window.wildboundPolishTest.game.players.length===1"),'connected guest has no phantom player before character selection')
  gp.locator('#name').fill('Remote QA');gp.locator('#char-confirm').click()
  poll(gp,"document.getElementById('view').naturalWidth===360",timeout=60000)
  check(True,'handheld-size guest received real native lobby pixels')
  poll(hp,"window.wildboundPolishTest.game.players.some(p=>p.device==='net:lan')",timeout=10000)
  state=lambda: hp.evaluate("""()=>{const t=window.wildboundPolishTest;return t.game.players.map(p=>({device:p.device,id:p.id,x:t.playableLobby.state.members.get(p.id)?.x,y:t.playableLobby.state.members.get(p.id)?.y,ready:p.ready}));}""")
  before=state()
  gp.keyboard.down('d');gp.wait_for_timeout(1400);gp.keyboard.up('d');gp.wait_for_timeout(600)
  after=state();r=lambda s:next(x for x in s if x['device']=='net:lan')
  check(r(after)['x']>r(before)['x']+3,'remote keyboard moved its native lobby explorer')
  check(next(x for x in before if x['device']=='keyboard')['x']==next(x for x in after if x['device']=='keyboard')['x'],'remote input did not move local player')
  check(hp.evaluate("window.wildboundPolishTest.playableLobby.lanOwnerId===window.wildboundPolishTest.game.players[0].id"),'host lobby camera owned by local explorer')
  # Use actual game-start button handler; no user save exists in the disposable profile.
  hp.locator('#begin-button').evaluate('(el)=>el.click()')
  poll(hp,"window.wildboundPolishTest.screen==='play' && window.wildboundPolishTest.renderer?.lanOwnerId!=null",timeout=120000)
  check(True,'actual game start with paired guest')
  poll(gp,"document.getElementById('view').dataset.screen==='play'",timeout=60000)
  check(True,'guest received an actual adventure frame after lobby transition')
  check(hp.evaluate("window.wildboundPolishTest.renderer.splitViews==null"),'host did not split viewport')
  check(gp.evaluate("document.getElementById('view').naturalWidth===360"),'remote keeps a full second screen')
  check(hp.evaluate("window.wildboundPolishTest.lanSecondScreen.renderer.lanOwnerId!==window.wildboundPolishTest.renderer.lanOwnerId"),'actual host and guest renderers camera owners differ')
  check(gp.evaluate("document.documentElement.scrollHeight<=innerHeight+1"),'landscape fits screen including controls')
  # Advance from opening board into ordinary gameplay using a deterministic test-only state.
  hp.evaluate("()=>{const t=window.wildboundPolishTest;t.game.openingBoard=false;t.game.phase='play';const g=t.game;g.roll=null;g.reveal=null;g.worldTravel=null;const [a,b]=g.players;const free=[];for(let y=300;y<1300;y+=60)for(let x=300;x<1250;x+=60){if([x,x+15,x+30,x+45,x+60].every(i=>!g.blocked(i,y,18,false,false,false,0)))free.push({x,y});}const first=free[0],second=free.find(p=>p.x>first.x+180&&p.y===first.y)||free.at(-1);if(!first||!second)throw Error('No clear terrain');Object.assign(a,first);Object.assign(b,second);a.consumeInput=false;b.consumeInput=false;b.ui=null;}")
  try: poll(hp,"window.wildboundPolishTest.lanSecondScreen.renderer.camera.x-window.wildboundPolishTest.renderer.camera.x>80",timeout=25000)
  except AssertionError:
   print('CAMERA_STATE',hp.evaluate("()=>{const t=window.wildboundPolishTest;return {players:t.game.players.map(p=>({x:p.x,y:p.y,id:p.id,room:p.room})),openingBoard:t.game.openingBoard,local:t.renderer.camera,remote:t.lanSecondScreen.renderer.camera,localTarget:t.renderer.cameraOverride,remoteTarget:t.lanSecondScreen.renderer.cameraOverride,phase:t.game.phase,paused:t.paused}}"),flush=True);raise
  check(True,'remote adventure camera follows remote explorer apart from host')
  px=hp.evaluate("window.wildboundPolishTest.game.players[1].x")
  gp.bring_to_front();gp.keyboard.down('d')
  try: poll(hp,f"window.wildboundPolishTest.game.players[1].x>{px}+1",timeout=15000)
  finally: gp.keyboard.up('d')
  check(True,'guest drives actual adventure movement, not mirrored host input')
  gp.screenshot(path=str(root/'test-output-lan-guest.png'))
  hp.screenshot(path=str(root/'test-output-lan-host.png'))
  # Reuse session from guest tab, emulate switch to a narrow portrait phone.
  gp.set_viewport_size({'width':390,'height':844});gp.wait_for_timeout(300)
  gp.locator('#touch').check()
  check(gp.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'portrait touch viewport has no horizontal overflow')
  gp.locator('#disconnect').click()
  poll(hp,"window.wildboundPolishTest.game.players.find(p=>p.device==='net:lan')?.netDisconnected===true",timeout=10000)
  check(True,'host detected lost guest and released its input')
  gp.locator('#reconnect').click()
  poll(hp,"window.wildboundPolishTest.game.players.find(p=>p.device==='net:lan')?.netDisconnected===false",timeout=10000)
  check(True,'rejoined the same explorer identity')
  # End only the Link room and open a new one while the existing game remains in play.
  hp.locator('#lan-pause-room').evaluate('(el)=>el.click()')
  hp.locator('#room-stop').click();poll(hp,"window.wildboundPolishTest.game.players.length===1",timeout=10000)
  host_id=hp.evaluate("window.wildboundPolishTest.game.players[0].id")
  hp.locator('#room-host').click();poll(hp,"document.getElementById('room-address').value.startsWith('http')",timeout=15000)
  link2=hp.locator('#room-address').input_value();hp.locator('#room-close').click()
  second=browser.new_context(viewport={'width':390,'height':844});sp=second.new_page();sp.on("pageerror",lambda e:errors.append('midgame guest: '+str(e)))
  sp.goto(link2,wait_until='domcontentloaded');sp.locator('#join-submit').click()
  poll(sp,"document.getElementById('char-title').textContent==='Remote QA'",timeout=15000)
  check(hp.evaluate("window.wildboundPolishTest.game.players.length===1 && window.wildboundPolishTest.screen==='play'"),'mid-game guest waits at real saved character picker')
  sp.screenshot(path=str(root/'test-output-midgame-picker.png'));sp.locator('#char-confirm').click()
  poll(hp,"window.wildboundPolishTest.game.players.length===2",timeout=15000)
  check(hp.evaluate("window.wildboundPolishTest.game.players[0].id") == host_id,'mid-game join preserves the existing host explorer and game')
  poll(sp,"document.getElementById('view').dataset.screen==='play'",timeout=60000)
  check(True,'mid-game guest receives their own adventure viewport')
  # Return to one local explorer, then use the real controller detector to open the new player picker.
  hp.locator('#lan-pause-room').evaluate('(el)=>el.click()')
  hp.locator('#room-stop').click();poll(hp,"window.wildboundPolishTest.game.players.length===1",timeout=10000)
  hp.locator('#room-close').click();hp.evaluate("window.wildboundPolishTest.resume()")
  hp.bring_to_front()
  hp.evaluate("()=>{window.testPad={index:0,id:'QA Gamepad',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});window.testPad.buttons[0]={pressed:true,value:1};}")
  poll(hp,"document.querySelector('#drop-in-character-dialog')?.open",timeout=15000)
  hp.evaluate("window.testPad.buttons[0]={pressed:false,value:0}")
  check(hp.evaluate("window.wildboundPolishTest.game.players.length===1"),'local controller opens illustrated character picker without phantom player')
  hp.screenshot(path=str(root/'test-output-local-drop-in.png'))
  hp.locator('.coop-confirm').click()
  poll(hp,"window.wildboundPolishTest.game.players.length===2",timeout=10000)
  check(hp.evaluate("window.wildboundPolishTest.game.players[0].id") == host_id,'local mid-game join preserves host explorer')

  check(not errors,'no uncaught browser errors: '+repr(errors))
  browser.close()
finally:
 server.terminate()
 try: server.wait(3)
 except subprocess.TimeoutExpired: server.kill()
 print(json.dumps({'checks':results,'errors':errors},indent=2),flush=True)
