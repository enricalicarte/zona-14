// El mundo 3D de la web: la ciudad deportiva entera, con la cámara llevada por el scroll y un modo libre para explorarla
import * as THREE from 'three';
import { crearCiudad, SITIOS } from './ciudad.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, u) => a + (b - a) * u, sm = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); }, DOS = Math.PI * 2;
const ORO = '#ffd23f', CAL = '#f7f8f4';

// Paradas de la cámara. s: sección, u: dónde de la sección (0 arriba, 1 abajo), a: momento del día,
// h y v: [cámara, punto al que mira, apertura] en horizontal y en vertical; d: desvío del encuadre para dejar sitio al texto [x, y]; q: la cámara llega y sale parada
export const PARADAS = [
  { s: 'inicio', u: 0, a: 'tarde', h: [[-9, 1.9, 172], [5.4, 6.6, 140], 42], v: [[4, 1.8, 185], [6, 5, 146], 68], d: [[-.09, .02], [0, .12]] },
  { s: 'inicio', u: .9, a: 'tarde', h: [[-6, 40, 130], [0, 2, 20], 48], v: [[-4, 46, 146], [0, 2, 24], 60], d: [[0, 0], [0, 0]] },
  { s: 'videos', u: .05, a: 'noche', h: [[-60, 8.6, 0], [-20, 5, 0], 50], v: [[-60, 7, 0], [-20, 5.6, 0], 56], d: [[0, 0], [0, .05]] },
  { s: 'videos', u: .95, a: 'noche', h: [[-11, 4.6, 0], [30, 5, 0], 50], v: [[-13, 4.8, 0], [30, 5.4, 0], 56], d: [[0, 0], [0, .05]] },
  { s: 'juego', u: .04, a: 'noche', h: [[86, 5, 14], [94, 2, -8], 42], v: [[91, 5.6, 15], [94, 1.6, -8], 46], d: [[-.17, 0], [0, .24]] },
  { s: 'juego', u: .95, a: 'noche', h: [[101, 4, 12], [94, 2, -7], 42], v: [[97, 4.8, 13], [94, 1.6, -8], 46], d: [[-.17, 0], [0, .24]] },
  { s: 'zona', u: .06, q: 1, a: 'noche', h: [[0, 112, 46], [0, 0, 2], 44], v: [[-12, 150, .2], [0, 0, 0], 52], d: [[-.17, 0], [0, .13]] },
  { s: 'zona', u: .95, q: 1, a: 'noche', h: [[0, 98, 38], [0, 0, 1], 44], v: [[-10, 140, .2], [0, 0, 0], 52], d: [[-.17, 0], [0, .13]] },
  { s: 'ciudad', u: .04, a: 'noche', h: [[-122, 70, 190], [6, 0, 50], 44], v: [[-104, 96, 262], [0, 0, 60], 56], d: [[-.12, .03], [0, .12]] },
  { s: 'ciudad', u: 1, a: 'noche', h: [[-40, 84, 214], [6, 0, 50], 44], v: [[-40, 110, 276], [0, 0, 60], 56], d: [[-.12, .03], [0, .12]] }];
const N_ = s => PARADAS.findIndex(k => k.s === s), iV = N_('videos'), iZ = N_('zona'), iC = N_('ciudad');
export const LUGARES = { ciudad: ['Toda la ciudad', [0, 0, 56], 235, .52], estadio: ['Estadio', [0, 0, 0], 96, .5], campo1: ['Campo 1', [96, 0, 112], 66, .5], campo2: ['Campo 2', [-96, 0, 112], 66, .5], pabellon: ['Pabellón', null, 44, .8], street: ['Street', [94, 0, -6], 40, .86] };

