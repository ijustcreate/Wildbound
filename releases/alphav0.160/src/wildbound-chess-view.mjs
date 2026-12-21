export const CHESS_VIEW_COUNT = 8;
export const CHESS_VIEW_STEP = 2 * Math.PI / CHESS_VIEW_COUNT;
export const CHESS_CANVAS_WIDTH = 392;
export const CHESS_CANVAS_HEIGHT = 270;
export const CHESS_BOARD_CENTER = Object.freeze({x:CHESS_CANVAS_WIDTH / 2, y:141});
export const CHESS_BOARD_RIM = .48;
const FILE_WIDTH = 21;
const RANK_HEIGHT = 13;
// A 45° turn of the diamond grid gives the dimensions of a straight-on
// tile. Endless uses this same pitch and moves the camera over the grid.
export const CHESS_TILE_WIDTH = FILE_WIDTH * Math.SQRT2;
export const CHESS_TILE_HEIGHT = RANK_HEIGHT * Math.SQRT2;

export function chessView(angle = 0, portrait = false) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  // A fixed camera lets the corners swing out without zooming the board.
  const fileWidth = FILE_WIDTH, rankHeight = RANK_HEIGHT * (portrait ? 1.27 + .07 * Math.cos(angle * 2) ** 2 : 1);
  const taper = down => 1 + .008 * down;
  const point = (col, row) => {
    const x = col - 4, y = row - 4;
    const u = x * cosine - y * sine, v = x * sine + y * cosine;
    return [CHESS_BOARD_CENTER.x + (u - v) * fileWidth * taper(u + v), CHESS_BOARD_CENTER.y + (u + v) * rankHeight];
  };
  const cell = (x, y) => {
    const down = (y - CHESS_BOARD_CENTER.y) / rankHeight;
    const across = (x - CHESS_BOARD_CENTER.x) / (fileWidth * taper(down));
    const u = (across + down) * .5, v = (down - across) * .5;
    return [4 + u * cosine + v * sine, 4 - u * sine + v * cosine];
  };
  return {point, cell};
}

// Fit the phone to the carved rim instead of the transparent capture margins.
export function portraitChessScale(view) {
  const lo=-CHESS_BOARD_RIM, hi=8+CHESS_BOARD_RIM;
  const radius=Math.max(...[[lo,lo],[lo,hi],[hi,hi],[hi,lo]].map(
    ([x,y])=>Math.abs(view.point(x,y)[0]-CHESS_BOARD_CENTER.x)));
  return CHESS_CANVAS_WIDTH/(2*radius+8);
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
  const {radius=26, above=53, below=14} = footprint;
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
