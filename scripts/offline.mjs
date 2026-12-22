import { copyFileSync, readdirSync, writeFileSync } from 'node:fs'
copyFileSync('dist/index.html', 'dist/silver.html')
copyFileSync('dist/index.html', 'dist/atelier.html')
copyFileSync('dist/index.html', 'dist/clockmaker.html')
copyFileSync('dist/index.html', 'dist/tailored.html')
copyFileSync('dist/index.html', 'dist/classic.html')
copyFileSync('dist/index.html', 'dist/character.html')
copyFileSync('dist/index.html', 'dist/stand.html')
copyFileSync('dist/index.html', 'dist/aegis.html')
copyFileSync('dist/index.html', 'dist/vortex.html')
copyFileSync('dist/index.html', 'dist/studio-2.5.html')
copyFileSync('dist/index.html', 'dist/studio-2.1.html')
copyFileSync('dist/index.html', 'dist/studio-2.4.2.html')
copyFileSync('dist/index.html', 'dist/studio-2.4.html')
copyFileSync('dist/index.html', 'dist/studio-2.3.1.html')
copyFileSync('dist/index.html', 'dist/studio-2.3.html')
copyFileSync('dist/index.html', 'dist/studio-2.2.html')
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== 'sw.js')
  .map((e) => './' + [e.parentPath.slice(5).replaceAll('\\', '/'), e.name].filter(Boolean).join('/'))
const version = 'blockstory-' + Date.now()
writeFileSync(
  'dist/sw.js',
  `
const version='${version}'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(['./', ...files])})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('blockstory-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return
 e.respondWith((async()=>{
   const cache=await caches.open(version)
   if(req.mode==='navigate'){
     try{
       const response=await fetch(req,{cache:'no-store'})
       if(response.ok)return response
       return (await cache.match(req,{ignoreSearch:true}))||response
     }catch{
       return (await cache.match(req,{ignoreSearch:true}))||Response.error()
     }
   }
   return (await cache.match(req,{ignoreSearch:true}))||fetch(req)
 })())
})
`
)
