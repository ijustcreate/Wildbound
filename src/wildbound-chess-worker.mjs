import {chooseChessMove} from './wildbound-chess.mjs';

self.addEventListener('message', ({data}) => {
  self.postMessage({id: data.id, move: chooseChessMove(data.position, data.level)});
});
