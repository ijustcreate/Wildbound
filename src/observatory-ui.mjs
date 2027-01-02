import {fieldGuide} from './observatory-guide.mjs';
import {fieldGuideDetails} from './observatory-node-details.mjs';
import {meteorFrame,witnessMeteor} from './observatory-meteors.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
import {controllerButtonNames} from './controls.mjs';
import {openControllerKeyboard} from './controller-keyboard.mjs';
import {expeditionPlayers,expeditionRoom} from './expedition-player-layers.mjs';
import {OBSERVATORY_REFERENCE_SITE,observeSky,visibleSkyLessons} from './observatory-sky.mjs';
import {renderObservatoryEyepiece,makeEyepieceProjection,rotatedLensPoint,northRimPoint} from './observatory-eyepiece.mjs';
import {deviceSkyOrientation,motionOffsets,motionAim,smoothMotionAim,shortestAngle} from './observatory-motion-view.mjs';
import {OBSERVATORY_LOCATIONS} from './observatory-locations.mjs';
import {observatoryLocalDate,observatoryPreviewInstant} from './observatory-clock.mjs';
import {createObservatoryDatePicker,dateInObservatoryRange,OBSERVATORY_DATE_MIN,OBSERVATORY_DATE_MAX} from './observatory-date-picker.mjs';

const locationKey='wildbound-observatory-location';
const reference={...OBSERVATORY_REFERENCE_SITE,id:'highlands',label:'Hogwarts Highlands',timeZone:'Europe/London'};
const presets=new Map(OBSERVATORY_LOCATIONS.map(site=>[site.id,site]));
// Keep canonical location objects untouched; only sort the displayed choices.
const cityOrder=new Intl.Collator('en',{sensitivity:'base'});
const cityChoices=[...OBSERVATORY_LOCATIONS].sort((a,b)=>cityOrder.compare(a.label,b.label)||cityOrder.compare(a.id,b.id));
presets.set(reference.id,reference);
const bezelArt=new URL('../assets/astronomy/telescope-bezel.png',import.meta.url).href;
const hour=60*60*1000;
const wide=84, narrow=14;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const wrap=v=>((v%360)+360)%360;
const cardinals=['N','NE','E','SE','S','SW','W','NW'];
const timeFormat=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC'});
const deviceTimeFormat=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const cityTimeFormats=new Map();
let skyCache, active, volatileLocation;

export const observatoryViewer=g=>active?.dialog.open&&active.game===g?active.owner:null;

export function observatoryPartnerCanMove(g,dialog,device) {
 const owner=observatoryViewer(g);
 if(!owner||dialog!==active.dialog||device===owner.device)return false;
 const partner=expeditionPlayers(g).find(player=>player.device===device);
 return !!partner&&expeditionRoom(g,partner)!==expeditionRoom(g,owner);
}

function coordinates(saved) {
 const latitude=Number(saved?.latitude),longitude=Number(saved?.longitude);
 if(saved?.latitude==null||saved?.longitude==null||saved.latitude===''||saved.longitude===''||
    !Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
 return {latitude,longitude,height:Number.isFinite(saved.height)?saved.height:0,
  label:saved.label==='Device location'?'Device location':'Custom coordinates'};
}

function savedLocation() {
 if(volatileLocation)return volatileLocation;
 try{
  const saved=JSON.parse(globalThis.localStorage?.getItem(locationKey)||'null');
  return presets.get(saved?.id)||coordinates(saved);
 }catch{return null;}
}

function saveLocation(site) {
 volatileLocation=site;
 try{globalThis.localStorage?.setItem(locationKey,JSON.stringify(site));}
 catch{/* The current session still has the chosen site. */}
}

function getSky(site, instant=Date.now()) {
 const timestamp=Math.floor(instant/2000)*2000;
 if(skyCache?.site.latitude===site.latitude&&skyCache.site.longitude===site.longitude&&skyCache.site.height===site.height&&skyCache.timestamp===timestamp)return skyCache.sky;
 const sky=observeSky({...site,date:new Date(timestamp),apparent:true});
 skyCache={site,timestamp,sky};
 return sky;
}

function formatTime(date,site) {
 if(site.label==='Device location')return deviceTimeFormat.format(date);
 if(!site.timeZone)return `${timeFormat.format(date)} UTC`;
 if(!cityTimeFormats.has(site.timeZone))cityTimeFormats.set(site.timeZone,new Intl.DateTimeFormat(undefined,{
  year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:site.timeZone,
 }));
 return cityTimeFormats.get(site.timeZone).format(date);
}
const compass=az=>cardinals[Math.round(wrap(az)/45)%8];
const skyPhase=sky=>sky.sun.alt>=0?'Daylight':sky.sun.alt>-6?'Twilight':sky.sun.alt>-18?'Astronomical twilight':'Night';
const hemisphere=(n,positive,negative)=>`${Math.abs(n).toFixed(2)}° ${n<0?negative:positive}`;
const formatSite=site=>`${hemisphere(site.latitude,'N','S')} · ${hemisphere(site.longitude,'E','W')}`;
const observingInstant=state=>state.previewInstant??Date.now()+state.offset;
const siteTimeZone=site=>site.timeZone||(site.label==='Device location'?deviceTimeFormat.resolvedOptions().timeZone:'UTC');

export function observatoryLessonState() {
 const site=savedLocation()||reference,sky=getSky(site);
 const lessons=visibleSkyLessons(sky,{limit:10}).map(row=>({...row,altitude:row.alt,azimuth:row.az,lesson:row.description}));
 return {locationLabel:site.label,timeLabel:formatTime(sky.date,site),daylight:sky.sun.alt>-6,
  constellations:lessons.filter(row=>row.kind==='constellation').slice(0,4),bodies:lessons.filter(row=>row.kind!=='constellation').slice(0,3)};
}

function el(tag,cls,text='') {
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text)node.textContent=text;
 return node;
}

function button(action,label,press,title) {
 const node=el('button','',label);
 node.type='button';node.dataset.observatoryAction=action;
 if(title){node.title=title;node.setAttribute('aria-label',title);}
 node.onclick=press;
 return node;
}

