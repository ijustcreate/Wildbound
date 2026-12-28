import {buildRedwoodFloor} from './redwood-forest-floor-art.mjs';

const bitmap=buildRedwoodFloor().transferToImageBitmap();
self.postMessage(bitmap,[bitmap]);
