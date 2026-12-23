# QA overlay only: same native head pivot/zoom and crop window across both renders.
# The approved stock crop is the anatomical reference, not a template for tails/crests.
from pathlib import Path
from PIL import Image,ImageDraw
import json, sys
root=Path(__file__).resolve().parents[1]/'test-output'/'explorer-hair-rounding'
labels=['none','crop','bob','long','ponytail','mohawk','curls','sidepart','undercut','pixie','waves','afro','braids','locs','topknot','twinbraids','sideponytail','shag','spikes','orchard_braid','fiddler_curls','salt_ringlets','pilot_coil','netmaker_plait','marsh_sweep']
dirs=[0,1,2,3,4,5,6,7]
after=sys.argv[1] if len(sys.argv)>1 else 'after'
def tile(stage,hair,d):
 i=labels.index(hair); group=(i//5)*5;row=i%5
 # Same renderer camera origin, fixed native tile pivot; remove torso region.
 im=Image.open(root/stage/f'styles-{group+1:02d}-{group+5:02d}.png').convert('RGB')
 return im.crop((d*150,24+row*194,d*150+150,24+row*194+143))
def mask(im):
 return im.point(lambda x:x).convert('RGB') # mask uses exact flat background below
def coverage(im):
 return [rgb!=(16,41,34) for rgb in im.getdata()]
def compare(ref,actual):
 r,a=coverage(ref),coverage(actual)
 out=Image.new('RGB',ref.size); values=[]
 overlap=union=0
 for isref,isactual in zip(r,a):
  if isref or isactual:union+=1
  if isref and isactual:overlap+=1;values.append((160,177,129))
  elif isref:values.append((216,104,131)) # rose: approved crop only
  elif isactual:values.append((88,175,211)) # cyan: hairstyle-specific visible silhouette
  else:values.append((16,41,34))
 out.putdata(values)
 return out,round(overlap/max(1,union),4)
styles=['none','bob','ponytail','undercut','waves','braids','sidepart','pixie']
canvas=Image.new('RGB',(150*5,164*len(styles)),(16,41,34));d=ImageDraw.Draw(canvas)
report=[]
for i,hair in enumerate(styles):
 view=2;ref=tile('before','crop',view);before=tile('before',hair,view);result=tile(after,hair,view)
 a,old=compare(ref,before);b,new=compare(ref,result)
 for j,im in enumerate([ref,before,result,a,b]):canvas.paste(im,(150*j,164*i+18))
 for j,name in enumerate(['Approved crop',hair+' before',hair+' '+after,'Before vs crop','After vs crop']):d.text((j*150+3,i*164+3),name,fill=(226,218,181))
 report.append({'style':hair,'direction':'W','overlapBefore':old,'overlapAfter':new})
canvas.save(root/('profile-overlay-'+after+'.png'))
# Count full-grid changes, but never equate similarity to aesthetic success.
for hair in labels:
 for view in dirs:
  ref=tile('before','crop',view);_,old=compare(ref,tile('before',hair,view));_,new=compare(ref,tile(after,hair,view))
  report.append({'style':hair,'direction':view,'overlapBefore':old,'overlapAfter':new})
(root/('silhouette-comparison-'+after+'.json')).write_text(json.dumps(report,indent=2))
