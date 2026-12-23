# Listening lab (23 Dec 2026): a sampled saxophone plays lines from the player, right and wrong, at any speed. Needs fluidsynth, numpy, scipy, mido. Run in an empty folder.
import json,os,subprocess,random,mido,numpy as np
from scipy.io import wavfile
SR=48000; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','tunes','')
def notes(slug): return sorted([(e[0],e[1],e[2]) for e in json.load(open(R+slug+'.json'))['sections'][0]['rh']])
def render(ev,prog,name,ch=0):   # ev: (sec, midi, dur, vel)
    m=mido.MidiFile(ticks_per_beat=1000); t=mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo',tempo=1000000))
    if ch!=9: t.append(mido.Message('program_change',program=prog,channel=ch))
    a=[]
    for s,n,d,v in ev: a+= [(s,1,n,v),(s+d,0,n,0)]
    a.sort(); last=0
    for s,on,n,v in a: t.append(mido.Message('note_on',note=n,velocity=v if on else 0,time=round((s-last)*1000),channel=ch)); last=s
    m.save('t.mid'); subprocess.run(['fluidsynth','-ni','-g','0.6','-R','0','-C','0','-r',str(SR),'-F','t.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2','t.mid'],capture_output=True)
    x=wavfile.read('t.wav')[1].astype(float); return (x.mean(1) if x.ndim>1 else x)/32768
def pad(x,n): return np.pad(x,(0,max(0,n-len(x))))[:n]
def norm(x,p=0.45): return x*p/max(1e-6,abs(x).max())
def band(bpm,beats):
    b=60/bpm; bass=[(i*b,[36,40,43,45][i%4]+(5 if (i//4)%2 else 0),b*.9,95) for i in range(beats)]
    pno=[((i+(.5 if i%4==2 else 0))*b,n,b*.8,75) for i in range(0,beats,2) for n in ([52,57,60,64] if (i//4)%2==0 else [53,57,60,65])]
    dr=[(i*b/2,42,.05,70) for i in range(beats*2)]+[(i*b,38,.05,80) for i in range(1,beats,2)]
    xs=[render(bass,32,'b'),render(pno,0,'p'),render(dr,0,'d',9)]; n=max(map(len,xs)); return norm(sum(pad(x,n) for x in xs))
def room(x):
    y=x.copy()
    for d,g in [(.045,.5),(.09,.35),(.15,.22),(.23,.12)]: k=int(d*SR); y[k:]+=g*x[:-k]
    return y*.6
def take(slug,bpm,how,seed=1):
    rnd=random.Random(seed); b=60/bpm; lead=8*b+0.15; N=notes(slug); end=max(e[0]+e[2] for e in N)
    ev=[]
    for on,p,d in N:
        q=p
        if how=='wrong': q=rnd.choice([k for k in range(56,80) if (k-p)%12])          # never the right note
        if how=='near': q=p+2                                                          # the right shape, a whole step off
        ev.append((lead+on*b+rnd.gauss(0,.008),q,max(.04,d*b*.95),100))
    n=int((lead+end*b+4)*SR); x=np.zeros(n) if how=='bandonly' else pad(norm(render(ev,65,'s')),n)
    if how=='room': x=room(x)
    if how in('band','bandonly'): x=x+pad(band(bpm,int(8+end)),n)*(.25 if how=='band' else .5)
    x+=np.random.default_rng(3).normal(0,.002,n); return np.clip(x,-1,1)
def save(name,x): wavfile.write(name+'.wav',SR,(x*32000).astype(np.int16))
if __name__=='__main__':
    F='sax-book2-alto-chromatic-in-sixteenths'; C=[]
    for bpm in (60,100,132,160,180,200,220):
        save(f'clean{bpm}',take(F,bpm,'clean')); C.append([bpm,0.1,f'clean{bpm}'])
    for how in ('room','band','wrong','near','bandonly'):
        for bpm in (100,160): save(f'{how}{bpm}',take(F,bpm,how)); C.append([bpm,0.1,f'{how}{bpm}'])
    json.dump(C,open('cases.json','w'))
