const key='wildbound.feedback.launcher'
let launch,button
export function mountFeedback(getScreen){
 if(!window.desktop?.openFeedback)return
 launch=report=>window.desktop.openFeedback(report,getScreen()).catch(error=>window.alert('Could not open feedback. '+error.message))
 button=document.createElement('button')
 button.type='button'
 button.id='wildbound-bug'
 button.title='Report a bug · Drag to move'
 button.setAttribute('aria-label','Report a bug')
 button.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"><rect x="6" y="7" width="12" height="14" rx="6"/><path d="M9 7V5a3 3 0 0 1 6 0v2M6 10 3 7M18 10l3-3M6 14H2m16 0h4M7 18l-4 3m14-3 4 3M12 21V11"/></svg>'
 button.style.cssText='position:fixed;z-index:2147483600;width:42px;height:42px;min-width:0;min-height:0;padding:0;border-radius:50%;background:linear-gradient(135deg,#ac425a,#762c43);border:1px solid #ed7a86;color:white;box-shadow:0 4px 14px #0007;touch-action:none;cursor:grab;pointer-events:auto;line-height:0'
 let drag,moved=false
 const place=(x,y)=>{
   button.style.left=Math.max(4,Math.min(innerWidth-46,x))+'px'
   button.style.top=Math.max(4,Math.min(innerHeight-46,y))+'px'
 }
 function restore(){
   const [x,y]=(localStorage.getItem(key+'.position')||'').split(',').map(Number)
   place(x||innerWidth-62,y||innerHeight-70)
   button.hidden=localStorage.getItem(key)!=='on'
   button.style.display=button.hidden?'none':'block'
 }
 button.onpointerdown=e=>{
   e.stopPropagation()
   moved=false
   drag={x:e.clientX,y:e.clientY,left:button.offsetLeft,top:button.offsetTop}
   button.setPointerCapture(e.pointerId)
 }
 button.onpointermove=e=>{
   if(!drag)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.hypot(dx,dy)>4)moved=true
   if(moved)place(drag.left+dx,drag.top+dy)
 }
 button.onlostpointercapture=()=>{
   drag=null
   if(moved)localStorage.setItem(key+'.position',[button.offsetLeft,button.offsetTop].join(','))
 }
 button.onclick=e=>{e.stopPropagation();if(!moved||!e.detail)launch(true);moved=false}
 window.addEventListener('resize',restore)
 document.body.append(button)
 restore()
}
export function feedbackControls(group){
 if(!launch)return
 const toggle=document.createElement('button'),catalogue=document.createElement('button')
 toggle.type=catalogue.type='button'
 toggle.dataset.debug='feedback-toggle'
 catalogue.dataset.debug='feedback-catalogue'
 const sync=()=>{
   toggle.setAttribute('aria-pressed',String(!button.hidden))
   toggle.textContent='Floating bug button · '+(button.hidden?'OFF':'ON')
 }
 toggle.onclick=()=>{
   button.hidden=!button.hidden
   button.style.display=button.hidden?'none':'block'
   localStorage.setItem(key,button.hidden?'off':'on')
   sync()
 }
 sync()
 catalogue.textContent='Open tasks & feedback'
 catalogue.onclick=()=>launch(false)
 group.append(toggle,catalogue)
}
