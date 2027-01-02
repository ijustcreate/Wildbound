import {buildRedwoodFloor} from './redwood-forest-floor-art.mjs';

const floor=buildRedwoodFloor(),{width,height}=floor;
const pixels=floor.getContext('2d').getImageData(0,0,width,height).data.buffer;
self.postMessage({width,height,pixels},[pixels]);
