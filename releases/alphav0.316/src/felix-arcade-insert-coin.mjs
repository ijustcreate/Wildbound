import {arcadePlayerPane} from './felix-arcade-session-view.mjs';

// One transient, non-interactive prompt per actual player; each denied
// attempt creates a fresh live announcement and resets the lifetime.
const notices=new WeakMap();
export const INSERT_COIN_MS=1800;
export function clearArcadeInsertCoin(owner){
 const old=notices.get(owner);
 if(!old)return;
 clearTimeout(old.timer);old.node.remove();notices.delete(owner);
}
export function showArcadeInsertCoin(world,owner,anchor=null){
 if(typeof document==='undefined'||!document.body)return;
 clearArcadeInsertCoin(owner);
 try{
  const node=document.createElement('div');node.className='arcade-insert-coin';
  node.setAttribute('role','status');node.setAttribute('aria-live','polite');node.setAttribute('aria-atomic','true');
  // Existing CRT/stage containers are positioned relative. The physical
  // Skee-Ball lane has no cabinet DOM, so use its owner viewport instead.
  const local=!!anchor?.isConnected,parent=local?anchor:document.body;
  const view=globalThis.visualViewport,v={left:view?.offsetLeft||0,top:view?.offsetTop||0,width:view?.width||globalThis.innerWidth||720,height:view?.height||globalThis.innerHeight||480};
  const pane=local?null:arcadePlayerPane(world,owner.id,v)||{x:v.left,y:v.top,w:v.width,h:v.height};
  Object.assign(node.style,{
   position:local?'absolute':'fixed',zIndex:'2147483646',left:local?'50%':(pane.x+pane.w/2)+'px',
   top:local?'9px':(pane.y+Math.max(12,pane.h*.11))+'px',transform:'translateX(-50%)',
   pointerEvents:'none',boxSizing:'border-box',maxWidth:local?'90%':Math.max(90,pane.w-16)+'px',width:'182px',
   padding:'8px 14px 7px',border:'3px solid #ffc65a',outline:'2px solid #171712',
   background:'#17252b',boxShadow:'inset 0 0 0 2px #72502e, 0 3px 0 #0b1216',
   color:'#ffdb85',font:'bold 18px/1.15 monospace',letterSpacing:'1px',textAlign:'center',textShadow:'2px 2px #462d18',
  });
  const title=document.createElement('strong');title.textContent='INSERT COIN';
  const subtitle=document.createElement('div');subtitle.textContent='1 GOLD / CREDIT';
  Object.assign(subtitle.style,{font:'bold 10px/1.3 monospace',letterSpacing:'1px',color:'#f4e8c5',marginTop:'2px',textShadow:'none'});
  node.append(title,subtitle);parent.append(node);
  const timer=setTimeout(()=>clearArcadeInsertCoin(owner),INSERT_COIN_MS);
  notices.set(owner,{node,timer});
 }catch{/* Visual feedback must not affect transaction outcomes. */}
}
