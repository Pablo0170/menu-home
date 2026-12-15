{
// ---------------- Supermercados ----------------
// Para añadir otro súper: un script que genere data/<id>.json con el mismo formato y una línea aquí.
const STORES = [
// menu: sirve para las recetas (catálogo completo) · los demás solo se ven en la pestaña Súper
  { id: 'mercadona', name: 'Mercadona', file: 'data/mercadona.json', ready: true, menu: true },
  // Lidl bloquea la descarga automática de su web: se apuntan a mano sus ofertas
  { id: 'lidl', name: 'Lidl', ready: false, menu: false, link: 'https://www.lidl.es/c/store/ofertas-semanales/a10089449' },
  { id: 'dia', name: 'Dia', ready: false },
  { id: 'carrefour', name: 'Carrefour', ready: false },
];
const AISLE_ICON = {
  'Aceite, especias y salsas': '🫒', 'Agua y refrescos': '🥤', 'Aperitivos': '🥨', 'Arroz, legumbres y pasta': '🍝',
  'Azúcar, caramelos y chocolate': '🍫', 'Bebé': '🍼', 'Bodega': '🍷', 'Cacao, café e infusiones': '☕', 'Carne': '🥩',
  'Cereales y galletas': '🥣', 'Charcutería y quesos': '🧀', 'Congelados': '🧊', 'Conservas, caldos y cremas': '🥫',
  'Cuidado del cabello': '💇', 'Cuidado facial y corporal': '🧴', 'Fitoterapia y parafarmacia': '🌿', 'Fruta y verdura': '🥦',
  'Huevos, leche y mantequilla': '🥚', 'Limpieza y hogar': '🧽', 'Maquillaje': '💄', 'Marisco y pescado': '🐟', 'Mascotas': '🐾',
  'Panadería y pastelería': '🥖', 'Pizzas y platos preparados': '🍕', 'Postres y yogures': '🍮', 'Zumos': '🧃',
  'Apuntado aparte': '📝', 'Mis productos': '⭐', 'No encontrado': '❔',
};
const icon = a => `<span class="ico" aria-hidden="true">${AISLE_ICON[a] || '🛒'}</span>`;
const STORE_COLOR = { mercadona: '#00a04a', lidl: '#0050aa', dia: '#e30613', carrefour: '#004e9f' };
const DAY_COLOR = ['#f6b8b8', '#f9d29b', '#f3e79b', '#b9e4b4', '#a9d6f0', '#c7b9ef', '#f2b8de'];
const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'en', 'con', 'sin', 'a', 'al', 'para', 'por']);
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const TURNOS = ['desayuno', 'comida', 'cena'];
const TURNO_TXT = { desayuno: 'Desayuno', comida: 'Comida', cena: 'Cena' };
const TAG_TXT = { rapida: 'Rápida', saludable: 'Saludable', tiempo: 'De cuchara', economica: 'Económica' };
const R = Object.fromEntries(RECETAS.map(r => [r.id, r]));
// Platos creados por la familia ("Mis platos"). Sus ingredientes son productos concretos del súper (p:<id>) o texto libre (t:<nombre>)
let MY = (() => { try { return JSON.parse(localStorage.getItem('mc.myrecipes')) || []; } catch { return []; } })();
function syncMy() {
  for (const r of MY) {
    R[r.id] = r;
    for (const g of r.g || []) {
      if (g.pid) INGR['p:' + g.pid] = { n: g.n, u: g.u, s: [], m: [], pid: g.pid };
      else INGR['t:' + g.n] = { n: g.n, u: 'ud', s: [], m: [], free: 1 };
    }
    r.i = (r.g || []).map(g => [g.pid ? 'p:' + g.pid : 't:' + g.n, g.q]);
  }
}
syncMy();
const allRecipes = () => [...RECETAS, ...MY];
const CATS = [['pollo', 'Pollo'], ['carne', 'Carne'], ['pescado', 'Pescado'], ['verduras', 'Verduras'], ['legumbres', 'Legumbres'], ['pasta', 'Pasta y arroz'], ['huevos', 'Huevos'], ['mios', 'Mis platos']];
const CAT_ICON = { pollo: '🍗', carne: '🥩', pescado: '🐟', verduras: '🥦', legumbres: '🫘', pasta: '🍝', huevos: '🍳', mios: '⭐', desayuno: '☕' };
function catOf(r) {
  if (r.c) return r.c;
  if (r.t.includes('desayuno')) return 'desayuno';
  const keys = r.i.map(([k]) => k);
  if (keys.some(k => ['pechuga', 'muslos', 'pollotroz', 'pavo'].includes(k))) return 'pollo';
  const ks = kinds(r);
  if (ks.has('pescado')) return 'pescado';
  if (ks.has('carne') || ks.has('cerdo')) return keys.slice(0, 2).some(k => INGR[k].k) ? 'carne' : (['arroz', 'macarron', 'espagueti', 'fideos'].includes(keys[0]) ? 'pasta' : 'carne');
  if (keys.some(k => ['lentejas', 'garbanzos', 'alubias'].includes(k))) return 'legumbres';
  if (['arroz', 'macarron', 'espagueti', 'fideos', 'lasana', 'canelon'].includes(keys[0])) return 'pasta';
  if (keys[0] === 'huevos' || r.i.some(([k, q]) => k === 'huevos' && q >= 1.5)) return 'huevos';
  return 'verduras';
}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------------- Estado ----------------
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const S = Object.assign({ diners: 4, budget: 80, days: 7, turns: ['comida', 'cena'], styles: ['equilibrado'], avoid: [], pantry: true, stores: ['mercadona'] }, load('mc.settings', {}));
let plan = load('mc.plan', null);
let checked = load('mc.checked', {});
let pantryBuy = load('mc.pantryBuy', {});
if (!Array.isArray(S.have)) S.have = S.pantry === false ? [] : ['Aceite', 'Sal', 'Especias', 'Harina'];
let extras = load('mc.extras', []);   // cosas apuntadas a mano o desde la pestaña Súper
let custom = load('mc.custom', []);   // productos que la persona ha creado con su precio
const cats = {};                      // catálogos cargados para la pestaña Súper
let dayFilter = 'all';
let catalog = [];       // productos de todos los súper activos
let meta = [];          // info de cada catálogo
const pick = {};        // caché ingrediente -> candidatos

