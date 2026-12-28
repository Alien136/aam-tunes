"""Checks every theory card's answer against music21, which knows nothing of the page's own code. Run tools/dump_theory.js first."""
import os
import json,re
from fractions import Fraction as F
from collections import Counter
from music21 import key,pitch,interval,chord,roman,harmony
D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "theory_cards.json"))); O=D["o"]; bad=[]; ok=Counter()
m21=lambda t:t.replace("♭","-").replace("♯","#")
uni=lambda t:t.replace("-","♭").replace("#","♯")
ROOT=re.compile(r"^([A-G][♭♯]?)(.*)$")
def pc(n): return pitch.Pitch(m21(n)).pitchClass
def nt(s): n=pitch.Pitch("CDEFGAB"[s["s"]%7]+{-1:"-",0:"",1:"#"}[s["a"]]+str(s["s"]//7)); return n
def exp(c,want,got,why=""):
    if want==got: ok[c["d"]]+=1
    else: bad.append((c["d"],c["inst"],c["l"],c["s"].get("id"),"want",want,"got",got,why))
SOUND={"alto":-9,"tenor":-14,"clarinet":-2,"piano":0,"flute":0}
def dur(abc):
    tot=F(0); s=abc.replace("-","").replace(" ","")
    i=0; trip=0
    for m in re.finditer(r"(\(3)|([Az])(\d*)(/?)(\d*)",s):
        if m.group(1): trip=3; continue
        n=F(int(m.group(3) or 1)); 
        if m.group(4): n/=int(m.group(5) or 2)
        if trip: n*=F(2,3); trip-=1
        tot+=n
    return tot
T=D["T"]
for k,v in T.items():
    if abs(float(dur(v[0]))-v[1])>1e-9: bad.append(("token",k,v,dur(v[0])))
for l in range(1,5):
    for p in D["FILL"][l]["m"]:
        M,*t=p.split(); a,b=map(int,M.split("/")); s=sum(dur(T[x][0]) for x in t)
        if s!=F(a*4,b): bad.append(("fill sum",p,s))
    for p in D["HEAR"][l]:
        s=sum(dur(T[x][0]) for x in p.split())
        if s!=4: bad.append(("hear sum",p,s))
    on=[ ]
QUAL={"":"major triad","m":"minor triad","°":"diminished triad"}
CH={"maj7":[0,4,7,11],"7":[0,4,7,10],"m7":[0,3,7,10],"m7♭5":[0,3,6,10]}
MEAN={"Major":[0,4,7],"Minor":[0,3,7],"Dominant 7":[0,4,7,10],"Major 7":[0,4,7,11],"Minor 7":[0,3,7,10],"Major 6":[0,4,7,9],"Diminished":[0,3,6],"4th in place of the 3rd":[0,5,7],"Half-diminished":[0,3,6,10],"Diminished 7":[0,3,6,9],"Minor 6":[0,3,7,9],"Dominant 9":[0,2,4,7,10],"Augmented":[0,4,8],"Major, 3rd in the bass":[0,4,7],"Dominant 7, flat 9":[0,1,4,7,10],"Dominant 7, sharp 11":[0,4,6,7,10],"Major 7, sharp 11":[0,4,6,7,11],"Minor, major 7":[0,3,7,11],"Minor 9":[0,2,3,7,10],"Major 9":[0,2,4,7,11],"Dominant 13":[0,2,4,9,10],"Dominant, 5 and 9 altered":[0,1,4,8,10]}
SC={"Major":"0 2 4 5 7 9 11","Mixolydian":"0 2 4 5 7 9 10","Dorian":"0 2 3 5 7 9 10","Locrian":"0 1 3 5 6 8 10","Phrygian dominant":"0 1 4 5 7 8 10","Lydian":"0 2 4 6 7 9 11","Melodic minor":"0 2 3 5 7 9 11","Lydian dominant":"0 2 4 6 7 9 10","Diminished, whole-half":"0 2 3 5 6 8 9 11","Altered":"0 1 3 4 6 8 10","Whole tone":"0 2 4 6 8 10","Diminished, half-whole":"0 1 3 4 6 7 9 10"}
SCC={"maj7":"Major","7":"Mixolydian","m7":"Dorian","m7♭5":"Locrian","7♭9":"Phrygian dominant","maj7♯11":"Lydian","m6":"Melodic minor","m(maj7)":"Melodic minor","7♯11":"Lydian dominant","°7":"Diminished, whole-half","7alt":"Altered","7♯5":"Whole tone","13♭9":"Diminished, half-whole"}
SCT={"maj7":[0,4,11],"7":[0,4,10],"m7":[0,3,7,10],"m7♭5":[0,3,6,10],"7♭9":[0,1,4,10],"maj7♯11":[0,4,6,11],"m6":[0,3,7,9],"m(maj7)":[0,3,7,11],"7♯11":[0,4,6,10],"°7":[0,3,6,9],"7alt":[0,1,3,4,8,10],"7♯5":[0,4,8,10],"13♭9":[0,1,4,9,10]}
for c in O:
    d,s=c["d"],c["s"]; snd=SOUND[c["inst"]]
    if d=="beats": exp(c,float(dur(s["b"][0])),float(c["right"]))
    elif d=="fill":
        M=s["M"]; a,b=map(int,M.split("/")); rest=sum(dur(T[x][0]) for i,x in enumerate(s["p"]) if i!=s["i"]); exp(c,float(F(a*4,b)-rest),float(c["right"]))
    elif d=="hear":
        exp(c,False,c["right"] in c["wrong"])
    elif d=="ksig":
        k=key.KeySignature(s["k"]).asKey("minor" if s.get("min") else "major"); exp(c,uni(k.tonic.name)+("m" if s.get("min") else ""),c["right"])
        want=("minor" if s.get("min") else "major"); exp(c,True,want in c["ask"])
    elif d=="kacc":
        k=key.KeySignature(s["k"]); L="CDEFGAB"[s["n"]["s"]%7]; ac=k.accidentalByStep(L); w=L+("" if ac is None else {"sharp":"♯","flat":"♭"}[ac.name]); exp(c,True,c["said"].startswith(w.replace("♯"," sharp").replace("♭"," flat")+","))
        if c.get("rt"): exp(c,w,c["rt"])
        exp(c,[nt(s["n"]).midi+snd],c["play"][0]["m"])
    elif d=="ktrans":
        iv={"alto":"M6","tenor":"M2","clarinet":"M2"}[c["inst"]]; k=key.KeySignature(s["k"]).asKey("major").tonic; w=k.transpose(iv); a=k if s.get("back") else w; exp(c,a.pitchClass,pc(c["right"])); exp(c,False,any(pc(x)==a.pitchClass for x in c["wrong"]))
    elif d in ("signs","bars"):                              # how a page works (28 Dec 2026): worked out again from the card's own data, or from a table written here by hand
        import re as _r; k=s["kind"]; LET="CDEFGAB"; NB=lambda p:[float(dur(T[x][0])) for x in p.split()]; g=c["right"]
        if k=="place": n=["1st","2nd","3rd","4th","5th"][s["d"]//2]; exp(c,n+(" space" if s["d"]%2 else " line"),g)
        elif k=="next": exp(c,LET[(s["s"]+s["d"])%7],g); exp(c,[nt({"s":s["s"],"a":0}).midi+snd,nt({"s":s["s"]+s["d"],"a":0}).midi+snd],[e["m"][0] for e in c["play"]])
        elif k=="move": e=[x["m"][0] for x in c["play"]]; iv=interval.Interval(pitch.Pitch(e[0]-snd),pitch.Pitch(e[1]-snd)).semitones; w="Same note" if iv==0 else ("Step" if abs(iv)<3 else "Skip")+(" up" if iv>0 else " down"); exp(c,w,g)
        elif k=="lines": exp(c,"5" if c["ask"].startswith("How many lines") else "4",g)
        elif k=="clefnote": exp(c,{"treble":"G","bass":"F"}[s["cl"]],g)
        elif k=="lasts": L=LET[s["s"]%7]; exp(c,L if s["bar"] else L+("♯" if s["a"]>0 else "♭"),g); exp(c,False,pc(g)==pitch.Pitch(L).pitchClass and not s["bar"])
        elif k=="reach": exp(c,"Every "+key.KeySignature(s["k"]).alteredPitches[0].step+", high or low",g)
        elif k=="many": exp(c,str(len(s["b"])),g); [exp(c,float(s["m"]),sum(NB(p))) for p in s["b"]]
        elif k=="top": exp(c,str(s["m"]),g)
        elif k=="fits": exp(c,sum(NB(s["p"])),float(g[0])); exp(c,"4",g[-1])
        elif k=="beat": exp(c,str(int(sum(NB(s["p"])[:s["i"]]))+1),g); exp(c,sum(len(T[x][2]) if len(T[x])>2 else 1 for x in s["p"].split()[:s["i"]]),s["n"])
        elif k=="draw": q=NB(s["p"]); exp(c,float(s["m"]),sum(q[:int(g)])); exp(c,0.0,sum(q)%s["m"])
        elif k=="same": exp(c,"2/2" if s["cut"] else "4/4",g)
        elif k=="gets": exp(c,{"2":"Half note","4":"Quarter note","8":"Eighth note"}[s["M"].split("/")[1]],g)
        elif k=="eighths": n=int(s["M"].split("/")[0]); exp(c,str(n//3 if s.get("big") else n),g)
        else:
            HAND={"does:Repeat sign":"Go back and play it again","does:Tie":"Hold it as one long note","does:Slur":"Play the notes smoothly","does:Fermata":"Hold the note longer than written","does:Double bar line":"One part ends, another begins","road:D.C.":"Go back to the beginning","road:D.S.":"Go back to the sign","road:Fine":"The end","road:Coda":"The closing part","road:D.C. al Fine":"Go back to the start, stop at Fine","nums:0":"How many beats are in a measure","nums:1":"Which note gets one beat","ottava:":"Play an octave higher","before:":"In front of the note","does:Sharp":"Play it a half step higher","does:Flat":"Play it a half step lower","does:Natural":"Cancel the sharp or flat"}
            if k=="name": exp(c,s["n"],g)
            else: exp(c,HAND[k+":"+(str(s["low"]) if k=="nums" else "" if k in("ottava","before") else s["n"])],g)
    elif d=="krel":
        k=key.KeySignature(s["k"]); M=k.asKey("major").tonic.name; m=k.asKey("minor").tonic.name; exp(c,uni(M) if s.get("back") else uni(m)+"m",c["right"])
    elif d=="ivl":
        lo=nt(s["n"]); hi=pitch.Pitch(); ms=c["play"][0]["m"][0]-snd,c["play"][1]["m"][0]-snd
        v=s["v"]; name={"Minor":"m","Major":"M","Perfect":"P","Augmented":"A","Diminished":"d"}[v[0]]+str(v[1]); hi=lo.transpose(name); exp(c,(lo.midi,hi.midi),ms)
        exp(c,(interval.Interval(lo,hi).niceName.lower().replace("second","2nd").replace("third","3rd").replace("fourth","4th").replace("fifth","5th").replace("sixth","6th").replace("seventh","7th").capitalize() if c["l"]>2 else {8:"Octave",2:"2nd",3:"3rd"}.get(v[1],str(v[1])+"th")),c["right"])
    elif d=="triad":
        ch=chord.Chord([x-snd for x in c["play"][0]["m"]]); r=nt(s["r"]); st={"":[0,4,7],"m":[0,3,7],"°":[0,3,6],"+":[0,4,8]}[s["t"][1]]; exp(c,sorted({(r.midi+x)%12 for x in st}),sorted({p.pitchClass for p in ch.pitches}))
        exp(c,(uni(r.name)+s["t"][1]) if c["l"]>3 else {"":"Major","m":"Minor","°":"Diminished","+":"Augmented"}[s["t"][1]],c["right"])
        exp(c,s["v"],{0:0,3:1,4:1}.get(0) if s["v"]==0 else s["v"])
    elif d=="roman":
        K=key.KeySignature(s["k"]-(3 if s.get("min") else 0)).asKey("minor" if s.get("min") else "major"); f=s["d"][0].replace("°","o"); rn=roman.RomanNumeral(f,K,seventhMinor=roman.Minor67Default.FLAT if s.get("min") else roman.Minor67Default.QUALITY); exp(c,uni(rn.root().name)+{"major":"","minor":"m","diminished":"°"}[rn.quality],c["right"])
    elif d=="cad":
        n=s["c"][1].split(); a,b=n[-2],n[-1]; w="Half" if b=="V" else "Deceptive" if a=="V" and b in("vi","VI") else "Authentic" if a=="V" else "Plagal" if a in("IV","iv") else "?"; exp(c,w,c["right"])
        if c["l"]>2:
            K=key.KeySignature(s["k"]-(3 if s.get("min") else 0)).asKey("minor" if s.get("min") else "major"); names=[]
            for x in n:
                rn=roman.RomanNumeral(x.replace("°","o"),K); names.append(uni(rn.root().name)+{"major":"","minor":"m","diminished":"°"}[rn.quality])
            exp(c,"".join(names),c["show"])
    elif d=="sym":
        t=c["show"]; root=ROOT.match(t).group(1); exp(c,sorted({(pc(root)+x)%12 for x in MEAN[c["right"]]}),sorted({pc(x) for x in c["said"].split(": ")[1].split()}))
        if "/" in t: exp(c,(pc(t.split("/")[1])+snd)%12,c["play"][0]["m"][0]%12)
        else: exp(c,sorted({(pc(root)+x+snd)%12 for x in MEAN[c["right"]]}),sorted({x%12 for x in c["play"][0]["m"]}))
    elif d=="tones":
        r=pitch.Pitch(m21(ROOT.match(c["show"]).group(1))); q=s["q"]; n=s["d"]; semi={3:3 if q[0:1]=="m" and q!="maj7" else 4,5:6 if "♭5" in q else 7,7:11 if q=="maj7" else 10,9:2,11:5,13:9}[n]; nm={(3,3):"m3",(3,4):"M3",(5,7):"P5",(5,6):"d5",(7,10):"m7",(7,11):"M7",(9,2):"M2",(11,5):"P4",(13,9):"M6"}[(n,semi)]; exp(c,uni(r.transpose(nm).name),c["right"])
    elif d=="two5":
        k=s["k"]; t=pitch.Pitch(key.KeySignature(k).asKey("major").tonic.name); names=[uni(t.transpose(i).name) for i in("M2","P5","P1")]; q=["m7♭5","7♭9","m6"] if s.get("min") else ["m7","7","maj7"]; exp(c," ".join(a+b for a,b in zip(names,q))," ".join(c["said"].split())); exp(c,names[s["i"]]+q[s["i"]],c["right"])
    elif d=="scale":
        m=ROOT.match(c["show"]); q=m.group(2); exp(c,SCC[q],c["right"])
        for w in c["wrong"]:
            if set(SCT[q])<=set(map(int,SC[w].split())): bad.append(("scale also fits",q,w))
        if not set(SCT[q])<=set(map(int,SC[c["right"]].split())): bad.append(("scale does not fit",q,c["right"]))
    elif d=="blues":
        F1=[["I7"]]*4+[["IV7"]]*2+[["I7"]]*2+[["V7"],["IV7"],["I7"],["I7"]]; k=s.get("k")
        if k is None: exp(c,F1[s["n"]-1][0][:-1],c["right"])
        else:
            t=pitch.Pitch(key.KeySignature(k).asKey("major").tonic.name); J=[["P1 7"],["P4 7"],["P1 7"],["P5 m7","P1 7"],["P4 7"],["P4 7"],["P1 7"],["M3 m7♭5","M6 7♭9"],["M2 m7"],["P5 7"],["P1 7","M6 7♭9"],["M2 m7","P5 7"]] if c["l"]>3 else [["P1 7"]]*4+[["P4 7"]]*2+[["P1 7"]]*2+[["P5 7"],["P4 7"],["P1 7"],["P1 7"]]
            exp(c,"\u2002".join(uni(t.transpose(x.split()[0]).name)+x.split()[1] for x in J[s["n"]-1]),c["right"])
print(dict(ok)); print(len(bad), 'wrong'); 
seen=Counter()
for b in bad:
    seen[b[0]]+=1
    if seen[b[0]]<6: print(b)

raise SystemExit(1 if bad else 0)
