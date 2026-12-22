const C='barry-v4',IMG=['a12','a18','a9','c2','c3','c5','d1','f1','g1','g2','g3','ga1','ga2','gc2','gc3','gc5','gd','gg','gk','k3','k4','ko','r1','s1','s2','s3','t1','v1'].map(x=>'img/'+x+'.webp'),F=['./','index.html','manifest.json','icon-192.png','icon-512.png'].concat(IMG);
const LIB=['app','auth','firestore'].map(m=>'https://www.gstatic.com/firebasejs/10.14.1/firebase-'+m+'-compat.js').concat(['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js']);
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})).concat(LIB))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
const garde=(q,r)=>{if(r.ok){const c=r.clone();caches.open(C).then(k=>k.put(q,c))}return r};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||u.host==='www.gstatic.com'||u.host==='cdnjs.cloudflare.com'))return;
  // images et bibliothèques : d'abord la copie gardée dans l'appareil
  if(u.host!==location.host||u.pathname.includes('/img/')){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(x=>garde(e.request,x))));return}
  // l'appli : internet d'abord, mais si le réseau est trop lent (4 s) on ouvre la copie gardée
  // une seule copie de la page d'accueil, toujours la dernière
  const base=new URL('./',location).pathname,cle=u.pathname===base||u.pathname===base+'index.html'?base:e.request;
  const copie=()=>caches.open(C).then(c=>c.match(cle,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?c.match(base):undefined)));
  const net=fetch(e.request).then(r=>garde(cle,r));
  e.respondWith(Promise.race([net,new Promise((_,n)=>setTimeout(n,4000))]).catch(()=>copie().then(r=>r||net)))});
