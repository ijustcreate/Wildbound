const path=require('node:path')
const {BrowserWindow,ipcMain}=require('electron')
module.exports=function installFeedback(game,version,testDir){
 let panel,service,opening
 ipcMain.handle('wb-feedback-capture',async event=>{
   if(event.sender!==panel?.webContents||event.senderFrame!==panel.webContents.mainFrame||!event.sender.getURL().startsWith(service.origin+'/'))throw Error('Unknown window')
   const shot=await game.webContents.capturePage()
   if(shot.isEmpty())throw Error('Game image unavailable')
   return shot.toDataURL()
 })
 async function open(report,screen){
   if(panel&&!panel.isDestroyed()){
     panel.show();panel.focus()
     if(report)await panel.webContents.executeJavaScript("if(!document.querySelector('.bug-report-panel'))document.querySelector('.bugs-toolbar button:last-child')?.click()")
     return
   }
   service??=await require('./server.cjs').start(testDir,0)
   panel=new BrowserWindow({parent:game,width:1250,height:850,minWidth:760,minHeight:540,show:false,autoHideMenuBar:true,backgroundColor:'#101329',
     webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,preload:path.join(__dirname,'preload.cjs'),additionalArguments:['--wb-build='+version,'--wb-screen='+String(screen).slice(0,80)]}})
   panel.webContents.setAudioMuted(true)
   panel.webContents.setWindowOpenHandler(()=>({action:'deny'}))
   panel.webContents.on('will-navigate',e=>e.preventDefault())
   try{
     await panel.loadURL(service.origin+'/' + (report?'#report':''))
     if(!testDir)panel.show()
   }catch(e){panel.destroy();throw e}
 }
 ipcMain.handle('wb-feedback-open',async(event,report,screen)=>{
   if(event.sender!==game.webContents||event.senderFrame!==game.webContents.mainFrame)throw Error('Unknown game')
   opening??=open(report,screen).finally(()=>{opening=null})
   await opening
 })
 game.once('closed',()=>{service?.server.close();if(panel&&!panel.isDestroyed())panel.destroy()})
}
