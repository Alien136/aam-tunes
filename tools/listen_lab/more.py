from offline import *
import glob
S=['be5-1-alto','sax-beginner-alto-when-the-saints-go-marching-in','sax-welcome-alto-fours-major-chr','sax-welcome-alto-arpeggios-major-chr','sax-beginner-alto-ode-to-joy']
import os
S=[s for s in S if os.path.exists(R+s+'.json')]
al=[os.path.basename(f)[:-5] for f in glob.glob(R+'*alto*.json')]; print(len(al),[a for a in al if a.startswith('be5')][:3])
S=(S+[a for a in al if a.startswith('be5')][:1])[:6]
T={}
for s in S:
    N=[e for e in notes(s) if not isinstance(e[1],list)][:48]; W=[e[1] for e in N]; row=[]
    for how in ('clean','band','wrong','near'):
        for bpm in ((90,200) if how=='clean' else (120,)):
            import gen; gen_notes=gen.notes; gen.notes=lambda _,N=N:N
            x=gen.take(s,bpm,how); gen.notes=gen_notes; T[s,how,bpm]=x; h,n,g,at=score(x,W); row.append(f'{how}{bpm} {round(100*h/n)}%')
    print(s,len(W),row)
for s in S[:4]:
    W=[e[1] for e in notes(s)][:48]; print('page',s,'| played instead:',[(o[-22:],round(100*score(T[o,'clean',90],W)[0]/len(W))) for o in S if o!=s])
