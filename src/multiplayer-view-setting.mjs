export const MULTIPLAYER_VIEW_KEY='wildbound-multiplayer-view-mode';
export const MULTIPLAYER_VIEW_MODES=['dynamic','vertical','horizontal','together'];
export const normalizeMultiplayerViewMode=mode=>MULTIPLAYER_VIEW_MODES.includes(mode)?mode:'dynamic';
export function multiplayerViewMode(storage=globalThis.localStorage){try{return normalizeMultiplayerViewMode(storage?.getItem(MULTIPLAYER_VIEW_KEY));}catch{return 'dynamic';}}
export function setMultiplayerViewMode(mode,storage=globalThis.localStorage){const value=normalizeMultiplayerViewMode(mode);try{storage?.setItem(MULTIPLAYER_VIEW_KEY,value);}catch{}return value;}
export const effectiveMultiplayerViewMode=(mode,count)=>count===2||mode==='together'?normalizeMultiplayerViewMode(mode):'dynamic';
