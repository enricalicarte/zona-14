// La tienda de Zona 14. No guarda nada: Stripe es quien sabe qué se ha pagado, y aquí se le pregunta cada vez.
//   POST /api/compra    crea el pago y lleva a la página de Stripe
//   GET  /api/entrega   si está pagado, dice qué guías son y da los enlaces que las abren
//   GET  /api/pdf       descarga el PDF (viaja cifrado hasta aquí y se abre al entregarlo)
//   POST /api/recupera  manda otra vez el enlace al correo de la compra
//   GET  /api/gratis    la guía de regalo: entrega el PDF y suma una descarga
//   POST /api/juega     suma una vez que alguien abre sus jugadas en 3D
//   GET  /api/cuenta    cuántas van, solo para quien trae el código
//   POST /api/aviso     Stripe avisa de un pago: se comprueba con Stripe y se manda el correo
import crypto from 'node:crypto'; import { pinta } from './cuenta.js';

/** la clave de cada guía sale de la clave maestra; no hay que guardar ocho */
export const claveDe = (maestra, id) => crypto.createHmac('sha256', maestra).update('guia:' + id).digest().subarray(0, 16).toString('base64url');
/** con esto y una clave de prueba de Stripe se puede comprar de mentira aunque la tienda esté cerrada: /guias/?ensayo=… (lo escribe herramientas/enlace-ensayo.mjs) */
export const codigoEnsayo = maestra => crypto.createHmac('sha256', maestra).update('ensayo').digest().subarray(0, 12).toString('base64url');
/** la dirección privada donde se ven las descargas (la escribe herramientas/enlace-ensayo.mjs) */
export const codigoCuenta = maestra => crypto.createHmac('sha256', maestra).update('cuenta').digest().subarray(0, 12).toString('base64url');
export const cierra = (datos, clave) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-128-gcm', Buffer.from(clave, 'base64url'), iv); return Buffer.concat([iv, c.update(datos), c.final(), c.getAuthTag()]); };
export const abre = (z, clave) => { const d = crypto.createDecipheriv('aes-128-gcm', Buffer.from(clave, 'base64url'), z.subarray(0, 12)); d.setAuthTag(z.subarray(-16)); return Buffer.concat([d.update(z.subarray(12, -16)), d.final()]); };