const aboveHorizon=record=>record?.alt>0;
function initialView(state) {
 const sky=getSky(state.site,observingInstant(state));
 const constellations=visibleSkyLessons(sky,{limit:24}).filter(row=>row.kind==='constellation');
 const target=constellations.find(row=>row.alt>=18&&row.alt<=42)||constellations[0]||
  (aboveHorizon(sky.moon)?sky.moon:null);
 state.az=wrap(target?.az??sky.sun.az+82);
 state.alt=clamp(target?.alt??26,14,40);
 state.fov=wide;
 return sky;
}


function motionScreenAngle() {
 return Number(window.screen?.orientation?.angle??window.orientation??0)||0;
}
function motionStatus(state,message) {
 if(message.startsWith('Motion')&&state.motion&&(state.previewInstant!==null||state.offset!==0))message+=' · preview sky';
 if(state.motionStatus.textContent!==message)state.motionStatus.textContent=message;
}
function stopMotion(state,message='Manual view') {
 const motion=state.motion;
 if(motion?.listener) {
  window.removeEventListener('deviceorientation',motion.listener);
  window.removeEventListener('deviceorientationabsolute',motion.listener);
  clearTimeout(motion.timeout);
 }
 state.motion=null;state.roll=0;state.lastPaint=-Infinity;
 state.motionButton?.setAttribute('aria-pressed','false');
 if(state.motionButton)state.motionButton.textContent='Motion View';
 if(state.motionCalibrate)state.motionCalibrate.hidden=true;
 if(state.motionStatus)motionStatus(state,message);
}
async function startMotion(state) {
 if(state.motion){stopMotion(state);return;}
 const Orientation=window.DeviceOrientationEvent;
 if(!Orientation){motionStatus(state,'Motion sensors unavailable. Drag to look.');return;}
 if(!state.dialog.open)return;
 const motion={sample:null,offset:null,anchor:{az:state.az,alt:state.alt},last:0,absoluteAt:0};
 state.motion=motion;state.motionButton.setAttribute('aria-pressed','true');state.motionButton.textContent='Turn motion off';
 motionStatus(state,'Waiting for phone orientation…');
 try {
  if(typeof Orientation.requestPermission==='function') {
   const permission=await Orientation.requestPermission(true);
   if(state.motion!==motion||!state.dialog.open)return;
   if(permission!=='granted'){stopMotion(state,'Motion permission denied. Drag to look.');return;}
  }
 } catch {
  if(state.motion===motion)stopMotion(state,'Motion permission unavailable. Drag to look.');
  return;
 }
 if(state.motion!==motion||!state.dialog.open)return;
 motion.listener=event=>{
  if(state.motion!==motion||!state.dialog.open)return;
  const now=performance.now();
  const sample=deviceSkyOrientation(event,motionScreenAngle(),motion.sample?.az??state.az);
  if(!sample)return;
  if(!sample.absolute&&now-motion.absoluteAt<850&&motion.absoluteAt>0)return;
  if(sample.absolute)motion.absoluteAt=now;
  if(!motion.sample||motion.sample.absolute!==sample.absolute) {
   motion.offset=motionOffsets(sample,motion.sample?{az:state.az,alt:state.alt}:motion.anchor);
   if(!motion.sample)Object.assign(state,motionAim(sample,motion.offset));
  }
  motion.sample=sample;motion.last=now;
  state.motionCalibrate.hidden=false;
  const quality=sample.accuracy!==null?' · ±'+Math.round(sample.accuracy)+'° compass':'';
  motionStatus(state,sample.absolute?(motion.calibrated?'Motion · manually calibrated': 'Motion · '+sample.source+' (approx.)'+quality):
    'Motion · relative heading; drag to align a known star');
 };
 window.addEventListener('deviceorientation',motion.listener);
 window.addEventListener('deviceorientationabsolute',motion.listener);
 motion.timeout=setTimeout(()=>{
  if(state.motion===motion&&!motion.sample)stopMotion(state,'No motion readings. Drag to look.');
 },3000);
}
function calibrateMotion(state) {
 const motion=state.motion;
 if(!motion?.sample)return;
 // Reset the manually applied offsets to the native sensor heading. For a
 // relative-only sensor retain its established heading but restore tilt.
 motion.offset=motionOffsets(motion.sample,{az:state.az,alt:state.alt});
 motion.calibrated=false;
 Object.assign(state,motionAim(motion.sample,motion.offset));
 motionStatus(state,motion.sample.absolute?'Motion · compass recentered (approx.)':'Motion · heading held, tilt recentered; drag to align');
 state.lastPaint=-Infinity;
}
function tickMotion(state,dt,now) {
 const motion=state.motion;
 if(!motion?.sample)return;
 if(now-motion.last>2800){
  stopMotion(state,'Motion signal lost. Drag to look or retry.');return;
 }
 if(state.settings.hidden&&state.guide.hidden)
  Object.assign(state,smoothMotionAim({az:state.az,alt:state.alt,roll:state.roll||0},motionAim(motion.sample,motion.offset),dt));
}
function adjustMotion(state,az,alt) {
 if(!state.motion?.sample)return;
 const motion=state.motion;
 motion.offset={az:shortestAngle(motion.sample.az,az),alt:alt-motion.sample.alt};
 motion.calibrated=true;
 motionStatus(state,motion.sample.absolute?'Motion · manually calibrated':'Motion · relative heading calibrated');
}

function pan(state,horizontal,vertical) {
 state.az=wrap(state.az+horizontal);
 state.alt=clamp(state.alt+vertical,0,90);
 if(horizontal||vertical)adjustMotion(state,state.az,state.alt);
}

function zoom(state,steps) {
 state.fov=clamp(state.fov*Math.exp(steps*.18),narrow,wide);
}

