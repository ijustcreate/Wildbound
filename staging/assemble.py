import pathlib,subprocess,json,hashlib,os,shutil,datetime
# Entire release asset tree is preserved by immutable Git object references. The only read from previous package is text metadata.
ROOT=pathlib.Path.cwd(); SRC='f088c80875b68eecc9c730e56d24952f873b5519'; PAGES='74292e2ed82dfa77829e7f4fe7cdc4fd42b19d01'; VER='alphav0.267'
prior='releases/alphav0.265'; current='releases/'+VER
web=ROOT/'web'; stage=ROOT/'release-meta';stage.mkdir(exist_ok=True)
def git(*argv,env=None,input=None):return subprocess.check_output(['git',*argv],env=env,input=input).decode().strip()
def prior_text(path):return git('show',PAGES+':'+prior+'/'+path)
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for rel,expected in json.load(open('staging/expected-build-sha256.json')).items():
 assert h(web/rel)==expected, (rel,h(web/rel),expected)
print('Generated app, workers, CSS, HTML and PWA descriptors exactly match tested local bundle hashes')
for x in json.load(open('staging/source-overlay.json')):
 path=x['path']; p=ROOT/path
 if not path.startswith(('src/','assets/','docs/')) and path not in ('app.mjs','index.html'):continue
 assert git('hash-object',path)==x['sha'],path
 if path.startswith(('src/','assets/','docs/')) and not (web/path).exists():
  (web/path).parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p, web/path)
manifest=json.loads(prior_text('offline-files.json')); assert manifest['version']=='alphav0.265'
metadata={'version':VER,'sourceVersion':'1.2.118','sourceCommit':SRC,'sourceDirty':False,'builtAt':datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z'),'path':current+'/'}
(web/'web-build.json').write_text(json.dumps(metadata,indent=2)+'\n')
files={x['path']:x for x in manifest['files']}
# Immutable list retained, only new files and explicit replacements hashed from tested bytes.
for p in web.rglob('*'):
 if not p.is_file():continue
 rel=p.relative_to(web).as_posix()
 if rel in ('offline-files.json','.nojekyll'):continue
 files[rel]={'path':rel,'bytes':p.stat().st_size,'sha256':h(p)}
assert all(not x.startswith('assets/sfx/dragon2/') for x in files)
assert set(x['path'] for x in manifest['files']).issubset(files)
manifest={'schema':1,'version':VER,'bytes':sum(x['bytes'] for x in files.values()),'files':sorted(files.values(),key=lambda x:x['path'])}
(web/'offline-files.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
# Prior release tree only. All unchanged media retained via reference, never checked out.
release_tree=git('rev-parse',PAGES+':'+prior)
env=os.environ.copy();env['GIT_INDEX_FILE']=str(stage/'index.release')
git('read-tree',release_tree,env=env)
for p in web.rglob('*'):
 if p.is_file():
  rel=p.relative_to(web).as_posix();blob=git('hash-object','-w',str(p))
  git('update-index','--add','--cacheinfo','100644,'+blob+','+rel,env=env)
new_release=git('write-tree','--missing-ok',env=env)
# Stage prospective release and stable pointer in new detached tree. Workflow will push only separate candidate branch, never gh-pages.
env['GIT_INDEX_FILE']=str(stage/'index.pages')
git('read-tree',PAGES+'^{tree}',env=env);git('read-tree','--prefix='+current+'/',new_release,env=env)
def change(path,data):
 p=stage/'temp';p.write_bytes(data.encode('utf8') if isinstance(data,str) else data)
 blob=git('hash-object','-w',str(p));git('update-index','--add','--cacheinfo','100644,'+blob+','+path,env=env)
change('alpha/index.html',(web/'offline-shell.html').read_bytes());change('alpha/wildbound.webmanifest',(web/'offline.webmanifest').read_bytes());change('alpha/web-build.json',(web/'web-build.json').read_bytes())
change('index.html',(ROOT/'docs/web-index.html').read_text().replace('{{version}}',VER))
change('feedback/index.html',(ROOT/'docs/web-feedback.html').read_text().replace('{{version}}',VER))
target='../'+current+'/'
change('latest/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="0;url='+target+'"><title>Play Wildbound '+VER+'</title><a href="'+target+'">Play Wildbound '+VER+'</a></html>')
pages_tree=git('write-tree','--missing-ok',env=env)
commit=git('commit-tree',pages_tree,'-p',PAGES,input=('Prepare immutable Wildbound '+VER+' arcade release\n').encode())
print('Release tree',new_release,'candidate commit',commit,'file count',len(files),'bytes',manifest['bytes'])
git('push','origin',commit+':refs/heads/wildbound-alpha267-candidate')