// ---------------- Catálogo y búsqueda de productos ----------------
function tokens(name) { return norm(name).split(/[^a-z0-9ñ]+/).filter(Boolean); }
function hasTerm(toks, nameN, term) {
  if (term.includes(' ')) return nameN.includes(term);
  return toks.some(t => t === term || (term.length >= 4 && t.startsWith(term)));
}
function candidates(key) {
  if (pick[key]) return pick[key];
  if (INGR[key].pid) { const p = byId(INGR[key].pid); return (pick[key] = p ? [p] : []); }
  if (INGR[key].free) return (pick[key] = []);
  const ing = INGR[key];
  const subs = ing.s.map(norm);
  const pool = catalog.filter(p => subs.includes(norm(p.s)) || subs.includes(norm(p.a + ' ' + p.s)));
  let found = [];
  for (const alt of ing.m) {
    const words = norm(alt).split(' ');
    found = pool.filter(p => {
      const nn = norm(p.n), tk = tokens(p.n);
      if (!words.every(w => hasTerm(tk, nn, w))) return false;
      if ((ing.x || []).some(x => hasTerm(tk, nn, norm(x)))) return false;
      return conv(ing, p, 1) !== null;
    });
    if (found.length) break;
  }
  return (pick[key] = found);
}
// cuántas unidades del envase (fracción) hacen falta para "need" unidades de receta
function conv(ing, p, need) {
  if (!p.q) return null;
  let amount = need;
  const same = ing.u === p.u || (ing.u !== 'ud' && p.u !== 'ud');
  if (!same) {
    if (!ing.w) return null;
    amount = ing.u === 'ud' ? need * ing.w : need / ing.w;
  }
  return amount / p.q;
}
// Productos que se pueden usar: sin los marcados "no está en mi tienda"; si se eligió uno a mano, solo ese
const byId = id => catalog.find(p => p.id === id);
function choices(key) {
  const o = S.over?.[key] && byId(S.over[key]);
  if (o && !S.hidden?.[o.id]) return [o];
  return candidates(key).filter(p => !S.hidden?.[p.id]);
}
function packsFor(key, p, need) { const f = conv(INGR[key], p, need); return f === null ? 1 : Math.max(1, Math.ceil(f - 1e-6)); }
function unitPrice(key) { // € por unidad de receta con el producto más barato por unidad
  const c = choices(key); if (!c.length) return null;
  let best = Infinity;
  for (const p of c) { const f = conv(INGR[key], p, 1); best = Math.min(best, f === null ? p.p / 10 : p.p * f); }
  return best;
}
function bestFor(key, need) { // producto que sale más barato para la cantidad total que hace falta
  const c = choices(key); if (!c.length) return null;
  let best = null;
  for (const p of c) {
    const packs = packsFor(key, p, need);
    const cost = packs * p.p;
    if (!best || cost < best.cost - 0.001 || (Math.abs(cost - best.cost) < 0.001 && p.p < best.p.p)) best = { p, packs, cost };
  }
  return best;
}
// ¿Está en la lista "Ya tengo en casa"? Devuelve lo que escribió la persona, o null
const words = t => tokens(t).filter(w => !STOP.has(w));
const near = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
const covers = (big, small) => small.length > 0 && small.every(w => big.some(b => near(b, w)));
const haveCache = {};
function haveOf(key) {
  if (pantryBuy[key]) return null;
  if (key in haveCache) return haveCache[key];
  const ing = INGR[key], iw = words(ing.n), names = candidates(key).map(p => words(p.n));
  let hit = null;
  for (const e of S.have) {
    const ew = words(e);
    // el producto cuenta si su primera palabra es la de lo apuntado ("Atún en aceite" no es "aceite")
    if (covers(ew, iw) || covers(iw, ew) || names.some(n => n.length && near(n[0], ew[0]) && covers(n, ew))
      || (ew.some(w => near(w, 'especias')) && ing.s.includes('Especias'))) { hit = e; break; }
  }
  return (haveCache[key] = hit);
}
const skipPantry = key => !!haveOf(key);
const resetHave = () => { for (const k in haveCache) delete haveCache[k]; };

function dishCost(r, d) {
  let t = 0;
  for (const [k, q] of r.i) { if (skipPantry(k)) continue; const u = unitPrice(k); if (u) t += u * q * d; }
  return t;
}
const AISLE_KIND = { 'Carne': 'carne', 'Marisco y pescado': 'pescado' };
function kinds(r) { return new Set(r.i.map(([k]) => INGR[k].k || (INGR[k].pid && AISLE_KIND[byId(INGR[k].pid)?.a])).filter(Boolean)); }
function mainOf(r) { const k = r.i.find(([k]) => INGR[k].k); return k ? k[0] : r.i[0][0]; }
function dietOk(r) {
  const ks = kinds(r);
  if (S.avoid.includes('pescado') && ks.has('pescado')) return false;
  if (S.avoid.includes('cerdo') && ks.has('cerdo')) return false;
  if (S.avoid.includes('carne') && (ks.has('carne') || ks.has('cerdo'))) return false;
  if (S.ban?.[r.id]) return false; // "no nos gusta"
  if (r.mine) return true; // los platos propios se respetan tal cual
  return r.i.every(([k]) => choices(k).length || INGR[k].b); // todo debe existir en el súper
}

// ---------------- Generar menú ----------------
function poolFor(turn) { return [...RECETAS, ...MY.filter(r => r.inMenu !== false)].filter(r => r.t.includes(turn) && dietOk(r)); }
function score(r, used, prevMain) {
  let s = Math.random() * 3;
  for (const st of S.styles) if (r.tags.includes(st)) s += 2.5;
  if (S.fav?.[r.id]) s += 4; // los favoritos salen más
  if (r.mine) s += 3;        // y los platos de la familia también
  s -= (used[r.id] || 0) * 6;
  if (prevMain && mainOf(r) === prevMain) s -= 3;
  return s;
}
function choose(turn, used, prevMain, exclude) {
  const pool = poolFor(turn).filter(r => r.id !== exclude);
  if (!pool.length) return null;
  return pool.map(r => [score(r, used, prevMain), r]).sort((a, b) => b[0] - a[0])[0][1];
}
function generate() {
  const old = plan;
  const days = [];
  const used = {};
  let prevMain = null;
  for (let d = 0; d < S.days; d++) {
    const meals = [];
    for (const t of TURNOS) {
      if (!S.turns.includes(t)) continue;
      const keep = old?.days?.[d]?.meals?.find(m => m.turn === t && m.pin && R[m.rid]);
      const r = keep ? R[keep.rid] : choose(t, used, t === 'desayuno' ? null : prevMain);
      if (!r) continue;
      used[r.id] = (used[r.id] || 0) + 1;
      if (t !== 'desayuno') prevMain = mainOf(r);
      meals.push({ turn: t, rid: r.id, d: keep ? keep.d : S.diners, pin: !!keep });
    }
    days.push({ name: DIAS[d], meals });
  }
  plan = { days, created: Date.now() };
  fitBudget();
  checked = {}; save('mc.checked', checked);
  save('mc.plan', plan);
}
// Si se pasa del presupuesto, cambia los platos más caros por otros más baratos
function fitBudget() {
  for (let n = 0; n < 40; n++) {
    const total = shopping().total;
    if (total <= S.budget) return;
    const all = plan.days.flatMap(d => d.meals).filter(m => !m.pin);
    const used = {}; plan.days.flatMap(d => d.meals).forEach(m => used[m.rid] = (used[m.rid] || 0) + 1);
    let best = null;
    for (const lim of [1, 2]) { // primero sin repetir platos; si no hay forma, se permite repetir uno
    if (best) break;
    for (const m of all) {
      const cur = dishCost(R[m.rid], m.d);
      for (const r of poolFor(m.turn)) {
        if (r.id === m.rid || (used[r.id] || 0) >= lim) continue;
        const saving = cur - dishCost(r, m.d);
        if (saving > 0.2 && (!best || saving > best.saving)) best = { m, r, saving };
      }
    }
    }
    if (!best) return;
    best.m.rid = best.r.id;
  }
}

// ---------------- Lista de la compra ----------------
function shopping() {
  const need = {}; // key -> {q, dishes:Set}
  const ext = extras.reduce((a, x) => a + (x.p || 0) * (x.qty || 1), 0);
  if (!plan) return { items: [], total: ext, pantry: [], ext };
  plan.days.forEach(day => day.meals.forEach(m => {
    const r = R[m.rid]; if (!r) return;
    for (const [k, q] of r.i) {
      need[k] ??= { q: 0, dishes: new Set() };
      need[k].q += q * m.d;
      need[k].dishes.add(r.n);
    }
  }));
  const items = [], pantry = [];
  let total = 0;
  for (const [k, v] of Object.entries(need)) {
    const b = bestFor(k, v.q);
    const it = { key: k, ing: INGR[k], need: v.q, dishes: [...v.dishes], best: b, have: haveOf(k) };
    if (it.have) { pantry.push(it); continue; }
    items.push(it);
    if (b) total += b.cost;
  }
  return { items, pantry, total: total + ext, ext, food: total };
}
function fmtQty(ing, q) {
  if (ing.u === 'ud') { const n = Math.ceil(q * 2) / 2; return `${String(n).replace('.', ',')} ud`; }
  if (q >= 1000) return `${(q / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} ${ing.u === 'g' ? 'kg' : 'l'}`;
  return `${Math.max(1, Math.round(q))} ${ing.u}`;
}

