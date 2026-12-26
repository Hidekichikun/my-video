"""Astra lyric variation. Run from the project root after node Astra/LyricsV2/clean.cjs."""
from pathlib import Path
import subprocess as sp
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
import cv2 as cv
import numpy as np
import sys
cv.setNumThreads(2)
src='out/ImNotThatStrong_MV_Astra.mp4'
dest='out/ImNotThatStrong_MV_Astra_v2.mp4'
W,H=1920,1080
# Times in frames. Only the original two inversions receive ink and colour.
words=[('既読',701,129,503,539,(491,503,517)),('「疲れた」',890,322,3833,3883,(3821,3834,3850,3872))]
def smooth(v):
    p=np.clip(v,0.,1.)
    return p*p*(3-2*p)
@lru_cache(None)
def ink(word,w):
    im=Image.new('L',(w*3,68*3))
    font=ImageFont.truetype('font/SoukouMincho-Font/SoukouMincho.ttf',60*3)
    draw=ImageDraw.Draw(im)
    for i,c in enumerate(word):
        draw.text(((i+.5)*w*3/len(word),94),c,font=font,anchor='mm',fill=255)
    return cv.resize(np.array(im),(w,68),interpolation=cv.INTER_AREA).astype('float32')/255
@lru_cache(None)
def clean(f):
    im=cv.imread('out/lyrics_check/%d.png'%f)
    return im[900:1030,400:1520].copy()
def flip(im,f,entry):
    word,x,w,mid,end,keys=entry
    if f<mid-5 or f>end+4:return
    a=max([k for k in keys if k<=f] or [keys[0]])
    b=min([k for k in keys if k>=f] or [keys[-1]])
    u=(f-a)/max(1,b-a)
    bg=cv.addWeighted(clean(a),1-u,clean(b),u,0)
    # The preceding and following characters stay anchored.
    x-=400
    l=14 if x<400 else 10
    right=2 if x<400 else 4
    sub=im[:,x-l:x+w+right]
    plate=bg[:,x-l:x+w+right]
    y0=37
    yy,xx=np.ogrid[:130,:w+l+right]
    feather=smooth((yy-9)/20)*smooth((124-yy)/16)*smooth(xx/l)*smooth((w+l+right-xx)/right)
    feather=feather[...,None].astype('float32')
    fg=im[y0:y0+68,x:x+w].copy()
    sub[:]=np.clip(sub+(plate.astype('float32')-sub)*feather,0,255)
    back=im[y0:y0+68,x:x+w]
    # Horizontal hinge. Hold white Mincho after the brief negative.
    face=min(f-mid,end-f)
    if face>=0:
        alpha=ink(word,w)[:,:,None]
        paper=1-smooth((f-mid-8)/5)
        colour=np.array([228,216,247],dtype='float32')
        neg=colour*(1-alpha)+np.array([21,14,22])*alpha
        normal=back*(1-.53*cv.GaussianBlur(alpha,(23,23),6)[...,None])*(1-alpha)+np.array([251,247,247])*alpha
        fg=np.uint8(neg*paper+normal*(1-paper))
        if paper>0:
            fg[:2]=[232,213,121]
            fg[-2:]=[144,56,223]
    p=smooth((face+5)/10)
    height=max(1,round(68*abs(np.cos(p*np.pi))))
    y=(68-height)//2
    if face<0:
        delta=np.maximum(0,fg.astype('float32')-back)
        m=smooth((delta.max(axis=2)-16)/60)[...,None]
        diff=cv.resize(m*delta,(w,height),interpolation=cv.INTER_AREA)
        back[y:y+height]=np.clip(back[y:y+height]+diff,0,255)
    else:
        back[y:y+height]=cv.resize(fg,(w,height),interpolation=cv.INTER_AREA)
def edit(img,f):
    roi=img[900:1030,400:1520]
    # Local contrast isolates the lettering. Preserve the dark dress and the wing edges.
    lum=cv.cvtColor(roi,cv.COLOR_BGR2GRAY)
    base=cv.morphologyEx(lum,cv.MORPH_OPEN,cv.getStructuringElement(cv.MORPH_ELLIPSE,(19,19)))
    diff=cv.subtract(lum,base)
    mask=cv.dilate(diff,np.ones((7,7),np.uint8))
    mask=smooth((mask.astype('float32')-16)/49)
    level=base*.25+lum*.75
    roi[:]=np.uint8(roi*(1-mask[...,None])+level[...,None]*mask[...,None])
    for entry in words: flip(roi,f,entry)
def active(f):
    return 456<=f<=1054 or 2091<=f<=2677 or 3567<=f<=4008
def render():
    dec=sp.Popen(['ffmpeg','-v','error','-threads','3','-i',src,'-an','-pix_fmt','yuvj420p','-f','rawvideo','-'],stdout=sp.PIPE)
    enc=sp.Popen(['ffmpeg','-n','-v','error','-f','rawvideo','-pix_fmt','yuvj420p','-s','1920x1080','-r','30','-i','-','-i',src,'-map','0:v','-map','1:a','-c:a','copy','-c:v','libx264','-threads','6','-preset','veryfast','-crf','14','-colorspace','bt470bg','-color_range','pc','-movflags','+faststart',dest],stdin=sp.PIPE)
    for f in range(5147):
        raw=bytearray(dec.stdout.read(W*H*3//2))
        y,u,v=np.split(np.frombuffer(raw,np.uint8),[W*H,W*H*5//4])
        if active(f):
            # Convert only the caption band and leave the rest of the frame alone.
            ys=y.reshape(H,W)[900:1030,400:1520]
            us=u.reshape(H//2,W//2)[450:515,200:760]
            vs=v.reshape(H//2,W//2)[450:515,200:760]
            band=cv.cvtColor(cv.merge([ys,cv.resize(vs,(1120,130)),cv.resize(us,(1120,130))]),cv.COLOR_YCrCb2BGR)
            frame=np.empty((1030,1520,3),dtype=np.uint8)
            frame[900:,400:]=band
            edit(frame,f)
            new=cv.cvtColor(frame[900:,400:],cv.COLOR_BGR2YCrCb)
            ys[:]=new[:,:,0]
            vs[:]=cv.resize(new[:,:,1],(560,65),interpolation=cv.INTER_AREA)
            us[:]=cv.resize(new[:,:,2],(560,65),interpolation=cv.INTER_AREA)
        enc.stdin.write(raw)
        if f%500==0:print(f,flush=True)
    enc.stdin.close()
    assert dec.wait()==enc.wait()==0
if __name__=='__main__':
    if 'test' in sys.argv:
        cap=cv.VideoCapture(src)
        ims=[]
        for f in [482,501,503,508,524,543,3830,3839,3867,3888]:
            cap.set(1,f);frame=cap.read()[1];edit(frame,f)
            ims.append(frame[900:1030,500:1420].copy())
        cv.imwrite('Astra/LyricsV2/test.jpg',np.vstack(ims))
    else:render()

