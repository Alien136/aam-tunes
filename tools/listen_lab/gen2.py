from gen import *
F='sax-book2-alto-chromatic-in-sixteenths'; C=[]
def warp(bpm,real,stall=0,extra=False):
    b=60/bpm; r=60/real; lead=8*b+.15; N=notes(F); ev=[]; add=0
    for i,(on,p,d) in enumerate(N):
        if stall and i==len(N)//2: add=stall
        if extra and i==len(N)//2:                        # a slip: goes back four notes and starts again from there
            for k in range(4): o2,p2,d2=N[i-4+k]; ev.append((lead+(on+k*.25)*r+.35,p2,d2*r*.95,100))
            add=.35+4*.25*r
        ev.append((lead+on*r+add,p,max(.04,d*r*.95),100))
    n=int((max(e[0]+e[2] for e in ev)+4)*SR); return np.clip(pad(norm(render(ev,65,'s')),n)+np.random.default_rng(3).normal(0,.002,n),-1,1)
for name,bpm,x in [('own_speed90',100,warp(100,90)),('own_speed75',100,warp(100,75)),('pause',100,warp(100,100,.8)),('goesback',100,warp(100,100,0,True))]:
    save(name,x); C.append([bpm,.1,name])
json.dump(C,open('cases2.json','w')); json.dump([[b,.1,f'clean{b}'] for b in (100,160,220)]+[[160,.1,'room160'],[160,.1,'band160']],open('cases3.json','w'))
