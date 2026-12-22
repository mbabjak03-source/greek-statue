// Barcode reading (camera or photo) and product lookup in Open Food Facts.
export const digits = v => String(v ?? '').replace(/\D/g, '');
export const ean = c => /^(\d{8}|\d{12,13})$/.test(c) && [...c].reverse().reduce((s, d, i) => s + +d * (i % 2 ? 3 : 1), 0) % 10 === 0;
const num = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

// null: unknown product. A result with kcal 0 means the entry has no calories.
export async function lookup(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,product_name_de,product_name_en,brands,nutriments,serving_quantity`, { signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return null;
  if (!r.ok) throw Error('lookup ' + r.status);
  const j = await r.json(), p = j.product;
  if (!p || j.status === 0) return null;
  const n = p.nutriments || {}, brand = String(p.brands || '').split(',')[0].trim(), name = String(p.product_name || p.product_name_de || p.product_name_en || '').trim();
  return {
    n: (name.toLowerCase().includes(brand.toLowerCase()) ? name : `${brand} ${name}`).trim().slice(0, 120) || 'Product ' + code,
    bc: code, kcal: num(n['energy-kcal_100g']) || Math.round(num(n['energy-kj_100g'] ?? n.energy_100g) / 4.184),
    p: num(n.proteins_100g), c: num(n.carbohydrates_100g), f: num(n.fat_100g), serve: num(p.serving_quantity) || 100, src: 'web',
  };
}

let zx;
const zxing = () => zx || (zx = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/zxing.js'; s.onload = () => ok(window.ZXing); s.onerror = () => { zx = null; no(Error('scanner did not load')); }; document.head.append(s); }));
let native;
const detector = () => native ??= (async () => {
  if (!('BarcodeDetector' in window)) return null;
  const f = await BarcodeDetector.getSupportedFormats().catch(() => []);
  return f.includes('ean_13') ? new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'].filter(x => f.includes(x)) }) : null;
})();

async function decode(src, w, h, sizes) {
  const d = await detector();
  if (d) { const c = (await d.detect(src).catch(() => [])).map(x => digits(x.rawValue)).find(ean); if (c) return c; }
  const Z = await zxing(), F = Z.BarcodeFormat;
  const hints = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A]], [Z.DecodeHintType.TRY_HARDER, true]]);
  for (const size of sizes) {
    const k = Math.min(1, size / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    try {
      const r = new Z.MultiFormatReader(); r.setHints(hints);
      const t = digits(r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText());
      if (ean(t)) return t;
    } catch { /* nothing readable at this size */ }
  }
  return null;
}

export async function readCode(file) {
  try { const b = await createImageBitmap(file); return await decode(b, b.width, b.height, [1000, 1800, 600]); } catch { return null; }
}

// Starts the rear camera and calls found(code) once. Resolves to a stop function.
export async function liveScan(video, found) {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('no camera');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
  let on = true, last = '';
  const stop = () => { on = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  video.srcObject = stream;
  video.play().catch(() => {});
  (async () => {
    while (on) {
      await new Promise(r => setTimeout(r, 150));
      if (!on || video.readyState < 2) continue;
      const c = await decode(video, video.videoWidth, video.videoHeight, [900]).catch(() => null);
      if (on && c && c === last) { stop(); found(c); return; } // two matching reads in a row
      last = c || last;
    }
  })();
  return stop;
}