export async function abreMundo({ lienzo, movil = false, apagon, calma = false, prueba = false }) {
  const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: prueba }); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  let calidad = Math.min(devicePixelRatio || 1, movil ? 1.5 : 1.75); const cam = new THREE.PerspectiveCamera(44, 1, .4, 3200), scene = new THREE.Scene();
  const C = crearCiudad(THREE, scene, { briznas: 400, ligero: movil ? 2 : 1, arboles: movil ? 210 : 330, sombra: movil ? 1536 : 2048 }); C.ambiente('tarde'); await C.lista;
  let W = 1, H = 1; const vert = () => W / H < .95, mide = () => { W = lienzo.clientWidth || innerWidth; H = lienzo.clientHeight || innerHeight; ren.setPixelRatio(calidad); ren.setSize(W, H, false); cam.aspect = W / H; }; mide();

  const brillo = (() => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(k); })();
  // ---------- las 18 zonas pintadas sobre el césped del estadio
  const zonas = new THREE.Group(), ZX = 100 / 6, ZZ = 64 / 3, Z18 = []; scene.add(zonas); const lineaM = new THREE.MeshBasicMaterial({ color: CAL, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const tira = (w, l, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), lineaM); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); m.renderOrder = 3; zonas.add(m); }; for (let i = 1; i < 6; i++) tira(.28, 64, -50 + i * ZX, 0); for (const s of [-1, 1]) tira(100, .28, 0, s * ZZ / 2);
  for (let i = 0; i < 18; i++) { const r = Math.floor(i / 3), c = i % 3, es = i === 13, k = document.createElement('canvas'); k.width = k.height = 256; const g = k.getContext('2d'); g.font = '800 200px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = es ? '#0b2a1b' : CAL; g.fillText(i + 1, 128, 140); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const x = -50 + ZX * (r + .5), z = (c - 1) * ZZ, fo = new THREE.Mesh(new THREE.PlaneGeometry(ZX - .3, ZZ - .3), new THREE.MeshBasicMaterial({ color: es ? ORO : CAL, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), nu = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    for (const [m, y, o] of [[fo, .05, 2], [nu, .08, 4]]) { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = o; zonas.add(m); } Z18.push({ fo, nu, es, i }); }
  // ---------- la luz que sale de la zona 14
  const haM = new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vY = uv.y; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float uO, uT; varying vec3 vN, vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN.xz), normalize(vV.xz))), 2.6), a = pow(1. - vY, 1.7) * (.9 + .1 * sin(vY * 60. - uT * 1.6)); gl_FragColor = vec4(vec3(1., .80, .22) * f * a * uO, 1.); }' });
  const ha = new THREE.Group(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 4.6, 170, 48, 1, true), haM); m.position.y = 85; m.renderOrder = 6; ha.add(m); const s_ = new THREE.Mesh(new THREE.PlaneGeometry(ZX + 9, ZZ + 9), new THREE.MeshBasicMaterial({ map: brillo, color: ORO, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s_.rotation.x = -Math.PI / 2; s_.position.y = .1; s_.renderOrder = 5; ha.add(s_); ha.userData.s = s_; } ha.position.set(-50 + ZX * 4.5, 0, 0); scene.add(ha);
  // ---------- pantallas gigantes con los últimos vídeos, en pasillo hacia la zona 14
  const pant = new THREE.Group(), PAN = []; pant.visible = false; scene.add(pant); const PX = i => -43 + i * 10.6, PZ = i => (i % 2 ? 1 : -1) * 4.9;
  function ponVideos(L) { L.forEach((v, i) => { const g = new THREE.Group(), s = i % 2 ? 1 : -1; g.position.set(PX(i), 0, PZ(i)); g.rotation.y = -Math.PI / 2 + s * .5; const mm = new THREE.MeshStandardMaterial({ color: '#0f1a15', roughness: .5 }), ma = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, .34), mm); ma.position.y = 5.5; ma.castShadow = true; g.add(ma); for (const x of [-2, 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.24, 1.1, .5), mm); p.position.set(x, .5, 0); g.add(p); }
      const te = new THREE.MeshBasicMaterial({ color: '#1d3a2b', toneMapped: false, fog: false }), pa = new THREE.Mesh(new THREE.PlaneGeometry(5.14, 9.14), te); pa.position.set(0, 5.5, .18); g.add(pa); new THREE.TextureLoader().load(v.mini, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; te.map = t; te.color.set('#ffffff'); te.needsUpdate = true; }); pa.userData.v = i;
      const re = new THREE.Mesh(new THREE.PlaneGeometry(11, 13), new THREE.MeshBasicMaterial({ map: brillo, color: '#cfe8ff', transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); re.rotation.x = -Math.PI / 2; re.position.set(0, .07, 3.6); g.add(re); pant.add(g); PAN.push(pa); }); }

  // ---------- momento del día: se apaga, cambia y se enciende
  let amb = 'tarde', quiere = 'tarde', luz = 1, fase = 0; const pinta = () => { if (apagon) apagon.style.opacity = (1 - luz).toFixed(3); };
  function pasoLuz(dt) { if (quiere !== amb) { luz = Math.max(0, luz - dt / .22); if (luz === 0) { C.ambiente(amb = quiere); fase = .0001; ren.shadowMap.needsUpdate = true; } } else if (luz < 1) { fase += dt; luz = amb === 'noche' && !calma ? (fase < .12 ? 0 : fase < .2 ? .55 : fase < .3 ? .25 : cl(.4 + (fase - .3) * 1.4, 0, 1)) : cl(fase / .4, 0, 1); } ren.toneMappingExposure = C.exposicion * 1.04; pinta(); }

  // ---------- recorrido
  let Y = [], esc = 0, meta = 0; const pA = V(), qA = V(), p = V(), q = V(), des = [0, 0]; let fov = 44;
  const ruta = y => { const n = Y.length - 1; let i = 0; while (i < n - 1 && y > Y[i + 1]) i++; const k = vert() ? 'v' : 'h', kd = vert() ? 1 : 0, P = j => PARADAS[cl(j, 0, n)], u = cl((y - Y[i]) / Math.max(1, Y[i + 1] - Y[i]), 0, 1), h = Y[i + 1] - Y[i] || 1;
    const c = (f, o) => { const a = f(P(i)), b = f(P(i + 1)), ma = i > 0 && !P(i).q ? (b - f(P(i - 1))) / (Y[i + 1] - Y[i - 1]) * h : 0, mb = i + 1 < n && !P(i + 1).q ? (f(P(i + 2)) - a) / (Y[i + 2] - Y[i]) * h : 0, u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + ma * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + mb * (u3 - u2); };
    pA.set(c(o => o[k][0][0]), Math.max(1.2, c(o => o[k][0][1])), c(o => o[k][0][2])); qA.set(c(o => o[k][1][0]), c(o => o[k][1][1]), c(o => o[k][1][2])); const e = sm(u); return { fov: mix(P(i)[k][2], P(i + 1)[k][2], e), dx: mix(P(i).d[kd][0], P(i + 1).d[kd][0], e), dy: mix(P(i).d[kd][1], P(i + 1).d[kd][1], e), amb: (u < .5 ? P(i) : P(i + 1)).a, i, u }; };
  // ---------- modo libre: girar, acercar y saltar de sitio en sitio
  const L = { on: false, k: 0, az: .6, el: .5, r: 235, t: V(0, 0, 56), az_: .6, el_: .5, r_: 235, t_: V(0, 0, 56), lugar: 'ciudad', giro: 1 };
  function irA(k) { const [, t, r, el] = LUGARES[k]; L.lugar = k; L.t_.copy(t ? V(...t) : C.centro('pabellon')); L.r_ = r * (vert() ? 1.35 : 1); L.el_ = el; L.giro = 1; C.levanta(k === 'pabellon'); }
  function libre(v) { L.on = v; if (v) { const d = V().copy(cam.position).sub(LUGARES.ciudad[1] ? V(...LUGARES.ciudad[1]) : V()); L.az = L.az_ = Math.atan2(d.x, d.z); L.el = .5; L.r = 235; L.t.set(0, 0, 56); irA('ciudad'); } else { C.levanta(false); quiereAmb = null; } }
  let quiereAmb = null; const gira = (dx, dy) => { L.az_ -= dx * .005; L.el_ = cl(L.el_ + dy * .004, .08, 1.45); L.giro = 0; }, acerca = f => { L.r_ = cl(L.r_ * f, 16, 330); };

  let T = 0, cont = 0, info = { i: 0, u: 0, s: 'inicio' }, uz = 0, uv = 0;
  function paso(dt) { T += dt; esc += (meta - esc) * (calma ? 1 : 1 - Math.exp(-dt * 5.5)); if (Math.abs(meta - esc) < .2) esc = meta; const o = ruta(esc); info = { i: o.i, u: o.u, s: PARADAS[o.u < .5 ? o.i : Math.min(o.i + 1, PARADAS.length - 1)].s };
    const vibra = calma ? 0 : 1; p.copy(pA).add(V(Math.sin(T * .31) * .22 * vibra, Math.sin(T * .43) * .12 * vibra, Math.cos(T * .27) * .2 * vibra)); q.copy(qA); fov = o.fov; des[0] = o.dx; des[1] = o.dy; quiere = quiereAmb || o.amb;
    L.k = cl(L.k + (L.on ? dt : -dt) / (calma ? .01 : 1.5), 0, 1); if (L.k > 0) { const w = 1 - Math.exp(-dt * 3.2); if (L.giro && !calma) L.az_ += dt * .035; L.az += (L.az_ - L.az) * w; L.el += (L.el_ - L.el) * w; L.r += (L.r_ - L.r) * w; L.t.lerp(L.t_, w); const e = sm(L.k), d = V(Math.sin(L.az) * Math.cos(L.el), Math.sin(L.el), Math.cos(L.az) * Math.cos(L.el)).multiplyScalar(L.r).add(L.t); p.lerp(d, e); p.y = Math.max(1.4, p.y); q.lerp(L.t, e); fov = mix(fov, vert() ? 54 : 44, e); des[0] *= 1 - e; des[1] = mix(des[1], vert() ? .04 : 0, e); }
    pasoLuz(dt);
    // zonas: se encienden una a una y la 14 se queda en oro
    const a = Y[iZ] - (Y[iZ] - Y[iZ - 1]) * .35, b = Y[iZ + 1], uu = L.k > .5 ? 0 : cl((esc - a) / (b - a), 0, 1), sal = L.k > .5 ? 1 : cl((esc - b) / ((Y[iC] - b) * .6), 0, 1); uz = uu; zonas.visible = uu > 0 && sal < 1; if (zonas.visible) { lineaM.opacity = .8 * sm(uu * 5) * (1 - sal); for (const z of Z18) { const t = sm((uu * 1.25 - .06 - z.i * .038) * 9), fin = sm((uu - .74) * 6); z.fo.material.opacity = (z.es ? .92 * Math.max(t * .3, fin) : t * .16 * (1 - fin * .7)) * (1 - sal); z.nu.material.opacity = (z.es ? 1 : mix(.92, .3, fin)) * t * (1 - sal); } }
    const hz = Math.max(sm((uu - .82) * 6), sal > 0 || L.k > .5 ? 1 : 0, amb === 'noche' && uu < .2 ? 1 - sm(uu * 5) : 0) * (amb === 'noche' ? 1 : .55) * (info.s === 'juego' ? .5 : 1); const lejos = sm((Math.hypot(p.x - ha.position.x, p.z) - 14) / 34); ha.visible = hz > .01; haM.uniforms.uO.value = hz * mix(.1, .85, lejos); haM.uniforms.uT.value = T; ha.userData.s.material.opacity = hz * mix(.12, .5, lejos);
    pant.visible = L.k < .5 && esc > Y[iV] - (Y[iV] - Y[iV - 1]) * .5 && esc < Y[iV + 2] - (Y[iV + 2] - Y[iV + 1]) * .3; uv = cl((esc - Y[iV]) / (Y[iV + 1] - Y[iV]), 0, 1);
    info.v = PAN.length ? cl(Math.round((p.x + 15 + 43) / 10.6), 0, PAN.length - 1) : -1;
    if (movil || calidad < 1) { ren.shadowMap.autoUpdate = false; if ((cont = (cont + 1) % 3) === 0) ren.shadowMap.needsUpdate = true; }
    cam.position.copy(p); cam.fov = fov; cam.setViewOffset(W, H, des[0] * W, des[1] * H, W, H); cam.lookAt(q); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    C.actualiza(T, dt, .35, p, q, L.k > .5 ? null : zonas.visible || pant.visible ? 'estadio' : null); }
  const dibuja = () => ren.render(scene, cam);
  const rayo = new THREE.Raycaster(), toca = (x, y) => { if (!pant.visible) return -1; rayo.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const r = rayo.intersectObjects(PAN); return r.length ? r[0].object.userData.v : -1; };
  const pr = V(), aPant = k => { const t = LUGARES[k][1]; pr.copy(t ? V(...t) : C.centro('pabellon')); pr.y = k === 'estadio' ? 20 : 13; pr.project(cam); return [(pr.x + 1) / 2 * W, (1 - pr.y) / 2 * H, pr.z < 1]; };
  // bucle: se para cuando la escena no se ve y baja la resolución si el móvil va justo
  let vivo = true, reloj = 0, lento = 0, n = 0; function cuadro(t) { if (!vivo) { reloj = 0; return; } const ms = reloj ? t - reloj : 16; reloj = t; paso(cl(ms / 1000, 0, .1)); dibuja(); if (ms < 200) { lento += ms; if (++n === 60) { const m = lento / 60; lento = n = 0; if (m > 24 && calidad > .75) { calidad = Math.max(.75, calidad * .85); mide(); } } } requestAnimationFrame(cuadro); }
  const gira18 = () => { for (const z of Z18) z.nu.rotation.z = vert() ? -Math.PI / 2 : 0; }; gira18();
  return { ren, cam, scene, C, LUGARES, mide() { mide(); gira18(); }, paradas(f) { Y = PARADAS.map(k => f(k.s, k.u)); for (let i = 1; i < Y.length; i++) Y[i] = Math.max(Y[i], Y[i - 1] + 1); }, va(y, ya) { meta = y; if (ya) esc = y; }, ponVideos, toca, aPant, libre, irA, gira, acerca, hora(k) { quiereAmb = k; }, get amb() { return amb; }, get info() { return { ...info, uz, uv, libre: L.on, lugar: L.lugar }; }, paso, dibuja, arranca() { vivo = true; reloj = 0; requestAnimationFrame(cuadro); }, activa(v) { if (v && !vivo) { vivo = true; reloj = 0; requestAnimationFrame(cuadro); } else if (!v) vivo = false; }, compila() { ren.compile(scene, cam); } };
}
