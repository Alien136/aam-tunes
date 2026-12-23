# the same recordings, analyzed after the take: a reading every 10 ms, split into notes, then matched to the page in order, whatever the speed
import sys
from gen import *
def frames(x,N=1536,hop=480,lo=46,hi=87):
    fl=[];t0=int(SR/(440*2**((hi-69)/12)));t1=int(SR/(440*2**((lo-69)/12)))+1
    for o in range(0,len(x)-N,hop):
        w=x[o:o+N]; r=np.sqrt((w*w).mean())
        if r<.012: fl.append((None,r)); continue
        f=np.fft.rfft(w,2*N); ac=np.fft.irfft(f*np.conj(f))[:N]; c=np.concatenate([[0],np.cumsum(w*w)]); T=np.arange(t0-1,min(t1+2,N-100)); m=c[N-T]+(c[N]-c[T]); ns=2*ac[T]/np.maximum(m,1e-9)
        pk=[i for i in range(1,len(T)-1) if ns[i]>0 and ns[i]>ns[i-1] and ns[i]>=ns[i+1]]
        if not pk: fl.append((None,r)); continue
        best=max(ns[i] for i in pk); i=next(i for i in pk if ns[i]>=.9*best)
        fl.append((69+12*np.log2(SR/T[i]/440) if ns[i]>=.8 else None,r))
    return fl
def segs(fl):                                             # runs of the same half step, two readings or more; the same note tongued again = a dip in loudness
    out=[];cur=None
    for i,(m,r) in enumerate(fl):
        n=None if m is None else round(m)
        if cur and n==cur[0] and not (r>1.5*min(cur[3][-3:]) and i-cur[1]>4 and min(cur[3][-3:])<.6*max(cur[3])): cur[2]=i; cur[3].append(r)
        else:
            if cur and cur[2]-cur[1]>=1: out.append(cur)
            cur=[n,i,i,[r]] if n is not None else None
    if cur and cur[2]-cur[1]>=1: out.append(cur)
    return [(c[0],c[1]*.01,c[2]*.01) for c in out]
def align(want,got):                                      # want: midi list. longest in-order match, wrong notes and extra notes cost a little
    n,m=len(want),len(got); D=np.zeros((n+1,m+1)); 
    for i in range(1,n+1): D[i][0]=0
    for i in range(1,n+1):
        for j in range(1,m+1):
            ok=(want[i-1]-got[j-1][0])%12==0
            D[i][j]=max(D[i-1][j-1]+(1 if ok else -.3),D[i-1][j],D[i][j-1]-(.15 if 0<i<n else 0))
    return D
def score(x,want):
    g=segs(frames(x)); D=align(want,g); i,j=len(want),int(D[len(want)].argmax()); hit=0; at=[]
    while i>0 and j>0:
        ok=(want[i-1]-g[j-1][0])%12==0
        if abs(D[i][j]-(D[i-1][j-1]+(1 if ok else -.3)))<1e-9: hit+=ok; at+= [(i-1,g[j-1][1])] if ok else []; i-=1;j-=1
        elif D[i][j]==D[i-1][j]: i-=1
        else: j-=1
    return hit,len(want),len(g),at[::-1]
if __name__=='__main__':
    from scipy.io import wavfile
    N=notes('sax-book2-alto-chromatic-in-sixteenths'); W=[e[1] for e in N]
    for f in sys.argv[1:]:
        x=wavfile.read(f+'.wav')[1]/32768; h,n,g,at=score(x,W)
        bpm=None
        if len(at)>4: a=np.array([[N[i][0],t] for i,t in at]); bpm=60/np.polyfit(a[:,0],a[:,1],1)[0]
        print(f"{f:14s} right {h}/{n} = {round(100*h/n)}%  notes heard {g}  speed {bpm and round(bpm)}")
