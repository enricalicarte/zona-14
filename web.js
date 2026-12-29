// Página de Zona 14: carga el mundo 3D, lo mueve con el scroll y enseña los vídeos
const $ = i => document.getElementById(i), todo = q => [...document.querySelectorAll(q)], cl = (v, a, b) => v < a ? a : v > b ? b : v, raiz = document.documentElement;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches, vert = () => innerWidth / innerHeight < .95;
const crea = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
// lo pesado puede estar en otra dirección (ver herramientas/firebase.mjs)
const PESO = document.querySelector('meta[name=peso]')?.content || '';
let videos = []; try { videos = await (await fetch(PESO + 'videos.json')).json(); } catch (e) { console.warn('videos.json', e); }
// la portada de cada vídeo; si todavía no la tiene, un fotograma
const mini = v => PESO + (v.portada ? `portadas/${v.id}.webp` : `mini/${v.id}.jpg`);

// ---------- catálogo
const TEMAS = [['todos', 'Todos'], ['decide', '¿Qué harías tú?'], ['posicion', 'Por posición'], ['reglas', 'Reglas'], ['entreno', 'Para entrenar'], ['sala', 'Fútbol sala'], ['familias', 'Familias']]; let tema = 'todos', cuantos = 0, lista = videos; const PASO = 18;
function pintaVideos() { lista = tema === 'todos' ? videos : videos.filter(v => v.tema === tema); const n = Math.max(PASO, cuantos); $('rejilla').replaceChildren(...lista.slice(0, n).map(v => { const b = crea('button', 'vid' + (v.corto === false ? ' largo' : '')), i = crea('i'), im = crea('img'); im.src = mini(v); im.onerror = () => { im.onerror = null; im.src = `${PESO}mini/${v.id}.jpg`; }; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; i.append(im); b.append(i, crea('h3', '', v.titulo)); b.onclick = () => abre(v.id, lista); return b; })); $('mas').hidden = lista.length <= n; }
$('temas').append(...TEMAS.filter(([k]) => k === 'todos' || videos.some(v => v.tema === k)).map(([k, n]) => { const b = crea('button', '', n); b.setAttribute('aria-pressed', k === tema); b.onclick = () => { tema = k; cuantos = 0; for (const q of $('temas').children) q.setAttribute('aria-pressed', q === b); pintaVideos(); medidas(); }; return b; }));
$('mas').onclick = () => { cuantos = Math.max(PASO, cuantos) + PASO; pintaVideos(); medidas(); };

// ---------- reproductor
let cola = videos, puesto = 0, bloqueado = false; const cine = $('cine'); addEventListener('securitypolicyviolation', e => { if (/frame|child/.test(e.violatedDirective)) { bloqueado = true; if (cine.open) pon(); } });
function pon() { const v = cola[puesto], u = v.corto === false ? `https://www.youtube.com/watch?v=${v.id}` : `https://www.youtube.com/shorts/${v.id}`, m = $('marco'); m.className = v.corto === false ? 'largo' : ''; m.style.backgroundImage = `url(${mini(v)})`; $('cT').textContent = v.titulo; $('cP').textContent = v.texto || ''; $('cY').href = u; $('cS').hidden = cola.length < 2;
  if (bloqueado) { const a = crea('a'); a.href = u; a.append(crea('span', 'bt oro', 'Verlo en YouTube')); m.replaceChildren(a); return; }
  const f = crea('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${v.id}`; f.title = v.titulo; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; m.replaceChildren(f); }
function abre(id, L = videos) { cola = L.some(v => v.id === id) ? L : videos; puesto = Math.max(0, cola.findIndex(v => v.id === id)); if (!cola.length) return; cine.showModal(); pon(); activa(); }
$('cX').onclick = () => cine.close(); $('cS').onclick = () => { puesto = (puesto + 1) % cola.length; pon(); }; cine.addEventListener('close', () => { $('marco').replaceChildren(); activa(); }); for (const b of todo('[data-video]')) b.onclick = () => abre(b.dataset.video);

// ---------- escenas y scroll
const ULT = videos.filter(v => v.corto !== false).slice(0, 7), ESC = Object.fromEntries(todo('.esc').map(e => [e.id, e])); let mundo = null, act = -1;
function medidas() { if (!mundo) return; mundo.mide(); mundo.paradas((s, u) => ESC[s].offsetTop + u * Math.max(1, ESC[s].offsetHeight - innerHeight)); mundo.va(scrollY, false); }
const tapado = () => { const r = { top: $('todos').getBoundingClientRect().top, bottom: $('guias').getBoundingClientRect().bottom }, f = document.querySelector('footer').getBoundingClientRect(); return (r.top <= 0 && r.bottom >= innerHeight) || f.top <= 0; };
const activa = () => mundo?.activa(!document.hidden && !cine.open && (!tapado() || visita));
const cab = $('cab'); function alBajar() { const y = scrollY; mundo?.va(y); activa(); const enC = $('todos').getBoundingClientRect().top < 60 && $('guias').getBoundingClientRect().bottom > 60; cab.classList.toggle('lisa', enC); }
addEventListener('scroll', alBajar, { passive: true }); addEventListener('resize', () => { medidas(); alBajar(); }); document.addEventListener('visibilitychange', activa);

// ---------- visita libre a la ciudad deportiva
let visita = false; const HORAS = [['dia', 'Día'], ['tarde', 'Atardecer'], ['noche', 'Noche']]; const grupo = (id, L, k, f) => { $(id).replaceChildren(...L.map(([v, n]) => { const b = crea('button', '', n); b.dataset.k = v; b.setAttribute('aria-pressed', v === k); b.onclick = () => { f(v); marca(id, v); }; return b; })); }, marca = (id, v) => { for (const b of $(id).children) { const e = b.dataset.k === v; b.setAttribute('aria-pressed', e); if (e) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calma ? 'auto' : 'smooth' }); } };
function entra() { if (!mundo) return; visita = true; document.body.classList.add('dentro'); $('visita').hidden = false; mundo.libre(true); const L = Object.entries(mundo.LUGARES).map(([k, q]) => [k, q[0]]), ve = k => { mundo.irA(k); marca('sitios', k); }; grupo('sitios', L, 'ciudad', ve); grupo('hora', HORAS, mundo.amb, k => mundo.hora(k)); $('carteles').replaceChildren(...L.slice(1).map(([k, n]) => { const b = crea('button', '', n); b.dataset.k = k; b.onclick = () => ve(k); return b; })); activa(); $('sale').focus({ preventScroll: true }); }
function sale() { visita = false; mundo.libre(false); $('visita').hidden = true; document.body.classList.remove('dentro'); activa(); $('entra').focus({ preventScroll: true }); }
$('entra').onclick = entra; $('sale').onclick = sale; addEventListener('keydown', e => { if (!visita) return; if (e.key === 'Escape') sale(); const d = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (d) { mundo.gira(...d); e.preventDefault(); } if (e.key === '+') mundo.acerca(.85); if (e.key === '-') mundo.acerca(1.18); });
const dedos = new Map(); let pin = 0; const vi = $('visita'); vi.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); vi.setPointerCapture(e.pointerId); pin = 0; }); vi.addEventListener('pointermove', e => { const a = dedos.get(e.pointerId); if (!a) return; if (dedos.size === 1) mundo.gira(e.clientX - a[0], e.clientY - a[1]); a[0] = e.clientX; a[1] = e.clientY; if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pin) mundo.acerca(pin / d); pin = d; } }); for (const t of ['pointerup', 'pointercancel']) vi.addEventListener(t, e => { dedos.delete(e.pointerId); pin = 0; }); vi.addEventListener('wheel', e => { e.preventDefault(); mundo.acerca(Math.exp(e.deltaY * .001)); }, { passive: false });

