// Shared native cabinet overlay; simulation remains frozen by the host, not
// by changing the engine's saved mode. No restores the exact current round.
import {cabinetPadVector,cabinetMenuDirection} from './felix-arcade-cabinet-input.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {createCrystalStackHelp} from './felix-arcade-crystal-help.mjs';
export const isActiveArcadeRound=m=>['playing','paused','upgrade','map'].includes(m);
export const isArcadeExitRequest=r=>['leave','controller-exit','keyboard-exit','cancel','cabinet-exit','table-exit'].includes(r);
export function crystalInstructions(){return 'LEFT / RIGHT: move crystals. A / Z: rotate. UP: slow fall; DOWN: soft drop. Y / SPACE: hard drop. X: hold or swap once per piece. Fill horizontal rows; consecutive clears give combos and four rows create a Prism bonus. Avoid stacking to the ceiling.';}
// Render real game glyphs on a tiny integer-pixel canvas; keep the exact
// accessible text in the DOM so narration and the existing controls work.
function pixelLabel(parent,lines,{scale=2,color='#ffe5ab'}={}){
 const spoken=document.createElement('span');spoken.textContent=lines.join(' ');
 Object.assign(spoken.style,{position:'absolute',width:'1px',height:'1px',padding:'0',margin:'-1px',overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'});
 const canvas=document.createElement('canvas');canvas.width=Math.max(...lines.map(pixelChatTextWidth),1)+2;canvas.height=lines.length*10-3;
 const inkImage=document.createElement('img');inkImage.alt='';inkImage.setAttribute('aria-hidden','true');Object.assign(inkImage.style,{display:'block',width:canvas.width*scale+'px',maxWidth:'100%',height:'auto',margin:'0 auto',imageRendering:'pixelated'});
 const ctx=canvas.getContext('2d');let lastInk;const paint=(ink=color)=>{if(ink===lastInk)return;lastInk=ink;ctx.clearRect(0,0,canvas.width,canvas.height);lines.forEach((line,i)=>drawPixelChatText(ctx,line,Math.floor((canvas.width-pixelChatTextWidth(line))/2),i*10,ink));inkImage.src=canvas.toDataURL('image/png');};
 parent.append(spoken,inkImage);paint();return paint;
}
export function createArcadeQuestion(host,{device,yes,no=()=>{},help=false,title:customTitle,autoFocus=true}={}){
 const prior=document.activeElement,blocks=[...host.children],inert=blocks.map(n=>n.inert);let closed=false,selected=0,direction=0,neutral=false;
 const prompt=customTitle||(help?'How to Play':'Are you sure you want to leave?');
 const box=document.createElement('div');box.className='cab-exit-question';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal',String(autoFocus));box.setAttribute('aria-label',prompt);
 Object.assign(box.style,{position:'absolute',inset:'0',zIndex:'999',display:'grid',placeItems:'center',padding:'12px',background:'rgba(8,12,18,.66)',boxSizing:'border-box',pointerEvents:'auto'});
 const frame=document.createElement('div');frame.className='cab-question-frame';Object.assign(frame.style,{position:'relative',background:'#101820',padding:'5px',width:'min(100%,420px)',maxHeight:'100%',boxSizing:'border-box',clipPath:'polygon(8px 0,calc(100% - 8px) 0,calc(100% - 8px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 8px) calc(100% - 4px),calc(100% - 8px) 100%,8px 100%,8px calc(100% - 4px),0 calc(100% - 4px),0 4px,8px 4px)'});
 const card=document.createElement('section');card.className='cab-question-card';Object.assign(card.style,{background:'#202b36',color:'#ffe5ab',border:'4px solid #d1a468',borderBottomColor:'#83586a',borderRightColor:'#83586a',boxShadow:'inset 0 0 0 2px #101820,inset 0 0 0 5px #536c71',padding:'clamp(13px,3vw,22px)',width:'100%',boxSizing:'border-box',textAlign:'center',overflow:'auto',maxHeight:'100%'});
 const stripe=document.createElement('div');stripe.setAttribute('aria-hidden','true');Object.assign(stripe.style,{height:'4px',margin:'0 auto 12px',width:'74%',background:'linear-gradient(90deg,#c9578b 0 17%,#e4af6c 17% 34%,#68c7b0 34% 66%,#e4af6c 66% 83%,#c9578b 83%)'});card.append(stripe);
 const title=document.createElement('h2');title.style.margin='0 0 16px';title.style.position='relative';
 const words=prompt.split(' '),lines=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&pixelChatTextWidth(next)>118){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);
 pixelLabel(title,lines,{scale:2,color:'#ffedc5'});card.append(title);
 let helpContent=null,helpScroll=null;
 if(help){
  // The visually illustrated lesson grid fits above a persistent Back
  // button. Short landscape/split viewports can scroll its body only.
  box.classList.add('cab-crystal-help');box.style.gridTemplateRows='minmax(0,1fr)';
  // Solo portrait cabinets are shorter than the available viewport.
  // Expand only the help screen into that spare vertical space, not the
  // exit dialog or a co-op player's safe local pane.
  if(host.id==='felix-arcade-cabinet'&&host.dataset.coop!=='true')Object.assign(box.style,{top:'50%',bottom:'auto',height:'max(100%, min(calc(100dvh - 28px), 490px))',transform:'translateY(-50%)'});
  Object.assign(frame.style,{width:'min(100%,560px)',display:'flex',overflow:'hidden'});
  Object.assign(card.style,{display:'flex',flexDirection:'column',minHeight:'0',padding:'8px 10px',overflow:'hidden'});
  stripe.style.marginBottom='6px';title.style.margin='0 0 6px';
  helpScroll=document.createElement('div');helpScroll.className='cab-crystal-help-scroll';
  Object.assign(helpScroll.style,{minHeight:'0',overflowY:'auto',overscrollBehavior:'contain',touchAction:'pan-y'});
  const controls=document.createElement('p');controls.className='cab-crystal-help-controls';controls.textContent='PAD / TOUCH: stick + A X Y  ·  KEYS: arrows / WASD + Z X SPACE';
  Object.assign(controls.style,{color:'#c5d6cd',font:'600 10px/1.15 system-ui,sans-serif',margin:'0 0 5px'});
  helpContent=createCrystalStackHelp(device);helpScroll.append(controls,helpContent.element);card.append(helpScroll);
 }
 const row=document.createElement('div');Object.assign(row.style,{display:'flex',gap:'12px',justifyContent:'center'});const paints=[];
 const buttons=(help?['Back']:['No','Yes']).map((label,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);Object.assign(b.style,{position:'relative',padding:'9px 12px',border:'3px solid #617e80',borderBottomColor:'#101820',borderRightColor:'#101820',cursor:'pointer',minWidth:'78px',minHeight:'44px',flex:'0 1 112px',borderRadius:'0',touchAction:'manipulation',outlineOffset:'3px'});paints.push(pixelLabel(b,[label.toUpperCase()],{scale:2}));b.addEventListener('click',()=>choose(i));b.addEventListener('focus',()=>select(i,false));row.append(b);return b;});
 if(help){row.style.flex='0 0 auto';row.style.marginTop='3px';}card.append(row);frame.append(card);box.append(frame);blocks.forEach(n=>n.inert=true);host.append(box);
 function select(i,focus=true){selected=(i+buttons.length)%buttons.length;buttons.forEach((b,k)=>{const active=k===selected;b.style.background=active?'#e7c486':'#30424e';b.style.borderTopColor=active?'#fff1b4':'#617e80';b.style.borderLeftColor=active?'#fff1b4':'#617e80';paints[k](active?'#202b36':'#ffe5ab');b.setAttribute('aria-current',String(active));});if(focus&&autoFocus)buttons[selected].focus({preventScroll:true});}
 function close(){if(closed)return;closed=true;helpContent?.dispose();host.removeEventListener('keydown',key,true);host.removeEventListener('cancel',cancel,true);box.remove();blocks.forEach((n,i)=>n.inert=inert[i]);if(autoFocus&&prior?.isConnected)prior.focus({preventScroll:true});}
 function choose(i){if(closed)return;close();if(i===1&&!help)yes();else no();}
 function cancel(e){e.preventDefault();e.stopImmediatePropagation();choose(0);}
 function key(e){if(closed)return;e.preventDefault();e.stopImmediatePropagation();if(help&&helpScroll&&['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code)){helpScroll.scrollBy(0,['ArrowUp','KeyW'].includes(e.code)?-75:75);return;}if(e.repeat)return;if(['Escape','Backspace'].includes(e.code)){choose(0);return;}if(['ArrowLeft','ArrowUp','KeyW','KeyA'].includes(e.code)){select(0);return;}if(['ArrowRight','ArrowDown','KeyS','KeyD'].includes(e.code)){select(buttons.length-1);return;}if(e.code==='Tab'){select(selected+1);return;}if(['Enter','Space','KeyZ'].includes(e.code))choose(selected);}
 if(autoFocus){host.addEventListener('keydown',key,true);host.addEventListener('cancel',cancel,true);}select(0);
 return {close,select,choose,routePad(pad,previous=[],mapping={confirm:0,back:1}){if(closed)return false;if(device?.startsWith('pad:')&&device!=='pad:'+pad.index)return true;if(device==='keyboard')return true;const edge=i=>!!pad.buttons?.[i]?.pressed&&!previous[i],v=cabinetPadVector(pad),d=cabinetMenuDirection(v);if(edge(mapping.back??1)){choose(0);return true;}if(!neutral){if(!d&&!pad.buttons.some(b=>b.pressed))neutral=true;return true;}if(d&&d!==direction){if(help&&helpScroll&&Math.abs(v.y)>.45)helpScroll.scrollBy(0,d*75);else select(d>0?buttons.length-1:0);}direction=d;if(edge(mapping.confirm??0))choose(selected);return true;}};
}
