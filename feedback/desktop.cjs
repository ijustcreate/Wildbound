const path=require('node:path')
const {BrowserWindow,ipcMain}=require('electron')
module.exports=function installFeedback(game,version,testDir){
 let panel,service,opening
 function checkPanel(event){
   if(event.sender!==panel?.webContents||event.senderFrame!==panel.webContents.mainFrame||!event.sender.getURL().startsWith(service.origin+'/'))throw Error('Unknown window')
 }
 let previous
 function restore(){
   if(!previous || panel.isDestroyed())return
   panel.setMinimumSize(760,540)
   const bounds=previous.bounds
   panel.setBounds(bounds)
   // Fractional Windows scaling can add a pixel on every round trip.
   const actual=panel.getBounds()
   if(actual.width!==bounds.width || actual.height!==bounds.height){
     panel.setBounds({...bounds,width:2*bounds.width-actual.width,height:2*bounds.height-actual.height})
   }
   if(previous.maximized)panel.maximize()
   previous=null
   panel.webContents.setBackgroundThrottling(true)
   if(!testDir)panel.show()
 }
 ipcMain.handle('wb-feedback-recording',(event,active)=>{
   checkPanel(event)
   if(!active)return restore()
   if(previous)return
   previous={bounds:panel.isMaximized()?panel.getNormalBounds():panel.getBounds(),maximized:panel.isMaximized()}
   if(previous.maximized)panel.unmaximize()
   const {x,y,width}=game.getBounds()
   panel.setMinimumSize(360,110)
   panel.setBounds({x:x+Math.max(0,width-410),y:y+8,width:400,height:120})
   panel.webContents.setBackgroundThrottling(false)
   if(!testDir)game.focus()
 })
 ipcMain.handle('wb-feedback-capture',async event=>{
   checkPanel(event)
   const shot=await game.webContents.capturePage()
   if(shot.isEmpty())throw Error('Game image unavailable')
   return shot.toDataURL()
 })
 async function open(report,screen){
   if(panel&&!panel.isDestroyed()){
     panel.show();panel.focus()
     if(report)await panel.webContents.executeJavaScript("if(!document.querySelector('.bug-report-panel'))document.querySelector('.bugs-toolbar .new-bug')?.click()")
     return
   }
   service??=await require('./server.cjs').start(testDir,0)
   panel=new BrowserWindow({parent:game,width:1250,height:850,minWidth:760,minHeight:540,show:false,autoHideMenuBar:true,backgroundColor:'#101329',
     webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,preload:path.join(__dirname,'preload.cjs'),additionalArguments:['--wb-build='+version,'--wb-screen='+String(screen).slice(0,80)]}})
   panel.webContents.setAudioMuted(true)
   panel.on('closed',()=>{previous=null})
   panel.webContents.on('did-start-loading',restore)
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
