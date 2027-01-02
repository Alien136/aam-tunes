"""Films for check_camera.js: our own test page on a desk, seen by a phone held badly and then well. Nothing here is a real photo.
   python3 make_film.py DIR      writes story.mjpeg, good.mjpeg, dark.mjpeg and big.mjpeg (4K) into DIR"""
import os, subprocess, sys
import cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scanpages", ""); rng = np.random.default_rng(5)
def page(n):
    a=cv2.imread(R+n,0); h,w=a.shape; H=int(w*11/8.5)
    p=np.full((max(H,h),w),250,np.uint8); p[:h]=a; return p
def scene(pg,W,H,fill,turn=0,blur=0,light=1,dx=0,dy=0,fw=1003/1080):
    h,w=pg.shape; s=W*fw*fill/w; th=np.deg2rad(turn); c,sn=np.cos(th)*s,np.sin(th)*s
    M=np.float64([[c,-sn,W/2+dx-(c*w/2-sn*h/2)],[sn,c,H*.475+dy-(sn*w/2+c*h/2)]]); im=cv2.warpAffine(pg,M,(W,H),dst=desk.copy(),borderMode=cv2.BORDER_TRANSPARENT,flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR)
    if blur: im=cv2.GaussianBlur(im,(0,0),blur)
    return np.clip(im.astype(float)*.84*light+rng.normal(0,2,(H//2,W//2)).repeat(2,0).repeat(2,1),0,255).astype(np.uint8)
def make(out,plan,W=1080,H=1920,name="page_a_f_repeat.png",fps=10):
    global desk; desk=cv2.resize(np.clip(rng.normal(105,18,(H//6,W//6)),0,255).astype(np.uint8),(W,H)); pg=page(name); pg=cv2.GaussianBlur(cv2.resize(pg,None,fx=1.0,fy=1.0),(0,0),.5)
    p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","gray","-s","%dx%d"%(W,H),"-r",str(fps),"-i","-","-pix_fmt","yuvj420p","-c:v","mjpeg","-q:v","3",out],stdin=subprocess.PIPE)
    for secs,o in plan:
        for k in range(int(secs*fps)):
            j=rng.normal(0,o.get("shake",.8),2); q={a:b for a,b in o.items() if a not in("shake","empty")}; p.stdin.write((np.clip(desk*.84,0,255).astype(np.uint8) if o.get("empty") else scene(pg,W,H,dx=j[0]+q.pop("dx",0),dy=j[1],**q)).tobytes())
    p.stdin.close(); p.wait()
if __name__ == "__main__":
    D = sys.argv[1]; os.makedirs(D, exist_ok=True)
    make(D + "/story.mjpeg", [(3, dict(empty=1, fill=1)), (4, dict(fill=.5)), (4, dict(fill=.95, turn=8)), (4, dict(fill=.95, light=.3)), (4, dict(fill=.95, shake=26)), (4, dict(fill=1.22)), (8, dict(fill=.96, turn=1))])
    make(D + "/good.mjpeg", [(6, dict(fill=.96, turn=1))]); make(D + "/dark.mjpeg", [(4, dict(fill=.96, light=.2))]); make(D + "/big.mjpeg", [(3, dict(fill=.58, turn=-1))], W=2160, H=3840)      # the stand-in camera cuts a tall 4K film to its middle
