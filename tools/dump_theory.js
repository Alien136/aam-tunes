// Every card of every theory deck, instrument and level -> tools/out/theory_cards.json, then: python3 tools/verify_theory.py (needs music21)
// Usage: AAM_CODE=<master code> node tools/dump_theory.js
const {chromium,devices}=require("playwright");const fs=require("fs");
const {wire}=require("./wire.js"), path = require("path"), ROOT = path.resolve(__dirname, "..");
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices["iPhone 13"]});await wire(ctx);
await ctx.route("**/theory/cards.html",r=>{let t=fs.readFileSync(path.join(ROOT, "theory", "cards.html"),"utf8");const k="  home();\n})();\n</script>";if(!t.includes(k))throw 1;r.fulfill({body:t.replace(k,"  home(); window.__T={DECK,S,LEVELS,MODES,FILL,HEAR,T,BEATS,CHSC,SCALE,SYM,makeTheory,midiOf,TREBLE_ONLY,JBLUES,BLUES,decksIn};\n})();\n</script>"),contentType:"text/plain",headers:{"access-control-allow-origin":"*"}})});
const p=await ctx.newPage();p.on("pageerror",e=>console.log("ERR",e.message));await p.goto("https://alexattardmusic.com/theory/?beta");await p.waitForFunction(()=>window.__T);
const out=await p.evaluate(()=>{const X=window.__T,o=[],bad=[];for(const inst of ["piano","alto","tenor","flute","clarinet"])for(const d of Object.keys(X.DECK)){const D=X.DECK[d];if(D.insts&&!D.insts.includes(inst))continue;for(const l of [1,2,3,4])for(const cl of inst==="piano"&&D.clef?["treble","bass","both"]:["treble"]){X.S.inst=inst;X.S.mode=d;X.S.level=l;X.S.clef=cl;
 const P=D.pool(l),ids=new Set(P.map(c=>c.id));if(ids.size!==P.length)bad.push(["dup id",inst,d,l,P.length-ids.size]);if(P.length<4)bad.push(["small pool",inst,d,l,P.length]);
 let reps=P.length<40?6:1;for(let r=0;r<reps;r++)for(const s of P){let c=X.makeTheory([s],"");const n=X.LEVELS[l].n,ks=c.opts.map(x=>x.k);
  if(c.opts.length!==n||new Set(ks).size!==n||c.at<0)bad.push(["options",inst,d,l,s.id,ks.join("|")]);
  const tx=c.opts.map(x=>x.t);if(tx[0]!=null&&(new Set(tx).size!==n||tx.some(t=>!t||/undefined|NaN|♭♭|×/.test(t))))bad.push(["text",inst,d,l,s.id,tx.join("|")]);
  if(/undefined|NaN|♭♭|×/.test(c.said+c.ask+(c.recap[0]||"")))bad.push(["said",inst,d,l,s.id,c.said]);
  const pl=c.play?c.play():null; if(pl&&pl.some(e=>!e.c&&(e.m.some(m=>!(m>=30&&m<=100))||!(e.d>0))))bad.push(["play",inst,d,l,s.id,JSON.stringify(pl)]);
  let show="";try{const e=c.show();show=e.textContent}catch(e){bad.push(["show",d,l,s.id,e.message])}
  if(r===0)o.push({inst,d,l,cl,s:JSON.parse(JSON.stringify(s)),ask:c.ask,show,right:c.right.k,rt:c.right.t,wrong:c.opts.filter((x,i)=>i!==c.at).map(x=>x.k),said:c.said,play:pl});
  else o.push({inst,d,l,cl,s:JSON.parse(JSON.stringify(s)),ask:c.ask,show,right:c.right.k,rt:c.right.t,wrong:c.opts.filter((x,i)=>i!==c.at).map(x=>x.k),said:c.said,play:pl})}}}
 return {o,bad,FILL:X.FILL,HEAR:X.HEAR,T:X.T}});
fs.mkdirSync(path.join(ROOT, "tools", "out"), { recursive: true }); fs.writeFileSync(path.join(ROOT, "tools", "out", "theory_cards.json"),JSON.stringify(out));console.log("cards",out.o.length,"problems",out.bad.length);const seen={};for(const b of out.bad){const k=b[0]+b[2]+b[3];seen[k]=(seen[k]||0)+1;if(seen[k]<4)console.log(JSON.stringify(b).slice(0,260))}
await b.close()})()
