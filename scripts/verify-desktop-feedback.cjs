const assert=require('node:assert/strict')
const path=require('node:path')
const {BrowserWindow}=require('electron')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function wait(test){
 for(let n=0;n<120;n++){if(await test())return;await delay(100)}
 throw Error('Timed out: '+String(test))
}
module.exports=async({window,app})=>{
 try{
 const game=js=>window.webContents.executeJavaScript(js)
 await game("window.wildboundBoot.ready")
 assert(window.webContents.isAudioMuted())
 assert(await game(`(()=>{
 const fab=document.querySelector('#wildbound-bug')
 if(!fab.hidden)throw Error('Launcher should default off')
 const dialog=document.getElementById("pause-dialog")
 dialog.showModal()
 document.getElementById("pause-dev").click()
 const toggle=dialog.querySelector('[data-debug="feedback-toggle"]')
 toggle.click()
 if(toggle.getAttribute('aria-pressed')!=='true')throw Error('Toggle')
 dialog.querySelector('.debug-close').click()
 dialog.close()
 return fab.getBoundingClientRect().width>0
 })()`))
 console.log('Toggle passed')
 await game("document.getElementById('wildbound-bug').click()")
 let panel
 await wait(()=>panel=BrowserWindow.getAllWindows().find(w=>w.getParentWindow()===window&&w.webContents.getURL().startsWith('http:')))
 assert(panel.webContents.isAudioMuted())
 const ui=js=>panel.webContents.executeJavaScript(js)
 await wait(()=>ui("!!document.querySelector('.bug-report-panel')"))
 console.log('Report opened')
 await ui(`document.querySelector('.bug-evidence-actions button').click()`)
 await wait(()=>ui("!!document.querySelector('.bug-thumbnails img')"))
 for(const [i,kind] of ['Bug','Feature request','Feedback'].entries()){
   if(i)await ui('document.querySelectorAll(".bugs-toolbar .primary")['+(i-1)+'].click()')
   await wait(()=>ui("document.querySelector('.bug-report-panel [aria-selected=true]')?.textContent==="+JSON.stringify(kind)))
   await ui(`(()=>{
     const input=document.querySelector('.bug-report-panel input')
     Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Sample '+${i})
     input.dispatchEvent(new Event('input',{bubbles:true}))
   })()`)
   await ui("document.querySelector('.bug-report-footer .primary').click()")
   await wait(()=>ui("!document.querySelector('.bug-report-panel')"))
 }
 const db=require('../feedback/tasks.cjs').store(path.join(app.getPath('userData'),'feedback'))
 const data=db.read()
 assert.equal(data.bugs.length,3)
 assert.match(data.bugs[2].evidence[0].dataUrl,/^data:image/)
 assert(data.bugs[2].diagnostics.version)
 assert(data.bugs[0].tags.includes('feedback'))
 assert(data.bugs[1].tags.includes('feature'))
 console.log('Three forms and game screenshot passed')
 await ui("const s=document.querySelector('.bug-row-status');s.value='ready-for-test';s.dispatchEvent(new Event('change',{bubbles:true}))")
 await wait(()=>db.read().bugs[0].status==='ready-for-test')
 panel.destroy()
 await window.loadFile('index.html')
 await game('window.wildboundBoot.ready')
 assert(await game("!document.getElementById('wildbound-bug').hidden"))
 await game("document.getElementById('pause-dev').click();document.querySelector('[data-debug=feedback-catalogue]').click()")
 await wait(()=>panel=BrowserWindow.getAllWindows().find(w=>w.getParentWindow()===window&&w.webContents.getURL().startsWith('http:')))
 await wait(()=>ui("document.querySelectorAll('.bug-row').length===3"))
 assert(!await ui("!!document.querySelector('.bug-report-panel')"))
 console.log('Status, persistence and catalogue passed')
 app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
}
