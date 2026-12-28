/* From one way of practicing to another (28 Dec 2026, Alex, in a lesson): a finished test must not stay on the page when the student goes on to Play or Learn, and the blue cloud must sit on its note.
   Usage: AAM_CODE=<master code> node tools/check_switch.js [--live] [--shots <dir>]   (the test copy, or with --live the released player) */
const { launch, open } = require("./lab/open.js"), LIVE = process.argv.includes("--live"), SH = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : "";
let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); }, q = r => `#aam-play [data-r="${r}"]`;
(async () => {
  const b = await launch();
  for (const [w, h, slug] of [[1600, 860, "sax-beginner-alto-jingle-bells"], [390, 780, "sax-beginner-alto-jingle-bells"], [1600, 860, "sax-beginner-alto-ode-to-joy-duet"]]) {
    const p = await open(b, "player", { live: LIVE, w, h, mic: true, wait: 3500, query: "t=" + slug + "&c=" + encodeURIComponent(process.env.AAM_CODE), seed: () => localStorage.setItem("aam-auto", "0") }), at = w + " " + slug.slice(18) + ": ";
    const marks = () => p.evaluate(() => { const Q = s => document.querySelectorAll("#aam-play .score " + s), v = r => { const e = document.querySelector(`#aam-play [data-r="${r}"]`); return !!e && !e.hidden; }; return { marks: Q(".pt-good, .pt-time, .pt-tune, .pt-bad, .pt-miss").length, bar: v("pt-bar"), msg: document.querySelector('#aam-play [data-r="pt-msg"]').textContent, big: document.querySelector('#aam-play [data-r="p-play-t"]').textContent }; });
    const cloud = () => p.evaluate(() => { const e = document.querySelector("#aam-play .score .lr-now"), c = document.querySelector("#aam-play .score .lr-line"); if (!e || !c) return null; const a = e.getBoundingClientRect(), z = c.getBoundingClientRect(); return Math.round(Math.hypot(z.left + z.width / 2 - a.left - a.width / 2, z.top + z.height / 2 - a.top - a.height / 2)); });
    const test = async how => { await p.click(q("m-check")); await p.evaluate(k => window.AAM_CHECK[k === "rec" ? "free" : k](), how); await p.waitForTimeout(how === "band" ? 9000 : 3500); await p.click(q("p-play")); for (let i = 0; i < 40; i++) { await p.waitForTimeout(300); const m = await marks(); if (m.marks && m.bar) return m; } return marks(); };
    for (const how of ["band", "rec"]) {
      let m = await test(how); const was = m;
      if (how === "rec" && !m.marks) await p.evaluate(() => 0);      // the pretend microphone only beeps: a recording may hold no notes, then its message is what has to go
      expect(m.bar && (how === "rec" || m.marks > 0), at + how + ": the result is on the page (" + m.marks + " marks, \"" + m.msg.slice(0, 40) + "\")");
      if (SH && how === "band") await p.screenshot({ path: SH + "/switch-" + w + "-1.png" });
      await p.click(q("m-play")); await p.waitForTimeout(500); m = await marks(); expect(!m.marks && !m.bar && m.big === "Play", at + how + ", then Play: the page is back to normal");
      await p.click(q("p-play")); let c = null; for (let i = 0; i < 40 && c === null; i++) { await p.waitForTimeout(250); c = await cloud(); } await p.waitForTimeout(500); m = await marks(); c = await cloud(); expect(!m.marks && !m.bar && c !== null && c <= 2, at + how + ", then Play: it plays on a clean page, the cloud is on its note (off by " + c + ")");
      if (SH && how === "band") await p.screenshot({ path: SH + "/switch-" + w + "-2.png" });
      await p.click(q("p-play")); await p.waitForTimeout(300); void was;
    }
    await test("band"); await p.click(q("m-learn")); await p.waitForTimeout(500); let m = await marks(); expect(!m.marks && !m.bar, at + "test, then Learn: the page is back to normal");
    await p.click(q("p-play")); await p.waitForTimeout(700); if (await p.isVisible("#aam-play [data-hand=rh]")) await p.click("#aam-play [data-hand=rh]"); await p.waitForTimeout(1500); let c = await cloud(); expect(c !== null && c <= 2, at + "Learn: the first cloud is on the first note (off by " + c + ")");
    if (SH) await p.screenshot({ path: SH + "/switch-" + w + "-3.png" });
    if (w > 900) { await p.setViewportSize({ width: w - 260, height: h - 60 }); await p.waitForTimeout(1200); c = await cloud(); expect(c !== null && c <= 2, at + "the window changes size: the cloud is still on its note (off by " + c + ")"); }
    await p.click(q("m-play")); await p.waitForTimeout(300);
    // Play tapped the moment the take stops, while it is still being read: the result doesn't come up afterwards
    await p.click(q("m-check")); await p.evaluate(() => window.AAM_CHECK.free()); await p.waitForTimeout(3500); await p.click(q("p-play")); await p.waitForFunction(() => { const m = document.querySelector('#aam-play [data-r="m-play"]'); return m && m.getClientRects().length; }, null, { timeout: 8000 }); await p.click(q("m-play")); await p.waitForTimeout(4000); m = await marks(); expect(!m.marks && !m.bar && m.big === "Play", at + "Play while the take is still being read: no result comes up afterwards");
    expect(!p.errors.length, at + "no script errors" + (p.errors.length ? ": " + p.errors[0] : "")); await p.context().close();
  }
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " checks passed"); process.exit(bad ? 1 : 0);
})();
