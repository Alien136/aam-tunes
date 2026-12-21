// Test stand-in for Firebase (tools/check_sight.js only): the same calls the sight page makes, with the data kept in localStorage.
const apps = [];
export function initializeApp(cfg, name) { if (apps.some(a => a.name === name)) throw new Error("app/duplicate-app"); const a = { cfg, name }; apps.push(a); return a; }
export function getApps() { return apps.slice(); }
