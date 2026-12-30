// Test stand-in for Firebase Auth (tools/check_sight.js only). State: localStorage "__fbmock" = { users: { email: { pass, uid, verified } }, current, docs, sent: [] }.
const K = "__fbmock";
const st = () => JSON.parse(localStorage.getItem(K) || '{"users":{},"current":null,"docs":{},"sent":[]}');
const put = s => localStorage.setItem(K, JSON.stringify(s));
const fail = code => Promise.reject(Object.assign(new Error(code), { code }));
let listeners = [], auth = { currentUser: null, app: {} };
function mkUser(email) {
  const u = { email, get uid() { return st().users[email].uid; }, get displayName() { return (st().users[email] || {}).displayName || null; }, emailVerified: !!st().users[email].verified,
    reload() { u.emailVerified = !!st().users[email].verified; return Promise.resolve(); }, getIdToken() { return Promise.resolve("t"); } };
  return u;
}
function setCurrent(email) { const s = st(); s.current = email; put(s); auth.currentUser = email ? mkUser(email) : null; setTimeout(() => listeners.forEach(f => f(auth.currentUser)), 0); }
export function getAuth() { const s = st(); auth.currentUser = s.current && s.users[s.current] ? mkUser(s.current) : null; return auth; }
export function onAuthStateChanged(a, f) { listeners.push(f); setTimeout(() => f(auth.currentUser), 0); return () => {}; }
export function createUserWithEmailAndPassword(a, email, pass) {
  const s = st(); if (s.users[email]) return fail("auth/email-already-in-use"); if (pass.length < 6) return fail("auth/weak-password");
  s.users[email] = { pass, uid: "u" + Object.keys(s.users).length + "x", verified: false }; put(s); setCurrent(email); return Promise.resolve({ user: auth.currentUser });
}
export function sendEmailVerification(u, opts) { const s = st(); s.sent.push(["verify", u.email, opts && opts.url]); put(s); return Promise.resolve(); }
export function signInWithEmailAndPassword(a, email, pass) { const s = st(); if (!s.users[email] || s.users[email].pass !== pass) return fail("auth/invalid-credential"); setCurrent(email); return Promise.resolve({ user: auth.currentUser }); }
export function sendPasswordResetEmail(a, email) { const s = st(); s.sent.push(["reset", email]); put(s); return Promise.resolve(); }
export function updateProfile(u, p) { const s = st(); s.users[u.email].displayName = p.displayName; put(s); return Promise.resolve(); }
export function applyActionCode(a, code) { const s = st(), e = (s.codes || {})[code]; if (!e || e.mode !== "verifyEmail") return fail("auth/invalid-action-code"); s.users[e.email].verified = true; delete s.codes[code]; put(s); return Promise.resolve(); }
export function verifyPasswordResetCode(a, code) { const e = (st().codes || {})[code]; return e && e.mode === "resetPassword" ? Promise.resolve(e.email) : fail("auth/invalid-action-code"); }
export function confirmPasswordReset(a, code, pass) { const s = st(), e = (s.codes || {})[code]; if (!e) return fail("auth/invalid-action-code"); s.users[e.email].pass = pass; delete s.codes[code]; put(s); return Promise.resolve(); }
export function signOut() { setCurrent(null); return Promise.resolve(); }
export function deleteUser(u) { const s = st(); delete s.users[u.email]; put(s); setCurrent(null); return Promise.resolve(); }
export function checkActionCode(a, code) { const e = (st().codes || {})[code]; return e ? Promise.resolve({ operation: "VERIFY_EMAIL", data: { email: e.email } }) : fail("auth/invalid-action-code"); }