// ---------- lo que cambia en cada cuadro
let pant = -1; function cadaCuadro() { const i = mundo.info; if (visita) { const c = i.lugar === 'ciudad'; for (const b of $('carteles').children) { const [x, y, d] = mundo.aPant(b.dataset.k), v = c && d && x > 20 && x < innerWidth - 20 && y > 70; b.style.visibility = v ? 'visible' : 'hidden'; if (v) b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } } else if (i.s === 'videos' && i.v !== pant && ULT[i.v]) { pant = i.v; const e = $('enPantalla'); e.hidden = false; e.lastElementChild.textContent = ULT[pant].titulo; } if (!parado) requestAnimationFrame(cadaCuadro); }
$('enPantalla').onclick = () => abre(ULT[Math.max(0, pant)].id, ULT); let parado = false;
// tocar una pantalla gigante abre su vídeo
let t0 = null; addEventListener('pointerdown', e => { t0 = e.target.closest('a,button,dialog,#visita,#todos,#guias,footer') ? null : [e.clientX, e.clientY]; }); addEventListener('pointerup', e => { if (!t0 || !mundo || Math.hypot(e.clientX - t0[0], e.clientY - t0[1]) > 9) return; const v = mundo.toca(e.clientX, e.clientY); if (v >= 0) abre(ULT[v].id, ULT); }); if (!tactil) addEventListener('pointermove', e => { document.body.style.cursor = mundo && !e.target.closest('a,button,#todos,#guias,footer,dialog') && mundo.toca(e.clientX, e.clientY) >= 0 ? 'pointer' : ''; });

pintaVideos(); alBajar();
function sin3d() { raiz.classList.add('sin3d'); const o = vert() ? 'v' : 'h'; for (const e of todo('.esc')) e.style.backgroundImage = `url(fondos/${e.dataset.fondo}-${o}.jpg)`; $('entra').closest('.bts').hidden = true; if (ULT.length) { const e = $('enPantalla'); e.hidden = false; e.lastElementChild.textContent = ULT[0].titulo; } }
const PRUEBA = location.hash.includes('prueba');
try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw new Error('sin WebGL2'); g.getExtension('WEBGL_lose_context')?.loseContext(); await document.fonts.load('800 60px "Barlow Condensed"').catch(() => 0);
  const M = await import(new URL(PESO + '3d/mundo.js', import.meta.url).href); mundo = await M.abreMundo({ lienzo: $('lienzo'), movil: tactil || Math.min(innerWidth, innerHeight) < 600, apagon: $('apagon'), calma, prueba: PRUEBA }); mundo.ponVideos(ULT.map(v => ({ ...v, mini: mini(v) }))); medidas(); mundo.va(scrollY, true); mundo.paso(.016); mundo.compila(); mundo.dibuja(); raiz.classList.add('con3d'); if (PRUEBA) window.__m = { mundo, cadaCuadro }; else mundo.arranca(); if (PRUEBA) parado = true; cadaCuadro(); alBajar();
  $('lienzo').addEventListener('webglcontextlost', e => { e.preventDefault(); raiz.classList.remove('con3d'); sin3d(); mundo.activa(false); });
} catch (e) { console.warn('3D', e); sin3d(); }
window.__listo = 1;
