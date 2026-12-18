/* Note letters over or under the notes (19 Dec 2026): a switch in the settings, kept on the device. Usage: AAM_CODE=<master code> node tools/check_letters.js */
const { chromium } = require("playwright");
const { wire } = require("./wire.js");
(async () => {
  const CODE = process.env.AAM_CODE; if (!CODE) { console.log("Set AAM_CODE to the master code."); process.exit(2); }
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const url = slug => "https://alexattardmusic.com/play/?t=" + slug + "&c=" + encodeURIComponent(CODE) + "&player=test";
  const state = page => page.evaluate(() => { const btn = document.querySelector('#aam-play [data-r="letters"]'), sc = document.querySelector("#aam-play .score"), svg = sc.querySelector("svg"), box = sc.getBoundingClientRect();
    const tx = [...sc.querySelectorAll(".nl-t")], st = [...svg.querySelectorAll(".abcjs-staff.abcjs-l0")].map(e => e.getBoundingClientRect()), notes = [...svg.querySelectorAll(".abcjs-note.abcjs-v0")].map(e => e.getBoundingClientRect());
    return { btn: btn.textContent, hidden: btn.hidden, names: tx.map(e => e.textContent), ys: tx.map(e => e.getBoundingClientRect()).map(r => [r.left, r.top, r.right, r.bottom]), staffTop: Math.min(...st.map(r => r.top)), staffBot: Math.max(...st.map(r => r.bottom)),
      box: [box.top, box.bottom], notes: notes.map(r => [r.left, r.right]), shown: tx.every(e => { const r = e.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1; }) }; });
  const tap = async page => { await page.evaluate(() => document.querySelector('#aam-play [data-r="letters"]').click()); await page.waitForTimeout(450); };
  for (const phone of [false, true]) {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1180, height: 900 } }); await wire(ctx);
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); const on = phone ? "phone" : "computer";
    await page.goto(url("sax-beginner-alto-hot-cross-buns")); await page.waitForTimeout(2400);
    let s = await state(page);
    expect(!s.hidden && /Note letters: off/.test(s.btn) && !s.names.length, on + ": the switch is there and starts off, with no letters");
    await tap(page); s = await state(page);
    expect(/above/.test(s.btn) && s.names.slice(0, 6).join(" ") === "B A G B A G", on + ": above, Hot Cross Buns reads B A G B A G for the alto (" + s.names.slice(0, 6).join(" ") + ")");
    expect(s.names.length === s.notes.length, on + ": a letter for every note (" + s.names.length + " of " + s.notes.length + ")");
    expect(s.ys.slice(0, 3).every(r => r[3] <= s.staffTop + 1) && s.shown, on + ": the letters sit above the staff, inside the music box");
    expect(s.ys.every((r, i) => Math.abs((r[0] + r[2]) / 2 - (s.notes[i][0] + s.notes[i][1]) / 2) <= 9), on + ": each letter is over its own note");
    await tap(page); s = await state(page);
    expect(/below/.test(s.btn) && s.ys.slice(0, 3).every(r => r[1] >= s.staffBot - 1) && s.shown, on + ": below, the letters sit under the staff and none is cut off");
    await page.reload(); await page.waitForTimeout(2400); s = await state(page);
    expect(/below/.test(s.btn) && s.names.length > 0, on + ": the choice is kept when the page is opened again");
    await page.goto(url("sax-beginner-alto-d-major-scale")); await page.waitForTimeout(2400); s = await state(page);
    expect(s.names.slice(0, 8).join(" ") === "D E F♯ G A B C♯ D", on + ": the choice carries to the next tune, and sharps are named (" + s.names.slice(0, 8).join(" ") + ")");
    expect(s.shown, on + ": on a tune of several lines no letter is cut off");
    await page.goto(url("sax-beginner-alto-cuckoo-duet")); await page.waitForTimeout(2400); s = await state(page);
    expect(/off/.test(s.btn) && !s.names.length, on + ": a duet has no row below (the second part is there)");
    await tap(page); s = await state(page);
    expect(/above/.test(s.btn) && s.names.length > 0 && s.names.includes("B♭"), on + ": a duet's letters go above, for the top part, flats named");
    await tap(page); s = await state(page);
    expect(/off/.test(s.btn) && !s.names.length, on + ": and the next tap switches them off");
    await page.goto(url("gi-solo-piano")); await page.waitForTimeout(2400);
    expect(await page.evaluate(() => document.querySelector('#aam-play [data-r="letters"]').hidden), on + ": a piano page does not offer the switch");
    await ctx.close();
  }
  { // through the keys: the letters follow the key shown
    const ctx = await b.newContext({ viewport: { width: 1180, height: 900 } }); await wire(ctx); const page = await ctx.newPage();
    await page.goto(url("flute-beginner-hot-cross-buns")); await page.waitForTimeout(2400);
    await page.evaluate(() => document.querySelector('#aam-play [data-r="letters"]').click()); await page.waitForTimeout(450);
    const s = await state(page);
    expect(s.names.slice(0, 3).join(" ") === "B A G", "the flute book's Hot Cross Buns reads B A G (" + s.names.slice(0, 3).join(" ") + ")");
    await ctx.close();
  }
  await b.close(); console.log(n - bad + " of " + n + " passed"); process.exit(bad ? 1 : 0);
})();
