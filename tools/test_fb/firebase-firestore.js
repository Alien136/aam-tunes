// Test stand-in for Firestore (tools/check_sight.js only). Like the real rules: only a signed-in, confirmed user may touch users/<their uid>.
const K = "__fbmock";
const st = () => JSON.parse(localStorage.getItem(K) || '{"users":{},"current":null,"docs":{},"sent":[]}');
const put = s => localStorage.setItem(K, JSON.stringify(s));
function allowed(path) { const s = st(), u = s.current && s.users[s.current]; return !!(u && u.verified && path === "users/" + u.uid); }
const denied = () => Promise.reject(Object.assign(new Error("permission-denied"), { code: "permission-denied" }));
export function getFirestore() { return {}; }
export function doc(db, a, b) { return { path: a + "/" + b }; }
export function getDoc(d) { if (!allowed(d.path)) return denied(); const v = st().docs[d.path]; return Promise.resolve({ exists: () => !!v, data: () => v }); }
export function setDoc(d, v) { if (!allowed(d.path)) return denied(); const s = st(); s.docs[d.path] = JSON.parse(JSON.stringify(v)); put(s); return Promise.resolve(); }
export function deleteDoc(d) { if (!allowed(d.path)) return denied(); const s = st(); delete s.docs[d.path]; put(s); return Promise.resolve(); }
export function serverTimestamp() { return "SERVER_TIME"; }
// planners (as the real rules): readable and tickable only by the signed-in, confirmed user whose email the planner carries
function me() { const s = st(), u = s.current && s.users[s.current]; return u && u.verified ? s.current.toLowerCase() : null; }
export function collection(db, name) { return { coll: name }; }
export function where(f, op, v) { return { f, v }; }
export function query(c, w) { return { coll: c.coll, w }; }
export function getDocs(q) {
  if (q.coll !== "planners" || q.w.f !== "email" || q.w.v !== me()) return denied();
  const s = st(), docs = Object.keys(s.docs).filter(k => k.startsWith("planners/") && s.docs[k].email === q.w.v).map(k => ({ id: k.split("/")[1], data: () => JSON.parse(JSON.stringify(s.docs[k])) }));
  return Promise.resolve({ forEach: f => docs.forEach(f), size: docs.length });
}
export function updateDoc(d, patch) {
  const s = st(), cur = s.docs[d.path];
  if (!cur || !d.path.startsWith("planners/") || cur.email !== me() || Object.keys(patch).some(k => k !== "items" && k !== "seen")) return denied();
  Object.assign(cur, JSON.parse(JSON.stringify(patch))); put(s); return Promise.resolve();
}
