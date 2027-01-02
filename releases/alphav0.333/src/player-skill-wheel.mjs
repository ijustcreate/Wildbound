// Context-scoped pointer and pad gestures. No visible HUD until holding.
import {PLAYER_SKILLS,skillRecord,selectPlayerSkill,requestPlayerSkill} from './player-skills.mjs';
export const SKILL_WHEEL_HOLD=400;
const art={
 blink:'M10 2L17 2 10 9 16 9 5 22 8 12 2 12Z',
 ward:'M2 6H22V20H2ZM4 8V12H10V8ZM12 8V12H20V8ZM4 14V18H7V14ZM9 14V18H15V14ZM17 14V18H20V14Z',
 fire:'M12 2L15 7 16 12 20 9 23 16 19 22H6L2 17 4 11 9 15 8 9ZM12 13L9 18 11 21H15L17 18Z',
 frost:'M11 2H13V7L17 3 19 5 13 11H19L22 8 24 10 21 13H13L19 19 17 21 13 17V23H11V17L7 21 5 19 11 13H3L0 10 2 8 5 11H11L5 5 7 3 11 7Z',
 trap:'M2 8H22V20H2ZM4 10L8 17 12 10 16 17 20 10V9H4Z',
 poison:'M12 2L20 12 21 17 17 22H7L3 17 4 12ZM7 15V18H10V15ZM14 15V18H17V15ZM11 19V21H13V19Z'
};
export function wheelChoice(list,x,y,previous=null){const n=list.length;if(!n||Math.hypot(x,y)<.3)return previous;return list[((Math.round((Math.atan2(y,x)+Math.PI/2)/(2*Math.PI/n))%n)+n)%n];}
export class SkillWheel {
 constructor({document=globalThis.document,now=()=>performance.now(),hold=SKILL_WHEEL_HOLD}={}){this.document=document;this.now=now;this.hold=hold;this.active=new Map();}
 start(key,g,p,point){if(this.active.has(key))return false;const r=skillRecord(p);if(!r.unlocked.length)return false;this.active.set(key,{g,p,profile:p.profileId,start:this.now(),point,choice:r.selected,unlocked:r.unlocked});return true;}
 update(key,x,y){const s=this.active.get(key);if(!s)return false;if(this.now()-s.start<this.hold)return true;
 if(!s.el)this.open(s);const next=wheelChoice(s.unlocked,x,y,s.choice);if(next!==s.choice){s.choice=next;this.paint(s);}return true;}
 open(s){const d=this.document;if(!d?.createElement)return;
 const root=d.createElement('div');root.setAttribute('role','group');root.setAttribute('aria-label','Choose special skill');
 Object.assign(root.style,{position:'fixed',left:Math.max(124,Math.min((globalThis.innerWidth||1280)-124,s.point.x))+'px',top:Math.max(124,Math.min((globalThis.innerHeight||720)-124,s.point.y))+'px',width:'0',height:'0',zIndex:'9000',pointerEvents:'none',font:'bold 12px monospace',color:'#fff4da',filter:'drop-shadow(0 3px 3px #000b)'});
 s.el=root;this.document.body.append(root);this.paint(s);root.animate?.([{transform:'scale(.65)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:160,easing:'ease-out'});}
 paint(s){if(!s.el)return;s.el.replaceChildren();const d=this.document,n=s.unlocked.length;
 const center=d.createElement('div');Object.assign(center.style,{position:'absolute',left:'-49px',top:'-29px',width:'98px',height:'58px',display:'grid',placeContent:'center',textAlign:'center',borderRadius:'12px',background:'#14212eed',border:'2px solid #688092'});center.textContent=PLAYER_SKILLS.find(a=>a.id===s.choice)?.name||'Select skill';s.el.append(center);
 s.unlocked.forEach((id,i)=>{const a=PLAYER_SKILLS.find(q=>q.id===id),angle=-Math.PI/2+i*Math.PI*2/n,b=d.createElement('div'),chosen=id===s.choice;
 Object.assign(b.style,{position:'absolute',left:Math.round(Math.cos(angle)*91-29)+'px',top:Math.round(Math.sin(angle)*91-29)+'px',width:'58px',height:'58px',borderRadius:'50%',boxSizing:'border-box',border:chosen?'3px solid #fff1a8':'2px solid #687b8b',background:chosen?'#29475b':'#182733ee',display:'grid',placeContent:'center',color:a.color,boxShadow:chosen?'0 0 0 3px #d1ae6155':'none'});
 const svg=d.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','28');svg.setAttribute('height','28');svg.setAttribute('shape-rendering','crispEdges');const path=d.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',art[id]);path.setAttribute('fill','currentColor');path.setAttribute('fill-rule','evenodd');svg.append(path);b.append(svg);b.setAttribute('aria-label',a.name);s.el.append(b);});}
 end(key,{valid=true,tap,aim}={}){const s=this.active.get(key);if(!s)return false;this.active.delete(key);s.el?.remove();if(!valid||s.p.profileId!==s.profile)return true;if(this.now()-s.start>=this.hold){if(selectPlayerSkill(s.p,s.choice))s.g.persist?.();}else if(tap==='cast')requestPlayerSkill(s.g,s.p,aim);else if(typeof tap==='function')tap(s.p);return true;}
 cancel(key){return this.end(key,{valid:false});}
 cancelAll(){for(const key of [...this.active.keys()])this.cancel(key);}
}

// Physical face positions preserve remapped controls and contextual menus.
export function worldSkillButtons({eligible,mapping,pad,previous,shoulder,hasLoot=false,hasPrompt=false,train=false,baseLoot=false}){
 const ordinary=eligible&&mapping.loot===1;
 const yLoot=ordinary&&mapping.interact===3&&train&&shoulder.interact&&hasLoot&&!hasPrompt;
 return {cast:ordinary&&!!pad.buttons[1]?.pressed&&!previous[1],loot:!!yLoot||(!ordinary&&baseLoot),interact:!!shoulder.interact&&!yLoot};
}
