/* A made-up student ("Maya") with made-up homework in the stand-in account, for filming the released homework screens. No real student's data. */
module.exports = iso => {
  if (localStorage.getItem("seeded")) return; localStorage.setItem("seeded", "1"); localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); localStorage.setItem("aam-tour", "1");
  const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const T = (slug, o) => Object.assign({ to: "tune", slug }, o);
  localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: { ...(iso && iso.today ? { ["users/u1x/days/" + day(0)]: { player: 320, theory: 0, ear: 0, sight: 0, tunes: {}, hw: { p1_0: 320 } } } : {}), ["users/u1x/days/" + day(3)]: { player: 1140, theory: 120, ear: 0, sight: 180, tunes: {} }, ["users/u1x/days/" + day(2)]: { player: 900, theory: 240, ear: 360, sight: 0, tunes: {} }, ["users/u1x/days/" + day(1)]: { player: 1320, theory: 0, ear: 300, sight: 240, tunes: {} }, "planners/p1": { email: "maya@example.com", student: "Maya", date: day(3), title: "Saxophone lesson", seen: true, items: [
    { t: "When the Saints Go Marching In, goal 100", done: false, how: "passed", best: 88, bpm: 80, days: [day(3), day(2), day(1)], go: T("sax-beginner-alto-when-the-saints-go-marching-in", { bpm: 100 }) },
    { t: "F major scale", done: false, how: "practiced", days: [day(3), day(1)], go: T("sax-welcome-alto-major-chr", { key: "F" }) },
    { t: "Your band piece, first page", done: false, days: [day(2)], how: "practiced", go: { to: "scan" } },
    { t: "Ear training, one round", done: false, days: [day(2), day(1)], how: "passed", go: { to: "app", app: "ear" } }], path: "x.pdf" } } }));
};
