/* Choosing a microphone, and going on by itself when the first one is silent (29 Dec 2026, Alex on a Teams call: "its listed on but the app is not hearing it"). Three made-up microphones; the browser's default sends pure silence.
   Usage: node tools/check_micpick.js */
const { launch, open } = require("./lab/open.js"); let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); };
const seed = mode => { const D = [["a", "Display Audio"], ["b", "Webcam"], ["c", "MacBook Air Microphone"]], C = new AudioContext(); window.__asked = [];
  navigator.mediaDevices.enumerateDevices = async () => D.map(([id, l]) => ({ kind: "audioinput", deviceId: id, label: l }));
  navigator.mediaDevices.getUserMedia = async c => { const a = c.audio, id = a && a.deviceId && a.deviceId.ideal || "a", raw = a && a.echoCancellation === false; window.__asked.push(id + (raw ? " raw" : " plain")); await C.resume(); const o = C.createOscillator(), g = C.createGain(), d = C.createMediaStreamDestination(); o.frequency.value = 220;
    g.gain.value = mode === "plain" ? (raw ? 0 : 0.2) : mode === "quiet" ? (id === "c" ? 0.2 : 0.0002) : id === "c" ? 0.2 : 0; o.connect(g); g.connect(d); o.start(); d.stream.getAudioTracks()[0].getSettings = () => ({ deviceId: id }); return d.stream; }; };
const q = k => `#aam-play [data-r="${k}"]`;
(async () => { const b = await launch();
  for (const mode of ["other", "plain", "quiet"]) for (const w of mode === "quiet" ? [390, 1280] : [1280]) { const p = await open(b, "player", { w, h: 800, header: true, wait: 4000, query: "t=demo-jingle-bells", seed, seedArg: mode, mic: true });
    await p.evaluate(() => { localStorage.setItem("aam-ear", JSON.stringify({ at: 1, floor: 0.01, off: 0 })); }); await p.reload(); await p.waitForTimeout(4000);
    await p.evaluate(() => { [].forEach.call(document.querySelectorAll("dialog[open]"), d => d.close()); document.querySelector('#aam-play [data-r="tuner-btn"]').click(); }); await p.waitForTimeout(6500);
    const s = await p.evaluate(() => ({ note: document.querySelector('#aam-play [data-r="t-note"]').textContent, asked: window.__asked, id: localStorage.getItem("aam-mic") }));
    if (mode === "other") expect(s.note !== "–" && s.id === "c", "a silent default: it finds the one with sound by itself " + JSON.stringify(s));
    if (mode === "plain") expect(s.note !== "–" && !s.id, "a call holds the plain signal: it opens the same one the ordinary way " + JSON.stringify(s));
    if (mode === "quiet") { expect(s.note === "–", w + ": the wrong microphone hears only a hiss " + JSON.stringify(s)); await p.click(q("t-mic")); await p.waitForTimeout(1500); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + w + ".png" });
      const L = await p.$$eval("#aam-play .mp-b", x => x.map(e => [e.querySelector("b").textContent, parseInt(e.querySelector("u").style.width) || 0, e.getAttribute("aria-pressed")])); expect(L.length === 3 && L[2][1] > 40 && L[0][1] < 25 && L[0][2] === "true", w + ": three bars, only the right one moves " + JSON.stringify(L));
      await p.click("#aam-play .mp-b >> nth=2"); await p.click("#aam-play .mic-help .go"); await p.waitForTimeout(1500); const e = await p.evaluate(() => [document.querySelector('#aam-play [data-r="t-note"]').textContent, localStorage.getItem("aam-mic"), document.querySelectorAll(".mic-help").length]); expect(e[0] !== "–" && e[1] === "c" && !e[2], w + ": chosen, and the tuner hears it " + JSON.stringify(e)); }
    expect(!p.errors.length, "no script errors " + p.errors.slice(0, 2).join(" | ")); await p.context().close(); }
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " microphone checks passed"); process.exit(bad ? 1 : 0); })().catch(e => { console.log("FAIL stopped: " + e.stack.slice(0, 600)); process.exit(1); });
