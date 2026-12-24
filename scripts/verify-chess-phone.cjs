const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {webkit,devices}=require(path.join(process.env.LOCALAPPDATA,'Temp/wildbound-playwright/playwright/driver/package'));
const root=path.resolve(process.env.WILDBOUND_VERIFY_APP||path.join(__dirname,'..'));
const out=path.join(__dirname,'../test-output/chess-phone',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
const head=fs.readFileSync(path.join(root,'index.html'),'utf8').split('<body>')[0];
const files=new Map();
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(head+
    '<body class="touch-input-enabled" style="background:#474d40"></body></html>');
  const file=path.resolve(root,'.'+url.pathname);
  if(!file.startsWith(root+path.sep)||!/^\/(src|assets|bundle)\//.test(url.pathname))return res.writeHead(403).end();
  res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
  if(files.has(file))return res.end(files.get(file));
  fs.readFile(file,(error,data)=>{
    if(error)return res.writeHead(404).end();
    files.set(file,data);
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await webkit.launch();
  try{
    const errors=[];
    // A new context gives WebKit the right screen and visual viewport before
    // the game's first layout, including the portrait camera projection.
    async function check(width,height){
      const context=await browser.newContext({...devices['iPhone 13'],screen:{width,height},viewport:{width,height}});
      context.setDefaultTimeout(30000);
      await context.addInitScript(()=>{
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(Audio)Audio.prototype.resume=()=>Promise.resolve();
        HTMLMediaElement.prototype.play=()=>Promise.resolve();
      });
      const page=await context.newPage();
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
      await page.goto('http://127.0.0.1:'+server.address().port);
      await page.evaluate(async()=>{
        const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
        const hero={id:1,hp:10,device:'keyboard',inventory:[{type:'starter_wand',qty:1}],field:{
          chessArmies:{wizard:true,boardType:'meadow',w:{undead:true},b:{regular:true}},
          wildboundChessTeacher:{enabled:true,aloud:true},
          wildboundChess:{cursor:4,level:0,moves:[{from:52,to:36},{from:12,to:28},{from:51,to:43},{from:1,to:18}]}
        }};
        window.chessHero=hero;
        openWildboundChess({players:[hero],persist(){}},hero);
      });
      const button=label=>page.getByRole('button',{name:label,exact:true});
      const measure=async(label)=>{
        await page.waitForTimeout(280);
        const info=await page.evaluate(()=>{
          const d=document.querySelector('dialog[open]'),q=s=>d.querySelector(s);
          const rect=s=>q(s).getBoundingClientRect();
          const endless=q('.wb-endless-table');
          const b=rect(endless?'.wb-endless-table':'.wb-chess-board'),n=rect('.wb-teacher-card'),f=rect(endless?'.wb-endless .wb-chess-dock':'.wb-chess-dock');
          const span=endless?b.width:rect('.wb-chess-canvas').width*392/(d.classList.contains('wb-chess-stage')?536:392);
          return {span,screen:[innerWidth,innerHeight,visualViewport.height],board:[b.left,b.top,b.width,b.height],card:[n.left,n.top,n.width,n.height],
            dock:[f.top,f.bottom],overflow:[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]};
        });
        console.log(label,JSON.stringify(info));
        await page.screenshot({path:path.join(out,label+'.png'),scale:'css'});
        if(info.overflow.some(n=>n>1)||info.dock[1]>height+1)errors.push(label+' exceeds viewport');
        if(info.card[3]&&info.card[1]+info.card[3]>info.dock[0]+1)errors.push(label+' overlaps dock');
        return info;
      };
      const on=await measure('meadow-'+width);
      const fullyVisible=async selector=>{
        const missing=await page.locator(selector).evaluateAll(nodes=>nodes.filter(node=>{
          const box=node.getBoundingClientRect(),dock=node.closest('.wb-chess-dock').getBoundingClientRect();
          return !box.width||box.top<dock.top||box.bottom>Math.min(dock.bottom,innerHeight)||box.right>innerWidth||
            !node.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
        }).map(n=>n.textContent));
        if(missing.length)errors.push([width,selector,missing]);
      };
      await button('New game').tap();
      await measure('rivals-'+width);
      await fullyVisible('.wb-chess-rivals button');
      assert.equal(await page.locator('.wb-chess-rival-choices small:visible').count(),3);
      assert.equal(await page.locator('.wb-chess-rivals button:visible').count(),5);
      await button('Cancel').tap();
      assert.equal(await page.evaluate(()=>chessHero.field.wildboundChess.cursor),4);
      await button('Options').tap();
      const settings=await measure('settings-'+width);
      await fullyVisible('.wb-chess-settings button:visible');
      assert.equal(await page.locator('.wb-chess-team button:visible').count(),4);
      await page.getByRole('button',{name:/Black team color, Original/}).tap();
      assert.deepEqual(await page.evaluate(()=>[chessHero.field.chessArmies.w.color,chessHero.field.chessArmies.b.color,chessHero.field.chessArmies.b.dyed]),['Azure','Crimson',true]);
      await button('Teacher mode').tap();
      await button('Options').tap();
      const off=await measure('solo-'+width);
      await button('Wizard chess').tap();
      const regular=await measure('regular-'+width);
      await button('Wizard chess').tap();
      await button('Options').tap();
      await button('Wizard Chess Endless').tap();
      const endless=await measure('endless-'+width);
      await button('Back to chess').tap();
      await button('New game').tap();
      const level=[390,844,375].indexOf(width);
      await page.locator('[data-level="'+Math.max(0,level)+'"]').tap();
      assert.equal(await page.evaluate(()=>chessHero.field.wildboundChess.level),Math.max(0,level));
      for(const item of [off,settings])if(Math.abs(on.span-item.span)>1)errors.push('changed scale '+item.span);
      if(width>height&&(endless.span<width-320||Math.abs(on.span-regular.span)>1))errors.push('small Endless or mismatched landscape board');
      if(width<height&&(regular.span*336/392<width*.92||endless.span<width-2))errors.push('small portrait table');
      if(on.span<Math.min(width-12,(height-24)*392/270,width>height?width-320:width))errors.push('small board');
      for(const item of [settings,off,regular]){
        if(on.board.some((value,i)=>Math.abs(item.board[i]-value)>1))errors.push('board shifted at '+width);
      }
      {
        // The canvas includes a transparent apron. Measure the 8x8 field itself
        // and drive real touch events at opposite corners in each orientation.
        await page.evaluate(async()=>{
          const dialog=document.querySelector('dialog[open]');
          await new Promise(done=>{dialog.addEventListener('close',done,{once:true});dialog.close()});
          const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
          // Keep the supplied Medieval/Undead reference at iPhone 13 size.
          const armies=innerWidth===390?{}:{w:{christmas:true},b:{christmas:true}};
          chessHero.field={chessArmies:{wizard:true,boardType:'meadow',...armies},wildboundChessTeacher:{enabled:true}};
          openWildboundChess({players:[chessHero],persist(){}},chessHero);
        });
        const geometry=turn=>page.evaluate(async turn=>{
          const {chessView,landscapeChessView,CHESS_VIEW_STEP}=await import('./src/wildbound-chess-view.mjs');
          const board=document.querySelector('.wb-chess-board');
          const view=innerWidth<innerHeight?chessView(turn*CHESS_VIEW_STEP,true):landscapeChessView(turn*CHESS_VIEW_STEP,board.clientWidth,board.clientHeight);
          const canvas=document.querySelector('.wb-chess-canvas'),b=canvas.getBoundingClientRect();
          const frame=document.querySelector('.wb-chess-board').getBoundingClientRect();
          const scale=b.width/536;
          const at=(col,row)=>{
            const [x,y]=view.point(col,row);
            return [b.left+b.width/2+(x-196)*scale,b.top+b.height/2+(y-135)*scale];
          };
          const corners=[[0,0],[8,0],[8,8],[0,8]].map(p=>at(...p));
          const xs=corners.map(p=>p[0]);
          const ui=['.wb-teacher-card','.wb-unit-card','.wb-chess-dock'].map(s=>{
            const r=document.querySelector(s).getBoundingClientRect();
            return [r.left,r.top,r.width,r.height];
          });
          return {span:Math.max(...xs)-Math.min(...xs),available:frame.width,ui,zoom:visualViewport.scale,
            density:canvas.width/536,smoothing:canvas.getContext('2d').imageSmoothingEnabled,
            fits:corners.every(([x,y])=>x>=frame.left&&x<=frame.right&&y>=frame.top&&y+5*scale<=frame.bottom+1),
            a1:at(.5,7.5),h1:at(7.5,7.5),e2:at(4.5,6.5),e4:at(4.5,4.5)};
        },turn);
        let initial,field;
        for(let turn=0;turn<8;turn++){
          if(turn)await button('Rotate board right').tap();
          // Rotation is driven by frame callbacks. One late frame can outlast
          // the nominal transition, especially in an emulated 3x viewport.
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          await page.locator('.wb-chess-canvas[aria-busy="false"]').waitFor();
          assert.equal(await page.locator('.wb-chess-angle').textContent(),(turn+1)+' / 8');
          field=await geometry(turn);
          initial??=field;
          const ratio=field.span/width;
          assert.ok(field.fits&&(width<height?Math.abs(ratio-(turn%2?.86:.97))<.015:field.span>field.available*.87),'field fit '+JSON.stringify({width,turn,field}));
          assert.equal(field.zoom,1);
          assert.equal(field.density,3);
          assert.equal(field.smoothing,false);
          assert.deepEqual(field.ui,initial.ui);
          if(turn<2){
            await measure('opening-'+width+'-'+turn);
            await page.locator('.wb-chess-board').screenshot({path:path.join(out,'native-'+width+'-'+turn+'.png')});
          }
          for(const square of ['a1','h1','e2']){
            await page.touchscreen.tap(...field[square]);
            assert.ok((await page.locator('.wb-chess-focus').textContent()).startsWith(square),'tap '+square+' at '+turn);
          }
        }
        await page.touchscreen.tap(...field.e4);
        assert.equal(await page.evaluate(()=>chessHero.field.wildboundChess.moves[0].to),36);
        console.log(width,'diamond and straight widths',initial.span,field.span);
      }
      await checkPassPlay(page,width,height,button,measure,fullyVisible);
      await context.close();
    }
    for(const [width,height] of [[844,390],[390,844],[375,667],[667,375]]){
      if(process.argv.length===2||process.argv.slice(2).includes(String(width)))await check(width,height);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS phone chess board scale, Teacher, settings, pass and play, and touch controls');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

async function checkPassPlay(page,width,height,button,measure,fullyVisible){
  const saved=()=>page.evaluate(()=>chessHero.field.wildboundChess);
  const angle=()=>page.locator('.wb-chess-angle').textContent();
  const status=()=>page.locator('.wb-chess-status').textContent();
  const ready=()=>page.locator('.wb-chess-canvas[aria-busy="false"]').waitFor();
  const reopen=async reset=>{
    await page.evaluate(async reset=>{
      const dialog=document.querySelector('dialog[open]');
      await new Promise(done=>{dialog.addEventListener('close',done,{once:true});dialog.close()});
      const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
      // Interrupt a real announced Grandmaster reply, then round-trip the save.
      if(reset)chessHero.field={
        chessArmies:{wizard:true,boardType:'meadow'},
        wildboundChessTeacher:{enabled:true,aloud:true},
        wildboundChess:{level:2,cursor:1,moves:[{from:52,to:36}]}
      };
      chessHero.field=JSON.parse(JSON.stringify(chessHero.field));
      openWildboundChess({players:[chessHero],persist(){}},chessHero);
    },reset);
    await ready();
  };
  const tapSquare=async (square,turn)=>{
    const xy=await page.evaluate(async ({square,turn,portrait})=>{
      const {chessView,landscapeChessView,CHESS_VIEW_STEP}=await import('./src/wildbound-chess-view.mjs');
      const board=document.querySelector('.wb-chess-board');
      const view=portrait?chessView(turn*CHESS_VIEW_STEP,true):landscapeChessView(turn*CHESS_VIEW_STEP,board.clientWidth,board.clientHeight);
      const [x,y]=view.point('abcdefgh'.indexOf(square[0])+.5,8.5-Number(square[1]));
      const b=document.querySelector('.wb-chess-canvas').getBoundingClientRect();
      const scale=Math.min(b.width/536,b.height/358);
      return [b.x+b.width/2+(x-196)*scale,b.y+b.height/2+(y-135)*scale];
    },{square,turn,portrait:height>width});
    await page.touchscreen.tap(...xy);
  };
  const move=async (from,to,turn,cursor)=>{
    await ready();
    await tapSquare(from,turn);
    assert.ok((await page.locator('.wb-chess-focus').textContent()).startsWith(from),'touch '+from);
    await tapSquare(to,turn);
    assert.equal((await saved()).cursor,cursor,'played '+from+to);
  };
  const options=()=>button('Options').tap();
  const prompt=()=>button('2P · One controller').tap();
  const confirm=()=>button('Confirm').tap();
  const flip=button('Flip each turn');
  await reopen(true);
  await page.locator('.wb-teacher-rival:visible').waitFor();
  await options();
  await prompt();
  await measure('takeover-'+width);
  await page.waitForTimeout(1850);
  assert.equal((await saved()).cursor,1,'pending AI paused at confirmation');
  await confirm();
  await ready();
  assert.equal((await saved()).passAndPlay,true);
  assert.equal(await angle(),'5 / 8');
  assert.equal(await status(),'Black to move');
  await measure('black-turn-'+width);
  await options();
  await measure('shared-options-'+width);
  await fullyVisible('.wb-chess-settings button:visible');
  assert.equal(await flip.getAttribute('aria-pressed'),'true');
  await prompt();
  await button('Cancel').tap();
  assert.equal((await saved()).passAndPlay,true);
  await options();
  await reopen(false);
  assert.equal(await angle(),'5 / 8');
  await move('d7','d5',4,2);
  await ready();
  assert.equal(await angle(),'1 / 8');
  await button('Undo').tap();
  await ready();
  assert.equal((await saved()).cursor,1);
  assert.equal(await angle(),'5 / 8');
  await button('Redo').tap();
  await ready();
  assert.equal((await saved()).cursor,2);
  assert.equal(await angle(),'1 / 8');
  await button('Rotate board right').tap();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await ready();
  await move('e4','d5',1,3);
  await ready();
  assert.equal(await angle(),'6 / 8','manual angle kept after capture');
  await measure('shared-capture-'+width);
  await options();
  await flip.tap();
  await options();
  await ready();
  assert.equal(await angle(),'2 / 8');
  await reopen(false);
  await options();
  assert.equal(await flip.getAttribute('aria-pressed'),'false');
  await options();
  await move('d8','d5',0,4);
  await ready();
  assert.equal(await angle(),'1 / 8');
  await move('g1','f3',0,5);
  await ready();
  assert.equal(await angle(),'1 / 8');
  const line=(await saved()).moves;
  await options();
  await prompt();
  await measure('handback-'+width);
  await confirm();
  assert.equal((await saved()).level,0);
  assert.equal(!!(await saved()).passAndPlay,false);
  await page.waitForFunction(()=>chessHero.field.wildboundChess.cursor===6);
  assert.deepEqual((await saved()).moves.slice(0,5),line);
  assert.equal(await angle(),'1 / 8');
  assert.equal(await page.locator('.wb-chess-rival strong').textContent(),'Hazel');
  await options();
  await prompt();
  await button('Cancel').tap();
  assert.equal(!!(await saved()).passAndPlay,false);
  await options();
  await button('New game').tap();
  await page.locator('.wb-chess-pass-play').tap();
  assert.equal((await saved()).passAndPlay,true);
  assert.equal((await saved()).cursor,0);
}
