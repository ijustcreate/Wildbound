import {expeditionSceneFor} from './expedition-player-layers.mjs';
// The test table is a world-space object belonging to one expedition scene.
// A renderer or collision query in another split pane must not see it.
export function eventTestScene(g,p){
 return g?.trainTest?'rail:'+expeditionSceneFor(g,p)+':'+(g.trainTest.finalGame?.western?'west':'present'):'classic:'+(g?.generatedEnvironment||g?.environment||'');
}
export function eventTestBoardInScene(g,p){
 const b=g?.eventTestBoard;return b&&(b.scene==null||b.scene===eventTestScene(g,p))?b:null;
}