function frame(state,now) {
 if(!state.dialog.open||state!==active)return;
 const dt=clamp((now-state.tick)/1000,0,.05);
 state.tick=now;
 state.frame=requestAnimationFrame(time=>frame(state,time));
 if(state.dialog.dataset.mode==='location')return;
 const armed=state.keys;
 const sx=+(armed.has('ArrowRight')||armed.has('KeyD'))-+(armed.has('ArrowLeft')||armed.has('KeyA'));
 const sy=+(armed.has('ArrowUp')||armed.has('KeyW'))-+(armed.has('ArrowDown')||armed.has('KeyS'));
 const rate=state.fov*.85;
 pan(state,sx*dt*rate,sy*dt*rate);
 tickMotion(state,dt,now);
 if(now-state.lastPaint>=30){
  state.lastPaint=now;
  const sky=getSky(state.site,observingInstant(state));
  const held=state.settings.hidden&&(state.keys.has('KeyI')||state.atlasButton||state.atlasPointer);
  const elapsed=Math.min(.15,(now-(state.atlasTick??now))/1000);
  state.atlasTick=now;
  state.atlasOpacity=clamp((state.atlasOpacity||0)+(held?1:-1)*elapsed*3,0,1);
  const weatherVisible=state.settings.hidden&&!document.hidden;
  const {target,constellation,impact}=renderObservatoryEyepiece(state.canvas,sky,{
   az:state.az,alt:state.alt,fov:state.fov,time:now/1000,showLines:state.lines,reducedMotion:cameraSettings().reducedMotion,
   meteor:weatherVisible?meteorFrame(state.game.trainTest,sky):null,atlasOpacity:state.atlasOpacity,
   illustratedBezel:state.bezel.complete&&state.bezel.naturalWidth>0,roll:state.roll||0,
  });
  if(impact&&weatherVisible)witnessMeteor(state.game,state.owner);
  const preview=state.previewInstant!==null||state.offset!==0;
  state.time.textContent=`${formatTime(sky.date,state.site)} · ${skyPhase(sky)}${preview?' · Preview':''}`;
  const north=northRimPoint(state.az,state.roll||0);
  state.northMarker.style.left=north.x+'%';state.northMarker.style.top=north.y+'%';
  const heading=`${compass(state.az)} ${Math.round(state.az)%360}°`;
  state.heading.textContent=`${heading} · Alt ${Math.round(state.alt)}°`;
  state.view.textContent=`${heading} · Alt ${Math.round(state.alt)}° · ${Math.round(state.fov)}° field · ${(wide/state.fov).toFixed(1)}×`;
  if(constellation?.symbol)constellation.name=sky.constellations.find(c=>c.id===constellation.symbol)?.name||constellation.name;
  state.selection={target,constellation};
  const aim=[target?.name,target?.constellation||constellation?.name].filter(Boolean).join('\n');
  state.aim.textContent=aim;
  state.aim.hidden=!aim;
  const record=target||constellation;
  const details=record?.kind==='planet'&&record.constellation?` · ${record.constellation}`:'';
  const caption=record?.name?record.name+details:'Sweep the sky';
  state.target.textContent=target&&constellation&&target.name!==constellation.name?`${caption} · ${constellation.name}`:caption;
  state.target.classList.toggle('has-target',!!record?.name);
 }
}

function revealCity(state,item) {
 if(!item)return;
 const list=state.cityList,box=list.getBoundingClientRect(),row=item.getBoundingClientRect();
 const top=box.top+list.clientTop+2,bottom=box.top+list.clientTop+list.clientHeight-2;
 // Move only the inner list. Keep the title, more-options button and footer
 // in place, including when RetSurf does not auto-pan focused descendants.
 if(row.top<top)list.scrollTop+=row.top-top;
 else if(row.bottom>bottom)list.scrollTop+=row.bottom-bottom;
}
function focusCity(state,item) {
 if(!item)return;
 item.focus({preventScroll:true});
 for(const city of state.cityButtons)city.classList.toggle('is-city-focused',city===item);
 revealCity(state,item);
}
function locationFocus(state,key) {
 const seats=state.cityButtons;
 const focused=document.activeElement;
 const index=seats.indexOf(focused);
 if(key==='Home'||key==='End'){
  focusCity(state,seats[key==='Home'?0:seats.length-1]);return true;
 }
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[key];
 if(delta===undefined)return false;
 if(index>=0){
  if(index+delta<0)state.close.focus();
  else if(index+delta>=seats.length)state.more.focus();
  else focusCity(state,seats[index+delta]);
 }else{
  const controls=[...state.dialog.querySelectorAll('button:not(:disabled),input')]
   .filter(node=>!node.closest('[hidden]')&&!seats.includes(node));
  const activeIndex=controls.indexOf(focused);
  if(focused===state.close&&delta>0)focusCity(state,seats[0]);
  else if(focused===state.more&&delta<0)focusCity(state,seats.at(-1));
  else controls[clamp(activeIndex+Math.sign(delta),0,controls.length-1)]?.focus();
 }
 return true;
}

