// Descarga el catálogo público de tienda.mercadona.es y lo guarda en data/mercadona.json
// con el formato común que usa la app para cualquier supermercado.
// Uso: node scripts/fetch-mercadona.mjs   (opcional: WH=mad1 para elegir almacén/zona)
import { writeFile, mkdir } from 'node:fs/promises';

const BASE = 'https://tienda.mercadona.es/api';
const WH = process.env.WH || '';
const q = `?lang=es${WH ? `&wh=${WH}` : ''}`;

// Secciones que no son comida o no sirven para cocinar
const SKIP = new Set([
  'Bebé', 'Cuidado del cabello', 'Cuidado facial y corporal', 'Fitoterapia y parafarmacia',
  'Limpieza y hogar', 'Maquillaje', 'Mascotas', 'Bodega', 'Agua y refrescos',
]);

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(path, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`${BASE}${path}${q}`, { headers: { 'Accept': 'application/json', 'User-Agent': 'menu-casa/1.0 (uso familiar)' } });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch (e) { /* reintentar */ }
    await sleep(1500 * (i + 1));
  }
  throw new Error(`No se pudo leer ${path}`);
}

const num = v => (v === null || v === undefined || v === '') ? null : Number(v);

function toProduct(p, aisle, sub) {
  const pi = p.price_instructions || {};
  const price = num(pi.unit_price);
  if (!price) return null;
  const fmt = (pi.size_format || '').toLowerCase();
  let size = num(pi.unit_size);
  let unit = fmt === 'kg' ? 'g' : fmt === 'l' ? 'ml' : 'ud';
  if (size && (unit === 'g' || unit === 'ml')) size = Math.round(size * 1000);
  if (pi.is_pack && pi.total_units && unit === 'ud') size = pi.total_units;
  const prev = num(pi.previous_unit_price);
  return {
    id: String(p.id),
    n: p.display_name,
    a: aisle,             // pasillo / sección
    s: sub,               // subcategoría
    p: price,             // precio del envase (€)
    q: size || null,      // cantidad del envase
    u: unit,              // g | ml | ud
    f: [p.packaging, pi.unit_size && pi.size_format ? `${pi.unit_size} ${pi.size_format}` : ''].filter(Boolean).join(' · '),
    r: num(pi.bulk_price), // precio de referencia
    rf: pi.reference_format || '',
    o: (pi.price_decreased && prev && prev > price) ? prev : null, // precio anterior si ha bajado
    url: p.share_url || `https://tienda.mercadona.es/product/${p.id}`,
  };
}

const root = await get('/categories/');
const products = [];
const seen = new Set();
for (const top of root.results) {
  if (SKIP.has(top.name)) continue;
  for (const c of top.categories) {
    const detail = await get(`/categories/${c.id}/`);
    if (!detail) continue;
    for (const group of detail.categories || []) {
      for (const p of group.products || []) {
        if (seen.has(p.id) || p.published === false) continue;
        const prod = toProduct(p, top.name, c.name);
        if (prod) { seen.add(p.id); products.push(prod); }
      }
    }
    await sleep(250);
  }
}

if (products.length < 1000) throw new Error(`Catálogo sospechosamente pequeño (${products.length}); no se sobrescribe.`);

const out = {
  store: 'mercadona',
  name: 'Mercadona',
  source: 'https://tienda.mercadona.es',
  warehouse: WH || 'por defecto',
  updated: new Date().toISOString(),
  count: products.length,
  products,
};
await mkdir('data', { recursive: true });
await writeFile('data/mercadona.json', JSON.stringify(out));
console.log(`OK: ${products.length} productos`);
