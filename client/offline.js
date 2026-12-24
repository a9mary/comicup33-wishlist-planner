// Explicit opt-in. Never cache collaboration, share codes, or API responses.
const name='cp33-walk-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.pathname.startsWith('/api/'))return;
 const local=u.origin===self.location.origin;
 if(!local&&u.hostname!=='imagecdn3.allcpp.cn')return;
 const home=local&&req.mode==='navigate'&&['/','/index.html'].includes(u.pathname);
 if(local&&!home&&!/\.(css|js|svg)$/.test(u.pathname))return;
 e.respondWith((async()=>{
  const cache=await caches.open(name);
  if(home){
   try{const r=await fetch(req);if(r.ok)return r;return await cache.match('/')||r}
   catch{return await cache.match('/')||Response.error()}
  }
  const hit=await cache.match(req);
  if(hit)return hit;
  try{return await fetch(req)}
  catch{
   if(!local){
    const thumb=new URL(u);
    thumb.search='?x-oss-process=image/resize,m_lfit,w_160,h_213/format,webp/quality,q_70';
    return await cache.match(thumb.href)||Response.error()
   }
   return Response.error()
  }
 })())
})