function closeGuide(state) {
 state.guide.hidden=true;state.guideSelection=null;state.guideCopy=null;state.guideRepeat=null;
 state.canvas.focus({preventScroll:true});
}
function focusGuideButton(state,node){
 if(!node)return;
 for(const item of state.guideButtons||[])item.classList.toggle('is-guide-focused',item===node);
 node.focus({preventScroll:true});
}
function guideNavigate(state,key){
 const list=state.guideButtons||[],copy=state.guideCopy;
 const index=Math.max(0,list.indexOf(document.activeElement));
 if(key==='ArrowLeft'||key==='ArrowRight'){
  const step=key==='ArrowLeft'?-1:1;
  focusGuideButton(state,list[(index+step+list.length)%list.length]);return true;
 }
 const steps={ArrowUp:-52,ArrowDown:52,PageUp:-(copy?.clientHeight||0)*.8,PageDown:(copy?.clientHeight||0)*.8};
 if(key==='Home'||key==='End'){
  if(copy)copy.scrollTop=key==='Home'?0:copy.scrollHeight;return true;
 }
 if(!(key in steps))return false;
 if(copy&&copy.scrollHeight>copy.clientHeight+1)copy.scrollTop+=steps[key];
 else if(list.length>1)focusGuideButton(state,list[(index+Math.sign(steps[key])+list.length)%list.length]);
 return true;
}
function showGuidePage(state,detail=false){
 const selected=state.guideSelection;
 if(!selected)return;
 const info=detail?fieldGuideDetails(selected.target,selected.constellation):fieldGuide(selected.target,selected.constellation);
 if(!info)return;
 const title=el('h3','',info.title);title.id='observatory-guide-title';
 const copy=state.guideCopy=el('div','observatory-guide-copy');
 copy.setAttribute('role','region');copy.setAttribute('aria-label',detail?'Detailed reading':'Object summary');copy.tabIndex=0;
 if(info.subtitle)copy.append(el('strong','observatory-guide-subtitle',info.subtitle));
 if(info.body)for(const part of String(info.body).split(/\n+/).filter(Boolean))copy.append(el('p','',part));
 if(info.facts?.length){
  const list=el('ol','');list.append(...info.facts.map(fact=>el('li','',fact)));copy.append(list);
 }
 if(info.source)copy.append(el('small','observatory-guide-source',info.source));
 if(detail&&info.sourceLinks?.length){
  const references=el('p','observatory-guide-references','References: '+info.sourceLinks.map(link=>link.label).filter(Boolean).join(' · '));copy.append(references);
 }
 const actions=el('div','observatory-guide-actions'),back=button('guide-close','Back to telescope',()=>closeGuide(state));
 const more=detail?null:button('guide-more','More information',()=>showGuidePage(state,true));
 state.guideButtons=more?[more,back]:[back];
 actions.append(...state.guideButtons);
 for(const item of state.guideButtons)item.addEventListener('focus',()=>{for(const b of state.guideButtons)b.classList.toggle('is-guide-focused',b===item);});
 const help=el('p','observatory-guide-help','Up / Down scroll · Left / Right buttons');
 state.guide.dataset.guidePage=detail?'details':'summary';
 state.guide.setAttribute('aria-labelledby',title.id);
 state.guide.replaceChildren(title,copy,help,actions);
 state.guide.hidden=false;copy.scrollTop=0;state.guideRepeat=null;
 focusGuideButton(state,detail?back:more);
}
function openGuide(state) {
 const selected=state.selection;
 if(!selected||(!selected.target&&!selected.constellation))return;
 // Keep the summary and reading attached to the exact object inspected,
 // even while the background sky continues to update.
 state.guideSelection={target:selected.target,constellation:selected.constellation};
 state.keys.clear();showGuidePage(state,false);
}
function goBack(state) {
 if(state.datePicker?.isOpen){state.datePicker.back();return;}
 if(!state.guide.hidden){closeGuide(state);return;}
 if(state.dialog.dataset.mode==='sky'&&!state.settings.hidden){state.settingsButton.click();return;}
 if(state.dialog.dataset.mode==='location'&&state.siteChosen){
  showView(state,state.changeLocation);
 }else state.dialog.close();
}

function keyboard(state) {
 const {dialog,canvas}=state;
 dialog.addEventListener('keydown',event=>{
  const key=event.code;
  if(key==='Escape'){event.preventDefault();goBack(state);return;}
  if(state.datePicker?.isOpen&&state.datePicker.key(key,event.shiftKey)){event.preventDefault();return;}
  if(dialog.dataset.mode==='location'){
   if(!event.target.matches('input')&&locationFocus(state,key))event.preventDefault();
   return;
  }
  if(!state.guide.hidden){
   if(guideNavigate(state,key))event.preventDefault();
   return;
  }
  if(event.target!==canvas)return;
  if(key==='Enter'){event.preventDefault();openGuide(state);return;}
  if(key==='KeyG'){event.preventDefault();state.settingsButton.click();return;}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','KeyI'].includes(key)){
   event.preventDefault();state.keys.add(key);
  }
  if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(key)){event.preventDefault();zoom(state,key==='Equal'||key==='NumpadAdd'?-1:1);}
 });
 dialog.addEventListener('keyup',event=>state.keys.delete(event.code));
 canvas.addEventListener('blur',()=>state.keys.clear());
}

function pointer(state) {
 const canvas=state.canvas;
 let drag=null;
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  canvas.focus({preventScroll:true});
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,moved:false};canvas.setPointerCapture(event.pointerId);
 });
 canvas.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>4)drag.moved=true;
  if(!drag.moved)return;
  const factor=state.fov/Math.max(1,canvas.clientWidth);
  pan(state,(drag.x-event.clientX)*factor,(event.clientY-drag.y)*factor);
  drag.x=event.clientX;drag.y=event.clientY;
 });
 canvas.addEventListener('pointerup',event=>{
  if(!drag||drag.id!==event.pointerId||drag.moved)return;
  const box=canvas.getBoundingClientRect(),diameter=Math.min(box.width,box.height);
  const raster=Math.min(376,Math.max(108,Math.floor(Math.min(canvas.width,canvas.height)/1.18)));
  const radius=diameter*(state.bezel.naturalWidth?Math.round(raster*.426):raster/2-9)/raster;
  const x=(event.clientX-box.left-box.width/2)/radius,y=(event.clientY-box.top-box.height/2)/radius;
  if(x*x+y*y>=1)return;
  const unrolled=rotatedLensPoint(x,y,-(state.roll||0));
  const point=makeEyepieceProjection(state.az,state.alt,state.fov).unproject(unrolled.x,unrolled.y);
  if(point.alt<0)return;
  state.az=point.az;state.alt=point.alt;adjustMotion(state,state.az,state.alt);state.lastPaint=-Infinity;
  requestAnimationFrame(()=>{if(state.dialog.open)openGuide(state);});
 });
 const stop=()=>{drag=null;};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
 canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(state,Math.sign(event.deltaY));},{passive:false});
}

