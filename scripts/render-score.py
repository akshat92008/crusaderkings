"""Original modal miniatures. Requires NumPy and FFmpeg, no samples."""
import numpy as np
import subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets'/'score'
out.mkdir(exist_ok=True)
rate=24000
pieces=[
 ('menu',146.83,78,[0,2,3,7,5,3,2,0], [0,-5,-2,0]),
 ('europe',164.81,88,[7,5,4,2,0,4,2,-1],[0,-5,-3,-5]),
 ('india',138.59,96,[0,1,4,5,7,8,7,4],[0,0,-5,0]),
 ('eastAsia',196,76,[0,2,7,9,12,9,7,4],[0,-3,-5,0]),
 ('general',130.81,84,[0,2,5,7,10,7,5,2],[0,-2,-5,-2]),
 ('war',110,116,[0,0,7,0,1,0,7,3],[0,-2,1,0]),
 ('intrigue',123.47,68,[0,1,0,-2,3,1,0,-5],[0,1,0,-2]),
 ('succession',155.56,74,[12,7,8,5,7,3,2,0],[0,-4,-5,0])]
for key,root,bpm,melody,bass in pieces:
 beat=60/bpm
 mix=np.zeros(round(rate*beat*64))
 def voice(start,duration,note,gain,kind):
  pos=round(start*beat*rate)
  t=np.arange(min(round(duration*beat*rate),len(mix)-pos))/rate
  phase=2*np.pi*t*root*2**(note/12)
  if kind=='lute':
   y=(np.sin(phase)+.43*np.sin(2.002*phase)+.17*np.sin(3*phase))*np.exp(-4*t)
  elif kind=='drum':
   y=np.sin(2*np.pi*(54*t+2*(1-np.exp(-30*t))))*np.exp(-8*t)
  else:
   y=(np.sin(phase)+.22*np.sin(phase*2.006))*np.sin(np.pi*t/(duration*beat))**2
  mix[pos:pos+len(t)]+=gain*y*np.minimum(1,t*200)*np.clip((duration*beat-t)*8,0,1)
 for bar in range(16):
  base=bar*4
  b=bass[bar%4]
  voice(base,5,b-12,.32,'bow')
  voice(base,4,b-5,.17,'bow')
  if bar>=4:voice(base,4,melody[bar%8],.12,'bow')
  for j in range(8):
   if j in (3,6) and bar%2==0:continue
   note=melody[(j+bar//2*2)%8] + (12 if bar in (6,7,10,11) else 0)
   voice(base+j/2,1.6,note,.24 if j%2==0 else .14,'lute')
  for offset in ([0,1.5,2,3,3.5] if key=='war' else [0,2.5]):
   voice(base+offset,.5,0,.34 if key=='war' else .1,'drum')
 mix[int(.32*rate):]+=.16*mix[:-int(.32*rate)]
 mix[-rate:]*=np.linspace(1,0,rate)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-c:a','libvorbis','-q:a','4',str(out/(key+'.ogg'))],input=(mix*.68).astype('float32').tobytes(),check=True)