const plano = (o, p = '', r = []) => { for (const [k, v] of Object.entries(o)) { const c = p ? `${p}[${k}]` : k; if (v === undefined || v === null) continue; if (typeof v === 'object') plano(v, c, r); else r.push([c, String(v)]); } return r; };
const SESION = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/, CORREO = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[^\s@<>"',;]{2,}$/;
const tapa = c => c ? c.replace(/^(.{1,2})[^@]*(@.*)$/, '$1•••$2') : '';

export function tienda({ cat, base, stripe, stripeUrl = 'https://api.stripe.com', maestra, bajaPdf, bajaRegalo = null, cuenta = null, sella = null, manda = null, registra = console.error }) {
  const guias = new Map(cat.guias.map(g => [g.id, g])), que = id => id === 'pack' ? cat.guias : guias.has(id) ? [guias.get(id)] : null, articulo = id => id === 'pack' ? cat.pack : guias.get(id), pdfs = new Map(), veces = new Map();
  // con clave de prueba, la tarjeta 4242 paga siempre: solo se vende a quien trae el código, esté la tienda abierta o no
  const deMentira = /^(sk|rk)_test_/.test(stripe || ''), codigo = codigoEnsayo(maestra);
  async function pide(metodo, ruta, datos) {
    const q = datos ? new URLSearchParams(plano(datos)) : null, r = await fetch(`${stripeUrl}/v1/${ruta}${metodo === 'GET' && q ? '?' + q : ''}`, { method: metodo, headers: { Authorization: `Bearer ${stripe}`, 'Stripe-Version': '2026-05-27.dahlia', ...(metodo === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: metodo === 'POST' ? q : undefined, signal: AbortSignal.timeout(20000) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error?.message || 'Stripe ' + r.status), { estado: r.status, codigo: d.error?.code }); return d; }

  /** qué hay detrás de un enlace de compra. Nunca se fía de lo que llega: pregunta a Stripe */
  async function mira(s) { if (!SESION.test(s || '')) return { estado: 'no' }; let c; try { c = await pide('GET', 'checkout/sessions/' + s, { expand: { 0: 'payment_intent.latest_charge' } }); } catch (e) { if (e.estado === 404 || e.estado === 400) return { estado: 'no' }; throw e; }
    const id = c.metadata?.guia, L = c.metadata?.tienda === 'zona14' && que(id); if (!L) return { estado: 'no' }; if (c.payment_status !== 'paid') return { estado: c.status === 'expired' ? 'no' : 'pendiente' };
    const pi = c.payment_intent && typeof c.payment_intent === 'object' ? c.payment_intent : null, ch = pi?.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null; if (ch && (ch.refunded || ch.disputed)) return { estado: 'devuelto' };
    return { estado: 'pagado', id, L, correo: c.customer_details?.email || '', pago: pi?.id || '', mandado: pi?.metadata?.correo === 'mandado', cuando: c.created }; }

  const enlace = s => `${base}/gracias/?s=${s}`, entrega = (s, L) => L.map(g => ({ id: g.id, titulo: g.titulo, jugar: `${base}/${g.id}/#k-${claveDe(maestra, g.id)}`, pdf: `/api/pdf?s=${s}&g=${g.id}` }));
  async function escribe(s, m) { if (!manda || !m.correo) return false; await manda({ para: m.correo, titulo: articulo(m.id).titulo, enlace: enlace(s), guias: entrega(s, m.L) }); return true; }
  /** freno sencillo por dirección: no hace falta más para esto */
  const frena = (q, n, min) => { const k = q.path + (q.ip || q.get?.('x-forwarded-for') || ''), t = Date.now(), v = (veces.get(k) || []).filter(x => t - x < min * 6e4); v.push(t); veces.set(k, v); if (veces.size > 5000) veces.clear(); return v.length > n; };

  // de las descargas gratis solo se sabe cuántas: los robots no cuentan, ni dos toques seguidos en el mismo botón
  const robot = q => /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|headless/i.test(q.get?.('user-agent') || ''); let regalo = null; const toques = new Map();
  const apunta = async (q, k) => { if (!cuenta || robot(q)) return; const t = Date.now(), quien = k + (q.get('fastly-client-ip') || q.get('x-forwarded-for') || q.ip || '') + q.get('user-agent'); if (t - (toques.get(quien) || 0) < 2e4) return; if (toques.size > 5000) toques.clear(); toques.set(quien, t); try { await cuenta.suma(k); } catch (e) { registra('cuenta', e.message); } };

  const R = {
    'GET /api/gratis': async (q, r) => { if (!cat.regalo) return r.redirect(303, `${base}/guias/`); regalo ||= await bajaRegalo(cat.regalo.id); await apunta(q, 'pdf'); const n = cat.regalo.archivo;
      r.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(regalo.length), 'Content-Disposition': `attachment; filename="${n}"` }); r.end(regalo); },
    'POST /api/juega': async (q, r) => { await apunta(q, 'juega'); r.status(204).end(); },
    'GET /api/cuenta': async (q, r) => { if (!cuenta || q.query.c !== codigoCuenta(maestra)) return r.status(404).json({ estado: 'no' }); r.set('Content-Type', 'text/html; charset=utf-8'); r.end(pinta(await cuenta.lee(), base)); },

    'POST /api/compra': async (q, r) => { const { g, m } = q.body || {}, a = que(g) && articulo(g), bizum = m === 'bizum', ensaya = deMentira && q.body?.p === codigo, con = ensaya ? `ensayo=${codigo}` : '', vuelve = e => r.redirect(303, `${base}/guias/?${con && con + '&'}aviso=${e}#${guias.has(g) ? g : 'pack'}`);
      if (!a) return vuelve('error'); if (!(deMentira ? ensaya : cat.abierta) || !cat.pagos[bizum ? 'bizum' : 'tarjeta']) return vuelve('cerrada'); if (frena(q, 20, 10)) return vuelve('espera');
      const meta = { tienda: 'zona14', guia: g }, d = { mode: 'payment', locale: 'auto', success_url: enlace('{CHECKOUT_SESSION_ID}'), cancel_url: `${base}/guias/${con && '?' + con}#${g}`, metadata: meta, payment_intent_data: { metadata: meta },
        line_items: { 0: { quantity: 1, price_data: { currency: cat.moneda, unit_amount: a.precio, tax_behavior: 'inclusive', product_data: { name: `${a.titulo}${g === 'pack' ? ' de Zona 14' : ' · Guía de Zona 14'}`, description: 'PDF para descargar y jugadas en 3D. Lo recibes al momento.', images: { 0: `${base}/guias/tapa-${g}.jpg` }, tax_code: cat.impuesto } } } } };
      if (bizum) Object.assign(d, { payment_method_types: { 0: 'bizum' }, consent_collection: { terms_of_service: 'required' }, custom_text: { terms_of_service_acceptance: { message: `Acepto las [condiciones](${base}/legal/). Quiero recibir la guía ya y sé que, al recibirla, no podré desistir de la compra.` } } });   // aquí vende el titular
      else d.managed_payments = { enabled: true };   // aquí vende Stripe (Link) y se ocupa del IVA
      try { const c = await pide('POST', 'checkout/sessions', d); return r.redirect(303, c.url); } catch (e) { registra('compra', g, e.codigo || '', e.message); return vuelve('error'); } },

    'GET /api/entrega': async (q, r) => { const s = String(q.query.s || ''), m = await mira(s); if (m.estado !== 'pagado') return r.status(m.estado === 'no' ? 404 : 200).json({ estado: m.estado }); r.json({ estado: 'pagado', pack: m.id === 'pack', correo: manda && m.mandado ? tapa(m.correo) : '', guias: entrega(s, m.L) }); },

    'GET /api/pdf': async (q, r) => { const s = String(q.query.s || ''), g = String(q.query.g || ''), m = await mira(s); if (m.estado !== 'pagado' || !m.L.some(x => x.id === g)) return r.redirect(303, `${base}/gracias/?s=${SESION.test(s) ? s : ''}`);
      if (!pdfs.has(g)) { if (pdfs.size > 1) pdfs.delete(pdfs.keys().next().value); pdfs.set(g, abre(await bajaPdf(g), claveDe(maestra, g))); } let f = pdfs.get(g); const n = guias.get(g).archivo; if (sella && m.correo) try { f = await sella(f, m.correo, g); } catch (e) { registra('sello', g, e.message); }   // si el sello falla, la guía se entrega igual
      r.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(f.length), 'Content-Disposition': `attachment; filename="${n.normalize('NFD').replace(/[^\x20-\x7e]/g, '')}"; filename*=UTF-8''${encodeURIComponent(n)}` }); r.end(f); },

    'POST /api/recupera': async (q, r) => { const c = String(q.body?.correo || '').trim().toLowerCase(); if (!manda) return r.status(503).json({ ok: false }); if (!CORREO.test(c)) return r.status(400).json({ ok: false }); if (frena(q, 5, 30)) return r.status(429).json({ ok: false });
      const L = await pide('GET', 'checkout/sessions', { limit: 20, status: 'complete', customer_details: { email: c } }); for (const x of L.data || []) { const m = await mira(x.id); if (m.estado === 'pagado' && m.correo.toLowerCase() === c) await escribe(x.id, m); } r.json({ ok: true }); },   // la respuesta es la misma haya compra o no

    'POST /api/aviso': async (q, r) => { const e = q.body || {}; if (!/^checkout\.session\.(completed|async_payment_succeeded)$/.test(e.type || '')) return r.json({ ok: true }); const s = e.data?.object?.id, m = await mira(s);   // del aviso solo se usa el número; lo demás se pregunta a Stripe
      if (m.estado === 'pagado' && !m.mandado && await escribe(s, m) && m.pago) await pide('POST', 'payment_intents/' + m.pago, { metadata: { correo: 'mandado' } }); r.json({ ok: true }); }
  };
  return async (q, r) => { r.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' }); const f = R[`${q.method} ${q.path.replace(/\/$/, '')}`]; if (!f) return r.status(404).json({ estado: 'no' });
    try { await f(q, r); } catch (e) { registra(q.path, e.message); if (r.headersSent) return; const c = String(q.query?.s || ''); if (q.path === '/api/gratis') return r.redirect(303, `${base}/gratis/?pdf=no`); if (q.path.startsWith('/api/pdf')) return r.redirect(303, `${base}/gracias/?s=${SESION.test(c) ? c : ''}&pdf=no`); r.status(502).json({ estado: 'espera' }); } };
}
