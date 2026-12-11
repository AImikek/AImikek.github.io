#!/usr/bin/env python3
"""Build the static Art Basel collection from reviewed, locally generated images."""
import argparse,json,html
from pathlib import Path
from PIL import Image,ImageOps
parser=argparse.ArgumentParser();parser.add_argument('--source',required=True,type=Path);parser.add_argument('--partial',action='store_true');parser.add_argument('--allow-unavailable',action='store_true');args=parser.parse_args()
root=Path(__file__).resolve().parents[1];page=root/'art-basel';assets=page/'images';assets.mkdir(parents=True,exist_ok=True)
plan=json.loads((args.source/'collection-plan.json').read_text());entries=plan['entries'];missing=[e['id'] for e in entries if not (args.source/'final'/(e['id']+'.png')).exists()]
unavailable=[id for id in missing if (args.source/'final'/(id+'-error.json')).exists()]
unresolved=[id for id in missing if not (args.allow_unavailable and id in unavailable)]
if unresolved and not args.partial:raise SystemExit('Missing completed studies: '+', '.join(unresolved))
entries=[e for e in entries if e['id'] not in missing]
photos=[];cards=[]
for i,e in enumerate(entries):
 im=ImageOps.exif_transpose(Image.open(args.source/'final'/(e['id']+'.png'))).convert('RGB');w,h=im.size
 for size in [640,1000,1600]:
  dst=assets/(e['id']+'-'+str(size)+'.webp')
  if not dst.exists() or dst.stat().st_mtime<(args.source/'final'/(e['id']+'.png')).stat().st_mtime:
   out=im.copy();out.thumbnail((size,size*2));out.save(dst,'WEBP',quality=87 if size>640 else 82,method=6)
 description=e.get('description') or {'cat':'a golden-orange feline character in a black leather jacket with gold ornamentation','triangles':'overlapping translucent triangles in vibrant pink yellow cyan blue green and orange','lights':'vertical colored light beams layered through a dark mirrored installation'}[e['id']]
 description=description.split(';')[0]
 alt='AI-assisted reinterpretation of '+description+', in a generated gallery setting'
 photo={'id':e['id'],'title':e['title'],'category':e['category'],'alt':alt,'thumb':'images/'+e['id']+'-640.webp','src':'images/'+e['id']+'-1600.webp','width':w,'height':h};photos.append(photo)
 esc=html.escape
 cards.append('<figure class="art-card" data-category="'+e['category']+'"><a class="art-link" href="'+photo['src']+'" aria-label="Open '+esc(e['title'])+'"><img src="'+photo['thumb']+'" srcset="images/'+e['id']+'-640.webp 640w, images/'+e['id']+'-1000.webp 1000w, images/'+e['id']+'-1600.webp 1600w" sizes="(max-width:560px) calc(100vw - 36px), (max-width:1440px) calc((100vw - 144px)/2), 648px" width="'+str(w)+'" height="'+str(h)+'" alt="'+esc(alt)+'" loading="'+('eager' if i<2 else 'lazy')+'" decoding="async"'+(' fetchpriority="high"' if i==0 else '')+'><span class="expand" aria-hidden="true">⛶</span></a><figcaption class="art-caption"><h2>'+esc(e['title'])+'</h2><span>'+e['category']+'</span></figcaption></figure>')
template=(page/'template.html').read_text();data=json.dumps(photos,ensure_ascii=False).replace('<','\\u003c')
result=template.replace('{{count}}',str(len(photos))).replace('{{cards}}','\n'.join(cards)).replace('{{data}}',data)
(page/'index.html').write_text(result);(page/'collection.json').write_text(json.dumps(photos,indent=2));print('Built',len(photos),'studies; missing',len(missing))