function controller(state,pad,previous,menuButtons) {
 const {dialog,canvas}=state;
 state.atlasButton=!!pad.buttons[3]?.pressed;
 const newly=index=>!!pad.buttons[index]?.pressed&&!previous[index];
 if(newly(menuButtons.back)){goBack(state);return;}
 const now=performance.now(),dt=clamp((now-(state.lastController??now-16))/1000,.008,.05);
 state.lastController=now;
 const axis=index=>{
  const value=pad.axes[index]||0;
  return Math.abs(value)<.17?0:Math.sign(value)*(Math.abs(value)-.17)/.83;
 };
 const accept=newly(menuButtons.confirm);
 if(state.datePicker?.isOpen){
  const dx=axis(0),dy=axis(1);
  const direction=pad.buttons[12]?.pressed?'ArrowUp':pad.buttons[13]?.pressed?'ArrowDown':
   pad.buttons[14]?.pressed?'ArrowLeft':pad.buttons[15]?.pressed?'ArrowRight':
   Math.abs(dy)>.42?'Arrow'+(dy<0?'Up':'Down'):Math.abs(dx)>.42?'Arrow'+(dx<0?'Left':'Right'):null;
  if(!direction)state.dateRepeat=null;
  else if(state.dateRepeat?.direction!==direction||now>=state.dateRepeat.next){
   const first=state.dateRepeat?.direction!==direction;
   state.dateRepeat={direction,next:now+(first?330:105)};state.datePicker.key(direction);
  }
  if(newly(4)||newly(6))state.datePicker.page(-1);
  if(newly(5)||newly(7))state.datePicker.page(1);
  if(accept&&state.datePicker.panel.contains(document.activeElement))document.activeElement.click?.();
  return;
 }
 if(dialog.dataset.mode==='location'){
  const dx=axis(0),dy=axis(1);
  const direction=pad.buttons[12]?.pressed?'ArrowUp':pad.buttons[13]?.pressed?'ArrowDown':
   pad.buttons[14]?.pressed?'ArrowLeft':pad.buttons[15]?.pressed?'ArrowRight':
   Math.abs(dy)>.42?'Arrow'+(dy<0?'Up':'Down'):Math.abs(dx)>.42?'Arrow'+(dx<0?'Left':'Right'):null;
  if(!direction)state.pickerRepeat=null;
  else if(state.pickerRepeat?.direction!==direction||now>=state.pickerRepeat.next){
   const first=state.pickerRepeat?.direction!==direction;
   state.pickerRepeat={direction,next:now+(first?330:105)};
   locationFocus(state,direction);
  }
  if(accept){
   const current=document.activeElement;
   if(current?.matches('input'))openControllerKeyboard(current,{title:current.getAttribute('aria-label')||'Coordinates'});
   else current?.click?.();
  }
  return;
 }
 if(!state.guide.hidden){
  const dx=axis(0),dy=axis(1);
  const direction=pad.buttons[12]?.pressed?'ArrowUp':pad.buttons[13]?.pressed?'ArrowDown':
   pad.buttons[14]?.pressed?'ArrowLeft':pad.buttons[15]?.pressed?'ArrowRight':
   Math.abs(dy)>.42?'Arrow'+(dy<0?'Up':'Down'):Math.abs(dx)>.42?'Arrow'+(dx<0?'Left':'Right'):null;
  if(!direction)state.guideRepeat=null;
  else if(state.guideRepeat?.direction!==direction||now>=state.guideRepeat.next){
   const first=state.guideRepeat?.direction!==direction;
   state.guideRepeat={direction,next:now+(first?330:105)};
   guideNavigate(state,direction);
  }
  if(accept){
   const current=document.activeElement;
   (state.guideButtons?.includes(current)?current:state.guideButtons?.[0])?.click();
  }
  return;
 }
 if(newly(2)){state.settingsButton.click();return;}
 if(state.settings.hidden)pan(state,axis(0)*dt*state.fov*.9,-axis(1)*dt*state.fov*.9);
 if(newly(4)||newly(6))zoom(state,1);
 if(newly(5)||newly(7))zoom(state,-1);
 const dir=newly(13)||newly(15)?1:newly(12)||newly(14)?-1:0;
 const controls=[canvas,...dialog.querySelectorAll('button:not(:disabled),input')].filter(node=>!node.closest('[hidden]')&&node.getClientRects().length);
 if(dir){
  const index=Math.max(0,controls.indexOf(document.activeElement));
  controls[(index+dir+controls.length)%controls.length]?.focus({preventScroll:false});
 }
 if(accept){
  const current=document.activeElement;
  if(current===canvas)openGuide(state);
  else if(current?.matches('input'))openControllerKeyboard(current,{title:current.getAttribute('aria-label')||'Preview time'});
  else if(controls.includes(current))current.click();
 }
}

function applySite(state,site) {
 state.locationRequest=null;
 state.site=site;state.siteChosen=true;saveLocation(site);
 state.latitude.value=site.latitude;state.longitude.value=site.longitude;
 state.location.textContent=site.label;
 state.coordinates.textContent=formatSite(site);
 initialView(state);
 state.syncPreview();
 state.settings.hidden=true;
 state.settingsButton.setAttribute('aria-expanded','false');
 showView(state,state.canvas);
}

