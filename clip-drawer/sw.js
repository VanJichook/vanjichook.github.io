const CACHE='clip-drawer-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){e.respondWith(share(e.request));return}
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))))});
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open('clip-drawer',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('clips'))d.createObjectStore('clips',{keyPath:'id'});if(!d.objectStoreNames.contains('cats'))d.createObjectStore('cats',{keyPath:'id'})};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function put(db,v){return new Promise((res,rej)=>{const t=db.transaction('clips','readwrite');t.objectStore('clips').put(v);t.oncomplete=()=>res();t.onerror=t.onabort=()=>rej(t.error)})}
const uid=()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function share(req){let n=0;
  try{const f=await req.formData();const db=await openDB();
    const parts=['title','text','url'].map(k=>f.get(k)).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim());
    const text=parts.filter((p,i)=>!parts.some((q,j)=>j!==i&&q.includes(p)&&(q.length>p.length||j<i))).join('\n');
    if(text){await put(db,{id:uid(),type:'text',text,cat:'',pinned:false,created:Date.now()});n++}
    for(const file of f.getAll('files')){if(file&&file.size&&String(file.type).startsWith('image/')){await put(db,{id:uid(),type:'image',note:'',blob:file,cat:'',pinned:false,created:Date.now()});n++}}
    db.close()}catch(e){}
  return Response.redirect(new URL('./?shared='+n,self.registration.scope).href,303)}
