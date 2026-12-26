"""Build the Astra cut from Remotion inserts and the locked master (full-range 4:2:0)."""
from pathlib import Path
import subprocess as sp
import cv2 as cv
import numpy as np
import sys
cv.setNumThreads(2)
root=Path(__file__).resolve().parents[1]
master=root/"mv/I'm not that strong/ImNotThatStrong_MV.mp4"
out=root/'out'
check=out/'astra_check'
ranges={1059:1109,1476:1504,2682:2726,3099:3126,4458:4485,4785:4955}
w,h=1920,1080
size=w*h*3//2
def decode(path,at=0,frames=None):
    return sp.Popen(['ffmpeg','-v','error','-threads','3','-ss',str(at/30),'-i',str(path),*(['-frames:v',str(frames)] if frames else []),'-an','-pix_fmt','yuvj420p','-f','rawvideo','-'],stdout=sp.PIPE)
def read(proc):
    return np.frombuffer(bytearray(proc.stdout.read(size)),np.uint8).reshape(-1,w)
def ease(a):
    x=np.clip(a,0,1)
    return x*x*(3-2*x)
def window(t,a,b,c,d):
    return ease((t-a)/(b-a))*ease((d-t)/(d-c))
Y,X=np.mgrid[:1080:4,:1920:4].astype('float32')
R=np.hypot(X-960,Y-454)
def large(a):
    return cv.resize(a,(w,h))
def mix(y,z,m):
    np.copyto(y,cv.convertScaleAbs(y.astype('float32')+(z.astype('float32')-y)*m))
def illuminate(y,field,amount):
    # Feather highlights follow the actual barbs and stay clear of the lyrics.
    v=y.astype('float32')
    hi=np.maximum(v-cv.blur(v,(31,31)),0)
    light=large(field)*amount*(1+np.minimum(hi*0.14,4))
    np.copyto(y,cv.convertScaleAbs(v+light*(1-v/255)))
def feather(y,t):
    u=(t-63.7)/5.4
    x=int(210+1340*u-85*np.sin(7*u))
    b=int(187+691*u+32*np.sin(9*u))
    k=np.zeros((320,320),np.uint8)
    spine=np.array([[int(147+26*np.sin(j/89)),j] for j in range(32,291)],np.int32)
    for j,(i,r) in enumerate(spine[:214]):
        width=32*np.sin(np.pi*j/214)**.66
        for side in (-1,1):
            length=width*(.74 if side<0 else 1)
            if j in (36,37,94,95,138,139,140,177): length*=.48
            cv.line(k,(i,r),(int(i+length*side),int(r-length*.91)),int(116+43*np.sin(j*.8)),1,cv.LINE_AA)
    cv.polylines(k,[spine],False,209,2)
    mat=cv.getRotationMatrix2D((160,160),-50+54*np.sin(u*8),.68+.3*u)
    k=cv.GaussianBlur(cv.warpAffine(k,mat,(320,320)),(21,21),4)
    patch=y[b-160:b+160,x-160:x+160]
    cv.addWeighted(patch,1,k,.46*window(u,0,.16,.76,1),0,dst=patch)
def effects(y,t):
    if 63.7<t<69.1: feather(y,t)
    if 106<t<112.6 or 142.58<t<164.21:
        second=t<120
        a=window(t,106,107.5,109.2,112.6) if second else window(t,142.58,144.3,159,164.21)
        phase=t-(106 if second else 142.58)
        axis=X+.68*Y-72*np.sin(phase*.58)
        beam=np.exp(-((axis-580)/420)**2)*(.67+.33*np.exp(-((axis-620)/85)**2))
        field=beam*ease((795-Y)/320)*ease((955-X)/260)
        illuminate(y,field,a*(27 if second else 35))
    if 135.8<t<139.45:
        u=ease((t-136.65)/2.8)
        radius=125+1060*u
        shadow=ease((R-radius)/205)*ease((t-135.8)/.46)
        power=window(t,136.65,137.21,138.65,139.45)
        halo=power*(13*np.exp(-((R-radius)/34)**2)+54*np.exp(-((R-radius)/3.6)**2))
        mask=ease((850-Y)/210)
        v=y.astype('float32')
        np.copyto(y,cv.convertScaleAbs(v*(1-large(.34*shadow*mask))+large(halo*mask)))
    if 166.65<t<170.9:
        field=np.exp(-((X-751)/142)**2-((Y-227)/134)**2)
        illuminate(y,field,window(t,166.65,167.48,168.91,170.9)*38)
def build(first,last,dest):
    base=decode(master,first,last-first+1)
    insert=None
    enc=sp.Popen(['ffmpeg','-v','error','-n','-f','rawvideo','-pix_fmt','yuvj420p','-s','1920x1080','-r','30','-i','-','-ss',str(first/30),'-i',str(master),'-map','0:v','-map','1:a','-c:v','libx264','-threads','5','-crf','15','-preset','fast','-colorspace','bt470bg','-color_range','pc','-c:a','copy','-movflags','+faststart',*(['-shortest'] if first else []),str(dest)],stdin=sp.PIPE)
    for f in range(first,last+1):
        src=read(base)
        t=f/30
        if f in ranges:
            start=f
            path=check/f'{f}.mp4'
            import time
            for attempt in range(180):
                if path.exists() and sp.run(['ffprobe','-v','quiet',str(path)]).returncode==0: break
                time.sleep(4)
            else: raise RuntimeError(str(path))
            insert=decode(path)
        if insert:
            plate=read(insert)
            if start==4785:
                # Preserve the Japanese lyric and central dress from the master.
                m=large(ease((783-Y)/95)*ease((abs(X-960)-106)/120))*ease((165.15-t)/.88)
                mix(src[:h],plate[:h],m)
            else:
                src=plate
            if f==ranges[start]:
                insert.stdout.close()
                assert insert.wait()==0
                insert=None
        y=src[:h]
        if f==3804: quiet=y.copy()
        if 3804<f<3900:
            # Hold peripheral particles during the confession.
            mix(y,quiet,large(ease((abs(X-960)-500)/185)*ease((815-Y)/160))*window(t,126.8,127.4,129.3,130))
        effects(y,t)
        enc.stdin.write(src)
        if f%240==0: print(f,flush=True)
    enc.stdin.close()
    assert enc.wait()==0
    base.stdout.close()
    assert base.wait()==0
if __name__=='__main__':
    if 'preview' in sys.argv: build(4050,4199,check/'transition.mp4')
    else: build(0,5146,out/'ImNotThatStrong_MV_Astra.mp4')

