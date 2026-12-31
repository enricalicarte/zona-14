// La tienda de Zona 14. No guarda nada: Stripe es quien sabe qué se ha pagado, y aquí se le pregunta cada vez.
//   POST /api/compra    crea el pago y lleva a la página de Stripe
//   GET  /api/entrega   si está pagado, dice qué guías son y da los enlaces que las abren
//   GET  /api/pdf       descarga el PDF (viaja cifrado hasta aquí y se abre al entregarlo)
//   GET  /api/mias      las compras de quien ha entrado con su correo (Google o enlace)
//   GET  /api/mipdf     el administrador baja cualquier guía sin comprarla
//   GET  /api/admin     ventas y descargas, solo para el administrador
//   GET  /api/gratis    la guía de regalo: entrega el PDF y suma una descarga
//   POST /api/juega     suma una vez que alguien abre sus jugadas en 3D
//   POST /api/visto     suma una visita o algo que se toca. Sin cookies y sin guardar quién es
//   GET  /api/cuenta    cuántas van, solo para quien trae el código
//   POST /api/aviso     Stripe avisa de un pago: se comprueba con Stripe y se manda el correo
import crypto from 'node:crypto'; import { pinta, hoy, REDES, FUENTES, ACCIONES } from './cuenta.js';

/** la clave de cada guía sale de la clave maestra; no hay que guardar ocho */
export const claveDe = (maestra, id) => crypto.createHmac('sha256', maestra).update('guia:' + id).digest().subarray(0, 16).toString('base64url');
/** con esto y una clave de prueba de Stripe se puede comprar de mentira aunque la tienda esté cerrada: /guias/?ensayo=… (lo escribe herramientas/enlace-ensayo.mjs) */
export const codigoEnsayo = maestra => crypto.createHmac('sha256', maestra).update('ensayo').digest().subarray(0, 12).toString('base64url');
/** la dirección privada donde se ven las descargas (la escribe herramientas/enlace-ensayo.mjs) */
export const codigoCuenta = maestra => crypto.createHmac('sha256', maestra).update('cuenta').digest().subarray(0, 12).toString('base64url');
/** en el catálogo no se escribe el correo del administrador, que el repositorio es público: se escribe esto (lo da herramientas/enlace-ensayo.mjs) */
export const huellaAdmin = (maestra, correo) => crypto.createHmac('sha256', maestra).update('admin:' + correo.trim().toLowerCase()).digest().subarray(0, 18).toString('base64url');
export const cierra = (datos, clave) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-128-gcm', Buffer.from(clave, 'base64url'), iv); return Buffer.concat([iv, c.update(datos), c.final(), c.getAuthTag()]); };
export const abre = (z, clave) => { const d = crypto.createDecipheriv('aes-128-gcm', Buffer.from(clave, 'base64url'), z.subarray(0, 12)); d.setAuthTag(z.subarray(-16)); return Buffer.concat([d.update(z.subarray(12, -16)), d.final()]); };

const plano = (o, p = '', r = []) => { for (const [k, v] of Object.entries(o)) { const c = p ? `${p}[${k}]` : k; if (v === undefined || v === null) continue; if (typeof v === 'object') plano(v, c, r); else r.push([c, String(v)]); } return r; };
const SESION = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const tapa = c => c ? c.replace(/^(.{1,2})[^@]*(@.*)$/, '$1•••$2') : '';

