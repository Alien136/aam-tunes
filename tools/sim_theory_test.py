"""Simulates the theory placement test (theory/cards.html, placeFrom): how far off the placement is, with students who guess (dk=0) or use I do not know yet half the time (dk=0.5)."""
import random,math
N=20
def pr(T,l,dk,s=0.9,g=.25):
    k=1/(1+math.exp((l-T-.5)/s))*.97
    return k+(1-k)*(0 if random.random()<dk else g)
def run(T,dk,per,rule):
    l=1;row=0;ans=[];cnt=0;q=0
    while q<60:
        ok=random.random()<pr(T,l,dk); q+=1; ans.append((l,ok)); row=0 if ok else row+1; cnt+=1
        if row==3: break
        if ok and sum(1 for a in ans if a[0]==l and a[1])>=per(l):
            if l==N: break
            l+=1
    if rule=="last": return max(1,l),q           # the level where the test stopped
    best=None
    for t in range(0,N+1):
        L=0
        for a,ok in ans:
            p=.92 if a<t else .85 if a==t else .40 if a==t+1 else .28
            L+=math.log(p if ok else 1-p)
        if best is None or L>best[0]+1e-9: best=(L,t)
    return min(N,best[1]+1),q                    # working level: the first one not known yet
random.seed(1)
for name,per in (("1 right a level",lambda l:1),("2 right a level",lambda l:2),("1, then 2 from level 6",lambda l:1 if l<6 else 2)):
  for rule in ("last","all"):
    for dk in (0,.5):
      e=[];qs=[];hi=0;row=[]
      for T in (0,2,5,9,13,17,20):
        r=[run(T,dk,per,rule) for _ in range(3000)]; d=[x[0]-min(N,T+1) for x in r]
        row.append(f"{sum(d)/len(d):+.1f}/{sum(x[1] for x in r)/len(r):.0f}q"); e+=[abs(x) for x in d]; hi+=sum(x>=3 for x in d)
      print(f"{name:24s} {rule:5s} dk={dk} mean error {sum(e)/len(e):.2f}  3+ too high {100*hi/len(e):.0f}%  ",*row)
