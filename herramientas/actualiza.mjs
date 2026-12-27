// Trae los vídeos nuevos del canal de YouTube y los apunta en videos.json, con su miniatura en mini/.
// Lo ejecuta solo GitHub cada hora (.github/workflows/videos.yml). A mano: node herramientas/actualiza.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const CANAL = 'UCU6wJLuoh47qdsI_1NF85Fw', R = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), J = path.join(R, 'videos.json');
const lista = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J, 'utf8')) : [], hay = new Map(lista.map(v => [v.id, v]));
const ent = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// tema de cada vídeo según el título y las etiquetas. Si uno no acierta, se cambia a mano en videos.json y ya no se toca
const TEMAS = [['familias', /padre|madre|tu hijo|en el coche|familia/i], ['sala', /f[uú]tbol ?sala|futsal|doble penalti/i], ['reglas', /fuera de juego|[aá]rbitro|mano es penalti|con la mano|entra en el [aá]rea|#regla/i], ['posicion', /^si eres|lateral(es)?\b|#central|#pivote|#delantero/i], ['entreno', /calentamiento|5 segundos|salir jugando|recibes as[ií]|en \d pasos|ejercicio|conceptos/i], ['decide', /\?|#aob|decisi/i]];
const tema = t => (TEMAS.find(([, r]) => r.test(t)) || ['entreno'])[0];
const quita = t => t.replace(/\s*#shorts?\b/gi, '').trim();
const resumen = d => (d || '').split(/\n\s*\n/).map(q => q.trim()).filter(q => q && !/^#|mocap\.cs\.cmu/.test(q)).slice(0, 2).join(' ').replace(/\s*👇\s*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260);
export async function apunta({ id, titulo, fecha, desc, corto }) {
  const v = hay.get(id) || { id }; v.titulo = quita(titulo); v.fecha = fecha; v.corto = corto; v.tema ??= tema(titulo + ' ' + (desc || '')); if (desc) { const r = resumen(desc); v.texto = r.toLowerCase().startsWith(v.titulo.toLowerCase()) ? r.slice(v.titulo.length).trim() : r; }
  const f = path.join(R, 'mini', id + '.jpg'); if (!fs.existsSync(f)) { for (const n of corto ? ['oar2', 'frame0', 'hqdefault'] : ['maxresdefault', 'hqdefault']) { const r = await fetch(`https://i.ytimg.com/vi/${id}/${n}.jpg`); if (!r.ok) continue; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); try { execFileSync('convert', [f, '-resize', corto ? '540x960' : '1280x720', '-strip', '-interlace', 'Plane', '-quality', '80', f]); } catch (e) { /* sin ImageMagick se queda la original */ } break; } }
  if (!hay.has(id)) { hay.set(id, v); lista.push(v); console.log('nuevo:', v.titulo, '→', v.tema); }
}
export const guarda = () => { lista.sort((a, b) => b.fecha.localeCompare(a.fecha)); fs.writeFileSync(J, '[\n' + lista.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n]\n'); console.log(lista.length, 'vídeos'); };
if (path.resolve(process.argv[1] || '') === path.resolve(new URL(import.meta.url).pathname)) {
  const x = await (await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + CANAL)).text(), E = x.split('<entry>').slice(1); if (!E.length) throw new Error('El canal no ha contestado');
  const de = (e, r) => ent((e.match(r) || [])[1] || '');
  for (const e of E) await apunta({ id: de(e, /<yt:videoId>(.*?)</), titulo: de(e, /<title>(.*?)</), fecha: de(e, /<published>(.*?)</), desc: de(e, /<media:description>([\s\S]*?)<\/media/), corto: /\/shorts\//.test(de(e, /<link rel="alternate" href="(.*?)"/)) });
  guarda();
}
