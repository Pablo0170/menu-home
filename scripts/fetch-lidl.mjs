// Descarga productos de alimentación, droguería y hogar de lidl.es (buscador público de su web)
// con sus precios y ofertas, y los guarda en data/lidl.json con el formato común de la app.
// Lidl no publica un catálogo completo: solo aparece lo que su web muestra (productos "En tienda"
// y ofertas de la semana), así que el catálogo es parcial.
import { writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const API = 'https://www.lidl.es/q/api/search?assortment=ES&locale=es_ES&version=v2.0.0&fetchsize=250&offset=0&q=';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// Términos de búsqueda: comida, despensa, droguería y hogar
const TERMS = `aceite vinagre sal especias pimienta pimentón oregano azúcar harina levadura arroz pasta espagueti macarrones fideos
lentejas garbanzos alubias legumbres tomate frito triturado conserva atún sardinas mejillones berberechos caldo sopa crema
leche yogur queso mantequilla nata huevos postre natillas flan bebida vegetal
pollo pechuga muslo pavo cerdo lomo costilla ternera vacuno carne picada hamburguesa salchichas chorizo jamón embutido fiambre
bacon pescado merluza salmón bacalao atún gambas langostinos calamar sepia marisco surimi
fruta manzana plátano naranja mandarina pera uva kiwi fresa limón aguacate verdura patata cebolla ajo zanahoria pimiento
calabacín berenjena lechuga ensalada pepino brócoli coliflor espinacas champiñón judías guisantes setas
pan barra molde tostadas picos galletas cereales bollería magdalenas croissant chocolate cacao café té infusión
mermelada miel aceitunas frutos secos patatas fritas snack pizza congelado helado croquetas empanadillas lasaña
zumo agua refresco cerveza vino
detergente suavizante lejía friegasuelos lavavajillas limpiador estropajo bayeta papel higiénico cocina servilletas
bolsas basura film aluminio pañales toallitas champú gel jabón desodorante pasta dientes cepillo compresas maquinillas
comida perro gato pilas`.split(/\s+/).filter(Boolean).slice(0, +process.env.LIDL_MAX || undefined);

const sleep = ms => new Promise(r => setTimeout(r, ms));
// Se usa curl: la web de Lidl no responde bien al cliente HTTP de Node
async function search(q) {
  for (let i = 0; i < 3; i++) {
    try {
      const out = execFileSync('curl', ['-s', '--compressed', '--max-time', '40', '-A', UA, '-H', 'Accept: application/json', '-H', 'Accept-Language: es-ES', API + encodeURIComponent(q)], { maxBuffer: 200 * 1024 * 1024 });
      return JSON.parse(out.toString()).items || [];
    } catch (e) { console.log(`Fallo buscando "${q}": ${String(e.message || e).slice(0, 200)}`); }
    await sleep(2000 * (i + 1));
  }
  return [];
}

// "300 g" | "2x125 g" | "1 kg" | "25 cl" | "1,5 l" | "6 ud" -> {q, u}
function parsePack(t) {
  if (!t) return { q: null, u: 'ud' };
  const s = t.toLowerCase().replace(',', '.');
  const m = s.match(/(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(kg|g|gr|l|cl|ml|ud|uds|unidades)\b/);
  if (!m) return { q: null, u: 'ud' };
  const n = (m[1] ? +m[1] : 1) * +m[2];
  const unit = m[3];
  if (unit === 'kg') return { q: n * 1000, u: 'g' };
  if (unit === 'g' || unit === 'gr') return { q: n, u: 'g' };
  if (unit === 'l') return { q: n * 1000, u: 'ml' };
  if (unit === 'cl') return { q: n * 10, u: 'ml' };
  if (unit === 'ml') return { q: n, u: 'ml' };
  return { q: n, u: 'ud' };
}

const byId = new Map();
let done = 0;
for (const term of TERMS) {
  const items = await search(term);
  if (++done % 20 === 0) console.log(`${done}/${TERMS.length} búsquedas, ${byId.size} productos`);
  for (const it of items) {
    const g = it.gridbox?.data;
    if (!g || g.category !== 'Food') continue;           // alimentación + droguería en tienda
    const pr = g.price || {};
    if (!pr.price) continue;                               // sin precio publicado (varía por región)
    const id = String(g.productId || g.erpNumber || it.code);
    if (byId.has(id)) continue;
    const won = (g.keyfacts?.wonCategoryPrimary || '').split('/').filter(Boolean);
    const aisle = won[won.length - 2] && won.length >= 4 ? won[won.length - 2] : (won[won.length - 1] || 'Otros');
    const sub = won[won.length - 1] || aisle;
    const pack = parsePack(pr.packaging?.text);
    const d = pr.discount || {};
    const badge = g.stockAvailability?.badgeInfo?.badges?.[0]?.text || '';
    byId.set(id, {
      id,
      n: g.fullTitle,
      a: aisle,
      s: sub,
      p: pr.price,
      q: pack.q,
      u: pack.u,
      f: [pr.packaging?.text, badge].filter(Boolean).join(' · '),
      o: pr.oldPrice && pr.oldPrice > pr.price ? pr.oldPrice : (d.deletedPrice > pr.price ? d.deletedPrice : null),
      pct: d.percentageDiscount || null,
      tag: d.bargainHintText || (g.lidlPlus?.length ? 'Lidl Plus' : null),
      lp: g.lidlPlus?.length ? true : false,
      url: 'https://www.lidl.es' + (g.canonicalUrl || ''),
    });
  }
  await sleep(400);
}

const products = [...byId.values()];
if (products.length < 30) throw new Error(`Muy pocos productos de Lidl (${products.length}); no se sobrescribe.`);
await mkdir('data', { recursive: true });
await writeFile('data/lidl.json', JSON.stringify({
  store: 'lidl', name: 'Lidl', source: 'https://www.lidl.es', partial: true,
  updated: new Date().toISOString(), count: products.length, products,
}));
console.log(`OK Lidl: ${products.length} productos, ${products.filter(p => p.o).length} en oferta`);
