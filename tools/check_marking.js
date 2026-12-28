/* How strict a test is (28 Dec 2026, Alex, in a lesson: "she missed the note but hit it eventually [and] the test said it was correct ... as we learn more it should be harder"): a computer-played
   saxophone hunts for a whole note, slips quickly, or lets a long note go, and the page has to say so, gently, medium or strict, recorded and with the band.
   Usage: AAM_CODE=<master code> node tools/check_marking.js [--live] [--shots <dir>] [--only rec|band] [--play slips0,short3] */
const fs = require("fs"), os = require("os"), path = require("path"); let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const { open, ROOT } = require("./lab/open.js"), arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : "", LIVE = process.argv.includes("--live"), SH = arg("--shots"), SR = 48000, SLUG = "sax-beginner-alto-sunrise";
const T = JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", SLUG + ".json"), "utf8")), rh = T.sections[0].rh.slice().sort((a, b) => a[0] - b[0]), N = rh.length, AT = 5, q = r => `#aam-play [data-r="${r}"]`;
let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); };
function wav(name, ev, bpm, lead) {      // ev: [beat, midi, beats]
  const b = 60 / bpm, end = lead + (ev[ev.length - 1][0] + ev[ev.length - 1][2]) * b, len = Math.round(SR * (end + 25)), x = new Float32Array(len);
  ev.forEach(([t, m, d]) => { const f = 440 * Math.pow(2, (m - 69) / 12), s0 = Math.round((lead + t * b) * SR), L = Math.round((d * b - Math.min(0.05, d * b * 0.15)) * SR); for (let i = 0; i < L; i++) { const s = i / SR, env = Math.min(1, s / 0.012, (L - i) / SR / 0.012), p = 2 * Math.PI * f * s; x[s0 + i] += 0.22 * env * (Math.sin(p) + .8 * Math.sin(2 * p) + .6 * Math.sin(3 * p) + .3 * Math.sin(4 * p)); } });
  const o = Buffer.alloc(44 + 2 * len); o.write("RIFF", 0); o.writeUInt32LE(36 + 2 * len, 4); o.write("WAVEfmt ", 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(SR, 24); o.writeUInt32LE(2 * SR, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(2 * len, 40);
  let seed = 7; for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] + 0.004 * (seed / 2147483647 - 0.5))) * 32000), 44 + 2 * i); }
  const f = path.join(os.tmpdir(), "mark-" + name + ".wav"); fs.writeFileSync(f, o); return { f, secs: end };
}
const swap = (i, parts) => rh.flatMap((e, k) => k === i ? parts(e) : [[e[0], e[1], e[2]]]), W = rh[AT];
// hunts: two wrong notes for a beat and a half, then the right one; slips: a quick wrong note; short: the whole note held one beat; clean
const PLAY = { hunts: swap(AT, e => [[e[0], e[1] + 3, 0.9], [e[0] + 0.9, e[1] + 1, 0.6], [e[0] + 1.5, e[1], 2.5]]), slips: swap(AT, e => [[e[0], e[1] + 3, 0.35], [e[0] + 0.35, e[1], 3.65]]), short: swap(AT, e => [[e[0], e[1], 1]]), clean: rh };
// [how it is played, level 0 = by the music, right, half, wrong]
const CASES = [["clean", 0, N, 0, 0], ["hunts", 0, N - 1, 1, 0], ["slips", 0, N, 0, 0], ["short", 0, N, 0, 0], ["slips", 2, N - 1, 1, 0], ["hunts", 3, N - 1, 0, 1], ["slips", 3, N - 1, 0, 1], ["short", 3, N - 1, 1, 0], ["clean", 3, N, 0, 0]];
(async () => {
  for (const how of ["rec", "band"]) { if (arg("--only") && arg("--only") !== how) continue;
    for (const [play, lv, good, half, wrong] of CASES) { if (arg("--play") && !arg("--play").split(",").includes(play + lv)) continue;
      const bpm = how === "rec" ? 84 : T.chart_tempo, w = wav(how + play, PLAY[play], bpm, how === "rec" ? 1.5 : 8 * 60 / T.chart_tempo + 0.9);
      const b = await pw.chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + w.f + "%noloop"] });
      const p = await open(b, "player", { live: LIVE, w: 1180, h: 820, mic: true, wait: 3500, query: "t=" + SLUG + "&c=" + encodeURIComponent(process.env.AAM_CODE), seedArg: lv, seed: l => { localStorage.setItem("aam-auto", "0"); if (l) localStorage.setItem("aam-mark", String(l)); } });
      if (how === "band") { await p.click(q("p-play")); await p.waitForTimeout(2500); await p.click(q("p-play")); await p.waitForTimeout(500); }
      await p.click(q("m-check")); await p.evaluate(h => window.AAM_CHECK[h === "rec" ? "free" : h](), how); await p.waitForTimeout(1000 * (w.secs + (how === "rec" ? 1 : 1.5))); if (await p.isVisible(q("pt-stop"))) await p.click(q("pt-stop"));
      const msg = () => p.evaluate(() => document.querySelector('#aam-play [data-r="pt-msg"]').textContent); for (let i = 0; i < 60 && !/%/.test(await msg()); i++) await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const k = s => document.querySelectorAll("#aam-play .score .pt-" + s).length, e = document.querySelector('#aam-play [data-r="pt-key"]'); return { good: k("good"), half: k("time") + k("tune"), wrong: k("bad") + k("miss"), key: e.hidden ? "" : e.innerText.replace(/\s+/g, " ") }; });
      const m = await msg(); let why = ""; const el = await p.$("#aam-play .score .pt-time, #aam-play .score .pt-bad"); if (el) { await el.click({ force: true }); await p.waitForTimeout(300); why = await msg(); }
      const lvl = ["by the music", "Gentle", "Medium", "Strict"][lv], ok = r.good === good && r.half === half && r.wrong === wrong; expect(ok, `${how === "rec" ? "recorded" : "with the band"}, ${play}, ${lvl}: ${good} right, ${half} half, ${wrong} wrong (${r.good}/${r.half}/${r.wrong}; ${m} | ${why} | ${r.key.slice(0, 140)})`);
      if (play === "hunts") expect(/first/.test(why), "  and a tap on the note says what was played first");
      if (SH && play === "hunts") await p.screenshot({ path: `${SH}/mark-${how}-${lv}.png` }); if (p.errors.length) expect(false, "script error: " + p.errors[0]); await b.close();
    } }
  console.log(bad ? bad + " PROBLEM(S) of " + n : n + " marking checks passed"); process.exit(bad ? 1 : 0);
})();
