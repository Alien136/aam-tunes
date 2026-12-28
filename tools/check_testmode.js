/* Test in one tap (28 Dec 2026, Alex, in a lesson: "it just recorded it and didn't move the music ... she obviously broke the time and the grading still came back positive ... we need to be able to grade rhythms ... [the] two
   choices ... it's just a bit confusing"). A computer-played saxophone plays in time, late, with a stop, holds over a rest, and slower than the beat; with the band and with only the metronome.
   Usage: AAM_CODE=<master code> node tools/check_testmode.js [--live] [--shots dir] [--play name,name] */
const fs = require("fs"), os = require("os"), path = require("path"); let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const { open, ROOT } = require("./lab/open.js"), arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : "", LIVE = process.argv.includes("--live"), SH = arg("--shots"), SR = 48000, q = r => `#aam-play [data-r="${r}"]`;
const T = s => JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", s + ".json"), "utf8")), rhOf = s => T(s).sections[0].rh.slice().sort((a, b) => a[0] - b[0]), JB = "sax-beginner-alto-jingle-bells", BL = "f-blues-alto";
let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); };
function wav(name, ev, lead) {      // ev: [seconds, midi, seconds]
  const end = lead + ev[ev.length - 1][0] + ev[ev.length - 1][2], len = Math.round(SR * (end + 30)), x = new Float32Array(len);
  ev.forEach(([t, m, d]) => { const f = 440 * Math.pow(2, (m - 69) / 12), s0 = Math.round((lead + t) * SR), L = Math.round((d - Math.min(0.05, d * 0.15)) * SR); for (let i = 0; i < L; i++) { const s = i / SR, env = Math.min(1, s / 0.012, (L - i) / SR / 0.012), p = 2 * Math.PI * f * s; x[s0 + i] += 0.22 * env * (Math.sin(p) + .8 * Math.sin(2 * p) + .6 * Math.sin(3 * p) + .3 * Math.sin(4 * p)); } });
  const o = Buffer.alloc(44 + 2 * len); o.write("RIFF", 0); o.writeUInt32LE(36 + 2 * len, 4); o.write("WAVEfmt ", 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(SR, 24); o.writeUInt32LE(2 * SR, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(2 * len, 40);
  let seed = 7; for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] + 0.004 * (seed / 2147483647 - 0.5))) * 32000), 44 + 2 * i); }
  const f = path.join(os.tmpdir(), "tm-" + name + ".wav"); fs.writeFileSync(f, o); return { f, secs: end };
}
const at = (rh, bpm, f) => { const b = 60 / bpm; let add = 0; return rh.map((e, i) => { const x = f ? f(i, e, b) || {} : {}; add += x.stop || 0; return [e[0] * b + add + (x.late || 0), e[1], (x.len || e[2]) * b]; }); };
// every other note a third of a beat late; a stop of two seconds in the middle; a steady but slower speed
const WAYS = { "in time": null, uneven: (i, e, b) => i % 3 === 1 ? { late: 0.33 * b, len: e[2] - 0.36 } : {}, stops: (i, e, b) => i === 14 || i === 28 ? { stop: 2.1 } : {}, slower: null };
(async () => {
  const hw = { t: "Jingle Bells", done: false, go: { to: "tune", slug: JB } }, only = arg("--play");
  for (const how of ["band", "click"]) for (const name of Object.keys(WAYS)) { if (only && !only.split(",").includes(name.replace(/ /g, "") + "-" + how)) continue;
    const SL = how === "band" ? BL : JB, S = T(SL), bpm = how === "band" ? 80 : S.chart_tempo, rh = rhOf(SL), w = wav(how + name.replace(/ /g, ""), at(rh, name === "slower" ? bpm * 0.8 : bpm, WAYS[name]), 8 * 60 / bpm + 0.9 + (+process.env.LEAD || 0));
    const b = await pw.chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + w.f + "%noloop"] });
    const p = await open(b, "player", { live: LIVE, w: how === "band" ? 1180 : 390, h: 800, mic: true, header: true, wait: 4000, query: "t=" + SL, seedArg: [Object.assign({}, hw, { t: S.title || SL, go: { to: "tune", slug: SL } }), how], seed: ([it, h]) => { if (sessionStorage.getItem("s")) return; sessionStorage.setItem("s", "1"); localStorage.setItem("aam-auto", "0"); localStorage.setItem("aam-test-way", h); localStorage.setItem("aam-acct", "1");
      localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [], docs: { "users/u1x/data/library": { pdfs: { "sax-beginner-alto": { title: "x", at: 1 } }, keys: {} }, "planners/plan1": { email: "maya@example.com", student: "Maya", title: "Week", date: "2026-12-28", at: 1, items: [it] } } })); } });
    const tag = (how === "band" ? "with the band, " : "metronome only, ") + name + ": ";
    if (how === "band") { await p.click('#aam-play [data-view="arpeggios"]'); await p.waitForTimeout(800); }
    await p.click(q("p-play")); await p.waitForTimeout(how === "band" ? 7000 : 2500); await p.click(q("p-play")); await p.waitForTimeout(400);      // the first Play loads the sounds
    await p.click(q("m-check")); await p.waitForTimeout(300);
    const idle = await p.evaluate(() => { const e = document.querySelector('#aam-play [data-r="pt-idle"]'), r = e.getBoundingClientRect(); return { on: !e.hidden, t: e.innerText.replace(/\s+/g, " "), way: (e.querySelector('[aria-pressed="true"]') || {}).textContent, in: r.left >= 0 && r.right <= innerWidth + 1, cut: [...e.querySelectorAll("button")].every(x => x.scrollWidth <= x.clientWidth + 1), big: document.querySelector('#aam-play [data-r="p-play-t"]').textContent }; });
    if (name === "in time") { expect(idle.on && idle.in && idle.cut && idle.big === "Start" && idle.way === (how === "band" ? "With the band" : "Just the metronome") && /music moves by itself.*80% passes/.test(idle.t), tag + "before it starts, one line says what happens (" + JSON.stringify(idle) + ")"); if (SH) await p.screenshot({ path: `${SH}/test-${how}-idle.png` }); }
    await p.click(q("p-play")); await p.waitForTimeout(700); const run = await p.evaluate(() => ({ dlg: !!document.querySelector("dialog[open], .aam-hwc"), big: document.querySelector('#aam-play [data-r="p-play-t"]').textContent, idle: document.querySelector('#aam-play [data-r="pt-idle"]').hidden }));
    if (name === "in time") expect(!run.dlg && run.big === "Stop" && run.idle, tag + "one tap and it runs, no pop-up (" + JSON.stringify(run) + ")");
    await p.waitForTimeout(1000 * (8 * 60 / bpm + 7)); const mv = await p.evaluate(() => { const s = document.querySelector('#aam-play [data-r="score"]'), c = s.querySelector(".lr-line"); return { cloud: !!c, met: document.querySelector('#aam-play [data-r="p-met"]').getAttribute("aria-pressed") }; });
    if (name === "in time") { expect(mv.cloud && (how === "band" || mv.met === "true"), tag + "the music moves along" + (how === "click" ? " and the metronome runs" : "") + " (" + JSON.stringify(mv) + ")"); if (SH) await p.screenshot({ path: `${SH}/test-${how}-run.png` }); }
    const msg = () => p.evaluate(() => document.querySelector('#aam-play [data-r="pt-msg"]').textContent); for (let i = 0; i < 240 && !/%/.test(await msg()); i++) await p.waitForTimeout(250); await p.waitForTimeout(3500);
    const m = await msg(), v = { s: +(/(\d+)%/.exec(m) || [0, -1])[1], notes: +(/notes (\d+)%/.exec(m) || [0, -1])[1], rhythm: +(/rhythm (\d+)%/.exec(m) || [0, -1])[1] }, it = await p.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs["planners/plan1"].items[0]);
    if (SH) await p.screenshot({ path: `${SH}/test-${how}-${name.replace(/ /g, "")}.png` });
    if (name === "in time") expect(v.s >= 95 && v.rhythm >= 95 && it.how === "passed" | it.best >= 95, tag + "full marks (" + m + ")");
    if (name === "uneven") expect(v.notes >= 95 && v.rhythm >= 50 && v.rhythm <= 82 && v.s < (how === "band" ? 80 : 92), tag + "the notes are right and the rhythm is marked down (" + m + ")");
    if (name === "stops") expect(v.s < 80 && !(it.best >= 80), tag + "stopping doesn't pass (" + m + " | " + JSON.stringify(it) + ")");
    if (name === "slower") { const sp = +await p.evaluate(() => parseInt(document.querySelector('#aam-play [data-r="p-bpm"]').textContent, 10)); expect(/^Steady, but at \d+ while the beat was at \d+/.test(m) && v.s >= 90 && it.how !== "passed" && Math.abs(sp - 0.8 * bpm) <= 3, tag + "a steady slower speed is marked, doesn't pass, and the beat is set to it (" + sp + "; " + m + ")"); }
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); const after = await p.evaluate(() => document.querySelector('#aam-play [data-r="p-met"]').getAttribute("aria-pressed")); if (how === "click" && name === "in time") { await p.click(q("m-play")); expect(await p.evaluate(() => document.querySelector('#aam-play [data-r="pt-idle"]').hidden), tag + "back on Play, the line is gone (metronome " + after + ")"); }
    if (p.errors.length) expect(false, tag + "script error " + p.errors[0]); await b.close();
  }
  console.log(bad ? bad + " PROBLEM(S) of " + n : n + " test mode checks passed"); process.exit(bad ? 1 : 0);
})();
