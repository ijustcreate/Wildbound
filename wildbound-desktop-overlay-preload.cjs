const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nothingOverlay', {
  onPaint: callback => ipcRenderer.on('wildbound-nothing:paint', (_event, frame) => callback(frame)),
  onCancelPointer: callback => {
    ipcRenderer.on('wildbound-nothing:cancel-pointer', () => callback());
  },
  pointer: event => ipcRenderer.send('wildbound-nothing:pointer', event),
});