// ---------------- Pintar: Planificar ----------------
function renderPlan() {
  $('#diners').textContent = S.diners;
  $('#dinerPresets').innerHTML = [2, 3, 4, 5, 6].map(n => `<button data-n="${n}" aria-pressed="${S.diners === n}">${n} personas</button>`).join('');
  $('#budget').value = S.budget;
  $('#budgetRange').value = S.budget;
  $$('#days button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.d === S.days)));
  $$('#turns button').forEach(b => b.setAttribute('aria-pressed', String(S.turns.includes(b.dataset.t))));
  $$('#styles button').forEach(b => b.setAttribute('aria-pressed', String(S.styles.includes(b.dataset.s))));
  $$('#diet button').forEach(b => b.setAttribute('aria-pressed', String(S.avoid.includes(b.dataset.x))));
  $('#stores').innerHTML = STORES.map(s => s.menu
    ? `<button aria-pressed="${S.stores.includes(s.id)}" data-store="${s.id}">${esc(s.name)}</button>`
    : `<button disabled>${esc(s.name)} · ${s.ready ? 'ofertas en Súper' : 'pronto'}</button>`).join('');
  const servings = S.days * S.turns.length * S.diners;
  $('#perServ').textContent = servings ? `unos ${eur(S.budget / servings)} por ración (${servings} raciones)` : '';
  $('#gen').textContent = plan ? 'Crear un menú nuevo' : 'Crear menú de la semana';
}

// ---------------- Pintar: Menú ----------------
function moneyBar(el, total, label) {
  const pct = Math.min(100, (total / S.budget) * 100);
  const over = total - S.budget;
  el.innerHTML = `<div class="mb-top"><div><span>${label}</span><br><b>${eur(total)}</b></div><span>Presupuesto ${eur(S.budget)}</span></div>
    <div class="bar ${over > 0 ? 'over' : ''}"><div style="width:${pct}%"></div></div>
    ${over > 0 ? `<p class="warn">Te pasas ${eur(over)}. Pulsa “Cambiar” en algún plato caro o sube el presupuesto.</p>` : `<p class="ok">Te sobran ${eur(-over)} del presupuesto.</p>`}`;
}
function renderMenu() {
  const has = !!plan?.days?.length;
  $('#menuEmpty').hidden = has; $('#menuList').hidden = !has; $('#menuBar').hidden = !has; $('#dayPick').hidden = !has;
  if (!has) return;
  const shop = shopping();
  moneyBar($('#menuBar'), shop.total, 'Coste de la compra');
  updateCounts(shop);
  $('#dayPick').innerHTML = [['all', 'Toda la semana'], ...plan.days.map((d, i) => [String(i), d.name])]
    .map(([v, t]) => `<button data-day="${v}" aria-pressed="${dayFilter === v}"${v !== 'all' ? ` style="--day:${DAY_COLOR[+v % 7]}"` : ''}>${t}</button>`).join('');
  $('#menuList').innerHTML = plan.days.map((day, di) => {
    if (dayFilter !== 'all' && dayFilter !== String(di)) return '';
    return `<section class="day" style="--day:${DAY_COLOR[di % 7]}"><h2>${day.name}</h2><div class="meals">${day.meals.map((m, mi) => {
      const r = R[m.rid]; if (!r) return '';
      const c = dishCost(r, m.d);
      return `<article class="meal ${m.pin ? 'pin' : ''}">
        <div class="mh"><span class="turn">${TURNO_TXT[m.turn]}</span><span>${r.min} min · ${eur(c)}</span></div>
        <h3>${esc(r.n)}</h3>
        ${r.tags.length ? `<div class="tags">${r.tags.map(t => `<span>${TAG_TXT[t]}</span>`).join('')}</div>` : ''}
        <div class="mf">
          <div class="step sm" data-meal="${di}-${mi}"><button aria-label="Menos comensales">−</button><output>${m.d}</output><button aria-label="Más comensales">+</button></div>
          <div class="acts">
            <button class="main" data-act="ver" data-meal="${di}-${mi}">Receta</button>
            <button data-act="cambiar" data-meal="${di}-${mi}">Cambiar</button>
            <button data-act="fijar" data-meal="${di}-${mi}" aria-pressed="${m.pin}" title="Fijar para que no cambie al crear otro menú">${m.pin ? 'Fijado' : 'Fijar'}</button>
            <button class="fav" data-act="fav" data-meal="${di}-${mi}" aria-pressed="${!!S.fav?.[r.id]}" aria-label="Plato favorito">${S.fav?.[r.id] ? '♥' : '♡'}</button>
          </div>
        </div>
      </article>`;
    }).join('')}</div></section>`;
  }).join('');
}

// ---------------- Pintar: Compra ----------------
function renderCompra() {
  const shop = shopping();
  const has = shop.items.length > 0 || extras.length > 0;
  $('#haveList').innerHTML = S.have.length ? S.have.map((h, i) => `<button data-unhave="${i}" aria-label="Quitar ${esc(h)}">${esc(h)}</button>`).join('') : '<span class="hint">Nada apuntado.</span>';
  $('#buyEmpty').hidden = has; $('#buyList').hidden = !has; $('#buyBar').hidden = !has; $('.tools').hidden = !has;
  updateCounts(shop);
  if (!has) return;
  moneyBar($('#buyBar'), shop.total, 'Total de la compra');
  const groups = {};
  for (const it of shop.items) {
    const g = it.best ? it.best.p.a : 'No encontrado';
    (groups[g] ??= []).push(it);
  }
  const order = Object.keys(groups).sort((a, b) => a === 'No encontrado' ? 1 : b === 'No encontrado' ? -1 : a.localeCompare(b, 'es'));
  const row = it => {
    const b = it.best;
    if (!b) return `<div class="item"><span></span><div><div class="nm ${it.ing.free ? '' : 'missing'}">${esc(it.ing.n)}</div><div class="meta">${it.ing.free ? 'Apuntado por ti en tu plato, sin producto del súper' : `No está hoy en el catálogo. Necesitas ${fmtQty(it.ing, it.need)}.`}</div></div><div>${it.ing.free ? '' : `<button class="swap" data-swap="${it.key}">Elegir</button>`}</div></div>`;
    const id = b.p.id, done = !!checked[id];
    return `<label class="item ${done ? 'done' : ''}">
      <input type="checkbox" data-check="${esc(id)}" ${done ? 'checked' : ''}>
      <div><div class="nm">${b.packs} × <a href="${esc(b.p.url)}" target="_blank" rel="noopener">${esc(b.p.n)}</a>${b.p.o ? '<span class="offer">Ha bajado</span>' : ''}</div>
      <div class="meta">${esc(b.p.f)} · ${eur(b.p.p)} c/u · necesitas ${fmtQty(it.ing, it.need)}</div>
      <div class="meta">Para: ${esc(it.dishes.slice(0, 3).join(', '))}${it.dishes.length > 3 ? ` y ${it.dishes.length - 3} más` : ''}</div></div>
      <div class="pr">${eur(b.cost)}${b.p.o ? `<s>${eur(b.p.o * b.packs)}</s>` : ''}<button class="swap" data-swap="${it.key}">Cambiar</button></div></label>`;
  };
  let html = order.map(g => {
    const sum = groups[g].reduce((a, it) => a + (it.best?.cost || 0), 0);
    return `<section class="aisle"><h2><span>${icon(g)}${esc(g)}</span><span>${eur(sum)}</span></h2>${groups[g].map(row).join('')}</section>`;
  }).join('');
  if (extras.length) {
    const sum = extras.reduce((a, x) => a + (x.p || 0) * (x.qty || 1), 0);
    html = `<section class="aisle"><h2><span>${icon('Apuntado aparte')}Apuntado aparte</span><span>${eur(sum)}</span></h2>${extras.map((x, i) => {
      const done = !!checked['x' + x.id];
      return `<label class="item ${done ? 'done' : ''}"><input type="checkbox" data-check="x${esc(x.id)}" ${done ? 'checked' : ''}>
        <div><div class="nm">${x.qty > 1 ? x.qty + ' × ' : ''}${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.n)}</a>` : esc(x.n)}</div>
        <div class="meta">${[storeName(x.store), x.f, x.p ? "" : "sin precio"].filter(Boolean).map(esc).join(" · ")}</div></div>
        <div class="pr">${x.p ? eur(x.p * (x.qty || 1)) : ''}<button class="del" data-delx="${i}" aria-label="Quitar">×</button></div></label>`;
    }).join('')}</section>` + html;
  }
  if (shop.pantry.length) {
    html += `<details class="aisle"><summary>Ya lo tienes en casa (${shop.pantry.length})<small>No cuenta en el total. Toca “Comprar” si te hace falta.</small></summary>${shop.pantry.map(it => `
      <div class="item"><span></span><div><div class="nm">${esc(it.ing.n)}</div><div class="meta">Apuntado como “${esc(it.have)}” · necesitas ${fmtQty(it.ing, it.need)}</div></div>
      <div class="acts"><button data-buy="${it.key}">Comprar</button></div></div>`).join('')}</details>`;
  }
  $('#buyList').innerHTML = html;
  const m = meta.map(x => `<a href="${esc(x.source)}" target="_blank" rel="noopener">${esc(x.name)}</a> (${x.count.toLocaleString('es-ES')} productos, actualizado ${new Date(x.updated).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })})`).join(', ');
  $('#source').innerHTML = `Productos y precios sacados de la tienda online de ${m}. En tienda física pueden variar algunos céntimos según la zona.`;
}
function updateCounts(shop = shopping()) {
  const n = plan ? plan.days.reduce((a, d) => a + d.meals.length, 0) : 0;
  $('#nMenu').textContent = n || '';
  const left = shop.items.filter(it => it.best && !checked[it.best.p.id]).length + extras.filter(x => !checked['x' + x.id]).length;
  $('#nCompra').textContent = (shop.items.length || extras.length) ? left : '';
  $('#topSum').textContent = plan ? `${S.diners} pers. · ${eur(shop.total)} de ${eur(S.budget)}` : 'Planifica la semana';
}

// ---------------- Receta ----------------
function openRecipe(di, mi) {
  const m = plan.days[di].meals[mi], r = R[m.rid];
  const shop = shopping();
  const chosen = Object.fromEntries([...shop.items, ...shop.pantry].map(it => [it.key, it.best?.p]));
  $('#sheetBody').innerHTML = `<div class="sh-top"><h2>${esc(r.n)}</h2><button class="close" data-close aria-label="Cerrar">×</button></div>
    <p class="sheet-meta">${plan.days[di].name} · ${TURNO_TXT[m.turn]} · ${m.d} personas · ${r.min} min · ${eur(dishCost(r, m.d))}</p>
    <h3>Ingredientes</h3>
    <ul class="ing">${r.i.map(([k, q]) => { const p = chosen[k]; return `<li><div>${esc(INGR[k].n)}<small>${p ? esc(p.n) + ' · ' + esc(p.f) : 'No encontrado en el súper'}</small></div><b>${fmtQty(INGR[k], q * m.d)}</b></li>`; }).join('')}</ul>
    <h3>Preparación</h3>
    <ol class="steps">${r.p.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="acts sheet-acts">
      <button data-rfav="${r.id}" aria-pressed="${!!S.fav?.[r.id]}">${S.fav?.[r.id] ? '♥ Favorito' : '♡ Marcar como favorito'}</button>
      <button data-rban="${r.id}" data-meal="${di}-${mi}">No nos gusta, no proponerlo</button>
    </div>`;
  const dlg = $('#sheet');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

// ---------------- Navegación ----------------
function show(v) {
  $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  $$('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v));
  if (v === 'menu') renderMenu();
  if (v === 'compra') renderCompra();
  if (v === 'plan') renderPlan();
  if (v === 'super') renderSuper();
  if (v === 'mios') renderMios();
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  window.scrollTo(0, 0);
}
const VIEWS = ['plan', 'menu', 'compra', 'super', 'mios'];
const storeName = id => !id ? '' : (STORES.find(s => s.id === id) || {}).name || 'Otra tienda';
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }
function saveS() { save('mc.settings', S); renderPlan(); updateCounts(); }
const toggle = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

// ---------------- Eventos ----------------
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.v); });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) show(g.dataset.go); });

$('#v-plan').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.closest('.step[data-k=diners]')) { S.diners = Math.max(1, Math.min(12, S.diners + (b.textContent === '+' ? 1 : -1))); return saveS(); }
  if (b.dataset.n) { S.diners = +b.dataset.n; return saveS(); }
  if (b.dataset.d) { S.days = +b.dataset.d; return saveS(); }
  if (b.dataset.t) { const t = toggle(S.turns, b.dataset.t); if (!t.length) return toast('Elige al menos una comida'); S.turns = TURNOS.filter(x => t.includes(x)); return saveS(); }
  if (b.dataset.s) {
    if (b.dataset.s === 'equilibrado') S.styles = ['equilibrado'];
    else { S.styles = toggle(S.styles.filter(x => x !== 'equilibrado'), b.dataset.s); if (!S.styles.length) S.styles = ['equilibrado']; }
    return saveS();
  }
  if (b.dataset.x) { S.avoid = toggle(S.avoid, b.dataset.x); return saveS(); }
  if (b.dataset.store) { const s = toggle(S.stores, b.dataset.store); if (!s.length) return toast('Elige al menos un súper'); S.stores = s; return saveS(); }
});
const setBudget = v => { const n = Math.round(+v); if (n > 0) { S.budget = n; save('mc.settings', S); $('#budgetRange').value = n; $('#budget').value = n; renderPlan(); updateCounts(); } };
$('#budget').addEventListener('change', e => setBudget(e.target.value));
$('#budgetRange').addEventListener('input', e => { $('#budget').value = e.target.value; setBudget(e.target.value); });
$('#gen').addEventListener('click', () => {
  if (!catalog.length) return toast('El catálogo aún no ha cargado');
  generate(); dayFilter = 'all'; show('menu');
  const t = shopping().total;
  toast(t > S.budget ? `Menú creado. Se pasa ${eur(t - S.budget)} del presupuesto` : 'Menú creado');
});

$('#v-menu').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.day) { dayFilter = b.dataset.day; return renderMenu(); }
  const id = b.dataset.meal || b.closest('[data-meal]')?.dataset.meal; if (!id) return;
  const [di, mi] = id.split('-').map(Number); const m = plan.days[di].meals[mi];
  if (b.closest('.step')) { m.d = Math.max(1, Math.min(12, m.d + (b.textContent === '+' ? 1 : -1))); }
  else if (b.dataset.act === 'ver') return openRecipe(di, mi);
  else if (b.dataset.act === 'fijar') m.pin = !m.pin;
  else if (b.dataset.act === 'fav') {
    S.fav ??= {}; if (S.fav[m.rid]) delete S.fav[m.rid]; else { S.fav[m.rid] = 1; toast('Favorito: saldrá más a menudo'); }
    save('mc.settings', S);
  }
  else if (b.dataset.act === 'cambiar') return openChooser(di, mi, 'todos');
  save('mc.plan', plan); renderMenu(); updateCounts();
});

$('#buyList').addEventListener('change', e => {
  const id = e.target.dataset.check; if (!id) return;
  if (e.target.checked) checked[id] = 1; else delete checked[id];
  save('mc.checked', checked);
  e.target.closest('.item').classList.toggle('done', e.target.checked);
  updateCounts();
});
$('#buyList').addEventListener('click', e => {
  const b = e.target.closest('[data-buy]'); if (!b) return;
  pantryBuy[b.dataset.buy] = 1; save('mc.pantryBuy', pantryBuy); resetHave(); renderCompra(); toast('Añadido a la lista');
});
$('#uncheck').addEventListener('click', () => { checked = {}; save('mc.checked', checked); renderCompra(); });
$('#copy').addEventListener('click', async () => {
  const shop = shopping();
  const lines = [`🛒 Lista de la compra (${eur(shop.total)})`];
  const groups = {};
  shop.items.forEach(it => it.best && (groups[it.best.p.a] ??= []).push(it));
  for (const [g, list] of Object.entries(groups)) {
    lines.push('', g.toUpperCase());
    list.forEach(it => lines.push(`${checked[it.best.p.id] ? '✔' : '•'} ${it.best.packs} × ${it.best.p.n} (${it.best.p.f}) – ${eur(it.best.cost)}`));
  }
  if (extras.length) { lines.push('', 'APUNTADO APARTE'); extras.forEach(x => lines.push(`${checked['x' + x.id] ? '✔' : '•'} ${x.qty > 1 ? x.qty + ' × ' : ''}${x.n}${x.store ? ' (' + storeName(x.store) + ')' : ''}${x.p ? ' – ' + eur(x.p * (x.qty || 1)) : ''}`)); }
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); toast('Lista copiada. Pégala en WhatsApp o en Notas'); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast('Lista copiada'); } catch { toast('No se pudo copiar'); } ta.remove(); }
});
$('#sheet').addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.id === 'sheet') return $('#sheet').close();
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.rfav) { S.fav ??= {}; const id = t.dataset.rfav; if (S.fav[id]) delete S.fav[id]; else S.fav[id] = 1; save('mc.settings', S); t.setAttribute('aria-pressed', String(!!S.fav[id])); t.textContent = S.fav[id] ? '♥ Favorito' : '♡ Marcar como favorito'; renderMenu(); }
  if (t.dataset.rban) {
    S.ban ??= {}; S.ban[t.dataset.rban] = 1; save('mc.settings', S);
    const [di, mi] = t.dataset.meal.split('-').map(Number); const m = plan.days[di].meals[mi];
    const used = {}; plan.days.flatMap(d => d.meals).forEach(x => used[x.rid] = (used[x.rid] || 0) + 1);
    const r = choose(m.turn, used, null, m.rid); if (r) { m.rid = r.id; m.pin = false; save('mc.plan', plan); }
    $('#sheet').close(); renderMenu(); updateCounts(); toast(r ? `No se volverá a proponer. Cambiado por: ${r.n}` : 'No se volverá a proponer');
  }
  if (t.dataset.pick) { S.over ??= {}; S.over[t.dataset.key] = t.dataset.pick; save('mc.settings', S); $('#sheet').close(); renderCompra(); toast('Producto cambiado'); }
  if (t.dataset.auto) { delete S.over[t.dataset.auto]; save('mc.settings', S); $('#sheet').close(); renderCompra(); }
  if (t.dataset.hide) {
    S.hidden ??= {}; S.hidden[t.dataset.hide] = 1; if (S.over?.[t.dataset.key] === t.dataset.hide) delete S.over[t.dataset.key];
    save('mc.settings', S); openSwap(t.dataset.key); renderCompra(); toast('Apuntado: no está en tu tienda');
  }
  if (t.dataset.unhide) { delete S.hidden[t.dataset.unhide]; save('mc.settings', S); openSwap(t.dataset.key); renderCompra(); }
});

// Cambiar un producto de la cesta por otro parecido de verdad (misma búsqueda o misma sección)
function openSwap(key) {
  const shop = shopping(); const it = shop.items.find(x => x.key === key) || shop.pantry.find(x => x.key === key); if (!it) return;
  const cur = it.best?.p;
  const pool = new Map();
  candidates(key).forEach(p => pool.set(p.id, p));
  const subs = new Set([...candidates(key), cur].filter(Boolean).map(p => p.s));
  catalog.filter(p => subs.has(p.s)).forEach(p => pool.set(p.id, p));
  const alts = [...pool.values()].filter(p => p.id !== cur?.id)
    .map(p => ({ p, packs: packsFor(key, p, it.need), match: candidates(key).includes(p) }))
    .map(x => ({ ...x, cost: x.packs * x.p.p })).sort((a, b) => (b.match - a.match) || a.cost - b.cost);
  const hiddenHere = [...pool.values()].filter(p => S.hidden?.[p.id]);
  const row = x => `<li class="alt${S.hidden?.[x.p.id] ? ' gone' : ''}">${x.p.img ? `<img src="${esc(x.p.img)}" alt="" loading="lazy" width="48" height="48">` : '<span></span>'}
    <div><b>${esc(x.p.n)}</b><small>${esc(x.p.f)} · ${x.packs} × ${eur(x.p.p)}${x.match ? '' : ' · parecido'}</small></div>
    ${S.hidden?.[x.p.id] ? `<button data-unhide="${esc(x.p.id)}" data-key="${key}">Sí está</button>` : `<button class="main" data-pick="${esc(x.p.id)}" data-key="${key}">Elegir<br>${eur(x.cost)}</button>`}</li>`;
  $('#sheetBody').innerHTML = `<div class="sh-top"><h2>Cambiar ${esc(INGR[key].n.toLowerCase())}</h2><button class="close" data-close aria-label="Cerrar">×</button></div>
    <p class="sheet-meta">Necesitas ${fmtQty(INGR[key], it.need)} para: ${esc(it.dishes.join(', '))}</p>
    ${cur ? `<h3>Ahora en la lista</h3><ul class="ing"><li class="alt">${cur.img ? `<img src="${esc(cur.img)}" alt="" width="48" height="48">` : '<span></span>'}<div><b>${esc(cur.n)}</b><small>${esc(cur.f)} · ${it.best.packs} × ${eur(cur.p)}</small></div>
      <button data-hide="${esc(cur.id)}" data-key="${key}">No está en mi tienda</button></li></ul>` : '<p class="missing">Ningún producto disponible: elige uno parecido.</p>'}
    ${S.over?.[key] ? `<button class="more" data-auto="${key}">Volver a elegir automáticamente el más barato</button>` : ''}
    <h3>Alternativas en Mercadona</h3>
    <ul class="ing">${alts.filter(x => !S.hidden?.[x.p.id]).slice(0, 40).map(row).join('') || '<li>No hay alternativas en esta sección.</li>'}</ul>
    ${hiddenHere.length ? `<h3>Marcados como “no está en mi tienda”</h3><ul class="ing">${hiddenHere.map(p => row({ p, packs: packsFor(key, p, it.need), match: true, cost: 0 })).join('')}</ul>` : ''}`;
  const dlg = $('#sheet'); if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
}
$('#buyList').addEventListener('click', e => {
  const b = e.target.closest('[data-swap]'); if (!b) return;
  e.preventDefault(); openSwap(b.dataset.swap);
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS.includes(v)) show(v); });

// ---------------- Ya tengo en casa / apuntar ----------------
$('#haveForm').addEventListener('submit', e => {
  e.preventDefault(); const v = $('#haveIn').value.trim(); if (!v) return;
  if (!S.have.some(h => norm(h) === norm(v))) S.have.push(v);
  $('#haveIn').value = ''; save('mc.settings', S); resetHave(); pantryBuy = {}; save('mc.pantryBuy', pantryBuy); renderCompra(); toast(`“${v}” no se comprará`);
});
$('#haveList').addEventListener('click', e => {
  const b = e.target.closest('[data-unhave]'); if (!b) return;
  S.have.splice(+b.dataset.unhave, 1); save('mc.settings', S); resetHave(); renderCompra();
});
function addExtra(x) { extras.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), qty: 1, ...x }); save('mc.extras', extras); updateCounts(); }
$('#noteForm').addEventListener('submit', e => {
  e.preventDefault(); const n = $('#noteIn').value.trim(); if (!n) return;
  const p = parseFloat(String($('#notePr').value).replace(',', '.'));
  addExtra({ n, p: p > 0 ? p : null, store: '' });
  $('#noteIn').value = ''; $('#notePr').value = ''; renderCompra(); toast('Apuntado');
});
$('#buyList').addEventListener('click', e => {
  const b = e.target.closest('[data-delx]'); if (!b) return;
  e.preventDefault(); extras.splice(+b.dataset.delx, 1); save('mc.extras', extras); renderCompra();
});

// ---------------- Pestaña Súper: catálogo y ofertas ----------------
let supStore = 'mercadona', supFilter = 'all', supOpen = {}, supLimit = 120;
async function getCat(id) {
  if (cats[id]) return cats[id];
  const s = STORES.find(x => x.id === id);
  if (!s.file) return (cats[id] = { products: [], count: 0, name: s.name, link: s.link, nofile: true });
  try { const r = await fetch(s.file, { cache: 'no-cache' }); if (!r.ok) throw 0; cats[id] = await r.json(); }
  catch { cats[id] = { products: [], count: 0, failed: true }; }
  return cats[id];
}
const inList = id => extras.some(x => x.pid === id);
function prodRow(p, store) {
  const on = inList(p.id);
  const off = p.o ? `<span class="offer">${p.pct ? '-' + p.pct + '%' : esc(p.tag || 'Ha bajado')}</span>` : (p.lp ? '<span class="offer lp">Lidl Plus</span>' : '');
  return `<div class="prod">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" width="52" height="52">` : `<span class="noimg">${AISLE_ICON[p.a] || '🛒'}</span>`}<div><div class="nm">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.n)}</a>` : esc(p.n)}${off}</div>
    <div class="meta">${esc(p.f || '')}${p.r ? ` · ${eur(p.r)}/${esc(p.rf || 'kg')}` : ''}</div></div>
    <div class="pr">${eur(p.p)}${p.o ? `<s>${eur(p.o)}</s>` : ''}</div>
    <button class="plus ${on ? 'on' : ''}" data-add="${esc(p.id)}" data-store="${esc(store)}" aria-label="${on ? 'Ya en la lista' : 'Añadir a la lista'}">${on ? '✓' : '+'}</button></div>`;
}
async function renderSuper() {
  $('#storePick').innerHTML = STORES.filter(s => s.ready).map(s => `<button role="radio" data-sp="${s.id}" aria-checked="${s.id === supStore}"><span class="dot" style="background:${STORE_COLOR[s.id] || '#888'}"></span>${esc(s.name)}</button>`).join('');
  $$('#supFilter button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === supFilter)));
  const c = await getCat(supStore);
  $('#cuStore').value = supStore;
  $('#supFilter').hidden = !!c.nofile;
  const q = norm($('#q').value.trim());
  let list = (supFilter === 'mine' || c.nofile) ? custom.filter(p => p.store === supStore) : c.products;
  if (supFilter === 'offers') list = list.filter(p => p.o || p.lp);
  if (q) {
    const qw = words(q);
    list = list.filter(p => covers(words(p.n + ' ' + p.s), qw))
      .map(p => [near(words(p.n)[0] || '', qw[0]) ? 0 : 1, p]).sort((x, y) => x[0] - y[0] || x[1].p - y[1].p).map(x => x[1]);
  }
  if (c.nofile) {
    $('#supInfo').innerHTML = `${esc(c.name)} no permite descargar sus productos y precios de forma automática. Mira sus <a href="${esc(c.link)}" target="_blank" rel="noopener">ofertas de la semana en su web</a> y apunta abajo las que te interesen con su precio: quedan guardadas aquí.`;
    $('#supList').innerHTML = list.length ? `<section class="aisle"><h2><span>Tus productos de ${esc(c.name)}</span></h2>${list.map(p => prodRow(p, supStore)).join('')}</section>` : '';
    return;
  }
  const info = c.failed ? 'No se ha podido cargar este supermercado.' :
    `${c.count.toLocaleString('es-ES')} productos de ${esc(c.name || storeName(supStore))}, precios del ${new Date(c.updated).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.` +
    '';
  $('#supInfo').textContent = info;
  if (q || supFilter !== 'all') {
    const shown = list.slice(0, supLimit);
    $('#supList').innerHTML = shown.length ? `<section class="aisle"><h2><span>${list.length} resultados</span></h2>${shown.map(p => prodRow(p, supStore)).join('')}${list.length > supLimit ? '<button class="more" data-more>Ver más</button>' : ''}</section>`
      : `<p class="empty">${supFilter === 'mine' ? 'Aún no has creado productos. Usa el formulario de abajo.' : 'No hay resultados.'}</p>`;
    return;
  }
  const groups = {};
  for (const p of list) (groups[p.a] ??= []).push(p);
  $('#supList').innerHTML = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'es')).map(a => {
    const key = supStore + ':' + a, open = !!supOpen[key];
    return `<details class="aisle" data-aisle="${esc(key)}" ${open ? 'open' : ''}><summary>${icon(a)}<span>${esc(a)}<small>${groups[a].length} productos${groups[a].some(p => p.o) ? ' · con ofertas' : ''}</small></span></summary>${open ? groups[a].map(p => prodRow(p, supStore)).join('') : ''}</details>`;
  }).join('');
}
$('#storePick').addEventListener('click', e => { const b = e.target.closest('[data-sp]'); if (b) { supStore = b.dataset.sp; supLimit = 120; renderSuper(); } });
$('#supFilter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { supFilter = b.dataset.f; supLimit = 120; renderSuper(); } });
let qT; $('#q').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { supLimit = 120; renderSuper(); }, 200); });
$('#supList').addEventListener('toggle', e => {
  const d = e.target.closest('[data-aisle]'); if (!d) return;
  supOpen[d.dataset.aisle] = d.open; if (d.open && !d.querySelector('.prod')) renderSuper();
}, true);
$('#supList').addEventListener('click', async e => {
  if (e.target.closest('[data-more]')) { supLimit += 200; return renderSuper(); }
  const b = e.target.closest('[data-add]'); if (!b) return;
  const id = b.dataset.add, st = b.dataset.store;
  const i = extras.findIndex(x => x.pid === id);
  if (i >= 0) { extras.splice(i, 1); save('mc.extras', extras); toast('Quitado de la lista'); }
  else {
    const p = custom.find(x => x.id === id) || (await getCat(st)).products.find(x => x.id === id); if (!p) return;
    addExtra({ pid: p.id, n: p.n, p: p.p, store: p.store || st, f: p.f, url: p.url }); toast('Añadido a la lista de la compra');
  }
  b.classList.toggle('on', i < 0); b.textContent = i < 0 ? '✓' : '+'; updateCounts();
});
$('#customForm').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#cuName').value.trim(), p = parseFloat(String($('#cuPrice').value).replace(',', '.')), store = $('#cuStore').value;
  if (!n || !(p >= 0)) return;
  const prod = { id: 'c' + Date.now().toString(36), n, p, store, a: 'Mis productos', s: 'Mis productos', f: 'Añadido por ti' };
  custom.push(prod); save('mc.custom', custom);
  addExtra({ pid: prod.id, n, p, store, f: prod.f });
  $('#cuName').value = ''; $('#cuPrice').value = ''; toast('Guardado y añadido a la lista'); renderSuper();
});

// ---------------- Elegir otro plato para una comida ----------------
function openChooser(di, mi, cat) {
  const m = plan.days[di].meals[mi];
  const list = allRecipes().filter(r => r.id !== m.rid && !S.ban?.[r.id] && (m.turn === 'desayuno' ? r.t.includes('desayuno') : !r.t.includes('desayuno') || r.t.length > 1))
    .filter(r => cat === 'todos' || (cat === 'mios' ? r.mine : catOf(r) === cat))
    .map(r => ({ r, c: dishCost(r, m.d), fit: r.t.includes(m.turn) }))
    .sort((a, b) => (!!S.fav?.[b.r.id] - !!S.fav?.[a.r.id]) || (b.fit - a.fit) || a.c - b.c);
  const cats = m.turn === 'desayuno' ? [] : [['todos', 'Todos'], ...CATS];
  $('#sheetBody').innerHTML = `<div class="sh-top"><h2>${esc(plan.days[di].name)}: ¿qué ${m.turn === 'cena' ? 'cenamos' : m.turn === 'comida' ? 'comemos' : 'desayunamos'}?</h2><button class="close" data-close aria-label="Cerrar">×</button></div>
    <button class="big alt-btn" data-surprise="${di}-${mi}">Sorpréndeme con otro plato</button>
    ${cats.length ? `<div class="chips cats">${cats.map(([k, t]) => `<button data-ccat="${k}" data-meal="${di}-${mi}" aria-pressed="${k === cat}">${CAT_ICON[k] ? CAT_ICON[k] + ' ' : ''}${t}</button>`).join('')}</div>` : ''}
    <ul class="ing pickl">${list.map(x => `<li><div><b>${S.fav?.[x.r.id] ? '♥ ' : ''}${esc(x.r.n)}</b><small>${CAT_ICON[catOf(x.r)] || ''} ${x.r.min ? x.r.min + ' min · ' : ''}${eur(x.c)} para ${m.d}${x.fit ? '' : ' · suele ser de ' + (x.r.t[0])}</small></div>
      <button class="choose" data-choose="${esc(x.r.id)}" data-meal="${di}-${mi}">Elegir</button></li>`).join('') || `<li>${cat === 'mios' ? 'Aún no has creado platos. Hazlo en la pestaña “Mis platos”.' : 'No hay platos de este tipo.'}</li>`}</ul>
    <button class="more" data-go-mios>+ Crear un plato nuevo en “Mis platos”</button>`;
  const dlg = $('#sheet'); if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  $('#sheetBody').scrollTop = 0;
}
$('#sheet').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const meal = t.dataset.meal?.split('-').map(Number);
  if (t.dataset.ccat) return openChooser(meal[0], meal[1], t.dataset.ccat);
  if (t.dataset.choose) {
    const m = plan.days[meal[0]].meals[meal[1]]; m.rid = t.dataset.choose; m.pin = true;
    save('mc.plan', plan); $('#sheet').close(); renderMenu(); updateCounts(); toast(`Elegido: ${R[m.rid].n} (fijado)`);
  }
  if (t.dataset.surprise) {
    const [di, mi] = t.dataset.surprise.split('-').map(Number); const m = plan.days[di].meals[mi];
    const used = {}; plan.days.flatMap(d => d.meals).forEach(x => used[x.rid] = (used[x.rid] || 0) + 1);
    const r = choose(m.turn, used, null, m.rid); if (!r) return toast('No hay otra receta para este turno');
    m.rid = r.id; m.pin = false; save('mc.plan', plan); $('#sheet').close(); renderMenu(); updateCounts(); toast(`Cambiado por: ${r.n}`);
  }
  if ('goMios' in t.dataset) { $('#sheet').close(); show('mios'); openEditor(null); }
});

// ---------------- Mis platos ----------------
const saveMy = () => { save('mc.myrecipes', MY.map(({ i, ...r }) => r)); syncMy(); for (const k in pick) if (k.startsWith('p:') || k.startsWith('t:')) delete pick[k]; };
function renderMios() {
  $('#myList').innerHTML = MY.length ? MY.map((r, i) => `<article class="meal mine">
    <div class="mh"><span class="turn">${CAT_ICON[r.c] || '⭐'} ${esc((CATS.find(c => c[0] === r.c) || [, 'Plato'])[1])} · ${r.t.map(t => TURNO_TXT[t]).join(' y ')}</span><span>${eur(dishCost(r, S.diners))} para ${S.diners}</span></div>
    <h3>${esc(r.n)}</h3>
    <p class="hint">${r.g.map(g => esc(g.n)).join(', ') || 'Sin ingredientes'}</p>
    <label class="switch"><input type="checkbox" data-inmenu="${i}" ${r.inMenu !== false ? 'checked' : ''}><span>Que salga en los menús de la semana</span></label>
    <div class="acts"><button class="main" data-edit="${i}">Editar</button><button data-del="${i}">Borrar</button></div></article>`).join('')
    : '<p class="empty">Aún no tienes platos propios. Crea el primero: elige sus productos de Mercadona y la app calculará su precio.</p>';
}
let draft = null;
function openEditor(idx) {
  const r = idx === null ? null : MY[idx];
  draft = r ? JSON.parse(JSON.stringify({ ...r, i: undefined })) : { id: 'u' + Date.now().toString(36), n: '', t: ['comida'], c: 'carne', min: 30, tags: [], g: [], p: [], mine: true, inMenu: true };
  draft.idx = idx;
  drawEditor();
  const dlg = $('#sheet'); if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
}
function drawEditor() {
  const d = draft;
  $('#sheetBody').innerHTML = `<div class="sh-top"><h2>${d.idx === null ? 'Nuevo plato' : 'Editar plato'}</h2><button class="close" data-close aria-label="Cerrar">×</button></div>
    <form id="edForm" class="ed">
      <label>Nombre del plato<input id="edName" value="${esc(d.n)}" placeholder="Ej. Cocido de la abuela" required></label>
      <span class="lbl">¿Cuándo se come?</span>
      <div class="chips">${['desayuno', 'comida', 'cena'].map(t => `<button type="button" data-edt="${t}" aria-pressed="${d.t.includes(t)}">${TURNO_TXT[t]}</button>`).join('')}</div>
      <span class="lbl">Tipo de plato</span>
      <div class="chips">${CATS.filter(c => c[0] !== 'mios').map(([k, t]) => `<button type="button" data-edc="${k}" aria-pressed="${d.c === k}">${CAT_ICON[k]} ${t}</button>`).join('')}</div>
      <label>Minutos de preparación<input id="edMin" type="text" inputmode="numeric" value="${d.min || ''}"></label>
      <span class="lbl">Ingredientes (cantidad por persona)</span>
      <ul class="ing">${d.g.map((g, i) => `<li class="alt">${g.img ? `<img src="${esc(g.img)}" alt="" width="48" height="48">` : '<span></span>'}<div><b>${esc(g.n)}</b><small>${g.pid ? 'Mercadona' : 'Sin producto del súper'}</small></div>
        <div class="qty"><input data-gq="${i}" type="text" inputmode="decimal" value="${g.q}" aria-label="Cantidad por persona"><span>${g.u}</span><button type="button" class="del" data-gdel="${i}" aria-label="Quitar">×</button></div></li>`).join('') || '<li class="hint">Busca abajo y toca un producto para añadirlo.</li>'}</ul>
      <div class="add"><input id="edSearch" placeholder="Buscar producto: pollo, garbanzos, chorizo…" autocomplete="off"><button type="button" id="edFree">Sin producto</button></div>
      <ul class="ing" id="edResults"></ul>
      <label>Cómo se hace (un paso por línea, opcional)<textarea id="edSteps" rows="4">${esc((d.p || []).join('\n'))}</textarea></label>
      <button class="big" type="submit">Guardar plato</button>
    </form>`;
}
function edResults() {
  const q = norm($('#edSearch').value.trim()); if (q.length < 2) { $('#edResults').innerHTML = ''; return; }
  const qw = words(q);
  const res = catalog.filter(p => covers(words(p.n + ' ' + p.s), qw))
    .map(p => [near(words(p.n)[0] || '', qw[0]) ? 0 : 1, p]).sort((a, b) => a[0] - b[0] || a[1].p - b[1].p).slice(0, 10).map(x => x[1]);
  $('#edResults').innerHTML = res.map(p => `<li class="alt">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" width="48" height="48">` : '<span></span>'}<div><b>${esc(p.n)}</b><small>${esc(p.f)} · ${eur(p.p)}</small></div><button type="button" class="choose" data-gadd="${esc(p.id)}">Añadir</button></li>`).join('') || '<li class="hint">Sin resultados. Puedes añadirlo “Sin producto”.</li>';
}
function readDraftInputs() {
  if (!$('#edName')) return;
  draft.n = $('#edName').value.trim(); draft.min = parseInt($('#edMin').value) || null;
  draft.p = $('#edSteps').value.split('\n').map(x => x.trim()).filter(Boolean);
  $$('[data-gq]').forEach(inp => { const v = parseFloat(inp.value.replace(',', '.')); if (v > 0) draft.g[+inp.dataset.gq].q = v; });
}
$('#sheetBody').addEventListener('input', e => { if (e.target.id === 'edSearch') edResults(); });
$('#sheetBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !draft || !$('#edForm')) return;
  if (b.dataset.edt) { readDraftInputs(); const t = toggle(draft.t, b.dataset.edt); if (t.length) draft.t = ['desayuno', 'comida', 'cena'].filter(x => t.includes(x)); drawEditor(); }
  if (b.dataset.edc) { readDraftInputs(); draft.c = b.dataset.edc; drawEditor(); }
  if (b.dataset.gdel) { readDraftInputs(); draft.g.splice(+b.dataset.gdel, 1); drawEditor(); }
  if (b.dataset.gadd) {
    readDraftInputs(); const p = byId(b.dataset.gadd); if (!p) return;
    draft.g.push({ pid: p.id, n: p.n, u: p.u, img: p.img || null, q: p.u === 'ud' ? 1 : 100 });
    drawEditor(); toast('Añadido. Ajusta la cantidad por persona');
  }
  if (b.id === 'edFree') {
    readDraftInputs(); const v = ($('#edSearch')?.value || '').trim(); if (!v) return toast('Escribe primero el nombre del ingrediente');
    draft.g.push({ n: v, u: 'ud', q: 1 }); drawEditor();
  }
});
$('#sheetBody').addEventListener('submit', e => {
  if (e.target.id !== 'edForm') return; e.preventDefault(); readDraftInputs();
  if (!draft.n) return toast('Ponle un nombre al plato');
  const { idx, ...r } = draft;
  if (idx === null) MY.push(r); else MY[idx] = r;
  saveMy(); $('#sheet').close(); renderMios(); toast(r.inMenu !== false ? 'Plato guardado. Saldrá en los menús' : 'Plato guardado'); draft = null;
});
$('#sheet').addEventListener('close', () => { draft = null; });
$('#newDish').addEventListener('click', () => openEditor(null));
$('#myList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.edit) openEditor(+b.dataset.edit);
  if (b.dataset.del) { const r = MY[+b.dataset.del]; MY.splice(+b.dataset.del, 1); saveMy(); renderMios(); toast(`Borrado: ${r.n}`); }
});
$('#myList').addEventListener('change', e => { const i = e.target.dataset.inmenu; if (i === undefined) return; MY[+i].inMenu = e.target.checked; saveMy(); });

