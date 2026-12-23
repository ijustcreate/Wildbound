const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(
    path.join(root, 'node_modules/electron/dist/electron.exe'), [__filename, '--mute-audio'],
    {cwd: root, env, encoding: 'utf8', timeout: 180000}
  );
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  process.exit(result.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const appRoot = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.join(root, 'test-output/scooby-mystery-machine', process.env.WILDBOUND_REPORT || 'source');
fs.mkdirSync(out, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(out, 'profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => app.exit(1), 170000);
app.whenReady().then(async () => {
  const window = new BrowserWindow({show: false, width: 1080, height: 480,
    webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  try {
    await window.loadFile(path.join(appRoot, 'index.html'));
    await window.webContents.executeJavaScript('wildboundBoot.ready');
    const result = await window.webContents.executeJavaScript(`(async () => {
      window.requestAnimationFrame = () => 0;
      const {drawMysteryMachine, mysteryMachineScoobyPassenger} = await import('./src/mystery-machine-art.mjs');
      const canvas = document.createElement('canvas');
      canvas.width = 1080; canvas.height = 480;
      canvas.style.cssText = 'position:fixed;inset:0;width:1080px;height:480px';
      document.body.replaceChildren(canvas);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#35434a'; ctx.fillRect(0,0,1080,480);
      const pet = {id:99,kind:'scooby_doo',name:'Scooby-Doo',owner:1,ownerProfileId:'scooby-owner',
        hp:100,maxHp:100,damage:16,speed:150,step:0,state:'idle',ownerIdle:15,faceX:0,faceY:-1,
        moving:false,animationAction:'sit',equipment:{},inventory:[],mysteryMachineAboard:true};
      const driver = {id:1,vehicleId:'mystery-machine-test',profileId:'scooby-owner',hp:100,color:'#79c79c',npcQuests:{scoobyPet:{active:true}},scoobyPet:pet};
      const game = {time:14,players:[driver]};
      const headings = [Math.PI,3*Math.PI/4,Math.PI/2];
      const centers = [180,540,900];
      headings.forEach((heading,i) => {
        const vehicle = {id:driver.vehicleId,x:centers[i],y:260,w:65,h:102,heading,seats:{driver:driver.id},occupiedBy:driver.id,
          carryItem:'mystery_machine_key'};
        if(mysteryMachineScoobyPassenger(vehicle,game,'front')!==pet) throw Error('Scooby missing from front passenger seat');
        drawMysteryMachine(ctx,game,vehicle);
        ctx.fillStyle='#f1e7ca';ctx.font='14px sans-serif';ctx.textAlign='center';
        ctx.fillText(['front','front three-quarter','side'][i],centers[i],430);
      });
      if(mysteryMachineScoobyPassenger({id:driver.vehicleId,seats:{driver:1,front:2}},game,'front')!==null)
        throw Error('Scooby overlaps an occupied passenger seat');
      if(mysteryMachineScoobyPassenger({id:driver.vehicleId,seats:{driver:2}},game,'front')!==null)
        throw Error('Scooby rides with another driver');
      return {canvas:canvas.toDataURL('image/png'),checks:5};
    })()`);
    const image = Buffer.from(result.canvas.split(',')[1], 'base64');
    fs.writeFileSync(path.join(out, 'passenger-seat-review.png'), image);
    if (errors.length) throw Error(errors.join('\n'));
    console.log(JSON.stringify({checks:result.checks,rendererErrors:errors.length,image:path.join(out,'passenger-seat-review.png')}));
  } catch (error) {
    console.error(error.stack || error);
    app.exitCode = 1;
  } finally {
    clearTimeout(deadline);
    window.destroy();
    app.quit();
  }
});
