const path = require('node:path');
const {fork} = require('node:child_process');
const {ipcMain} = require('electron');

// Keep SDL's Windows event loop separate from Chromium's Xbox and other
// gamepad readers.
function installWindowsGamepads(window) {
  const contents = window.webContents;
  const reader = fork(path.join(__dirname, 'windows-gamepad-reader.cjs'), {
    windowsHide: true,
    env: {...process.env, ELECTRON_RUN_AS_NODE: '1'},
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  });
  let ready = false;
  let pads = [];
  function publish() {
    if (ready && !contents.isDestroyed()) contents.send('native-gamepads', pads);
  }
  function rendererListening(event) {
    if (event.sender !== contents) return;
    ready = true;
    publish();
  }

  reader.on('message', state => {
    pads = state;
    publish();
  });
  reader.on('error', error => console.warn('Nintendo controller reader:', error.message));
  reader.on('exit', () => {
    pads = [];
    publish();
  });
  function rumble(event,index,strong,weak,duration){
    if(event.sender!==contents||!ready||!reader.connected||!Number.isInteger(index)||!pads.some(p=>p.index===index&&p.hasRumble))return;
    if(![strong,weak,duration].every(Number.isFinite))return;
    reader.send({type:'rumble',index,strong:Math.max(0,Math.min(1,strong)),weak:Math.max(0,Math.min(1,weak)),duration:Math.max(0,Math.min(250,Math.round(duration)))});
  }
  ipcMain.on('native-gamepad-rumble',rumble);
  ipcMain.on('native-gamepads-ready', rendererListening);
  window.once('closed', () => {
    ready = false;
    ipcMain.removeListener('native-gamepads-ready', rendererListening);
    ipcMain.removeListener('native-gamepad-rumble',rumble);
    reader.kill();
  });
}

module.exports = {installWindowsGamepads};
