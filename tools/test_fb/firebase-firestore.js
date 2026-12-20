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
