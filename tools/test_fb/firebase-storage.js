// Test stand-in for Cloud Storage (tools/check_account.js only): a planner PDF opens only for the student whose email is in its path.
const st = () => JSON.parse(localStorage.getItem("__fbmock") || '{"users":{},"current":null,"docs":{},"sent":[]}');
export function getStorage() { return {}; }
export function ref(s, path) { return { path }; }
export function getDownloadURL(r) {
  const s = st(), u = s.current && s.users[s.current], m = /^planners\/([^/]+)\//.exec(r.path);
  return u && u.verified && m && m[1] === s.current.toLowerCase() ? Promise.resolve("https://storage.test/" + r.path) : Promise.reject(Object.assign(new Error("denied"), { code: "storage/unauthorized" }));
}
