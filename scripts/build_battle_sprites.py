"""Draw original eight-direction miniatures from primitives. No input sprites. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw
from math import sin,cos,pi
import json,random
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/battle/sprites'
(OUT/'cultures').mkdir(parents=True,exist_ok=True)
S=3
ink='#211a24'
gold='#e8ae46'
light='#fff2b0'
silver='#c9d9df'
steel='#526379'
wood='#895036'
# Livery, trim, headwear, complexion
styles={
 'europe_west':('294a95','ffda79','visor','db9465'),
 'europe_east':('79316b','f5d992','cone','df9c72'),
 'steppe':('247778','d0b082','fur','c68251'),
 'japan':('2c323f','d3442c','horn','e2a678'),
 'ming':('ad282f','f6b947','brim','d99c66'),
 'northindia':('9b2947','ffce58','wrap','ab613e'),
 'southindia':('c24b18','fff3c0','wrap','86462e'),
 'ottoman':('146555','fff4dc','cap','c98657'),
 'persian':('1979a0','f5e0a8','cone','bc7245'),
 'southeast':('433082','fba929','spire','ad683b'),
 'africa':('d8831b','fff4ba','wrap','71351e'),
 'andean':('893041','e8c970','band','a55c39'),
 'mesoamerica':('008780','ffb328','feather','a25a34'),
 'deccan':('0a6564','f6da72','pagri','985634'),
 'joseon':('193057','c64c35','wide','d49b6d'),
 'eastafrica':('792132','fff3db','cloth','783c24'),
 'pacific':('a34c2d','fff1be','knot','99573b'),
 'australia':('66362d','f7c67c','ochre','753c25'),
 'byzantium':('632256','ffd360','crest','d79770'),
 'default':('8c2631','e6be66','visor','cf8f57')}
def start(w=96,h=96):
 global canvas,d
 canvas=Image.new('RGBA',(S*w,S*h))
 d=ImageDraw.Draw(canvas)
def pts(p):return [(round(x*S),round(y*S)) for x,y in zip(p[::2],p[1::2])]
def poly(c,*p,b=1):
 a=pts(p)
 d.polygon(a,c)
 if b:d.line(a+[a[0]],ink,round(S*b),joint='curve')
def line(c,w,*p):d.line(pts(p),c,round(S*w),joint='curve')
def oval(c,x,y,a,b,r=1):
 d.ellipse(pts([x-a,y-b,x+a,y+b]),fill=c,outline=ink if r else None,width=int(r*S))
def finish(w,h):return canvas.resize((w,h),Image.Resampling.LANCZOS)
def accessory(k):
 start()
 rng=random.Random(k)
 if k in ['smoke','dust','dirt']:
  for _ in range(55):
   a=rng.random()*6.28
   r=rng.uniform(1,33)
   color={'smoke':(211,208,204),'dust':(242,199,133),'dirt':(112,66,43)}[k]
   s=rng.uniform(2,10)
   oval((*color,int(172-r*4)),48+r*cos(a),48+r*sin(a),s,s,0)
 elif k=='slash':
  for j in range(3):d.arc(pts([8,10+j*3,91,76+j*3]),14,166,[light,gold,'#fffdf0'][j],S*(4-j))
 elif k in ['spark','impact','flash']:
  for j in range({'spark':11,'impact':18,'flash':29}[k]):
   a=rng.random()*6.28
   r=rng.uniform(13,44)
   line(rng.choice([gold,light,'#ff7b2e']),rng.uniform(1,3),48+cos(a)*6,48+sin(a)*6,48+r*cos(a),48+r*sin(a))
  oval(light,48,48,13 if k=='flash' else 6,8,0)
 elif k in ['wall','tower','gate','gate_breached']:
  y=11 if k=='tower' else 30
  poly(steel,9,y,70,y+7,70,89,9,79)
  poly('#43404b',70,y+7,87,y,87,78,70,89)
  for j in range(y,75,9):
   for i in range(10,65,15):
    poly('#ab9480' if rng.random()<.5 else '#938276',i,j+i*.13,i+14,j+i*.13+2,i+14,j+i*.13+10,i,j+i*.13+8,b=.5)
  for i in range(9,70,15):
   poly('#d3b796',i,y+i*.13,i,y-8+i*.13,i+9,y-7+i*.13,i+9,y+1+i*.13)
  if k.startswith('gate'):
   poly(ink,21,81,21,55,38,42,56,57,56,87)
   if k=='gate':
    for x in range(24,55,5):line(wood,4,x,55+abs(x-38)*.33,x,77+x*.14)
    for j in [64,73]:line(gold,2,23,j,54,j+4)
   else:
    for j in range(18):oval(steel,rng.randint(18,60),rng.randint(76,87),6,4)
 else:
  poly(wood,8,56,63,64,86,49,34,44)
  poly('#563122',8,56,63,64,63,76,8,67)
  for x in (21,54):
   oval(wood,x,66+x*.15,11,13)
   oval(ink,x,66+x*.15,7,9)
   oval(gold,x,66+x*.15,3,4)
  if k=='ram':
   poly(wood,9,53,24,25,74,31,61,59)
   poly('#452e27',61,59,74,31,85,52)
   line(steel,9,69,48,91,51)
   for x in [17,36,55]:line(gold,2,x,51+x*.1,x+13,28+x*.1)
  elif k=='catapult':
   line(wood,7,18,55,39,23,59,60)
   line(ink,6,15,12,53,59)
   oval(steel,16,14,10,9)
  else:
   line(ink,23,23,50,77,28)
   line(steel,15,23,48,77,26)
   line(silver,3,23,43,77,21)
   oval(gold,77,28,11,13)
   oval(ink,78,28,8,10)
 return finish(96,96)
def save(img,key):
 p=OUT/(key+'.webp')
 swap=p.with_suffix('.writing')
 img.save(swap,format='WEBP',lossless=True,method=3)
 swap.replace(p)
 return p.relative_to(ROOT).as_posix()
from ctypes import CDLL,Structure,c_float,c_int,create_string_buffer
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
import subprocess

class Part(Structure):
 _fields_=[(k,c_float) for k in 'xyzabc']+[('color',c_int)]

def model(style,k,i):
 parts=[]
 def ball(c,x,y,z,a,b=None,h=None):
  parts.append(Part(x,y,z,a,b or a,h or a,int(c.lstrip('#'),16)))
 def rod(c,r,p,q):
  n=max(1,int(sum((a-b)**2 for a,b in zip(p,q))**.5/r*1.3))
  for j in range(n+1):ball(c,*(a+(b-a)*j/n for a,b in zip(p,q)),r)
 coat,trim,hat,skin=styles[style]
 if style=='southindia':hat='turban'
 if style=='africa':hat='cowl'
 if k=='levy_villager':coat,trim,hat='965d36','dfc999','fur'
 if k=='knight_elite':coat,trim='343450','ffbc30'
 if k=='bronze_spear':coat,trim,hat='874329','e2ab60','cone'
 mount=k in ('cavalry','horsebow','commander','elephants')
 elephant=k=='elephants'
 captain=k=='commander'
 heavy=k in ('heavy_infantry','knight_elite')
 bow=k in ('archers','horsebow')
 ranged=bow or k in ('gunpowder','crossbow')
 phase=i*pi/4
 stride=sin(phase)*7 if i<8 else [1,5,-4,8][i-8]
 reach=[0]*8+[-6,8,-6,-3]
 tilt=reach[i]*.55
 bob=(1-cos(2*phase)) if i<8 else [-1,-3,-4,-6][i-8]
 # Body, articulated legs and caparison
 seat=(42 if elephant else 35) if mount else 30
 z=seat+bob
 if mount:
  hide='8c93a1' if elephant else 'e8d9bc' if captain else 'ac623b'
  mane='494458' if elephant else '463133'
  def taper(color,p,q,r0,r1):
   for j in range(17):
    u=j/16
    ball(color,*(a*(1-u)+b*u for a,b in zip(p,q)),r0*(1-u)+r1*u)
  for a in (-1,1):
   for b in (-1,1):
    off=a*b*stride
    x=a*(7 if elephant else 5)
    y=b*(15 if elephant else 13)
    knee=(x,y+off*.65+3*b,13+max(0,off*.4))
    hoof=(x,y+off,3+max(0,a*b*cos(phase)*5) if i<8 and i else 3)
    r=4.6 if elephant else 2.6
    if elephant:
     rod(hide,r,(x,y,z-8),knee)
     rod(hide,r*.89,knee,hoof)
    else:
     ball(hide,x,y,z-9,5,7,9)
     knee=(x,y+off*.42+(2 if b==1 else -4),12+max(0,off*.6))
     taper(hide,(x,y,z-9),knee,4.7,1.85)
     taper(hide,knee,hoof,1.65,1.2)
    ball(mane,*hoof,r*.88,1.22*r,1.65)
  ball(hide,0,0,z-9,13 if elephant else 9,24 if elephant else 21,13 if elephant else 10)
  rod(mane,2,(0,-19,z-7),(0,-26+stride*.35,z-26))
  if elephant:
   ball(hide,0,21,z-5,12,12,12)
   for a in (-1,1):
    ball(mane,a*10,18,z-6,6,4,10)
    ball(ink,a*7,30,z-3,1.6)
    rod(light,1.6,(a*6,28,z-10),(a*8,41,z-7))
   rod(hide,3.6,(0,30,z-5),(0,34,z-26))
   rod(hide,3,(0,34,z-26),(stride,39,z-23))
   ball(trim,0,27,z+3,7,5,3)
  else:
   ball(hide,0,-13,z-7,9,10,9)
   taper(hide,(0,14,z-8),(0,22,z+9),9,5)
   taper(mane,(0,9,z-1),(0,20,z+14),3.1,1.8)
   taper(hide,(0,25,z+9),(0,34,z-2),5.3,3.5)
   ball(mane,0,34,z-2,3.5,3.6,2.8)
   for a in (-1,1):
    taper(hide,(a*2,22,z+11),(a*3,21,z+17),1.75,.5)
    ball(ink,4.7*a,27,z+9,1)
    rod(wood,.85,(a*5,22,z+11),(a*4,33,z-1))
    rod(wood,.75,(a*4,32,z),(a*6,5,z+5))
    rod(trim,.85,(a*4,32,z+2),(0,34,z+3))
    ball(gold,a*4,32,z,1.3)
    taper(mane,(a,-20,z-5),(a*2,-26+stride*.4,z-27),2.6,.7)
  for a in (-1,1):
   for j in range(-13,13):
    depth=12-abs(j)*.28
    ball(coat,a*9,j,z-depth*.45,2.7,1.55,depth*.77)
    ball(trim,a*9,j,z-depth,2.9,1.2,1.1)
    if j%4==0:ball(gold,a*10,j,z-depth-1,1.4,1,2)
   ball(wood,a*8,0,z,2.5,10,3)
 riderStart=len(parts)
 for a in (-1,1):
  x=a*(12 if mount else 4)
  y=4 if mount else stride*a
  foot=(x,y,z-15 if mount else 3+(max(0,a*cos(phase)*5) if 0<i<8 else 0))
  knee=(x,y*.6+3,z-(8 if mount else 14))
  rod(steel,3.5,(a*4,0,z),knee)
  rod(wood,2.9,knee,foot)
  ball('493338',x,y+1,foot[2],3.1,4.1,2.4)
 # Layered tunic, belt, mail, diagonal baldric
 for j in range(-7,18):
  waist=7+abs(j-4)*.22
  front=tilt*max(0,j)/20
  armor=heavy or mount or hat in ('brim','horn','crest','pagri')
  material=steel if armor and j>4 else coat
  if j in (-6,17):material=trim
  if j in (3,4,5):material='543222'
  ball(material,0,front,z+j,waist,waist*.65,1.6)
  if armor and j>5 and j%3==0:ball('8595a0',0,front,z+j,waist+.35,waist*.65+.3,.6)
  if j>5:
   a=(j-11)*1.1
   ball(wood,a,front+waist*.65*(1-(a/waist)**2)**.5,z+j,1.9,1,1.3)
 ball(gold,0,5,z+4,1.8,1,1.3)
 ball(skin,0,tilt,z+19,3.8,3.8,3)
 if captain or heavy or style in ('europe_west','andean','persian'):
  for j in range(8):
   ball(trim if j==7 else coat,0,-5-j*1.1+tilt*.4,z+17-j*2.8,8+j*.5,2,2.3)
 # Headwear and face
 headStart=len(parts)
 H=z+25
 def head(color,x,y,h,*r):ball(color,x,y+tilt,H+h,*r)
 head('442f2a',0,-1,0,7,6,8)
 head(skin,0,2,-1,6,5.5,6.8)
 head(skin,0,7,-2,1.7,2,2)
 for a in (-1,1):head(ink,a*2.6,7,0,1.35,1,.9)
 if hat=='knot':
  head(ink,0,0,5,7,7,4)
  head(ink,0,-2,10,3,4,4)
  head(trim,0,-2,8,4,4,1)
 elif hat=='ochre':
  head(ink,0,0,5,7,7,4)
  head(trim,0,1,2,7,7,1)
 elif hat=='cloth':
  head(trim,0,-4,3,9,6,7)
  head(trim,0,-6,-3,8,4,9)
  head(gold,0,1,4,8,8,1.5)
 elif hat=='pagri':
  head(steel,0,0,6,7,7,7)
  head('f2e5c3',0,0,3,9,9,3.3)
  head(coat,0,0,4,9.3,9.3,1)
  head(gold,0,0,13,1.5,1.5,3)
 elif hat in ('visor','horn','brim','cone','spire','wide','crest'):
  head(steel,0,0,4,8,8,6)
  head(trim,0,0,2,8.7,8.7,1.4)
  head(silver,0,0,7,6,6,3)
  if hat=='wide':
   head(ink,0,0,3,12,12,1)
   head(ink,0,0,9,5,5,5)
   head(trim,0,0,6,6,6,1.4)
  if hat=='crest':head(coat,0,-2,10,2,9,5)
  if hat=='visor':head(steel,0,6,-3,6,3,3)
  if hat=='horn':
   for a in (-1,1):
    rod(gold,1.5,(0,tilt+6,H+5),(a*10,tilt+5,H+13))
    for j in range(3):head(coat,a*7,-2,1-j*3,3,7,2)
  if hat=='brim':head(coat,0,0,3,11,11,2)
  if hat in ('cone','spire'):
   for j in range(6):head(gold if hat=='spire' else steel,0,0,6+1.4*j,6-j,6-j,2)
 else:
  if hat=='cap':head(trim,0,-3,9,6,6,9)
  if hat=='cowl':head(trim,0,-5,-3,8,5,12)
  if hat in ('feather','band'):
   for j in range(-3,4):
    rod([coat,trim][j%2],1.7,(j,-3+tilt,H+4),(j*4,-6+tilt,H+(16 if hat=='feather' else 11)-abs(j)))
  head(wood if hat=='fur' else trim,0,0,5,9,9,5)
  head(coat,0,0,3,9.5,9.5,1.7)
  if hat=='turban':head(trim,2,-2,9,6,6,3)
  head(gold,0,9,4,2)
 if heavy or captain:
  rod(trim,2.5,(0,tilt,H+9),(0,tilt-10,H+14))
  rod(coat,2.6,(0,tilt-10,H+14),(0,tilt-16,H+10))
 for p in parts[headStart:]:
  p.x*=.61;p.y=tilt+(p.y-tilt)*.64;p.z=H+(p.z-H)*.68
  p.a*=.61;p.b*=.64;p.c*=.68
 # Right arm, left arm and role silhouettes
 Y=10+reach[i]-(stride*.48 if not mount and not ranged else 0)
 Z=z+13+(3 if i==8 else -3 if i==10 else 0)
 for a in (-1,1):
  shoulder=(9*a,tilt*.6,z+15)
  elbow=(12*a,Y*.35,z+9)
  hand=(10,Y,Z) if a==1 else ((-3,10+tilt,z+14) if ranged else (-10,9+tilt,z+10))
  rod(coat,3.1,shoulder,elbow)
  ball(steel if heavy or mount else coat,*shoulder,3.6)
  rod(steel if heavy else wood,2.3,elbow,hand)
  ball(skin,*hand,2.6)
 if bow:
  for a in (-1,1):
   rod(wood,1.3,(10,Y+3,Z),(10,Y,Z+a*9))
   rod(wood,1.2,(10,Y,Z+a*9),(10,Y-5,Z+a*15))
   rod(light,.7,(10,Y-5,Z+a*15),(10,Y-10,Z))
  rod(wood,3,(-7,-6,z+6),(5,-8,z+21))
  for a in range(3):ball(light,5+a,-8,z+23+a,1,1,3)
 elif ranged:
  rod(wood,2,(7,-3,Z-2),(7,Y+13,Z+1))
  if k=='crossbow':rod(wood,1.6,(-3,Y+5,Z),(17,Y+5,Z))
  else:rod(steel,1.8,(7,Y+2,Z+1),(7,Y+15,Z+2))
 else:
  if k in ('pikemen','bronze_spear','commander','elephants','cavalry'):
   d=18 if i==9 and not captain else 5
   up=10 if d==18 else (21 if not mount else 25)
   rod(wood,1.5,(10,Y-d,Z-up+3),(10,Y+d,Z+up))
   ball(silver,10,Y+d,Z+up,2,2,4)
   if captain:
    for j in range(17):ball(trim if j%8==0 else coat,10,Y+d-j,Z+18+sin(j*.4),1,1.5,6-j*.12)
  else:
   rod(silver,1.8,(10,Y,Z),(10,Y+(17 if i==9 else 4),Z+(4 if i==9 else 17)))
   rod(gold,1.3,(6,Y,Z+2),(14,Y,Z+2))
  for j in range(-9,10):
   width=(8 if j>=0 else 8+j*.7) if hat in ('visor','cone') else (7 if hat in ('horn','brim') else 9*(1-(j/10)**2)**.5)
   if hat in ('ochre','knot'):width*=.5
   if hat=='cloth':width=7*(1-abs(j)/16)
   ball(gold if abs(j)==9 else coat,-10,12+tilt,z+10+j,width,2,1.6)
   if j%5==0 or hat=='visor':ball(trim,-10,14+tilt,z+10+j,1.4,1,1.4)
  ball(gold,-10,14+tilt,z+10,2.5)
  for j in range(8):
   ball(trim,-10+5*cos(j*pi/4),14+tilt,z+10+6*sin(j*pi/4),.85)
 for part in parts[riderStart:]:
  part.x*=.76;part.y*=.86;part.a*=.76;part.b*=.86
  if mount:
   part.z=z+(part.z-z)*.88
   part.c*=.88
 # Two samples per axis. Preserve the contact point at the same row in every pose.
 for part in parts:
  part.x*=2;part.y*=2;part.z*=2;part.a*=2;part.b*=2;part.c*=2
 return parts

def sheet(args):
 style,k=args
 w,h=(104,108) if k in ['commander','elephants','cavalry','horsebow'] else (84,88)
 img=Image.new('RGBA',(12*w,h*8))
 for i in range(12):
  parts=model(style,k,i)
  data=create_string_buffer(w*h*8*16)
  renderer.draw((Part*len(parts))(*parts),len(parts),2*w,2*h,data)
  strip=Image.frombytes('RGBA',(2*w,2*h*8),data.raw).resize((w,h*8),Image.Resampling.BOX)
  img.paste(strip,(w*i,0))
 if k=='infantry':
  (OUT/'markers').mkdir(exist_ok=True)
  save(img.crop((0,h,w,2*h)),f'markers/{style}')
 key=k if style=='default' else f'cultures/{style}-{k}'
 return style,k,dict(url=save(img,key),frames=12,rows=8,frameW=w,frameH=h,anchorY=h-15)

if __name__=='__main__':
 m=dict(version=4,directions='S SE E NE N NW W SW'.split(),poses=dict(idle=[0],march=list(range(8)),attack=[8,9],hit=[10],rout=[11]),units={},cultures={},extras={})
 jobs=[]
 for style in styles:
  roles='infantry heavy_infantry pikemen archers crossbow gunpowder cavalry horsebow commander elephants'.split()
  if style=='default':roles+=['levy_villager','knight_elite','bronze_spear']
  jobs.extend((style,k) for k in roles)
 with TemporaryDirectory() as tmp:
  lib=tmp+'/pixels.so'
  subprocess.run(['c++','-std=c++17','-O3','-shared','-fPIC',str(ROOT/'scripts/iso_pixels.cpp'),'-o',lib],check=True)
  renderer=CDLL(lib)
  renderer.draw.restype=None
  with ThreadPoolExecutor(5) as pool:
   for style,k,data in pool.map(sheet,jobs):
    (m['units'] if style=='default' else m['cultures'].setdefault(style,{}))[k]=data
 for k in 'fx_smoke fx_dust fx_flash fx_dirt fx_spark fx_impact fx_slash siege_wall siege_gate siege_gate_breached siege_tower siege_bombard siege_catapult siege_ram'.split():
  m['extras'][k]=save(accessory(k.split('_',1)[1]),k)
 (OUT/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