function locationTools(state) {
 const panel=el('section','observatory-location-tools');panel.hidden=true;
 const form=el('form','observatory-location-form');
 for(const [name,value] of [['Latitude',state.site.latitude],['Longitude',state.site.longitude]]){
  const label=el('label','',name),input=el('input');
  input.type='text';input.inputMode='decimal';input.maxLength=11;input.required=true;input.value=value;
  input.setAttribute('aria-label',`${name} in decimal degrees`);
  state[name.toLowerCase()]=input;label.append(input);form.append(label);
 }
 const message=el('p','observatory-location-message');message.setAttribute('role','status');
 const setCoordinates=event=>{
  event?.preventDefault();
  const manual={latitude:state.latitude.value.trim(),longitude:state.longitude.value.trim()};
  const site=coordinates(manual);
  if(!site){message.textContent='Latitude must be −90 to 90 and longitude −180 to 180.';return;}
  applySite(state,site);
 };
 form.onsubmit=setCoordinates;
 state.applyCoordinates=button('apply','Apply coordinates');
 state.applyCoordinates.type='submit';form.append(state.applyCoordinates);
 const device=button('device','Use device location',()=>{
  if(!navigator.geolocation){message.textContent='Enter your coordinates to see your local sky.';return;}
  const request=state.locationRequest={};
  device.disabled=true;
  message.textContent='Waiting for device location…';
  navigator.geolocation.getCurrentPosition(({coords})=>{
   device.disabled=false;
   if(!state.dialog.open||state.dialog.dataset.mode!=='location'||state.locationRequest!==request)return;
   const site=coordinates({latitude:coords.latitude,longitude:coords.longitude,height:coords.altitude,label:'Device location'});
   if(site)applySite(state,site);
   else message.textContent='Enter your coordinates to see your local sky.';
  },()=>{
   device.disabled=false;
   if(!state.dialog.open||state.dialog.dataset.mode!=='location'||state.locationRequest!==request)return;
   message.textContent='Device location is unavailable. Enter latitude and longitude.';
  },{enableHighAccuracy:false,timeout:8000,maximumAge:300000});
 });
 const prompts=el('div','observatory-location-actions');
 prompts.append(device,button('highlands','Use Hogwarts Highlands',()=>applySite(state,reference)));
 panel.append(form,prompts,message);
 return panel;
}

function updateHelp(state) {
 const family=state.dialog.dataset.controllerFamily;
 const names=family?controllerButtonNames(family):null;
 if(state.settingsKey)state.settingsKey.textContent=names?.[2]||'G';
 if(state.settingsButton)state.settingsButton.title=(names?.[2]||'G')+' · Sky settings';
 if(state.atlasControl)state.atlasControl.textContent=`Hold ${names?.[3]||'I'} · Figures`;
 const back=names?.[1];
 if(state.dialog.dataset.mode==='location'){
  state.help.textContent=names?`D-pad or stick browse · ${names[0]} choose · ${back} back`:'Arrows browse · Enter chooses · Esc goes back';
 }else state.help.textContent=names?`${names[0]} inspect · ${names[2]} settings · Left stick look · ${names[6]} / ${names[7]} zoom · Hold ${names[3]} for figures · ${back} close`:
  'Enter inspects · G settings · Arrows or drag to look · Scroll or + / − to zoom · Hold I for figures · Esc to close';
}

function showPicker(state) {
 if(state.motion)stopMotion(state);
 state.locationRequest=null;
 state.dialog.dataset.mode='location';
 state.title.textContent='Where are you observing?';
 state.viewPanel.hidden=true;state.picker.hidden=false;
 state.locationTools.hidden=true;state.more.setAttribute('aria-expanded','false');
 for(const item of state.cityButtons)item.setAttribute('aria-pressed',String(item.dataset.siteId===state.site.id));
 updateHelp(state);
 focusCity(state,state.cityButtons.find(item=>item.dataset.siteId===state.site.id)||state.cityButtons[0]);
}

function showView(state,focus) {
 state.dialog.dataset.mode='sky';
 state.dialog.toggleAttribute('data-settings-open',!state.settings.hidden);
 state.title.textContent='Astronomy Tower';
 state.viewPanel.hidden=false;state.picker.hidden=true;
 state.lastPaint=-Infinity;
 updateHelp(state);
 focus?.focus({preventScroll:true});
}

function locationPicker(state) {
 const panel=el('section','observatory-picker');
 panel.hidden=true;
 panel.append(el('p','observatory-picker-intro','Choose a nearby city to set your sky.'));
 const list=state.cityList=el('div','observatory-city-list');
 list.setAttribute('role','group');list.setAttribute('aria-label','Cities in alphabetical order');
 state.cityButtons=cityChoices.map(site=>{
  const item=button('city',site.label,()=>applySite(state,site));
  item.dataset.siteId=site.id;return item;
 });
 list.append(...state.cityButtons);
 list.addEventListener('focusin',event=>{if(state.cityButtons.includes(event.target)){
  for(const city of state.cityButtons)city.classList.toggle('is-city-focused',city===event.target);
  revealCity(state,event.target);
 }});
 list.addEventListener('focusout',event=>{if(!list.contains(event.relatedTarget))event.target.classList.remove('is-city-focused');});
 state.locationTools=locationTools(state);
 state.more=button('location-options','More location options',()=>{
  state.locationTools.hidden=!state.locationTools.hidden;
  state.more.setAttribute('aria-expanded',String(!state.locationTools.hidden));
  if(!state.locationTools.hidden)state.locationTools.scrollIntoView({block:'nearest'});
 });state.more.setAttribute('aria-expanded','false');
 panel.append(list,state.more,state.locationTools);
 return panel;
}

