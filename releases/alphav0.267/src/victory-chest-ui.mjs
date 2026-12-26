export const VICTORY_GRID_COLUMNS=8,VICTORY_PAGE_SIZE=24,BACKPACK_GRID_SLOTS=32;
export const isVictoryStorage=storage=>['victory','home-victory','tv-victory'].includes(storage);
export function victoryGridLimit(list){
 // Keep one usable visible row when empty; all real occupied slots remain
 // addressable even after transfers leave holes or the ledger grows.
 return Math.max(VICTORY_GRID_COLUMNS,Math.ceil((list?.length||0)/VICTORY_GRID_COLUMNS)*VICTORY_GRID_COLUMNS);
}
export function victoryGridPage(list,index=0){
 const limit=victoryGridLimit(list),pages=Math.max(1,Math.ceil(limit/VICTORY_PAGE_SIZE));
 const page=Math.max(0,Math.min(pages-1,Math.floor(index/VICTORY_PAGE_SIZE))),start=page*VICTORY_PAGE_SIZE,end=Math.min(limit,start+VICTORY_PAGE_SIZE);
 return {page,pages,start,end,rows:(end-start)/VICTORY_GRID_COLUMNS,limit};
}
export function victoryGridNavigation(panel,index,action,chest){
 const columns=VICTORY_GRID_COLUMNS,limit=panel==='pack'?BACKPACK_GRID_SLOTS:victoryGridLimit(chest);
 const i=Math.max(0,Math.min(limit-1,index)),col=i%columns;
 if(action==='down'&&panel==='chest'&&i>=limit-columns)return {panel:'pack',index:col};
 if(action==='up'&&panel==='pack'&&i<columns)return {panel:'chest',index:Math.min(victoryGridLimit(chest)-1,victoryGridLimit(chest)-columns+col)};
 const step=action==='down'?columns:action==='up'?-columns:action==='next'?1:-1;
 return {panel,index:['up','down'].includes(action)?Math.max(0,Math.min(limit-1,i+step)):(i+step+limit)%limit};
}
