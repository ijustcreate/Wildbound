"""Separate portable Windows x64 Link Host preview, never modifies other builds.
Inputs must be verified official runtime archives and the exact ws 8.21.3 package.
Usage: python scripts/package-link-host.py RUNTIME_DIR WS_PACKAGE_DIR OUTPUT_ZIP
"""
import hashlib,json,os,shutil,subprocess,sys,tarfile,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
runtime,ws,out=map(lambda p:Path(p).resolve(),sys.argv[1:4])
def h(path):
 d=hashlib.sha256()
 with path.open("rb") as f:
  for chunk in iter(lambda:f.read(1024*1024),b""):d.update(chunk)
 return d.hexdigest()
electron=runtime/'electron-win.zip';sdl=runtime/'sdl-win.tgz';npm=runtime/'kmamal-sdl-0.11.13.tgz'
assert h(electron)=='dcd36396a606a5ae2f5651b4ee6bb463a624dbf15f786eda57cee2cc361c138c'
assert h(sdl)=='9e365b1c08f54fd96ddd77ffd9b1be291ec5ddb5036460db3ad75e1786b466ee'
assert json.loads((ws/'package.json').read_text())['version']=='8.21.3'
commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
branch=subprocess.check_output(['git','branch','--show-current'],cwd=root,text=True).strip()
stage=runtime/('link-host-'+commit[:12])
if stage.exists() or out.exists():raise SystemExit('Refusing to overwrite preexisting staging/output directory or zip.')
stage.mkdir()
with zipfile.ZipFile(electron) as z:
 for name in z.namelist():
  target=(stage/name).resolve()
  if not target.is_relative_to(stage):raise ValueError(name)
 z.extractall(stage)
app=stage/'resources'/'app';app.mkdir()
files=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0')
dirs={'assets','src','authored','worlds','vendor','feedback','scripts','lan'}
exclude=('assets/sfx/dragon2/','assets/shore-goblin/source/','assets/spider-wow/','assets/boar-wow/','assets/elephant-wow/','scripts/verify-lan-browser.py','scripts/lan-browser-test-host.cjs','scripts/package-link-host.py')
selected=[f for f in files if f and not f.startswith(exclude) and (f.split('/')[0] in dirs or '/' not in f and (f.endswith('.cjs') or f in ['app.mjs','index.html','package.json','Start Wildbound Link Host.cmd']))]
# Worktree source is not used: the committed tree is authoritative.
with subprocess.Popen(['git','archive','--format=tar',commit,*selected],cwd=root,stdout=subprocess.PIPE) as p:
 with tarfile.open(fileobj=p.stdout,mode='r|') as archive:archive.extractall(app,filter='data')
 if p.wait():raise RuntimeError('git archive failed')
modules=app/'node_modules';modules.mkdir()
shutil.copytree(ws,modules/'ws')
sdl_root=modules/'@kmamal'/'sdl';sdl_root.mkdir(parents=True)
with tarfile.open(npm,'r:gz') as t:
 for member in t.getmembers():
  if not member.isfile() or not member.name.startswith('package/'):continue
  relative=member.name.removeprefix('package/')
  if not (relative.startswith(('src/javascript/','src/types/')) or relative in ['package.json','LICENSE','README.md','README']):continue
  dst=(sdl_root/relative).resolve()
  if not dst.is_relative_to(sdl_root):raise ValueError(relative)
  dst.parent.mkdir(parents=True,exist_ok=True)
  with t.extractfile(member) as f,dst.open('wb') as target:shutil.copyfileobj(f,target)
with tarfile.open(sdl,'r:gz') as t:
 dest=sdl_root/'dist';dest.mkdir()
 for name in ['sdl.node','SDL2.dll']:
  member=t.getmember(name)
  with t.extractfile(member) as f,(dest/name).open('wb') as target:shutil.copyfileobj(f,target)
pkg=json.loads((app/'package.json').read_text())
pkg.update(name='wildbound-link-host',productName='Wildbound Link Host',version='0.1.0')
(app/'package.json').write_text(json.dumps(pkg,indent=2)+'\n')
# Runtime's default app and Electron exe are retained unchanged. The explicit
# relative app path in the .cmd guarantees this separate source is selected.
shutil.copy2(app/'Start Wildbound Link Host.cmd',stage/'Start Wildbound Link Host.cmd')
shutil.copy2(app/'lan'/'README.md',stage/'READ ME - Link Play.md')
build={'target':'windows-x64-link-host-preview','version':'link-host-v0.1.0','sourceBranch':branch,'sourceCommit':commit,'sourceBase':'f736f69704ff4085d9fc92a8779c02655dcf9219','electron':'41.0.2','electronSha256':h(electron),'sdl':'0.11.13','sdlSha256':h(sdl),'ws':'8.21.3','profile':'Wildbound Handheld Link Host','referenceSoundFilesExcluded':True,'physicalWindowsBootVerified':False}
(stage/'link-host-build.json').write_text(json.dumps(build,indent=2)+'\n')
for name in ['electron.exe','resources/app/main.cjs','resources/app/preload.cjs','resources/app/network.cjs','resources/app/lan/room.cjs','resources/app/lan/client.js','resources/app/node_modules/ws/package.json','resources/app/node_modules/@kmamal/sdl/dist/sdl.node','resources/app/src/lan-second-screen.mjs','Start Wildbound Link Host.cmd']:
 assert (stage/name).is_file(),name
assert not (app/'assets/sfx/dragon2').exists()
for path in [stage/'electron.exe',sdl_root/'dist'/'sdl.node',sdl_root/'dist'/'SDL2.dll']:assert path.read_bytes()[:2]==b'MZ',path
for name in ['app.mjs','main.cjs','network.cjs','preload.cjs','lan/room.cjs','lan/client.js','src/lan-second-screen.mjs']:
 assert (app/name).read_bytes()==subprocess.check_output(['git','show',f'{commit}:{name}'],cwd=root),name
with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 for p in sorted(stage.rglob('*')):
  if p.is_file():z.write(p,Path('Wildbound Link Host')/p.relative_to(stage))
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
print(json.dumps({'zip':str(out),'size':out.stat().st_size,'sha256':h(out),'stage':str(stage),'sourceCommit':commit,'entries':len(z.namelist()),'build':build},indent=2))