function settingsPanel(state) {
 const panel=el('section','observatory-settings');panel.hidden=true;
 panel.id='observatory-sky-settings';
 panel.setAttribute('aria-label','Sky settings');
 state.changeLocation=button('change-location','Change location',()=>showPicker(state));
 panel.append(state.changeLocation);
 const options=el('div','observatory-date-options'),modes=el('div','observatory-date-modes'),time=el('div','observatory-preview-clock');
 const form=el('form','observatory-calendar'),label=el('label','','Local date & time');
 const input=el('input');input.type='text';input.placeholder='YYYY-MM-DD HH:MM';input.maxLength=16;
 input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label','Preview local date and time');
 const notice=el('p','observatory-location-message');notice.setAttribute('role','status');
 const limits=el('small','observatory-date-limits',`Approximate sky · ${OBSERVATORY_DATE_MIN}–${OBSERVATORY_DATE_MAX}. Historical local time and distant star positions are estimates.`);
 label.append(input);const apply=button('preview-date','View date');apply.type='submit';form.append(label,apply);
 state.syncPreview=()=>{
  const date=new Date(observingInstant(state)),zone=siteTimeZone(state.site);
  input.value=observatoryLocalDate(date,zone);input.title=`Enter YYYY-MM-DD HH:MM in ${zone}`;notice.textContent='';
 };
 const live=button('live','Live sky',()=>{state.offset=0;state.previewInstant=null;updateClock();});
 const specific=button('specific-date','Specific date',()=>{
  state.dateRepeat=null;options.hidden=true;panel.dataset.calendarOpen='';state.datePicker.open(input.value);
 });state.liveModeButton=live;
 const updateClock=()=>{
  live.setAttribute('aria-pressed',String(state.previewInstant===null&&state.offset===0));
  specific.setAttribute('aria-pressed',String(state.previewInstant!==null));
  const fixed=state.previewInstant!==null;
  form.hidden=!fixed;time.hidden=!fixed;state.syncPreview();state.lastPaint=-Infinity;
 };
 const showOptions=(restore=true)=>{options.hidden=false;delete panel.dataset.calendarOpen;if(restore)specific.focus({preventScroll:true});};
 const applyReading=()=>{
  if(!dateInObservatoryRange(input.value)){notice.textContent=`Choose a date from ${OBSERVATORY_DATE_MIN} through ${OBSERVATORY_DATE_MAX}.`;return false;}
  const parsed=observatoryPreviewInstant(input.value,siteTimeZone(state.site));
  if(parsed===null){notice.textContent='Invalid or skipped local time. Use YYYY-MM-DD HH:MM.';return false;}
  state.offset=0;state.previewInstant=parsed;updateClock();return true;
 };
 state.datePicker=createObservatoryDatePicker({
  onClose:showOptions,
  onUse:value=>{input.value=value;form.hidden=false;time.hidden=false;applyReading();input.focus({preventScroll:true});}
 });
 const step=direction=>{
  const next=observingInstant(state)+direction*hour,local=observatoryLocalDate(new Date(next),siteTimeZone(state.site));
  if(!dateInObservatoryRange(local)){notice.textContent='Date range limit reached.';return;}
  state.offset=0;state.previewInstant=next;updateClock();
 };
 form.onsubmit=event=>{event.preventDefault();applyReading();};
 time.append(button('earlier','−1 h',()=>step(-1),'One hour earlier'),button('later','+1 h',()=>step(1),'One hour later'));
 modes.append(live,specific);options.append(modes,time,form,limits,notice);
 panel.append(options,state.datePicker.panel);
 updateClock();
 return panel;
}

export function openObservatory(g,p) {
 if(typeof document==='undefined'||active?.dialog.open||!p||p.device?.startsWith('net:')||document.querySelector('dialog[open]'))return false;
 const dialog=el('dialog','observatory-dialog');
 dialog.id='observatory-dialog';dialog.dataset.ownerDevice=p.device;
 dialog.setAttribute('aria-labelledby','observatory-title');
 const saved=savedLocation();
 const state={dialog,game:g,owner:p,room:expeditionRoom(g,p),site:saved||reference,siteChosen:!!saved,offset:0,previewInstant:null,lines:true,keys:new Set(),
  tick:performance.now(),lastPaint:-Infinity};
 const caption=el('header','observatory-titlebar');
 const title=state.title=el('h2','','Astronomy Tower');title.id='observatory-title';
 const close=state.close=button('close','×',()=>goBack(state),'Back or close telescope');
 caption.append(title,close);
 const context=el('div','observatory-context');
 state.location=el('strong','',state.site.label);
 state.coordinates=el('span','',formatSite(state.site));
 state.time=el('span','observatory-time');
 context.append(state.location,state.coordinates);
 const lens=el('div','observatory-lens');
 const canvas=state.canvas=el('canvas');canvas.width=700;canvas.height=700;canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Circular telescope view. Use arrows or the left stick to look.');
 const bezel=state.bezel=el('img','observatory-bezel');bezel.alt='';bezel.draggable=false;bezel.src=bezelArt;
 bezel.addEventListener('error',()=>{bezel.hidden=true;});
 state.aim=el('span','observatory-aim');state.aim.hidden=true;
 state.heading=el('span','observatory-compass');
 const northMarker=state.northMarker=el('span','observatory-north-marker','N');
 northMarker.setAttribute('role','img');northMarker.setAttribute('aria-label','North direction on telescope rim');
 const zoomControls=el('div','observatory-zoom');
 zoomControls.append(button('in','+',()=>zoom(state,-1),'Zoom in'),button('out','−',()=>zoom(state,1),'Zoom out'));
 lens.append(canvas,bezel,state.aim,state.heading,zoomControls,northMarker);
 const reading=el('div','observatory-reading');
 state.target=el('span','observatory-target');state.view=el('span','observatory-view');
 state.view.title='Azimuth, altitude and angular field measured from the geometric horizon';
 reading.append(state.target,state.view);
 const tools=el('div','observatory-controls');
 const motionDock=el('div','observatory-motion-dock');
 state.motionButton=button('motion','Motion View',()=>startMotion(state),'Use phone orientation as a sky viewport at the chosen site and date');
 state.motionButton.setAttribute('aria-pressed','false');
 state.motionCalibrate=button('motion-calibrate','Recenter',()=>calibrateMotion(state),'Reset manual alignment to the phone compass');
 state.motionCalibrate.hidden=true;
 state.motionStatus=el('span','observatory-motion-status','Manual view');
 state.motionStatus.setAttribute('role','status');
 motionDock.append(state.motionButton,state.motionCalibrate,state.motionStatus);
 const lines=button('lines','Constellation lines',()=>{
  state.lines=!state.lines;lines.setAttribute('aria-pressed',String(state.lines));
 });lines.setAttribute('aria-pressed','true');
 state.settings=settingsPanel(state);
 state.settings.prepend(reading,state.time);
 state.changeLocation.after(lines);
 state.settingsButton=button('settings','',()=>{
  state.settings.hidden=!state.settings.hidden;
  dialog.toggleAttribute('data-settings-open',!state.settings.hidden);
  if(!state.settings.hidden){
   state.syncPreview();
   state.liveModeButton.focus({preventScroll:true});
  }else {state.datePicker?.cancel(false);state.canvas.focus({preventScroll:true});}
  state.settingsButton.setAttribute('aria-expanded',String(!state.settings.hidden));
 },'Sky settings');state.settingsButton.setAttribute('aria-expanded','false');
 state.settingsButton.setAttribute('aria-controls',state.settings.id);
 const gear=el('span','observatory-gear','⚙︎');gear.setAttribute('aria-hidden','true');
 state.settingsKey=el('small','', 'G');
 state.settingsButton.append(gear,state.settingsKey);
 const atlas=state.atlasControl=el('button','observatory-atlas-control','Hold I · Figures');
 atlas.type='button';atlas.title='Hold to reveal the constellation illustrations';
 atlas.onpointerdown=event=>{if(event.button===0){atlas.setPointerCapture(event.pointerId);state.atlasPointer=true;}};
 atlas.onpointerup=atlas.onpointercancel=atlas.onlostpointercapture=()=>{state.atlasPointer=false;};
 atlas.onkeydown=event=>{if(['Space','Enter','KeyI'].includes(event.code)){event.preventDefault();state.keys.add('KeyI');}};
 atlas.onkeyup=atlas.onblur=()=>state.keys.delete('KeyI');
 tools.append(state.settingsButton);
 const dock=el('div','observatory-dock');dock.append(atlas,context,tools);
 state.help=el('p','observatory-help');
 dialog.updateControllerFamily=family=>{
  if(dialog.dataset.controllerFamily===family)return;
  dialog.dataset.controllerFamily=family;
  updateHelp(state);
 };
 if(p.device?.startsWith('pad:'))dialog.updateControllerFamily(p.controllerFamily||'generic');
 dialog.stepObservatoryController=(pad,previous,buttons)=>controller(state,pad,previous,buttons);
 keyboard(state);pointer(state);
 const viewPanel=state.viewPanel=el('div','observatory-view-panel');
 state.guide=el('section','observatory-guide');state.guide.hidden=true;state.guide.setAttribute('aria-label','Telescope field guide');
 viewPanel.append(lens,dock,motionDock,state.settings,state.guide);
 state.picker=locationPicker(state);
 dialog.append(caption,viewPanel,state.picker,state.help);
 dialog.addEventListener('cancel',event=>{event.preventDefault();goBack(state);});
 dialog.addEventListener('close',()=>{
  stopMotion(state);
  cancelAnimationFrame(state.frame);
  if(active===state)active=null;
  dialog.remove();
 });
 if(saved)initialView(state);
 active=state;
 document.body.append(dialog);dialog.showModal();
 if(saved)showView(state,canvas);
 else showPicker(state);
 state.frame=requestAnimationFrame(time=>frame(state,time));
 return true;
}

