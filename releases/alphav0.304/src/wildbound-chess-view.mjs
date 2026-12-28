export const CHESS_VIEW_COUNT = 8;
export const CHESS_VIEW_STEP = 2 * Math.PI / CHESS_VIEW_COUNT;
export const CHESS_CANVAS_WIDTH = 392;
export const CHESS_CANVAS_HEIGHT = 270;
export const CHESS_BOARD_CENTER = Object.freeze({x:CHESS_CANVAS_WIDTH / 2, y:141});
export const CHESS_BOARD_RIM = .48;
export const CHESS_PHONE_RIM = .14;
const FILE_WIDTH = 21;
const RANK_HEIGHT = 13.7;
// A 45° turn of the diamond grid gives the dimensions of a straight-on
// tile. Endless uses this same pitch and moves the camera over the grid.
export const CHESS_TILE_WIDTH = FILE_WIDTH * Math.SQRT2;
export const CHESS_TILE_HEIGHT = RANK_HEIGHT * Math.SQRT2;

export function chessView(angle = 0, portrait = false, rankScale = 1) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  // A fixed camera lets the corners swing out without zooming the board.
  const fileWidth = FILE_WIDTH, rankHeight = portrait ? 13 * (1.27 + .07 * Math.cos(angle * 2) ** 2) : RANK_HEIGHT * rankScale;
  const centerY=portrait?CHESS_BOARD_CENTER.y:CHESS_CANVAS_HEIGHT/2;
  const taper = down => 1 + .008 * down;
  const point = (col, row) => {
    const x = col - 4, y = row - 4;
    const u = x * cosine - y * sine, v = x * sine + y * cosine;
    return [CHESS_BOARD_CENTER.x + (u - v) * fileWidth * taper(u + v), centerY + (u + v) * rankHeight];
  };
  const cell = (x, y) => {
    const down = (y - centerY) / rankHeight;
    const across = (x - CHESS_BOARD_CENTER.x) / (fileWidth * taper(down));
    const u = (across + down) * .5, v = (down - across) * .5;
    return [4 + u * cosine + v * sine, 4 - u * sine + v * cosine];
  };
  return {point, cell};
}

// The phone's side panel leaves a nearly square area on shorter screens.
// Fit the projected rim and the tallest occupied squares, not the transparent
// canvas used for walking onto the board. Empty ranks never change the fit.
export function landscapeChessView(angle,width,height) {
  const rankScale=Math.min(1.28,Math.max(1,1.43*height/width));
  const view=chessView(angle,false,rankScale);
  let radius=0,above=0,below=0;
  function include(edge,halfWidth,headroom,base){
    for(const col of [edge,8-edge])for(const row of [edge,8-edge]){
      const [x,y]=view.point(col,row);
      radius=Math.max(radius,Math.abs(x-CHESS_CANVAS_WIDTH/2)+halfWidth);
      above=Math.max(above,CHESS_CANVAS_HEIGHT/2-y+headroom);
      below=Math.max(below,y-CHESS_CANVAS_HEIGHT/2+base);
    }
  }
  include(-CHESS_PHONE_RIM,2,2,6);
  include(.5,21,41,7);
  const scale=Math.min(width/(2*radius),height/(above+below));
  return {...view,scale,offsetY:(above-below)*scale/2,rankScale};
}

// The full carved rim sets the base scale for narrow windows and Endless.
export function portraitChessScale(view) {
  const lo=-CHESS_BOARD_RIM, hi=8+CHESS_BOARD_RIM;
  const radius=Math.max(...[[lo,lo],[lo,hi],[hi,hi],[hi,lo]].map(
    ([x,y])=>Math.abs(view.point(x,y)[0]-CHESS_BOARD_CENTER.x)));
  return CHESS_CANVAS_WIDTH/(2*radius+8);
}

// The phone references fill the width with the diamond and use about 84%
// across the middle of a straight board. Ease in the extra 20% as the
// corners turn away from the edges, leaving the dock and world stationary.
export function phoneChessScale(angle,meadow=true) {
  const diamond = CHESS_CANVAS_WIDTH / (16 * FILE_WIDTH + 4);
  const framed = CHESS_CANVAS_WIDTH / (2 * (8 + 2 * CHESS_PHONE_RIM) * FILE_WIDTH + 4);
  const start = meadow ? diamond : framed;
  return start + (1.2 * diamond - start) * Math.sin(2 * angle) ** (meadow ? 4 : 6);
}

// Work in the painter's logical coordinates, not device/backing pixels. The
// phone canvas can extend beyond its board element even when its wood fits.
export function chessSpectatorBounds(canvasRect, clipRect, logicalWidth = 536, logicalHeight = 358) {
  const scale = Math.min(canvasRect.width / logicalWidth, canvasRect.height / logicalHeight);
  if (!(scale > 0)) return null;
  const cx = canvasRect.left + canvasRect.width / 2;
  const cy = canvasRect.top + canvasRect.height / 2;
  const left = CHESS_CANVAS_WIDTH / 2 + Math.max(-logicalWidth / 2, (clipRect.left - cx) / scale);
  const right = CHESS_CANVAS_WIDTH / 2 + Math.min(logicalWidth / 2, (clipRect.right - cx) / scale);
  const top = CHESS_CANVAS_HEIGHT / 2 + Math.max(-logicalHeight / 2, (clipRect.top - cy) / scale);
  const bottom = CHESS_CANVAS_HEIGHT / 2 + Math.min(logicalHeight / 2, (clipRect.bottom - cy) / scale);
  return {left, right, top, bottom};
}

export function safeChessSpectatorAnchor(x, y, bounds, footprint = {}) {
  if (!bounds) return [x,y];
  // Keep feet on solid turf, inside the start of the meadow fade.
  if(bounds.meadow){
    const {rx,ry}=bounds.meadow;
    const scale=Math.max(1,Math.hypot((x-196)/rx,(y-135)/ry)/.89);
    x=196+(x-196)/scale;
    y=135+(y-135)/scale;
  }
  // On a phone the full bubble allowance would put captured units back
  // onto the playable ranks. Seat the figure and constrain its bubble separately.
  const {radius=bounds.phone?17:26, above=bounds.phone?31:53, below=bounds.phone?8:14} = footprint;
  const fit = (v,lo,hi,center) => hi < lo ? center : Math.max(lo, Math.min(hi, v));
  return [
    fit(x,bounds.left+radius,bounds.right-radius,(bounds.left+bounds.right)/2),
    fit(y,bounds.top+above,bounds.bottom-below,(bounds.top+bounds.bottom)/2)
  ];
}

export function chessScreenStep(angle, dx, dy) {
  const quarter = (Math.round(angle / (Math.PI / 2)) % 4 + 4) % 4;
  const [col,row]=[[dx,dy],[dy,-dx],[-dx,-dy],[-dy,dx]][quarter];
  return [col||0,row||0];
}
