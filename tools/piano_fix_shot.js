/* Screenshots of Fix notes on a scanned piano page (phone size), for a look by eye. Usage: AAM_CODE=... node tools/piano_fix_shot.js <musicxml> <outprefix> */
const fs = require("fs");
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
(async () => {
  const x = fs.readFileSync(process.argv[2], "utf8"), out = process.argv[3];
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await wire(ctx); const page = await ctx.newPage();
  await page.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test");
  await page.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText, null, { timeout: 30000 });
  const slug = await page.evaluate(x => AAM_MINE.addText(x, "Superstition", { scan: true, inst: "piano", chrom: 0, title: "Superstition" }).slug, x);
  await page.goto(page.url().split("?")[0] + "?tune=" + encodeURIComponent(slug) + "&player=test"); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500);
  await page.screenshot({ path: out + "-0.png" });
  await page.tap('[data-r="fix-btn"]'); await page.waitForTimeout(500);
  for (let i = 0; i < 4; i++) { await page.tap('[data-r="fx-next"]'); await page.waitForTimeout(150); }
  const bx = await page.locator('[data-r="fx-stage"] .fx-hit').nth(1).boundingBox(); await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.waitForTimeout(200);
  await page.screenshot({ path: out + "-1.png" });
  await page.tap('[data-r="fx-lh"]'); await page.waitForTimeout(300);
  const bl = await page.locator('[data-r="fx-stage"] .fx-hit').nth(0).boundingBox(); await page.touchscreen.tap(bl.x + bl.width / 2, bl.y + bl.height / 2); await page.waitForTimeout(200);
  await page.screenshot({ path: out + "-2.png" });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
