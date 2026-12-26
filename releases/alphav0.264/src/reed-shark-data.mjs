export const REED_SHARKS = Object.freeze({
 reed_shark_mako: { name:'Mako Reed Shark', hp:58, speed:73, damage:10, size:32, radius:10, style:'mako' },
 reed_shark_leopard: { name:'Leopard Reed Shark', hp:48, speed:59, damage:9, size:30, radius:10, style:'leopard' },
 reed_shark_white: { name:'Great White Reed Shark', hp:178, speed:63, damage:21, size:46, radius:17, style:'white' },
 reed_shark_streamer: { name:'Streamer Reed Shark', hp:52, speed:65, damage:10, size:24, radius:9, style:'streamer' },
});

export const reedShark = kind => Object.hasOwn(REED_SHARKS,kind) ? REED_SHARKS[kind] : null;

// The slot count defines the school. All slots share an authored field and travel direction.
export const REED_SHARK_HABITATS = [
 { id:'mako-clearing', name:'Mako Grass Clearing', x:9850,y:7040,w:405,h:220,crop:'reedgrass',kind:'reed_shark_mako',count:5,room:null },
 { id:'leopard-wheat', name:'Leopard Wheat Field', x:4270,y:2750,w:304,h:178,crop:'wheat',kind:'reed_shark_leopard',count:4,room:null },
 { id:'white-cavern', name:'Great White Cave Grass', x:8780,y:5530,w:308,h:182,crop:'cavegrass',kind:'reed_shark_white',count:1,room:'caverns' },
 { id:'streamer-lavender', name:'Streamer Lavender Field', x:11320,y:5090,w:316,h:188,crop:'lavender',kind:'reed_shark_streamer',count:6,room:null },
];
export const reedSharkHabitat = id => REED_SHARK_HABITATS.find(field=>field.id===id);

