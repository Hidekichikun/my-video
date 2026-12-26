# 30fpsの差し込み動画を、本編での再生速度に合わせた60fpsへ補間して作り直す（動きの向きを推定して間のコマを作る）
# コマは out/kotonoha_flow/ret/<名前>/ に出る。そのあと同梱ffmpegで public/kotonoha/video/<名前>_60.mp4 にする：
#   ffmpeg -framerate 60 -i %05d.jpg -c:v libx264 -crf 14 -preset fast -pix_fmt yuv420p -g 30 <名前>_60.mp4
import sys,cv2,numpy as np,os
from concurrent.futures import ProcessPoolExecutor as P
S='public/kotonoha/video/';O='out/kotonoha_flow/ret/'
J={'mask_weathering':(0,.53,23.5),'hime_tear_closeup':(1.5,1.15,6.8),'outro_mask_tear':(0,.78,12.4)}
cv2.setNumThreads(2)
def run(a):
    n,k0,k1=a;st,rate,_=J[n];c=cv2.VideoCapture(S+n+'.mp4');N=int(c.get(7));fl=cv2.DISOpticalFlow_create(1);cur=-1;buf={}
    gx,gy=np.meshgrid(np.arange(1920,dtype=np.float32),np.arange(1080,dtype=np.float32));pair=None
    for k in range(k0,k1):
        p=min(N-1.0,(st+k/60*rate)*30);i=min(N-2,int(p));u=p-i
        if pair!=i:
            for j in (i,i+1):
                if j not in buf:
                    if cur!=j:c.set(1,j)
                    buf[j]=c.read()[1];cur=j+1
            buf={j:buf[j] for j in(i,i+1)};A,B=buf[i],buf[i+1];pair=i
            g=[cv2.cvtColor(cv2.resize(x,(960,540)),6) for x in(A,B)]
            f=cv2.resize(fl.calc(g[0],g[1],None),(1920,1080))*2;b=cv2.resize(fl.calc(g[1],g[0],None),(1920,1080))*2
        if u<.02:o=A
        elif u>.98:o=B
        else:
            a1=cv2.remap(A,gx-f[...,0]*u,gy-f[...,1]*u,1,borderMode=1);b1=cv2.remap(B,gx-b[...,0]*(1-u),gy-b[...,1]*(1-u),1,borderMode=1)
            o=cv2.addWeighted(a1,1-u,b1,u,0)
        cv2.imwrite(f'{O}{n}/{k:05d}.jpg',o,[1,97])
if __name__=='__main__':
    T=[]
    for n,(s,r,d) in J.items():
        os.makedirs(O+n,exist_ok=True);T+=[(n,k,min(int(d*60),k+130)) for k in range(0,int(d*60),130)]
    with P(6) as p:list(p.map(run,T))
    print({n:len(os.listdir(O+n)) for n in J})
