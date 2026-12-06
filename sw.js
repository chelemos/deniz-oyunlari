// Deniz'in Oyunları: internetsiz çalışma. Önce ağdan dener (3 sn), olmazsa kayıtlı kopyayı verir.
const SURUM = "do-1";
const DOSYALAR = ["./", "index.html", "manifest.webmanifest", "ikon/ikon-180.png", "ikon/ikon-192.png", "ikon/ikon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const istek = e.request;
  if (istek.method !== "GET" || new URL(istek.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const onbellek = await caches.open(SURUM);
    try {
      const cevap = await Promise.race([
        fetch(istek),
        new Promise((_, red) => setTimeout(() => red(new Error("zaman aşımı")), 3000)),
      ]);
      if (cevap.ok) onbellek.put(istek, cevap.clone());
      return cevap;
    } catch (hata) {
      const kayitli = await onbellek.match(istek, { ignoreSearch: true })
        || (istek.mode === "navigate" ? await onbellek.match("index.html") : undefined);
      if (kayitli) return kayitli;
      throw hata;
    }
  })());
});
