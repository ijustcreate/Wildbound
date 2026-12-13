const fs=require("fs")
const result=require("esbuild").buildSync({nodePaths:process.env.NODE_PATH?.split(require("path").delimiter),entryPoints:["Feedback.tsx"],bundle:true,write:false,outdir:"build",jsx:"automatic",minify:true,external:["/assets/*"]})
const get=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
fs.writeFileSync("index.html",`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:"><title>Wildbound · Tasks and feedback</title><style>${get(".css")}</style><div id="root"></div><script>${get(".js").replace(/<\/script/gi,"<\\/script")}</script></html>`)

