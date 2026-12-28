import {multiplayerViewMode} from './multiplayer-view-setting.mjs';
import {fixedRoomCamera} from './room-windows.mjs';

export const STORAGE_VIEW={x:15,y:25,width:290,height:197};
export const STORAGE_CHROME=68;
export const privateStorageRoom=(game,p)=>{const d=game.portals?.find(d=>d.id===p.room);return !!(d&&!d.oldWell&&!d.temple&&!d.whale);};
export function storageRoomRepresentative(game,p){
 return !privateStorageRoom(game,p)||game.players.find(q=>q.room===p.room&&!q.ui)?.id===p.id;
}
export function storagePanelBox(game,p,bounds,rail,besideShop=false){
 const shared=game.players.length>0&&game.players.every(q=>q.room===p.room);
 // A private storage room is itself a player view, not an inventory side
 // rail. In two-player play it can fill its own half (with a central gutter).
 // Shop/editor backdrops use their existing sizes and overlap rules.
 const pair=game.players.length===2&&!p.ui&&!besideShop;
 const pairShared=pair&&shared&&game.players.every(q=>!q.ui);
 if(pair&&!shared&&multiplayerViewMode()==='horizontal'){
  const half=bounds.height/2,side=game.players[0].id===p.id?'top':'bottom',height=Math.max(1,Math.min(half-18,760));
  const width=Math.max(1,Math.min(760,bounds.width-36,(height-STORAGE_CHROME)*290/197+18));
  const actualHeight=Math.min(height,(width-18)*197/290+STORAGE_CHROME);
  return {...rail,width,height:actualHeight,side,x:(bounds.width-width)/2,y:(side==='top'?0:half)+(half-actualHeight)/2};
 }
 const maxWidth=pairShared?760:shared?(besideShop?Math.min(598,rail.width):598):
  pair?Math.max(1,Math.min(760,bounds.width/2-30)):Math.max(1,Math.min(420,bounds.width*.32,rail.width));
 const maxHeight=Math.max(1,Math.min(shared||pair?760:rail.height,bounds.height-36));
 const width=Math.max(1,Math.min(maxWidth,bounds.width-36,(maxHeight-STORAGE_CHROME)*290/197+18));
 const height=Math.min(maxHeight,(width-18)*197/290+STORAGE_CHROME);
 return {...rail,width,height,side:shared&&!besideShop?'center':rail.side,x:shared&&!besideShop?(bounds.width-width)/2:rail.side==='left'?besideShop?Math.max(18,(rail.rightEdge??18+width)-width):18:bounds.width-width-18,y:Math.max(18,(bounds.height-height)/2)};
}
export function storageRoomCamera(game,p,width,height,zoom){
 const party=(game.players||[]).filter(q=>q.room===p.room&&Number.isFinite(q.roomX)&&Number.isFinite(q.roomY));
 const focus=party.length?{x:party.reduce((sum,q)=>sum+q.roomX,0)/party.length,
  y:party.reduce((sum,q)=>sum+q.roomY,0)/party.length}:{x:p.roomX??160,y:p.roomY??123.5};
 return fixedRoomCamera(focus,width,height,zoom,STORAGE_VIEW);
}
