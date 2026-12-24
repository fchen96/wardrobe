import fs from "node:fs";
const assets = fs
  .readdirSync("dist", { recursive: true })
  .filter((p) => fs.statSync("dist/" + p).isFile())
  .map((p) => "./" + p);
fs.writeFileSync(
  "dist/sw.js",
  `
const key='vestiaire-${Date.now()}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./',...${JSON.stringify(assets)}]))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('vestiaire-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))})
`,
);
