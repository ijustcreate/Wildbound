const {contextBridge,ipcRenderer}=require("electron")
const argument=name=>process.argv.find(x=>x.startsWith(name+"="))?.slice(name.length+1)
contextBridge.exposeInMainWorld("wildbound",{
 version:argument('--wb-build'), screen:argument('--wb-screen'),
 capture:()=>ipcRenderer.invoke('wb-feedback-capture'),
 recording:active=>ipcRenderer.invoke('wb-feedback-recording',active)
})
