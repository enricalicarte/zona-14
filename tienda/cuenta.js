// Lleva las cuentas de la web: visitas, descargas de la guía gratis y jugadas. Cada cosa que pasa es un archivo vacío en un cajón privado de Google Cloud,
// y lo que se sabe va en el nombre. No se guarda quién es: ni dirección, ni correo, ni nada que sirva para seguir a nadie. Solo se suma.
//   pdf/2026-12-30/ig_…                         una descarga, y de qué red
//   juega/2026-12-30/…                          alguien juega las jugadas de la guía gratis
//   v/2026-12-31/14.gratis.ig.1.m.ES_…          una página vista: hora, página, de dónde, si acaba de llegar, aparato y país
//   a/2026-12-31/14.pide.central_…              algo que se toca: hora, qué y en qué guía
import crypto from 'node:crypto';
const HORA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const reloj = (d = new Date()) => { const p = Object.fromEntries(HORA.formatToParts(d).map(x => [x.type, x.value])); return [`${p.year}-${p.month}-${p.day}`, p.hour]; };
export const hoy = d => reloj(d)[0];
export const REDES = { ig: 'Instagram', yt: 'YouTube', tt: 'TikTok' }, FUENTES = { ...REDES, bu: 'Buscadores', ot: 'Otras webs', di: 'Directo o sin identificar' };
/** m: juega la jugada gratis de una guía · q: toca una jugada cerrada · b: va a comprar · w: abre un vídeo en la web */
export const ACCIONES = { juega: 'm', pide: 'q', compra: 'b', video: 'w' };
const red = de => Object.hasOwn(REDES, de) ? de + '_' : '';
/** junta los nombres por días: { '2026-12-31': { v: 40, e: 25, 'p.gratis': 12, 's.ig': 9, pdf: 3, 'f.ig': 2, … } }
 *  v páginas · e llegadas · p. por página · s. llegadas por sitio · g. la guía gratis por sitio · d. aparato · c. país · h. hora · pdf, f. descargas · j jugadas gratis */
export function junta(nombres, D = {}) { for (const n of nombres) { const [k, d, x = ''] = n.split('/'); if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) continue; const T = D[d] ||= {}, s = c => { T[c] = (T[c] || 0) + 1; }, [hora, a, b, c, e, f] = x.split('_')[0].split('.');
  if (k === 'pdf') { s('pdf'); s('f.' + (/^([a-z]{2})_/.exec(x)?.[1] || 'x')); } else if (k === 'juega') s('j'); else if (k === 'a') s(ACCIONES[a] + '.' + b);
  else if (k === 'v') { s('v'); s('p.' + a); if (a === 'gratis') s('g.' + b); if (c === '1') { s('e'); s('s.' + b); s('d.' + e); s('h.' + hora); s('c.' + (f || '')); } } } return D; }
