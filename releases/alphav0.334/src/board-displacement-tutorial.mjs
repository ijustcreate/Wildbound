// Board-event-only onboarding. Active pending state belongs to expedition actor;
// the monotonic seen flag belongs to the character profile.
export const BOARD_DISPLACEMENT_TEXT="You've been teleported away from the board. Defend yourself and find your way back to the board game to continue playing.";
export function boardDisplacementProtected(p){return p?.boardDisplacementPending===true&&p.field?.boardDisplacementSeen!==true&&p.hp>0;}
export function resumeBoardDisplacementTutorial(g,p){
 if(!boardDisplacementProtected(p)||p.disconnected||p.lobbyDisconnected||p.spectator)return false;
 if(p.ui?.boardDisplacementTutorial)return true;
 if(p.ui)return false;
 p.ui={shop:'npc-dialogue',boardDisplacementTutorial:true,index:0};p.consumeInput=true;p.charge=0;p.attack=0;p.moving=false;return true;
}
export function beginBoardDisplacementTutorial(g,p){
 if(p.field?.boardDisplacementSeen===true)return false;
 p.boardDisplacementPending=true;return resumeBoardDisplacementTutorial(g,p);
}
export function dismissBoardDisplacementTutorial(g,p,action){
 if(!p.ui?.boardDisplacementTutorial)return false;
 if(['use','close','choice:0','board-displacement:continue'].includes(action)){
  (p.field??={}).boardDisplacementSeen=true;delete p.boardDisplacementPending;p.ui=null;p.consumeInput=true;g.persist?.();
 }
 return true;
}
export function resumeBoardDisplacementTutorials(g){for(const p of g.players||[])resumeBoardDisplacementTutorial(g,p);}
export function mergeBoardDisplacementSeen(p,h){
 if(h.field?.boardDisplacementSeen!==true||p.field?.boardDisplacementSeen===true)return false;
 (p.field??={}).boardDisplacementSeen=true;delete p.boardDisplacementPending;if(p.ui?.boardDisplacementTutorial)p.ui=null;return true;
}
