export const CHESS_VIEW_COUNT = 8;
export const CHESS_VIEW_STEP = 2 * Math.PI / CHESS_VIEW_COUNT;
export const CHESS_CANVAS_WIDTH = 392;
export const CHESS_CANVAS_HEIGHT = 270;
export const CHESS_BOARD_CENTER = Object.freeze({x:CHESS_CANVAS_WIDTH / 2, y:141});
const FILE_WIDTH = 21;
const RANK_HEIGHT = 13;

export function chessView(angle = 0) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  // Keep the projected board footprint consistent as its corners swing in and out.
  const span = Math.max(Math.abs(cosine), Math.abs(sine));
  const fileWidth = FILE_WIDTH / span;
  const rankHeight = RANK_HEIGHT / span;
  const point = (col, row) => {
    const x = col - 4, y = row - 4;
    const u = x * cosine - y * sine, v = x * sine + y * cosine;
    return [CHESS_BOARD_CENTER.x + (u - v) * fileWidth, CHESS_BOARD_CENTER.y + (u + v) * rankHeight];
  };
  const cell = (x, y) => {
    const across = (x - CHESS_BOARD_CENTER.x) / fileWidth;
    const down = (y - CHESS_BOARD_CENTER.y) / rankHeight;
    const u = (across + down) * .5, v = (down - across) * .5;
    return [4 + u * cosine + v * sine, 4 - u * sine + v * cosine];
  };
  return {point, cell};
}

export function chessScreenStep(angle, dx, dy) {
  const quarter = (Math.round(angle / (Math.PI / 2)) % 4 + 4) % 4;
  const [col,row]=[[dx,dy],[dy,-dx],[-dx,-dy],[-dy,dx]][quarter];
  return [col||0,row||0];
}
