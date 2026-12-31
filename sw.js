// Crystal Circuit offline support (the game, its icons and the Google Fonts it uses).
// The game page is fetched fresh whenever there's signal, so updates show up on their own;
// the saved copy is only used offline. Bump VERSION if icons or the manifest change.
const VERSION='cc-v40';
const AUDIO='ccaud-1'; // sound kit cache: kept across game updates so the sounds are only ever downloaded once
const CORE=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','icons/favicon.png',
  'portraits/brann.png','portraits/sera.png','portraits/ilko.png','portraits/maeve.png','portraits/dax.png','portraits/orla.png','portraits/tobin.png','portraits/vessa.png','portraits/wren.png','portraits/corvin.png','portraits/hask.png','portraits/herald.png','portraits/warrior.png','portraits/monk.png','portraits/mage.png','portraits/ranger.png','portraits/lancer.png','portraits/guardian.png',
  'sprites/guardian.png','sprites/lancer.png','sprites/mage.png','sprites/monk.png','sprites/ranger.png','sprites/warrior.png',
  'art/lineup.webp','art/board.webp','art/lineup-pixel.webp','art/news.webp','art/warrior.webp','art/mage.webp','art/monk.webp','art/lancer.webp','art/ranger.webp','art/guardian.webp',
  'creatures/gloop.webp','creatures/wisp.webp','creatures/dart.webp','creatures/hexer.webp','creatures/cinder.webp','creatures/brute.webp','creatures/mire-shell.webp','creatures/gatekeeper.webp','creatures/lock-warden.webp','creatures/storm-hexarch.webp','creatures/warden.webp','creatures/crystal-tyrant-v2.webp','creatures/tyrants-shadow.webp',
  'gear/accessory-guard-charm.webp','gear/accessory-heart-pendant.webp','gear/accessory-limit-bell.webp','gear/accessory-lucky-coin.webp','gear/accessory-mage-ring.webp','gear/accessory-power-band.webp','gear/accessory-swift-boots.webp','gear/accessory-thiefs-glove.webp','gear/armour-bastion-plate.webp','gear/armour-briar-aegis.webp','gear/armour-chain-mail.webp','gear/armour-cloth-vest.webp','gear/armour-dragon-scale.webp','gear/armour-ember-scale.webp','gear/armour-frost-hide.webp','gear/armour-gale-cloak.webp','gear/armour-heartstone-mail.webp','gear/armour-leather-coat.webp','gear/armour-leyweave-mail.webp','gear/armour-mage-robe.webp','gear/armour-moonsilk-coat.webp','gear/armour-mythril-plate.webp','gear/armour-padded-jerkin.webp','gear/armour-prism-plate.webp','gear/armour-shardplate.webp','gear/armour-starforged-plate.webp','gear/armour-storm-weave.webp','gear/armour-thornplate.webp','gear/armour-verdant-mail.webp','gear/menu-card-back.webp','gear/menu-forge-anvil.webp','gear/menu-star-gem.webp','gear/menu-storage-chest.webp','gear/signature-dragoon-lance.webp','gear/signature-mirror-aegis-mace.webp','gear/signature-oathblade.webp','gear/signature-piercing-longbow.webp','gear/signature-starfall-staff.webp','gear/signature-tiger-prayer-fists.webp','gear/weapon-blade.webp','gear/weapon-bow.webp','gear/weapon-gauntlets.webp','gear/weapon-lance.webp','gear/weapon-mace.webp','gear/weapon-staff.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cc-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  // version.json is the update check: always ask the network, never keep a copy.
  if(url.pathname.endsWith('/version.json'))return;
  // Sound kit: from the phone's cache when we have it, otherwise fetched once and kept.
  // Long music plays through <audio>, which asks for byte ranges, so those are cut from the cached file.
  if(url.origin===location.origin&&url.pathname.includes('/audio/')){e.respondWith(audio(req));return;}
  if(req.mode==='navigate'||url.pathname.endsWith('/index.html')){
    e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{const copy=r.clone();caches.open(VERSION).then(c=>c.put('index.html',copy));return r}).catch(()=>caches.match('index.html')));
    return;
  }
  if(url.origin===location.origin||url.host.endsWith('fonts.googleapis.com')||url.host.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{const copy=r.clone();caches.open(VERSION).then(c=>c.put(req,copy));return r})));
  }
});
async function audio(req){
  const c=await caches.open(AUDIO),key=req.url.split('#')[0];
  let r=await c.match(key);
  if(!r){try{r=await fetch(key);if(r.ok&&r.status===200)await c.put(key,r.clone());}catch(err){return new Response('',{status:504});}}
  const range=req.headers.get('range');
  if(!range||r.status!==200)return r;
  const b=await r.blob(),m=/bytes=(\d*)-(\d*)/.exec(range),size=b.size;
  let s=m&&m[1]?+m[1]:0,end=m&&m[2]?+m[2]:size-1;if(m&&!m[1]&&m[2]){s=Math.max(0,size-+m[2]);end=size-1;}
  end=Math.min(end,size-1);if(s>end)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(b.slice(s,end+1),{status:206,headers:{'Content-Type':r.headers.get('Content-Type')||b.type,'Content-Range':`bytes ${s}-${end}/${size}`,'Content-Length':''+(end-s+1),'Accept-Ranges':'bytes'}});
}
