// Trae los vídeos nuevos del canal de YouTube y los apunta en videos.json, con su miniatura en mini/.
// Lo ejecuta solo GitHub cada hora (.github/workflows/videos.yml). A mano: node herramientas/actualiza.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const CANAL = 'UCU6wJLuoh47qdsI_1NF85Fw', R = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), J = path.join(R, 'videos.json');
const lista = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J, 'utf8')) : [], hay = new Map(lista.map(v => [v.id, v]));
const ent = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// tema de cada vídeo según el título y las etiquetas. Si uno no acierta, se cambia a mano en videos.json y ya no se toca
const TEMAS = [['familias', /padre|madre|tu hijo|en el coche|familia/i], ['sala', /f[uú]tbol ?sala|futsal|doble penalti/i], ['reglas', /fuera de juego|[aá]rbitro|mano es penalti|con la mano|entra en el [aá]rea|#regla/i], ['posicion', /^si eres|lateral(es)?\b|#central|#pivote|#delantero/i], ['entreno', /calentamiento|5 segundos|salir jugando|recibes as[ií]|en \d pasos|ejercicio|conceptos/i], ['decide', /\?|#aob|decisi/i]];
// manda el título; después, las etiquetas. La descripción no cuenta: siempre acaba pidiendo que se comparta con otros padres
const tema = (t, d) => { const e = (d.match(/#\S+/g) || []).join(' '), T = TEMAS.filter(([k]) => k !== 'decide'); return (T.find(([, r]) => r.test(t)) || T.find(([, r]) => r.test(e)) || TEMAS.find(([, r]) => r.test(t + ' ' + e)) || ['entreno'])[0]; };
const quita = t => t.replace(/\s*#shorts?\b/gi, '').trim();
// si no cabe, acaba en la última frase entera
const corta = (t, n = 260) => { if (t.length <= n) return t; const q = t.slice(0, n), f = Math.max(q.lastIndexOf('. '), q.lastIndexOf('? '), q.lastIndexOf('! ')); return f > 90 ? q.slice(0, f + 1) : q.replace(/\s+\S*$/, '') + '…'; };
const resumen = d => corta((d || '').split(/\n\s*\n/).map(q => q.trim()).filter(q => q && !/^#|mocap\.cs\.cmu/.test(q)).slice(0, 2).join(' ').replace(/\s*👇\s*/g, ' ').replace(/\s+/g, ' ').trim());
export async function apunta({ id, titulo, fecha, desc, corto }) {
  const v = hay.get(id) || { id }; v.titulo = quita(titulo); v.fecha = fecha; v.corto = corto; v.tema ??= tema(titulo, desc || ''); if (desc) { const r = resumen(desc); v.texto = r.toLowerCase().startsWith(v.titulo.toLowerCase()) ? r.slice(v.titulo.length).replace(/^[\s,.:;]+/, '').replace(/^./, c => c.toUpperCase()) : r; }
  const f = path.join(R, 'mini', id + '.jpg'); if (!fs.existsSync(f)) { for (const n of corto ? ['oar2', 'frame0', 'hqdefault'] : ['maxresdefault', 'hqdefault']) { const r = await fetch(`https://i.ytimg.com/vi/${id}/${n}.jpg`); if (!r.ok) continue; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); try { execFileSync('convert', [f, '-resize', corto ? '540x960' : '1280x720', '-strip', '-interlace', 'Plane', '-quality', '80', f]); } catch (e) { /* sin ImageMagick se queda la original */ } break; } }
  if (!hay.has(id)) { hay.set(id, v); lista.push(v); console.log('nuevo:', v.titulo, '→', v.tema); }
}
export const guarda = () => { lista.sort((a, b) => b.fecha.localeCompare(a.fecha)); fs.writeFileSync(J, '[\n' + lista.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n]\n'); console.log(lista.length, 'vídeos'); };
// lee una página de YouTube; a veces falla sin motivo, así que insiste un rato
const espera = s => new Promise(r => setTimeout(r, s * 1000 * (process.env.PRISA ? .01 : 1)));
async function lee(u, vale, veces) { for (let i = 0; i < veces; i++) { try { const r = await fetch(u, { headers: { 'Accept-Language': 'es-ES', Cookie: 'SOCS=CAI' }, signal: AbortSignal.timeout(20000) }), t = await r.text(); if (r.ok && vale(t)) return t; console.log(`intento ${i + 1}: ${r.status}`); } catch (e) { console.log(`intento ${i + 1}: ${e.message}`); } if (i < veces - 1) await espera([5, 15, 30, 60][i] || 60); } return ''; }
if (path.resolve(process.argv[1] || '') === path.resolve(new URL(import.meta.url).pathname)) {
  const de = (e, r) => ent((e.match(r) || [])[1] || ''), x = await lee('https://www.youtube.com/feeds/videos.xml?channel_id=' + CANAL, t => t.includes('<entry>'), 5); let bien = !!x;
  for (const e of x.split('<entry>').slice(1)) await apunta({ id: de(e, /<yt:videoId>(.*?)</), titulo: de(e, /<title>(.*?)</), fecha: de(e, /<published>(.*?)</), desc: de(e, /<media:description>([\s\S]*?)<\/media/), corto: /\/shorts\//.test(de(e, /<link rel="alternate" href="(.*?)"/)) });
  // plan B: la página del canal. Trae los identificadores; el título se pide aparte
  if (!bien) for (const [t, r, corto] of [['shorts', /shorts-shelf-item-([\w-]{11})/g, true], ['videos', /"contentId":"([\w-]{11})","contentType":"LOCKUP_CONTENT_TYPE_VIDEO"|"videoRenderer":\{"videoId":"([\w-]{11})"/g, false]]) { const h = await lee(`https://www.youtube.com/channel/${CANAL}/${t}`, q => q.includes('ytInitialData'), 3); if (h) bien = true; for (const id of [...new Set([...h.matchAll(r)].map(m => m[1] || m[2]))].reverse()) if (!hay.has(id)) { const o = await lee(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, q => q.startsWith('{'), 2); if (o) await apunta({ id, titulo: JSON.parse(o).title, fecha: new Date().toISOString(), corto }); } }
  if (bien) guarda(); else { const d = (Date.now() - Date.parse(lista[0]?.fecha || 0)) / 864e5; console.log('::warning::YouTube no ha contestado; se volverá a mirar en la próxima vuelta'); if (d > 3) throw new Error(`Más de ${Math.floor(d)} días sin vídeos nuevos: hay que revisarlo`); }
}
