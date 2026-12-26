from pathlib import Path
import cv2 as cv,numpy as np,subprocess as sp,json,sys
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
cv.setNumThreads(2)
src='out/ImNotThatStrong_MV_Astra_v2.mp4'
dest='out/ImNotThatStrong_MV_Astra_v3.mp4'
W,H=1920,1080
root=Path('out/v3strips')
rows=json.loads(Path('Astra/LyricsV3/lines.json').read_text(encoding='utf8'))
lookup={f:i for i,f in enumerate(json.loads((root/'frames.json').read_text()))}
events={}
for i,l in enumerate(rows):
    end=int(l['end']*30+.0001)
    length=[25,24,27,24,27,23,24,24,26,25,26,24,26,25,31,26][i]
    l.update(last=end,first=end-length,vertical=i in (0,14))
    for f in range(end-length,end+1):events[f]=i
def active(f):return f in events
def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
@lru_cache(None)
def face(i):
    s=rows[i]['text'];acc=rows[i]['accent'];pos=s.find(acc)
    im=Image.new('L',(3360,456));d=ImageDraw.Draw(im)
    chars=[]
    for n,c in enumerate(s):
        pt=44 if s.isascii() else (62 if pos<=n<pos+len(acc) else 49)
        font=ImageFont.truetype('font/SoukouMincho-Font/SoukouMincho.ttf',pt*3)
        chars.append((c,font,font.getlength(c)+(16 if s.isascii() else 13)))
    x=1680-sum(a[2] for a in chars)/2
    for c,font,dx in chars:
        d.text((x+dx/2,237),c,font=font,anchor='mm',fill=255)
        x+=dx
    return cv.resize(np.array(im),(1120,152),interpolation=cv.INTER_AREA)/np.float32(255)
def turn(a,p,vertical):
    # Project both sides about one axis and reverse the back so the text reads normally.
    theta=np.pi*smooth(p)
    k=abs(np.cos(theta));z=np.sin(theta)*(1 if p<.5 else -1)
    pts=np.float32([[0,0],[1119,0],[1119,151],[0,151]])
    corners=[]
    for x,y in pts:
        x-=560;y-=80
        if vertical:
            r=1/(1-y*z/380);y*=k
        else:
            r=1/(1+x*z/1040);x*=k
        corners.append([560+x*r,80+y*r])
    return cv.warpPerspective(a,cv.getPerspectiveTransform(pts,np.float32(corners)),(1120,152))
def edit(frame,f):
    band=frame[892:1044,400:1520]
    i=events[f];line=rows[i];p=min(1,(f-line['first'])/11)
    bg=cv.imread(str(root/f'clean-{lookup[f]:03d}.png'))
    assert bg.shape==band.shape
    old=cv.cvtColor(band,cv.COLOR_BGR2GRAY).astype('float32')
    base=cv.cvtColor(bg,cv.COLOR_BGR2GRAY).astype('float32')
    a=np.clip((old-base-5)/np.maximum(196-base,58),0,1)*smooth((old-base-6)/18)
    if p>=.5:a=face(i)
    a=turn(a,p,line['vertical'])
    opacity=smooth((line['last']-f)/5)
    glow=cv.GaussianBlur(a,(23,23),5)
    y,x=np.ogrid[0:152,0:1120]
    feather=smooth((76-abs(y-76))/20)*smooth((560-abs(x-560))/80)
    bg=bg.astype('float32')*(1-.87*glow[:,:,None]*opacity)
    ink=(246 if p>=.5 else 193)*(1-.14*np.sin(p*np.pi))
    result=bg+(ink-bg)*(a*opacity)[:,:,None]
    band[:]=np.clip(band+(result-band)*feather[:,:,None],0,255)
def test():
    cap=cv.VideoCapture(src);sheet=[]
    for i,line in enumerate(rows):
        cap.set(1,line['first']);strip=[]
        for n in range(14):
            fr=cap.read()[1]
            if n in (0,4,8,13):
                edit(fr,line['first']+n)
                strip.append(cv.resize(fr[892:1044,400:1520],(390,53),interpolation=cv.INTER_AREA))
        sheet.append(np.hstack(strip))
    cv.imwrite(str(root/'proof.jpg'),np.vstack(sheet))
def render():
    dec=sp.Popen(['ffmpeg','-v','error','-threads','3','-i',src,'-an','-pix_fmt','yuvj420p','-f','rawvideo','-'],stdout=sp.PIPE)
    enc=sp.Popen(['ffmpeg','-n','-v','error','-f','rawvideo','-pix_fmt','yuvj420p','-s','1920x1080','-r','30','-i','-','-i',src,'-map','0:v','-map','1:a','-c:a','copy','-c:v','libx264','-threads','6','-preset','veryfast','-crf','14','-colorspace','bt470bg','-color_range','pc','-movflags','+faststart',dest],stdin=sp.PIPE)
    for f in range(5147):
        raw=bytearray(dec.stdout.read(W*H*3//2))
        y,u,v=np.split(np.frombuffer(raw,np.uint8),[W*H,W*H*5//4])
        if active(f):
            # Convert only the caption band and leave the rest of the frame alone.
            ys=y.reshape(H,W)[892:1044,400:1520]
            us=u.reshape(H//2,W//2)[446:522,200:760]
            vs=v.reshape(H//2,W//2)[446:522,200:760]
            band=cv.cvtColor(cv.merge([ys,cv.resize(vs,(1120,152)),cv.resize(us,(1120,152))]),cv.COLOR_YCrCb2BGR)
            frame=np.empty((1044,1520,3),dtype=np.uint8)
            frame[892:,400:]=band
            edit(frame,f)
            new=cv.cvtColor(frame[892:,400:],cv.COLOR_BGR2YCrCb)
            ys[:]=new[:,:,0]
            vs[:]=cv.resize(new[:,:,1],(560,76),interpolation=cv.INTER_AREA)
            us[:]=cv.resize(new[:,:,2],(560,76),interpolation=cv.INTER_AREA)
        enc.stdin.write(raw)
        if f%500==0:print(f,flush=True)
    enc.stdin.close()
    assert dec.wait()==enc.wait()==0
if __name__=='__main__': test() if 'test' in sys.argv else render()