/** el nombre del archivo de una visita (o) o de algo que se toca (o.a) */
export const nombre = o => { const [d, h] = reloj(), id = crypto.randomBytes(7).toString('hex'); return o.a ? `a/${d}/${h}.${o.a}.${o.p}_${id}` : `v/${d}/${h}.${o.p}.${o.de}.${o.llega ? 1 : 0}.${o.en}.${o.pais}_${id}`; };
/** para ensayar sin nube */
export const memoria = () => { const L = new Set(); return { suma: async (k, de, id) => { L.add(`${k}/${hoy()}/${red(de)}${id || 'n' + L.size}`); }, visita: async o => { L.add(nombre(o)); }, lee: async () => junta(L) }; };
export function nube(proyecto) { const cajon = `${proyecto}-cuenta`, G = 'https://storage.googleapis.com', TIPOS = ['pdf', 'juega', 'v', 'a'], RES = 'resumen.json'; let ficha = '', vale = 0;
  const pide = async (ruta, o = {}) => { if (Date.now() > vale) { const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(3000) }), d = await r.json(); ficha = d.access_token; vale = Date.now() + (d.expires_in - 120) * 1000; }
    return fetch(G + ruta, { ...o, headers: { Authorization: `Bearer ${ficha}`, ...o.headers }, signal: AbortSignal.timeout(6000) }); };
  const crea = async () => { const r = await pide(`/storage/v1/b?project=${proyecto}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: cajon, location: 'EUROPE-WEST1', iamConfiguration: { uniformBucketLevelAccess: { enabled: true }, publicAccessPrevention: 'enforced' } }) }); if (!r.ok && r.status !== 409) throw new Error('cajón ' + r.status + ' ' + (await r.text()).slice(0, 200)); };
  const pon = n => pide(`/upload/storage/v1/b/${cajon}/o?uploadType=media&ifGenerationMatch=0&name=${encodeURIComponent(n)}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '' });
  const guarda = async n => { let r = await pon(n); if (r.status === 404) { await crea(); r = await pon(n); } if (!r.ok && r.status !== 412) throw new Error('cuenta ' + r.status + ' ' + (await r.text()).slice(0, 200)); };
  const lista = async (k, desde) => { const L = []; let p = ''; for (let i = 0; i < 200; i++) { const r = await pide(`/storage/v1/b/${cajon}/o?maxResults=1000&prefix=${k}/&startOffset=${k}/${desde}&fields=items(name),nextPageToken${p && '&pageToken=' + encodeURIComponent(p)}`); if (r.status === 404) break; if (!r.ok) throw new Error('lee ' + r.status); const d = await r.json(); for (const x of d.items || []) L.push(x.name); if (!(p = d.nextPageToken || '')) break; } return L; };
  return { // el mismo id da el mismo nombre: la segunda vez el archivo ya está (412) y no suma
    suma: (k, de, id) => guarda(`${k}/${hoy()}/${red(de)}${id || crypto.randomBytes(8).toString('hex')}`), visita: o => guarda(nombre(o)),
    /** los días cerrados se guardan ya sumados en resumen.json, y así solo hay que leer los nuevos. Los archivos no se borran: si se quita el resumen, se vuelve a hacer */
    async lee() { let R = { hasta: '', D: {} }; const r = await pide(`/storage/v1/b/${cajon}/o/${RES}?alt=media`); if (r.ok) { const d = await r.json().catch(() => null); if (d?.D && d.v === 1) R = d; } const L = (await Promise.all(TIPOS.map(k => lista(k, R.hasta)))).flat().filter(n => n.split('/')[1] > R.hasta), D = junta(L, structuredClone(R.D));
      const cerrado = hoy(new Date(Date.now() - 6e5)), C = Object.keys(D).filter(d => d < cerrado).sort(), ult = C.at(-1); if (ult && ult > R.hasta) await pide(`/upload/storage/v1/b/${cajon}/o?uploadType=media&name=${RES}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ v: 1, hasta: ult, D: Object.fromEntries(C.map(d => [d, D[d]])) }) }).catch(() => 0); return D; } }; }
/** la página de repuesto, sin entrar con Google: cuántas hoy, esta semana y en total */
export function pinta(D, base) { const dias = [...Array(14)].map((_, i) => hoy(new Date(Date.now() - (13 - i) * 864e5))), v = (d, k) => D[d]?.[k] || 0, suma = (k, L = Object.keys(D)) => L.reduce((a, d) => a + v(d, k), 0), max = Math.max(1, ...dias.map(d => v(d, 'pdf'))), dia = d => `${+d.slice(8)}/${+d.slice(5, 7)}`;
  return `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Descargas de la guía gratis</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#0b2a1b">
<style>*{box-sizing:border-box;margin:0}body{font:17px/1.45 system-ui,sans-serif;background:#0b2a1b;color:#f4f6ee;padding:22px 18px 40px}main{max-width:560px;margin:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:26px}h1{font-size:24px;line-height:1.2}a{color:#ffd23f}.n{font-size:clamp(84px,30vw,150px);line-height:.9;font-weight:800;color:#ffd23f;font-variant-numeric:tabular-nums}.f{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.f div{border-top:2px solid #2f5a42;padding-top:10px}.f b{display:block;font-size:32px;line-height:1.1;font-variant-numeric:tabular-nums}.b{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:4px;align-items:end;height:150px}.b div{display:grid;align-content:end;height:100%;text-align:center;font-size:12px;gap:3px}.b i{display:block;background:#ffd23f;border-radius:3px 3px 0 0;min-height:2px}.b span{white-space:nowrap;margin:0 -8px;font-size:11px}.b div:nth-child(even) span{visibility:hidden}p{color:#c3d3c7}</style>
<main><a href="${base}/admin/">‹ Ir al panel</a><div><h1>Descargas de «Cuando te aprietan»</h1><div class="n">${suma('pdf')}</div></div>
<div class="f"><div><b>${v(dias[13], 'pdf')}</b>hoy</div><div><b>${suma('pdf', dias.slice(7))}</b>en 7 días</div><div><b>${suma('j')}</b>han jugado en 3D</div></div>
<div class="b" role="img" aria-label="Descargas de los últimos 14 días">${dias.map(d => `<div>${v(d, 'pdf') || ''}<i style="height:${Math.round(v(d, 'pdf') / max * 100)}px"></i><span>${dia(d)}</span></div>`).join('')}</div>
<p>Se cuentan las veces que alguien baja el PDF, no las personas: si alguien lo baja dos veces, son dos. No se guarda ningún dato suyo.</p></main></html>`; }
