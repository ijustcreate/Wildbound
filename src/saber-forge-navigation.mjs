// Layout rows are measured by HeroUI, so narrow and split panels use the same
// directional model as the controls the player can actually see.
export function moveForgeFocus(ui,choices,direction){
 const rows=ui.forgeRows?.filter(row=>row.length) || [];
 const flat=rows.flat(),current=flat.find(cell=>cell.index===ui.index);
 if(!current||direction==='next'||direction==='prev'||direction==='left'||direction==='right'){
  const order=flat.length===choices.length?flat.map(cell=>cell.index):choices.map((_,index)=>index);
  const step=['next','right','down'].includes(direction)?1:-1;
  ui.index=order[(Math.max(0,order.indexOf(ui.index))+step+order.length)%order.length];return;
 }
 const row=rows.findIndex(cells=>cells.includes(current));
 const next=rows[(row+(direction==='down'?1:-1)+rows.length)%rows.length];
 ui.index=next.reduce((best,cell)=>Math.abs(cell.x-current.x)<Math.abs(best.x-current.x)?cell:best).index;
}

export function measureForgeRows(panel,ui){
 const rows=[];
 for(const button of panel.querySelectorAll('.saber-forge .npc-dialogue-choice')){
  const r=button.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  // The pinned create button is always the final row, even when content scrolls.
  let row=rows.at(-1);
  if(!row||button.classList.contains('saber-create')||Math.abs(row.y-r.top)>4){row=[];row.y=r.top;rows.push(row);}
  row.push({index:Number(button.dataset.index),x:r.left+r.width/2});
 }
 ui.forgeRows=rows;
}