export function placeObservatoryOverlay(g,renderer) {
 const state=active;
 if(!state?.dialog.open)return;
 const {dialog,owner}=state;
 if(state.game!==g||!expeditionPlayers(g).includes(owner)||state.room!==expeditionRoom(g,owner)||owner.hp<=0){dialog.close();return;}
 if(dialog.dataset.ownerDevice!==owner.device)dialog.dataset.ownerDevice=owner.device;
 const canvas=renderer.canvas.getBoundingClientRect(),viewport=renderer.viewport;
 const split=renderer.splitViews?.find(view=>view.players.some(p=>p.id===owner.id));
 const margin=12;
 let left=margin,top=margin,right=window.innerWidth-margin,bottom=window.innerHeight-margin;
 let referenceClient=null;
 if(split){
  const scaleX=canvas.width/viewport.w,scaleY=canvas.height/viewport.h;
  referenceClient={x:canvas.left+split.centroid.x*scaleX,y:canvas.top+split.centroid.y*scaleY};
  // A diagonal split uses the safe square inside its polygon. Separate rooms use rectangular panes.
  const diagonal=split.poly?.some((point,index,polygon)=>{
   const next=polygon[(index+1)%polygon.length];
   return Math.abs(point.x-next.x)>.01&&Math.abs(point.y-next.y)>.01;
  });
  const bounds=diagonal?{x:split.centroid.x-split.safe/2,y:split.centroid.y-split.safe/2,w:split.safe,h:split.safe}:split;
  const inset=8;
  left=Math.ceil(Math.max(0,canvas.left+bounds.x*scaleX)+inset);
  top=Math.ceil(Math.max(0,canvas.top+bounds.y*scaleY)+inset);
  right=Math.floor(Math.min(window.innerWidth,canvas.left+(bounds.x+bounds.w)*scaleX)-inset);
  bottom=Math.floor(Math.min(window.innerHeight,canvas.top+(bounds.y+bounds.h)*scaleY)-inset);
  const width=right-left,height=bottom-top;
  if(width<=0||height<=0)return;
  dialog.style.setProperty('--pane-width',`${width}px`);
  dialog.style.setProperty('--pane-height',`${height}px`);
  dialog.dataset.paneLayout=width>=680||width>=490&&height<510?'wide':'stacked';
 }else if(dialog.dataset.paneLayout){
  delete dialog.dataset.paneLayout;
  dialog.style.removeProperty('--pane-width');
  dialog.style.removeProperty('--pane-height');
 }
 // The solo H700 instrument belongs in the middle of its screen, not
 // displaced beside an avatar. The split-screen placement stays unchanged.
 if(!split&&dialog.dataset.mode==='sky'&&document.documentElement.dataset.wildboundHandheld==='rg34xxsp'){
  const w=dialog.offsetWidth,h=dialog.offsetHeight;
  dialog.style.left=Math.round((window.innerWidth-w)/2)+'px';
  dialog.style.top=Math.round((window.innerHeight-h)/2)+'px';
  dialog.style.margin='0';dialog.style.transform='none';
  return;
 }
 const point=renderer.worldToClient(owner,referenceClient);
 if(!point)return;
 const w=dialog.offsetWidth,h=dialog.offsetHeight,gap=36;
 const beside=point.x+w+gap<right?point.x+gap:point.x-gap-w;
 const x=clamp(beside,left,Math.max(left,right-w));
 const y=clamp(point.y-h*.53,top,Math.max(top,bottom-h));
 dialog.style.left=`${Math.round(x)}px`;dialog.style.top=`${Math.round(y)}px`;
 dialog.style.margin='0';dialog.style.transform='none';
}
