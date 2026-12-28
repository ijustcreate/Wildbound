// Shared native cabinet overlay; simulation remains frozen by the host, not
// by changing the engine's saved mode. No restores the exact current round.
import {cabinetPadVector,cabinetMenuDirection} from './felix-arcade-cabinet-input.mjs';
export const isActiveArcadeRound=m=>['playing','paused','upgrade','map'].includes(m);
export const isArcadeExitRequest=r=>['leave','controller-exit','keyboard-exit','cancel','cabinet-exit','table-exit'].includes(r);
export function crystalInstructions(){return 'LEFT / RIGHT: move crystals. A / Z: rotate. UP: slow fall; DOWN: soft drop. Y / SPACE: hard drop. X: hold or swap once per piece. Fill horizontal rows; consecutive clears give combos and four rows create a Prism bonus. Avoid stacking to the ceiling.';}
export function createArcadeQuestion(host,{device,yes,no=()=>{},help=false}){
 const prior=document.activeElement,blocks=[...host.children],inert=blocks.map(n=>n.inert);let closed=false,selected=0,direction=0,neutral=false;
 const box=document.createElement('div');box.className='cab-exit-question';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',help?'How to Play':'Are you sure you want to leave?');
 Object.assign(box.style,{position:'absolute',inset:'0',zIndex:'999',display:'grid',placeItems:'center',padding:'12px',background:'rgba(8,12,18,.82)',boxSizing:'border-box',pointerEvents:'auto'});
 const card=document.createElement('section');Object.assign(card.style,{background:'#202f37',color:'#ffe5ab',border:'2px solid #c6a571',boxShadow:'0 5px 0 #101c24',padding:'clamp(10px,3vw,24px)',maxWidth:'420px',width:'100%',boxSizing:'border-box',font:'bold clamp(12px,2.4vw,18px)/1.4 monospace',textAlign:'center'});
 const title=document.createElement('h2');title.textContent=help?'How to Play':'Are you sure you want to leave?';title.style.fontSize='1.1em';title.style.margin='0 0 12px';card.append(title);
 if(help){const copy=document.createElement('p');copy.textContent=crystalInstructions();copy.style.fontWeight='normal';card.append(copy);}
 const row=document.createElement('div');Object.assign(row.style,{display:'flex',gap:'12px',justifyContent:'center'});const buttons=(help?['Back']:['No','Yes']).map((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);Object.assign(b.style,{font:'inherit',padding:'10px 18px',border:'1px solid #c6a571',cursor:'pointer',minWidth:'70px'});b.addEventListener('click',()=>choose(i));b.addEventListener('focus',()=>select(i,false));row.append(b);return b;});
 card.append(row);box.append(card);blocks.forEach(n=>n.inert=true);host.append(box);
 function select(i,focus=true){selected=(i+buttons.length)%buttons.length;buttons.forEach((b,k)=>{b.style.background=k===selected?'#e7c486':'#334654';b.style.color=k===selected?'#202f37':'#ffe5ab';b.setAttribute('aria-current',String(k===selected));});if(focus)buttons[selected].focus({preventScroll:true});}
 function close(){if(closed)return;closed=true;host.removeEventListener('keydown',key,true);host.removeEventListener('cancel',cancel,true);box.remove();blocks.forEach((n,i)=>n.inert=inert[i]);if(prior?.isConnected)prior.focus({preventScroll:true});}
 function choose(i){if(closed)return;close();if(i===1&&!help)yes();else no();}
 function cancel(e){e.preventDefault();e.stopImmediatePropagation();choose(0);}
 function key(e){if(closed)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(['Escape','Backspace'].includes(e.code)){choose(0);return;}if(['ArrowLeft','ArrowUp','KeyW','KeyA'].includes(e.code)){select(0);return;}if(['ArrowRight','ArrowDown','KeyS','KeyD'].includes(e.code)){select(buttons.length-1);return;}if(e.code==='Tab'){select(selected+1);return;}if(['Enter','Space','KeyZ'].includes(e.code))choose(selected);}
 host.addEventListener('keydown',key,true);host.addEventListener('cancel',cancel,true);select(0);
 return {close,routePad(pad,previous=[],mapping={confirm:0,back:1}){if(closed)return false;if(device?.startsWith('pad:')&&device!=='pad:'+pad.index)return true;if(device==='keyboard')return true;const edge=i=>!!pad.buttons?.[i]?.pressed&&!previous[i],v=cabinetPadVector(pad),d=cabinetMenuDirection(v);if(edge(mapping.back??1)){choose(0);return true;}if(!neutral){if(!d&&!pad.buttons.some(b=>b.pressed))neutral=true;return true;}if(d&&d!==direction)select(d>0?buttons.length-1:0);direction=d;if(edge(mapping.confirm??0))choose(selected);return true;}};
}
