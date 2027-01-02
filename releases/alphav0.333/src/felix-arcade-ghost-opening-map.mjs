// Original hand-drawn garden maze. Symmetric long loops, staggered short
// crosscuts, a central fenced spirit pen and paired side tunnels. No ROM,
// external maze data or traced commercial map.
export const GHOST_OPENING_LAYOUT_ID=0x6d5831;
const ROWS=Object.freeze([
 '###########################',
 '#.........................#',
 '#.###.#####.#.#.#####.###.#',
 '#.....#.....#.#.....#.....#',
 '#.#####.###.#.#.###.#####.#',
 '#.......#.........#.......#',
 '#.#.###.#.###.###.#.###.#.#',
 '#.#.....................#.#',
 '#.###.###.###G###.###.###.#',
 '..........#PPPPP#..........',
 '#.#.#.###.#PPPPP#.###.#.#.#',
 '#.........#PPPPP#.........#',
 '#.#.###.#.#######.#.###.#.#',
 '#.....#.............#.....#',
 '#.###.#.###.#.#.###.#.###.#',
 '#...#.................#...#',
 '#.#.#.#####.#.#.#####.#.#.#',
 '#.#.........#.#.........#.#',
 '#.#.#####.#.#.#.#.#####.#.#',
 '#.........................#',
 '###########################',
]);
export function createGhostOpeningMaze(){
 const cells=ROWS.join(''),idx=(x,y)=>y*27+x,start=idx(13,15),powers=Object.freeze([idx(1,1),idx(25,1),idx(1,19),idx(25,19)]);
 return Object.freeze({id:GHOST_OPENING_LAYOUT_ID,cells,powers,pelletCells:Object.freeze([...cells].flatMap((v,i)=>v==='.'&&i!==start?[i]:[]))});
}
