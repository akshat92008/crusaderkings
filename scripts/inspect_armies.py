"""Audit sprite cells and write a self-contained offline animation viewer."""
from pathlib import Path
import base64,json,sys
from PIL import Image
root=Path(__file__).resolve().parents[1]
m=json.loads((root/'assets/battle/sprites/manifest.json').read_text())
count=0
for style,roster in [*m['cultures'].items(),('default',m['units'])]:
 for role,item in roster.items():
  file=root/item['url']
  with Image.open(file) as img:
   w,h=item['frameW'],item['frameH']
   assert img.size==(12*w,8*h)
   assert len({img.crop((0,row*h,img.width,(row+1)*h)).tobytes() for row in range(8)})==8,file
   assert len({img.crop((f*w,0,(f+1)*w,img.height)).tobytes() for f in range(12)})==12,file
   for y in range(8):
    for x in range(12):
     frame=img.crop((x*w,y*h,x*w+w,y*h+h))
     l,t,r,b=frame.getbbox()
     assert min(l,t,w-r,h-b)>0,(file,x,y)
     count+=1
  item['url']='data:image/webp;base64,'+base64.b64encode(file.read_bytes()).decode()
print(count,'cells verified')
if len(sys.argv)>1:
 page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reign 1450 · Army muster</title>
<style>
body{background:#10191d;color:#efd9a9;margin:3vh auto;padding:0 1rem;max-width:980px;font:16px Georgia,serif}header{border-block:1px solid #93693b;margin:16px 0;padding:15px 0;display:flex;gap:12px;flex-wrap:wrap;align-items:center}
h1{font-weight:400;letter-spacing:.035em}select,button{padding:8px;font:inherit;color:#ffebc0;background:#1a3030;border:1px solid #bb945e}canvas{width:100%;image-rendering:pixelated;display:block}p{line-height:1.5;color:#cebea3}small{letter-spacing:.18em}button{cursor:pointer}
</style><small>REIGN &nbsp; 1450</small><h1>Army muster</h1>
<header><select id="culture" aria-label="Army tradition"></select><select id="unit" aria-label="Unit type"></select><select id="pose" aria-label="Action"></select><button id="pause">Pause</button><button id="step">Step ›</button></header>
<canvas width="960" height="540" aria-label="Eight isometric headings"></canvas><p id="caption"></p>
<script>
const m=DATA,c=document.querySelector('canvas'),ctx=c.getContext('2d'),pick=id=>document.getElementById(id);
const names={southindia:'South India',northindia:'North India',eastafrica:'East Africa',africa:'West Africa',europe_east:'Eastern Europe',europe_west:'Western Europe',southeast:'Southeast Asia',horsebow:'Mounted archers',heavy_infantry:'Heavy infantry',australia:'Australia',gunpowder:'Gunpowder troops'};
const a=pick('culture'),b=pick('unit'),p=pick('pose'),stop=pick('pause');
function fill(sel,keys){for(const key of keys)sel.add(new Option(names[key]||key[0].toUpperCase()+key.slice(1),key))}
fill(a,Object.keys(m.cultures));fill(b,Object.keys(m.cultures.japan));fill(p,Object.keys(m.poses));
a.value='southindia';b.value='cavalry';p.value='march';
let frame=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,img,meta;
function paint(){
 if(!img?.naturalWidth)return;
 const w=meta.frameW,h=meta.frameH,series=m.poses[p.value],f=series[frame%series.length];
 ctx.imageSmoothingEnabled=false;
 const dirs=['N','NE','E','SE','S','SW','W','NW'];
 for(let i=0;i<8;i++){
  const x=i%4*240,y=Math.floor(i/4)*270,row=m.directions.indexOf(dirs[i]);
  ctx.fillStyle=(i+Math.floor(i/4))%2?'#85714e':'#766748';ctx.fillRect(x,y,240,270);
  ctx.fillStyle='#514531';ctx.beginPath();ctx.ellipse(x+120,y+205,55,14,0,0,Math.PI*2);ctx.fill();
  ctx.drawImage(img,w*f,h*row,w,h,x+120-w,y+205-2*meta.anchorY,2*w,2*h);
  ctx.fillStyle='#fff1bf';ctx.font='18px Georgia';ctx.textAlign='center';ctx.fillText(dirs[i],x+120,y+253)
 }
 pick('caption').textContent='Frame '+(f+1)+' of 12   ·   '+w+' × '+h+' pixels per cell   ·   Static sheet rows begin at south, then turn toward the east.';
}
function load(){frame=0;meta=m.cultures[a.value][b.value];img=new Image();img.onload=paint;img.src=meta.url}
function sync(){stop.textContent=playing?'Pause':'Play'}
a.onchange=b.onchange=p.onchange=load;stop.onclick=()=>{playing=!playing;sync()};pick('step').onclick=()=>{playing=false;sync();frame++;paint()};
sync();load();setInterval(()=>{if(playing&&!document.hidden){frame++;paint()}},125)
</script></html>"""
 m.pop('units')
 Path(sys.argv[1]).write_text(page.replace('m=DATA','m='+json.dumps(m)))
