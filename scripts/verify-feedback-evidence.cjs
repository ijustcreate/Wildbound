const assert = require('node:assert/strict')

module.exports = async function verifyEvidence(panel, wait) {
  async function snap(name) {
    await new Promise(r=>setTimeout(r,200))
    require('node:fs').writeFileSync('test-output/'+name+'.png',(await panel.webContents.capturePage()).resize({width:Math.min(panel.getSize()[0],840)}).toPNG())
  }
  const ui = js => panel.webContents.executeJavaScript(js)
  const until = js => wait(() => ui(js))
  await ui(`
    window.findButton = label => [...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label)
    window.fieldValue = (el,value) => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value)
      el.dispatchEvent(new Event('input',{bubbles:true}))
    }
    window.pointerAt = (el,type,x,y) => {
      const r=el.getBoundingClientRect()
      el.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:r.x+r.width*x,clientY:r.y+r.height*y}))
    }
    document.querySelector('.bug-attachment-edit').click()
  `)
  await until("!!document.querySelector('.annotation-canvas-wrap canvas:not(.loading)')")
  await ui("findButton('Text').click()")
  await until("!!document.querySelector('.annotation-preview')")
  await ui(`
    window.layer=document.querySelector('.annotation-preview')
    window.textInput=document.querySelector('.annotation-entry textarea')
    window.pixel=(canvas,x,y)=>[...canvas.getContext('2d').getImageData(x,y,1,1).data]
    fieldValue(document.querySelector('.annotation-toolbar input[type=color]'),'#00ff00')
    fieldValue(document.querySelector('[aria-label=Size]'),'48')
    fieldValue(textInput,'Label')
    pointerAt(layer.previousElementSibling,'pointerdown',.2,.2)
  `)
  assert.equal(await ui("pixel(layer,layer.width*.2+2,layer.height*.2+2)[3]"),0)
  await ui("findButton('Place text').click()")
  assert(await ui("layer.previousElementSibling.getContext('2d').getImageData(0,0,layer.width,layer.height).data.some((v,i)=>i%4===1&&v===255)"))
  await ui("findButton('Pen').click()")
  assert.equal(await ui("document.querySelector('.annotation-thickness b').textContent"),'6px')
  await ui("findButton('Text').click()")
  await ui("document.querySelector('.annotation-toolbar input[type=checkbox]').click()")
  await ui(`
    fieldValue(document.querySelector('[aria-label="Background color"]'),'#123456')
    fieldValue(document.querySelector('.annotation-entry textarea'),'Second')
    pointerAt(document.querySelector('.annotation-canvas-wrap canvas'),'pointerdown',.5,.5)
  `)
  await new Promise(r=>setTimeout(r,500))
  await snap('wb-text')
  panel.setSize(780,560)
  await snap('wb-small')
  assert(await ui("document.querySelector('.annotation-editor').getBoundingClientRect().right<=innerWidth"))
  await ui("findButton('Save annotation').click()")
  assert.deepEqual(await ui(`(async()=>{
    const image=document.querySelector('.bug-thumbnails img')
    await image.decode()
    const c=document.createElement('canvas')
    c.width=image.naturalWidth;c.height=image.naturalHeight
    c.getContext('2d').drawImage(image,0,0)
    return pixel(c,c.width*.5+2,c.height*.5+2)
  })()`),[18,52,86,255])
  console.log('Saved text, color, background and pen settings passed')
  await ui("findButton('Add GIF').scrollIntoView({block:'center'})")
  await snap('wb-buttons')
  assert(await ui("findButton('Screenshot').getBoundingClientRect().top===findButton('Add GIF').getBoundingClientRect().top"))
  const original=panel.getSize()
  for(const cancel of [true,false]){
    await ui("findButton('Add GIF').click()")
    await until("!!findButton('Record')")
    await snap('wb-selector')
    const r=await ui("document.querySelector('.gif-region canvas').getBoundingClientRect().toJSON()")
    for(const [type,t] of [['mouseDown',.2],['mouseMove',.7],['mouseUp',.7]]){
      panel.webContents.sendInputEvent({type,x:Math.round(r.x+t*r.width),y:Math.round(r.y+t*r.height),button:'left',clickCount:1})
    }
    await until("parseFloat(document.querySelector('.gif-region div').style.width)<60")
    await ui("findButton('Record').click()")
    await until("findButton('Stop')?.disabled===false")
    assert(panel.getSize()[0]<500)
    await snap('wb-compact')
    await ui(cancel?"document.querySelector('.gif-panel .secondary').click()":"findButton('Stop').click()")
    await wait(()=>panel.getSize().every((size,i)=>Math.abs(size-original[i])<=1))
    if(cancel){
      assert.equal(await ui("document.querySelectorAll('.bug-thumbnails img').length"),1)
      continue
    }
    await until("!!document.querySelector('.gif-panel img')?.naturalWidth")
    assert(await ui(`(async()=>{
      const data=Uint8Array.from(atob(document.querySelector('.gif-panel img').src.split(',')[1]),c=>c.charCodeAt(0))
      const decoder=new ImageDecoder({data,type:'image/gif'})
      await decoder.tracks.ready
      return decoder.tracks.selectedTrack.frameCount>=2 && decoder.tracks.selectedTrack.repetitionCount===Infinity
    })()`))
    await ui("findButton('Attach GIF').click()")
    await until("!!document.querySelector('.bug-thumbnails img[src^=\"data:image/gif\"]')")
  }
  console.log('Region, cancel, restore, GIF animation and attachment passed')
}
