/* Records what the play-along really sounds like, so two versions of a band sound can be compared by ear.
     const { record } = require("./record.js");
     await record(b, { tune: "demo-blues-riff", style: "soul", secs: 16, out: "soul.mp3", patch: {...} });     // patch as in open.js; needs ffmpeg. A slower take: tune: "demo-blues-riff&bpm=100&how=play" */
const fs = require("fs"), { execFileSync } = require("child_process"), { open } = require("./open.js");
async function record(b, o) {
  const p = await open(b, "player", { query: "t=" + o.tune, record: true, patch: o.patch, wait: 5000, seedArg: [o.tune.split("&")[0], o.style], seed: ([t, s]) => { if (s) localStorage.setItem("aam-band", JSON.stringify({ [t]: s })); } });
  if (o.tab) await p.tap("text=" + o.tab);
  await p.tap('#aam-play [data-r="p-play"]'); await p.waitForTimeout(3000);                       // the first Play loads the sounds
  await p.tap('#aam-play [data-r="p-play"]'); await p.waitForTimeout(6000); await p.tap('#aam-play [data-r="p-play"]');
  const got = await p.evaluate(secs => new Promise((ok, no) => {
    if (!window.__tap) return no(new Error("no sound was made")); const r = new MediaRecorder(window.__tap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 160000 }), parts = [];
    r.ondataavailable = e => parts.push(e.data); r.onstop = async () => { const a = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); ok(btoa(s)); }; r.start(); setTimeout(() => r.stop(), secs * 1000); }), o.secs || 15);
  const tmp = o.out + ".webm"; fs.writeFileSync(tmp, Buffer.from(got, "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5,afade=t=out:st=" + ((o.secs || 15) - 2.5) + ":d=1.5", "-t", String((o.secs || 15) - 1), "-b:a", "128k", o.out]); fs.unlinkSync(tmp);
  const v = execFileSync("sh", ["-c", 'ffmpeg -i "$0" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|Duration"', o.out]).toString().replace(/\s+/g, " "); await p.context().close(); return { out: o.out, level: v, errors: p.errors };
}
module.exports = { record };
