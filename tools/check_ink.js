// What is printed besides the notes on a scan: slurs, dynamics, hairpins, dots and accents (24 Dec 2026, Alex: "an old audition 1 piece that's missing slurs").
// Usage: AAM_CODE=<master code> node tools/check_ink.js
const fs = require("fs"), path = require("path"), { chromium, devices } = require("playwright"), { wire, CODE } = require("./wire.js"), ROOT = path.resolve(__dirname, "..");
const F = f => fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", f), "utf8"); let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "  ok   " : "  FAIL ") + t); };
const small = notes => `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Alto</part-name></score-part></part-list><part id="P1">${notes}</part></score-partwise>`;
const nt = (s, o, extra = "", d = 4, ty = "quarter") => `<note><pitch><step>${s}</step><octave>${o}</octave></pitch><duration>${d}</duration><type>${ty}</type>${extra ? "<notations>" + extra + "</notations>" : ""}</note>`, S = t => `<slur type="${t}" number="1"/>`, dir = x => `<direction><direction-type>${x}</direction-type></direction>`;
const at = '<attributes><divisions>4</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>', M = (k, x) => `<measure number="${k}">${x}</measure>`;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx); const p = await ctx.newPage(); p.on("pageerror", e => expect(false, "no script error: " + e.message));
  await p.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test"); await p.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText, null, { timeout: 30000 });
  const add = (x, scan = true) => p.evaluate(([x, scan]) => { const a = AAM_MINE.addText(x, "ink", { scan, inst: "alto", chrom: -9, title: "Ink" }); return AAM_MINE.kept().then(() => { const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug].sections[0]; return { slug: a.slug, rh: t.abc.rh, ev: t.rh }; }); }, [x, scan]);
  const o = s => (s.join(" ").match(/\((?!\d|!)/g) || []).length + (s.join(" ").match(/(^|[^!<>])\((?=!)/g) || []).length, c = s => (s.join(" ").match(/\)(?!!)/g) || []).length;
  const h = await add(F("scan-ink.musicxml")), J = h.rh.join(" ");
  expect(o(h.rh) === 24 && c(h.rh) === 24, "Holst: all 24 slurs, each with both ends (" + o(h.rh) + ", " + c(h.rh) + ")");
  expect(["pp", "p", "mf", "f", "ff"].map(d => (J.match(new RegExp("!" + d + "!", "g")) || []).length).join() === "2,3,1,1,3" && /!fermata!/.test(J) && (J.match(/!>!/g) || []).length === 2, "its 10 dynamics, the fermata and both accents");
  const loud = [...new Set(h.ev.map(e => e[3]))]; expect(Math.min(...loud) === 54 && Math.max(...loud) >= 116, "pp is played softer than ff (" + loud + ")");
  await p.goto("https://alexattardmusic.com/play/?t=" + h.slug + "&player=test"); await p.waitForSelector(".abcjs-slur", { timeout: 20000 }); expect(await p.evaluate(() => document.querySelectorAll(".abcjs-slur").length) >= 24, "they are drawn");
  await p.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText);
  let r = await add(small(M(1, at + nt("C", 5, S("start")) + nt("D", 5) + nt("E", 5, S("start")) + nt("F", 5, S("stop"))) + M(2, nt("G", 5) + nt("A", 5) + nt("G", 5) + nt("F", 5)))); expect(r.rh[0].replace(/\s/g, "") === "(c2d2)(e2f2)" && !/[()]/.test(r.rh[1]), "a slur whose end was missed ends where the next begins (" + r.rh.join(" | ") + ")");
  r = await add(small(M(1, at + nt("C", 5, S("start")) + nt("D", 5, S("start")) + nt("E", 5, S("stop")) + nt("F", 5, S("stop"))))); expect(r.rh[0].replace(/\s/g, "") === "(c2(d2e2)f2)", "a short slur inside a long one (" + r.rh + ")");
  r = await add(small(M(1, at + dir('<dynamics><p/></dynamics>') + dir('<wedge type="crescendo"/>') + nt("C", 5, "<articulations><staccato/></articulations>") + nt("D", 5, "<articulations><tenuto/></articulations>") + nt("E", 5, "<articulations><accent/><staccato/></articulations>") + dir('<wedge type="stop"/>') + dir('<dynamics><f/></dynamics>') + nt("F", 5))), false);
  expect(r.rh[0].replace(/\s/g, "") === "!p!!<(!.c2!tenuto!d2!<)!!>!.e2!f!f2" && r.ev[0][3] < r.ev[3][3], "a file from a notation app: p, a hairpin, dots, tenuto, accent, f (" + r.rh + ")");
  await b.close(); console.log(bad ? bad + " of " + n + " ink checks FAILED" : n + " ink checks passed"); process.exit(bad ? 1 : 0);
})();
