// Test stand-in for Firestore (tools/check_sight.js only). Like the real rules: only a signed-in, confirmed user may touch users/<their uid>.
const K = "__fbmock";
const st = () => JSON.parse(localStorage.getItem(K) || '{"users":{},"current":null,"docs":{},"sent":[]}');
const put = s => localStorage.setItem(K, JSON.stringify(s));
function allowed(path) { const s = st(), u = s.current && s.users[s.current]; return !!(u && u.verified && (path === "users/" + u.uid || path.startsWith("users/" + u.uid + "/"))); }
const down = path => !!(typeof window !== "undefined" && window.__fbDown && window.__fbDown.test(path));       // a test can take part of the account out of reach
const denied = () => Promise.reject(Object.assign(new Error("permission-denied"), { code: "permission-denied" }));
export function getFirestore() { return {}; }
export function doc(db, ...seg) { return { path: seg.join("/") }; }
export function getDoc(d) { const pl = st().docs[d.path]; if (d.path.startsWith("planners/") && pl && pl.email === me()) return Promise.resolve({ exists: () => true, data: () => JSON.parse(JSON.stringify(pl)) }); if (!allowed(d.path) || down(d.path)) return denied(); const v = st().docs[d.path]; return Promise.resolve({ exists: () => !!v, data: () => v }); }
export function increment(n) { return { __inc: n }; }
function mergeIn(cur, v) {                                   // setDoc with { merge: true }: nested maps merge, increments add
  for (const k of Object.keys(v)) {
    const x = v[k];
    if (x && typeof x === "object" && "__inc" in x) cur[k] = (+cur[k] || 0) + x.__inc;
    else if (x && typeof x === "object" && !Array.isArray(x)) { cur[k] = cur[k] && typeof cur[k] === "object" ? cur[k] : {}; mergeIn(cur[k], x); }
    else cur[k] = x;
  }
  return cur;
}
export function setDoc(d, v, opt) {
  if (!allowed(d.path) || down(d.path)) return denied(); const s = st();
  if (d.path.split("/").length === 4 && d.path.split("/")[2] === "days" && Object.keys(v).some(k => ["player", "theory", "ear", "sight", "scans", "tunes", "hw", "t"].filter(f => f !== "hw" || !window.__fbNoHw).indexOf(k) < 0)) return denied();   // the real rules' field list
  s.docs[d.path] = opt && opt.merge ? mergeIn(s.docs[d.path] || {}, v) : mergeIn({}, v); put(s); return Promise.resolve();
}
export function deleteDoc(d) { if (!allowed(d.path)) return denied(); const s = st(); delete s.docs[d.path]; put(s); return Promise.resolve(); }
export function serverTimestamp() { return "SERVER_TIME"; }
// planners (as the real rules): readable and tickable only by the signed-in, confirmed user whose email the planner carries
function me() { const s = st(), u = s.current && s.users[s.current]; return u && u.verified ? s.current.toLowerCase() : null; }
export function collection(db, ...seg) { return { coll: seg.join("/") }; }
export function where(f, op, v) { return { f, v }; }
export function query(c, w) { return { coll: c.coll, w }; }
export function getDocs(q) {
  if (!q.w && q.coll) {                                        // a whole collection under the signed-in user's own document (users/<uid>/days)
    if (!allowed(q.coll)) return denied();
    const s = st(), pre = q.coll + "/", docs = Object.keys(s.docs).filter(k => k.startsWith(pre) && k.slice(pre.length).indexOf("/") < 0).map(k => ({ id: k.slice(pre.length), data: () => JSON.parse(JSON.stringify(s.docs[k])) }));
    return Promise.resolve({ forEach: f => docs.forEach(f), size: docs.length });
  }
  if (q.coll !== "planners" || q.w.f !== "email" || q.w.v !== me()) return denied();
  const s = st(), docs = Object.keys(s.docs).filter(k => k.startsWith("planners/") && s.docs[k].email === q.w.v).map(k => ({ id: k.split("/")[1], data: () => JSON.parse(JSON.stringify(s.docs[k])) }));
  return Promise.resolve({ forEach: f => docs.forEach(f), size: docs.length });
}
export function updateDoc(d, patch) {
  const s = st(), cur = s.docs[d.path];
  if (!cur || !d.path.startsWith("planners/") || cur.email !== me() || Object.keys(patch).some(k => k !== "items" && k !== "seen")) return denied();
  Object.assign(cur, JSON.parse(JSON.stringify(patch))); put(s); return Promise.resolve();
}