// ---------------- Arranque ----------------
async function loadCatalogs() {
  const active = STORES.filter(s => s.menu && S.stores.includes(s.id));
  const res = await Promise.all(active.map(async s => {
    try {
      const r = await fetch(s.file, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      j.products.forEach(p => p.store = s.id);
      return j;
    } catch { return null; }
  }));
  meta = res.filter(Boolean);
  catalog = meta.flatMap(j => j.products);
  for (const k in pick) delete pick[k];
  resetHave();
  meta.forEach(j => { cats[j.store] ??= j; });
  $('#dataInfo').textContent = meta.length
    ? meta.map(j => `${j.name}: ${j.count.toLocaleString('es-ES')} productos reales, precios del ${new Date(j.updated).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}.`).join(' ')
    : 'No se ha podido cargar el catálogo. Revisa la conexión.';
}
renderPlan();
const start = location.hash.slice(1);
show(VIEWS.includes(start) ? start : (plan ? 'menu' : 'plan'));
loadCatalogs().then(() => { const v = location.hash.slice(1) || 'plan'; show(VIEWS.includes(v) ? v : 'plan'); });

// ---------------- Instalar (iPhone y Android) ----------------
const standalone = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode: ${m})`).matches)
  || navigator.standalone === true || document.referrer.startsWith('android-app://') || load('mc.installed', false);
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferred = null;
if (!standalone) {
  if (ios) {
    $('#install').hidden = false;
    $('#installTxt').textContent = 'En Safari: botón Compartir (el cuadrado con la flecha) y luego “Añadir a pantalla de inicio”.';
    $('#installBtn').hidden = true;
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    $('#install').hidden = false; $('#installBtn').hidden = false;
    $('#installTxt').textContent = 'Tendrás un icono en el móvil y funcionará también sin conexión.';
  });
  if (/android/i.test(navigator.userAgent) && !deferred) {
    $('#install').hidden = false; $('#installBtn').hidden = true;
    $('#installTxt').textContent = 'En Chrome: menú ⋮ y luego “Instalar aplicación” o “Añadir a pantalla de inicio”.';
  }
}
$('#installBtn').addEventListener('click', async () => {
  if (!deferred) return;
  deferred.prompt(); const r = await deferred.userChoice; deferred = null;
  if (r.outcome === 'accepted') { save('mc.installed', true); $('#install').hidden = true; }
});
window.addEventListener('appinstalled', () => { save('mc.installed', true); $('#install').hidden = true; toast('App instalada'); });
$('#installX').addEventListener('click', () => { save('mc.installed', true); $('#install').hidden = true; });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