export function tienda({ cat, base, stripe, stripeUrl = 'https://api.stripe.com', maestra, bajaPdf, bajaRegalo = null, cuenta = null, sella = null, identifica = null, manda = null, registra = console.error }) {
  const guias = new Map(cat.guias.map(g => [g.id, g])), que = id => id === 'pack' ? cat.guias : guias.has(id) ? [guias.get(id)] : null, articulo = id => id === 'pack' ? cat.pack : guias.get(id), pdfs = new Map(), veces = new Map();
  // con clave de prueba, la tarjeta 4242 paga siempre: solo se vende a quien trae el código, esté la tienda abierta o no
  const deMentira = /^(sk|rk)_test_/.test(stripe || ''), codigo = codigoEnsayo(maestra);
  async function pide(metodo, ruta, datos) {
    const q = datos ? new URLSearchParams(plano(datos)) : null, r = await fetch(`${stripeUrl}/v1/${ruta}${metodo === 'GET' && q ? '?' + q : ''}`, { method: metodo, headers: { Authorization: `Bearer ${stripe}`, 'Stripe-Version': '2026-05-27.dahlia', ...(metodo === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: metodo === 'POST' ? q : undefined, signal: AbortSignal.timeout(20000) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error?.message || 'Stripe ' + r.status), { estado: r.status, codigo: d.error?.code }); return d; }

  /** qué hay detrás de un enlace de compra. Nunca se fía de lo que llega: pregunta a Stripe */
  async function mira(s) { if (!SESION.test(s || '')) return { estado: 'no' }; let c; try { c = await pide('GET', 'checkout/sessions/' + s, { expand: { 0: 'payment_intent.latest_charge' } }); } catch (e) { if (e.estado === 404 || e.estado === 400) return { estado: 'no' }; throw e; } return lee(c); }
  function lee(c) { const id = c.metadata?.guia, L = c.metadata?.tienda === 'zona14' && que(id); if (!L) return { estado: 'no' }; if (c.payment_status !== 'paid') return { estado: c.status === 'expired' ? 'no' : 'pendiente' };
    const pi = c.payment_intent && typeof c.payment_intent === 'object' ? c.payment_intent : null, ch = pi?.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null; if (ch && (ch.refunded || ch.disputed)) return { estado: 'devuelto' };
    return { estado: 'pagado', id, L, correo: c.customer_details?.email || '', pago: pi?.id || '', mandado: pi?.metadata?.correo === 'mandado', cuando: c.created, importe: c.amount_total }; }
  /** compras de Zona 14, de la más nueva a la más vieja, como mucho hojas × 100 */
  async function lista(filtro, hojas) { const V = []; let tras; for (let i = 0; i < hojas; i++) { const d = await pide('GET', 'checkout/sessions', { limit: 100, status: 'complete', starting_after: tras, expand: { 0: 'data.payment_intent.latest_charge' }, ...filtro }), D = d.data || []; for (const c of D) { const m = lee(c); if (m.estado === 'pagado' || m.estado === 'devuelto') V.push({ ...m, id: c.metadata.guia, s: c.id, cuando: c.created, importe: c.amount_total, correo: c.customer_details?.email || '' }); } if (!d.has_more || !D.length) break; tras = D.at(-1).id; } return V; }
  /** quién llama. La ficha la firma Firebase; un correo sin comprobar no vale, porque cualquiera puede escribir el de otro */
  async function quien(q) { const t = /^Bearer ([\w.-]{20,4000})$/.exec(q.get('authorization') || '')?.[1]; if (!t || !identifica) return null; let d; try { d = await identifica(t); } catch (e) { return null; } return d.email && d.email_verified ? { correo: d.email.toLowerCase(), google: d.firebase?.sign_in_provider === 'google.com' } : null; }

  const enlace = s => `${base}/gracias/?s=${s}`, entrega = (s, L) => L.map(g => ({ id: g.id, titulo: g.titulo, jugar: `${base}/${g.id}/#k-${claveDe(maestra, g.id)}`, pdf: `/api/pdf?s=${s}&g=${g.id}` }));
  async function escribe(s, m) { if (!manda || !m.correo) return false; await manda({ para: m.correo, titulo: articulo(m.id).titulo, enlace: enlace(s), guias: entrega(s, m.L) }); return true; }
  /** freno sencillo por dirección: no hace falta más para esto */
  const frena = (q, n, min) => { const k = q.path + (q.ip || q.get?.('x-forwarded-for') || ''), t = Date.now(), v = (veces.get(k) || []).filter(x => t - x < min * 6e4); v.push(t); veces.set(k, v); if (veces.size > 5000) veces.clear(); return v.length > n; };

  // de las descargas gratis solo se sabe cuántas: los robots no cuentan, ni dos toques seguidos en el mismo botón
  const robot = q => /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|headless/i.test(q.get?.('user-agent') || ''); let regalo = null; const toques = new Map();
  // v: número al azar de cada visita. Instagram pide el PDF y luego lo vuelve a pedir Chrome con la misma dirección: es una sola descarga
  const apunta = async (q, k, de, v) => { if (!cuenta || robot(q)) return; const t = Date.now(), quien = v ? k + v : k + (q.get('fastly-client-ip') || q.get('x-forwarded-for') || q.ip || '') + q.get('user-agent'); if (t - (toques.get(quien) || 0) < (v ? 36e5 : 2e4)) return; if (toques.size > 5000) toques.clear(); toques.set(quien, t); try { await cuenta.suma(k, de, v); } catch (e) { registra('cuenta', e.message); } };

  // visitas: solo de nuestras páginas y con las palabras de la lista. La misma página desde el mismo sitio no suma otra vez en media hora, y hay un tope al día por si alguien se pone a dar golpes
  const PAGINAS = new Set(['inicio', 'guias', 'gratis', 'juego', 'legal', ...cat.guias.map(g => g.id), ...(cat.regalo ? [cat.regalo.id] : [])]), vistas = new Map(), casa = new URL(base).host; let diaT = '', tope = 0;
  const aparato = a => /iPad|Tablet|PlayBook|Silk/i.test(a) || (/Android/i.test(a) && !/Mobi/i.test(a)) ? 't' : /Mobi|iPhone|Android/i.test(a) ? 'm' : 'o';
  async function ve(q) { const { p, a = '', de = 'di', l } = q.body || {}, ag = q.get('user-agent') || ''; if (!cuenta || robot(q) || typeof p !== 'string' || !(PAGINAS.has(p) || (a === 'compra' && p === 'pack')) || (a && !Object.hasOwn(ACCIONES, a)) || !Object.hasOwn(FUENTES, de)) return; const o = q.get('origin'); try { if (o && new URL(o).host !== casa) return; } catch (e) { return; }
    const t = Date.now(), k = (q.get('fastly-client-ip') || q.get('x-forwarded-for') || q.ip || '') + ag + '|' + a + p; if (t - (vistas.get(k) || 0) < 18e5) return; if (vistas.size > 20000) vistas.clear(); vistas.set(k, t); const d = hoy(); if (d !== diaT) { diaT = d; tope = 0; } if (++tope > 5000) return;
    const pais = /^[A-Z]{2}$/.exec((q.get('x-country-code') || q.get('x-appengine-country') || '').toUpperCase())?.[0] || ''; try { await cuenta.visita(a ? { a, p } : { p, de, llega: l === '1', en: aparato(ag), pais: pais === 'ZZ' ? '' : pais }); } catch (e) { registra('visto', e.message); } }

  /** el PDF de una guía, con el correo de quien lo baja en todas las páginas */
  async function daPdf(r, g, correo) {
      if (!pdfs.has(g)) { if (pdfs.size > 1) pdfs.delete(pdfs.keys().next().value); pdfs.set(g, abre(await bajaPdf(g), claveDe(maestra, g))); } let f = pdfs.get(g); const n = guias.get(g).archivo; if (sella && correo) try { f = await sella(f, correo, g); } catch (e) { registra('sello', g, e.message); }   // si el sello falla, la guía se entrega igual
      r.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(f.length), 'Content-Disposition': `attachment; filename="${n.normalize('NFD').replace(/[^\x20-\x7e]/g, '')}"; filename*=UTF-8''${encodeURIComponent(n)}` }); r.end(f); }
  const jefe = u => !!u?.google && (cat.admin || []).includes(huellaAdmin(maestra, u.correo));

  const R = {
    'GET /api/gratis': async (q, r) => { if (!cat.regalo) return r.redirect(303, `${base}/guias/`); regalo ||= await bajaRegalo(cat.regalo.id); if (!q.query.yo) await apunta(q, 'pdf', String(q.query.de || ''), /^[a-z0-9]{8,14}$/.exec(q.query.v || '')?.[0]); const n = cat.regalo.archivo;
      r.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(regalo.length), 'Content-Disposition': `attachment; filename="${n}"` }); r.end(regalo); },
    'POST /api/juega': async (q, r) => { await apunta(q, 'juega'); r.status(204).end(); },
    'POST /api/visto': async (q, r) => { await ve(q); r.status(204).end(); },
    'GET /api/cuenta': async (q, r) => { if (!cuenta || q.query.c !== codigoCuenta(maestra)) return r.status(404).json({ estado: 'no' }); r.set('Content-Type', 'text/html; charset=utf-8'); r.end(pinta(await cuenta.lee(), base)); },

    'POST /api/compra': async (q, r) => { const { g, m } = q.body || {}, a = que(g) && articulo(g), bizum = m === 'bizum', ensaya = deMentira && q.body?.p === codigo, con = ensaya ? `ensayo=${codigo}` : '', vuelve = e => r.redirect(303, `${base}/guias/?${con && con + '&'}aviso=${e}#${guias.has(g) ? g : 'pack'}`);
      if (!a) return vuelve('error'); if (!(deMentira ? ensaya : cat.abierta) || !cat.pagos[bizum ? 'bizum' : 'tarjeta']) return vuelve('cerrada'); if (frena(q, 20, 10)) return vuelve('espera');
      const meta = { tienda: 'zona14', guia: g }, d = { mode: 'payment', locale: 'auto', success_url: enlace('{CHECKOUT_SESSION_ID}'), cancel_url: `${base}/guias/${con && '?' + con}#${g}`, metadata: meta, payment_intent_data: { metadata: meta },
        line_items: { 0: { quantity: 1, price_data: { currency: cat.moneda, unit_amount: a.precio, tax_behavior: 'inclusive', product_data: { name: `${a.titulo}${g === 'pack' ? ' de Zona 14' : ' · Guía de Zona 14'}`, description: 'PDF para descargar y jugadas en 3D. Lo recibes al momento.', images: { 0: `${base}/guias/${g === 'pack' ? 'compartir' : 'tapa-' + g}.jpg` }, tax_code: cat.impuesto } } } } };
      if (bizum) Object.assign(d, { payment_method_types: { 0: 'bizum' }, consent_collection: { terms_of_service: 'required' }, custom_text: { terms_of_service_acceptance: { message: `Acepto las [condiciones](${base}/legal/). Quiero recibir la guía ya y sé que, al recibirla, no podré desistir de la compra.` } } });   // aquí vende el titular
      else d.managed_payments = { enabled: true };   // aquí vende Stripe (Link) y se ocupa del IVA
      try { const c = await pide('POST', 'checkout/sessions', d); return r.redirect(303, c.url); } catch (e) { registra('compra', g, e.codigo || '', e.message); return vuelve('error'); } },

    'GET /api/entrega': async (q, r) => { const s = String(q.query.s || ''), m = await mira(s); if (m.estado !== 'pagado') return r.status(m.estado === 'no' ? 404 : 200).json({ estado: m.estado }); r.json({ estado: 'pagado', pack: m.id === 'pack', correo: manda && m.mandado ? tapa(m.correo) : '', guias: entrega(s, m.L) }); },

    'GET /api/pdf': async (q, r) => { const s = String(q.query.s || ''), g = String(q.query.g || ''), m = await mira(s); if (m.estado !== 'pagado' || !m.L.some(x => x.id === g)) return r.redirect(303, `${base}/gracias/?s=${SESION.test(s) ? s : ''}`);
      await daPdf(r, g, m.correo); },
    // el administrador baja cualquiera de las suyas sin comprarla. También lleva su correo en cada página
    'GET /api/mipdf': async (q, r) => { const u = await quien(q); if (!u) return r.status(401).json({ estado: 'entra' }); if (!jefe(u)) return r.status(403).json({ estado: 'no' }); const g = String(q.query.g || ''); if (!guias.has(g)) return r.status(404).json({ estado: 'no' }); await daPdf(r, g, u.correo); },

    'GET /api/mias': async (q, r) => { const u = await quien(q); if (!u) return r.status(401).json({ estado: 'entra' }); const V = await lista({ customer_details: { email: u.correo } }, 2);
      r.json({ compras: V.filter(v => v.estado === 'pagado' && v.correo.toLowerCase() === u.correo).map(v => ({ id: v.id, titulo: articulo(v.id).titulo, s: v.s, cuando: v.cuando })) }); },

    'GET /api/admin': async (q, r) => { const u = await quien(q); if (!u) return r.status(401).json({ estado: 'entra' }); if (!jefe(u)) return r.status(403).json({ estado: 'no' });
      const [T, D] = await Promise.all([lista({}, 20), cuenta ? cuenta.lee().catch(e => { registra('cuenta', e.message); return null; }) : null]), d0 = hoy();
      r.json({ prueba: deMentira, abierta: !!cat.abierta, meta: cat.meta || 30, regalo: cat.regalo || null, guias: cat.guias.map(g => ({ id: g.id, titulo: g.titulo })), llaves: Object.fromEntries(cat.guias.map(g => [g.id, claveDe(maestra, g.id)])), pack: cat.pack.titulo, hoy: d0, dias: D, fuentes: FUENTES,
        ventas: T.map(v => ({ id: v.id, importe: v.importe, cuando: v.cuando, dia: hoy(new Date(v.cuando * 1000)), devuelta: v.estado !== 'pagado' })) }); },

    'POST /api/aviso': async (q, r) => { const e = q.body || {}; if (!/^checkout\.session\.(completed|async_payment_succeeded)$/.test(e.type || '')) return r.json({ ok: true }); const s = e.data?.object?.id, m = await mira(s);   // del aviso solo se usa el número; lo demás se pregunta a Stripe
      if (m.estado === 'pagado' && !m.mandado && await escribe(s, m) && m.pago) await pide('POST', 'payment_intents/' + m.pago, { metadata: { correo: 'mandado' } }); r.json({ ok: true }); }
  };
  return async (q, r) => { r.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' }); const f = R[`${q.method} ${q.path.replace(/\/$/, '')}`]; if (!f) return r.status(404).json({ estado: 'no' });
    try { await f(q, r); } catch (e) { registra(q.path, e.message); if (r.headersSent) return; const c = String(q.query?.s || ''); if (q.path === '/api/gratis') return r.redirect(303, `${base}/gratis/?pdf=no${Object.hasOwn(REDES, q.query?.de) ? '&de=' + q.query.de : ''}`); if (q.path.startsWith('/api/pdf')) return r.redirect(303, `${base}/gracias/?s=${SESION.test(c) ? c : ''}&pdf=no`); r.status(502).json({ estado: 'espera' }); } };
}
