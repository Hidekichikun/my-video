# 地獄の一日のサムネイル（1280x720）。閻魔が吠える瞬間に、血の題字を大きく置く
# python scripts/jigoku_thumbnail.py → out/jigoku/thumb.jpg
import sys;sys.path.insert(0,'scripts')
import jigoku_ugokue as u,cv2,numpy as np
s=u.Enma();t=u.Enma.ROAR+0.35
s.text.items=[];cam=u.camera
u.camera=lambda k,t,*a:(2075,515,820)
im=s.paint(t);im=np.clip(im*1.15,0,1)
yy=np.clip((u.ox-1050)/500,0,1)[...,None];im=im*(1-0.75*yy)
w=u.Words([(0,99,["地獄の"],270,"r",-0,True),(0,99,["一日"],270,170,150,True)])
im=w.draw(im.astype(np.float32),7.0)
cv2.imencode('.jpg',cv2.resize((np.clip(im,0,1)*255).astype(np.uint8),(1280,720),interpolation=cv2.INTER_AREA),[1,94])[1].tofile('out/jigoku/thumb.jpg')
