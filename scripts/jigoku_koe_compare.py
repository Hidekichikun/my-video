# 「地獄の一日」の無表情な読みの聞き比べを作る（VOICEVOXを起動してから python scripts/jigoku_koe_compare.py → out/jigoku/v2/koe.mp4）
import os; os.makedirs("out/jigoku/v2", exist_ok=True)
import json,urllib.request as U,urllib.parse as P,wave,io,sys,subprocess
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
B='http://127.0.0.1:50021/'
def post(p,d=b''):return U.urlopen(U.Request(B+p,data=d,headers={'Content-Type':'application/json'}),timeout=60).read()
def say(t,i,sp,pi=0,into=.3):
    q=json.loads(post('audio_query?'+P.urlencode({'text':t,'speaker':i})));k=q.get('kana')
    q.update(speedScale=sp,pitchScale=pi,intonationScale=into,prePhonemeLength=.1,postPhonemeLength=.25,outputSamplingRate=44100,outputStereo=False)
    if 'pauseLengthScale' in q:q['pauseLengthScale']=1.5
    w=wave.open(io.BytesIO(post(f'synthesis?speaker={i}',json.dumps(q).encode())));a=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.
    print(i,round(len(a)/44100,2),k);v=np.sqrt((a[abs(a)>.01]**2).mean());return a*.11/v
N=['これは、寺のくらに、しまわれていた巻物です。','悪い子にだけ、見せるものです。','地獄の一日は、人の世の、九百万年です。','あなたは今日、うそをつきましたね。']
O=None
C=[('１','剣崎雌雄',21,.88,-.02,N),('２','離途（シリアス）',101,.88,-.02,N),('３','青山龍星',13,.88,-.02,N),('４','No.7（アナウンス）',30,.88,-.02,N),('５','冥鳴ひまり',14,.88,-.03,N)]
sr=44100;S=lambda s:np.zeros(int(s*sr));aud=[];cards=[]
c=cv2.VideoCapture('mv/地獄の一日/_archive/地獄の一日_試作v3.mp4')
for a,n,i,sp,pi,L in C:
    seg=[S(.8)]
    for t in L:seg+=[say(t,i,sp,pi),S(.55)]
    x=np.concatenate(seg+[S(.5)]);F=-(-len(x)*30//sr);x=np.pad(x,(0,int(F*sr/30)-len(x)));aud.append(x)
    c.set(1,int((1.0 if L is N else 44)*30));im=Image.fromarray(cv2.resize(c.read()[1],(1280,720))[...,::-1]).point(lambda v:v*(1 if L is N else .5));d=ImageDraw.Draw(im)
    f=lambda z:ImageFont.truetype('public/fonts/ShipporiMincho-SemiBold.ttf',z)
    for y,t,z,co in((190,a,100,(225,30,20)),(340,n,64,(243,226,190))):d.text((640,y),t,font=f(z),fill=co,anchor='mm',stroke_width=6,stroke_fill=(10,5,3))
    d.multiline_text((640,540),'\n'.join(L),font=f(32),fill=(225,210,180),anchor='mm',align='center',stroke_width=4,stroke_fill=(10,5,3),spacing=14)
    p=f'out/jigoku/v2/{len(cards)}.png';im.save(p);cards.append((len(cards),F))
x=np.concatenate(aud);r=np.random.default_rng(1).standard_normal(len(x));F=np.fft.rfft(r)*np.exp(-(np.log(np.maximum(np.fft.rfftfreq(len(x),1/sr),1)/170))**2/.8);b=np.fft.irfft(F,len(x));x=np.tanh(x*1.3+b/abs(b).max()*.03)
w=wave.open('out/jigoku/v2/a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32000).astype(np.int16).tobytes());w.close()
FF='C:/Users/hiden/my-video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
p=subprocess.Popen([FF,'-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-i','out/jigoku/v2/a.wav','-c:v','libx264','-crf','24','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','out/jigoku/v2/koe.mp4'],stdin=subprocess.PIPE)
for k,F in cards:
    j=cv2.imencode('.jpg',cv2.imdecode(np.fromfile(f'out/jigoku/v2/{k}.png',np.uint8),1),[1,93])[1].tobytes()
    for _ in range(F):p.stdin.write(j)
p.stdin.close();print('enc',p.wait(),len(x)/sr,'peak',abs(x).max())
for x in json.loads(U.urlopen(B+'speakers').read()):
    if x['name'] in ('剣崎雌雄','離途','青山龍星','No.7','冥鳴ひまり'):print('##',x['name'],json.loads(U.urlopen(B+'speaker_info?speaker_uuid='+x['speaker_uuid']).read())['policy'][:900])
