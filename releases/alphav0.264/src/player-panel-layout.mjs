// Keep a player's dock independent of which other menus happen to be open.
// Extra local players share the two edge rails; the middle stays playable.
const SIDE_ORDER = ['left', 'right', 'right', 'left'];
const GAP = 8;

// Prefer immediately beside the scene object; clamp over it on narrow screens.
export function anchoredPopupBox(width,height,maxWidth,maxHeight,anchorX,anchorY,margin=8){
 const box=centeredPopupBox(width,height,maxWidth,maxHeight,margin);
 const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
 const beside=anchorX-box.width-12;
 box.x=clamp(beside>=margin?beside:anchorX-box.width/2,margin,Math.max(margin,width-box.width-margin));
 box.y=clamp(anchorY-box.height*.25,margin,Math.max(margin,height-box.height-margin));
 return box;
}

export function centeredPopupBox(width, height, maxWidth, maxHeight, margin = 16) {
  const popupWidth = Math.max(1, Math.min(maxWidth, width - margin * 2));
  const popupHeight = Math.max(1, Math.min(maxHeight, height - margin * 2));
  return {
    x: Math.max(0, (width - popupWidth) / 2),
    y: Math.max(0, (height - popupHeight) / 2),
    width: popupWidth,
    height: popupHeight,
  };
}

// Keep the whole menu inside a convex pane, including along diagonal seams.
export function fitPanePanel(polygon, width, height, preferred) {
  const levels = new Set(polygon.map(p => p.y));
  for (let step = 0; step <= 16; step++) levels.add(height * step / 16);
  const sections = [...levels].sort((a, b) => a - b).map(y => {
    let left = Infinity, right = -Infinity;
    for (let edge = 0; edge < polygon.length; edge++) {
      const a = polygon[edge], b = polygon[(edge + 1) % polygon.length];
      if (a.y === b.y || y < Math.min(a.y, b.y) || y > Math.max(a.y, b.y)) continue;
      const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    return {y, left, right};
  });
  let best = {x: width / 2, y: height / 2, width: 0, height: 0};
  let bestScore = 0;
  for (let i = 0; i < sections.length; i++) {
    const top = sections[i];
    for (let j = i + 1; j < sections.length; j++) {
      const bottom = sections[j];
      const left = Math.max(top.left, bottom.left), right = Math.min(top.right, bottom.right);
      const w = right - left, h = bottom.y - top.y;
      // Convexity keeps the rectangle inside the cell between its two edges.
      if (w <= 0) continue;
      const score = preferred ? Math.min(w / preferred.width, h / preferred.height) : w * h;
      if (score > bestScore || (score === bestScore && w * h > best.width * best.height)) {
        bestScore = score;
        best = {x: left, y: top.y, width: w, height: h};
      }
    }
  }
  return best;
}

export function panelWidth(player) {
  if (player.room && !player.ui) return 800;
  if (player.ui?.socket) return 820;
  if (player.ui?.shop === 'npc-dialogue') return 520;
  if (player.ui?.shop === 'vending') return 560;
  if (player.ui?.shop === 'robot-intro') return 440;
  if (player.ui?.storage === 'starter') return 540;
  if (player.ui?.loot) return ['victory', 'tv-victory'].includes(player.ui.storage) ? 440 : 620;
  if (player.ui?.shop === 'robot') return 480;
  if (player.ui && !player.ui.shop) return ['pack','gear'].includes(player.ui.panel)&&player.ui.storage==null&&!player.ui.quidditchBoard?472:520;
  if (player.ui?.shop === 'merchant') return 560;
  return player.room ? 800 : 480;
}

export function planPlayerPanels(players, open, width, height, sizing = {}) {
  const result = new Map();
  // Trading needs reading space. Two shops share the whole window instead of
  // reserving the wide gameplay corridor used by ordinary inventory docks.
  if(open.filter(p=>p.ui?.shop==='merchant').length>=2){
    const ordered=[...open].sort((a,b)=>players.indexOf(a)-players.indexOf(b));
    const columns=ordered.length>4&&width>=1100?3:2,rows=Math.ceil(ordered.length/columns),inset=Math.min(28,Math.max(16,width*.025)),gap=12;
    const w=Math.max(1,(width-inset*2-gap*(columns-1))/columns),h=Math.max(1,(height-inset*2-gap*(rows-1))/rows);
    ordered.forEach((p,i)=>result.set(p.id,{x:inset+(i%columns)*(w+gap),y:inset+Math.floor(i/columns)*(h+gap),width:w,height:h,side:i%columns===0?'left':'right'}));
    return result;
  }
  const sides = {left: [], right: []};
  for (const player of open) {
    const index = Math.max(0, players.findIndex(p => p.id === player.id));
    sides[SIDE_ORDER[index % SIDE_ORDER.length]].push({player, index});
  }
  const hasBoth = sides.left.length > 0 && sides.right.length > 0;
  // A central strip remains clear even when both sides have large chest menus.
  const clearWidth = Math.max(240, width * .25);
  const dockInset = players.length > 1 ? Math.min(64, Math.max(GAP, width * .05), (clearWidth + GAP * 2 - 120) / 2) : GAP;
  const railWidth = Math.max(1, hasBoth ? (width - clearWidth - GAP * 2) / 2 : width - dockInset * 2);
  for (const side of ['left', 'right']) {
    const occupants = sides[side].sort((a, b) => a.index - b.index);
    const cellHeight = (height - GAP * (occupants.length + 1)) / Math.max(1, occupants.length);
    for (let row = 0; row < occupants.length; row++) {
      const {player} = occupants[row];
      // Stacked invitations leave their traveller a readable strip beside the replies.
      const invitationWidth = player.ui?.flooInvite && !hasBoth && open.length > 1 ? width * .55 : railWidth;
      const w = Math.max(1, Math.min(sizing.width?.(player) ?? panelWidth(player), railWidth, invitationWidth));
      const h = Math.max(1, Math.min(sizing.height?.(player) ?? (player.ui?.shop === 'npc-dialogue' ? 600 : player.ui?.shop === 'robot-intro' ? 510 : player.ui?.loot && ['victory', 'tv-victory'].includes(player.ui.storage) ? 520 : 800), cellHeight));
      const bottomDock = [2, 3].includes(occupants[row].index % SIDE_ORDER.length);
      const y = bottomDock && row === occupants.length - 1
        ? height - GAP - h
        : GAP + row * (cellHeight + GAP);
      result.set(player.id, {x: side === 'left' ? dockInset : width - w - dockInset, y, width: w, height: h, side});
    }
  }
  return result;
}

export function openPlayArea(layout, width, height) {
  let left = 0, right = width, top=0, bottom=height;
  for (const box of layout.values()) {
    if (box.side === 'left') left = Math.max(left, box.x + box.width);
    else if(box.side==='top')top=Math.max(top,height/2,box.y+box.height);
    else if(box.side==='bottom')bottom=Math.min(bottom,height/2,box.y);
    else right = Math.min(right, box.x);
  }
  if (right - left < 120) return {x: width / 2, y: height / 2, width};
  return {x: (left + right) / 2, y: bottom-top>=80?(top+bottom)/2:height/2, width: right - left};
}
