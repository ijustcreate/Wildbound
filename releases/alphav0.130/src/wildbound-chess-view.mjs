export const CHESS_VIEW_COUNT = 8;
export const CHESS_VIEW_STEP = 2 * Math.PI / CHESS_VIEW_COUNT;
export const CHESS_CANVAS_WIDTH = 392;
export const CHESS_CANVAS_HEIGHT = 270;
export const CHESS_BOARD_CENTER = Object.freeze({x:CHESS_CANVAS_WIDTH / 2, y:141});
export const CHESS_BOARD_RIM = .48;
const FILE_WIDTH = 21;
const RANK_HEIGHT = 13;

export function chessView(angle = 0) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  // A fixed camera lets the corners swing out without zooming the board.
  const fileWidth = FILE_WIDTH, rankHeight = RANK_HEIGHT;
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

export function chessScreenStep(angle, dx, dy) {
  const quarter = (Math.round(angle / (Math.PI / 2)) % 4 + 4) % 4;
  const [col,row]=[[dx,dy],[dy,-dx],[-dx,-dy],[-dy,dx]][quarter];
  return [col||0,row||0];
}
