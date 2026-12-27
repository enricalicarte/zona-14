// Pabellón de fútbol sala · Zona 14
// Medidas en metros. x = largo de la pista (±20), z = ancho (±10), y = altura. Grada en +z, banquillos en -z.
import { Z, cabe, escudo, VALLAS, pintaValla } from './marca.js';
export const PISTAS = {
  parque: { nombre: 'Parqué', dentro: null, fuera: '#0f5a33', area: '#0f5a33', linea: '#ffffff' },
  azul: { nombre: 'Azul', dentro: '#1f6fb2', fuera: '#0d3f6e', area: '#f0a92c', linea: '#ffffff' },
  verde: { nombre: 'Verde', dentro: '#1f7d4a', fuera: '#0c3a22', area: '#ffd23f', linea: '#ffffff' }
};
export function crearPabellon(THREE, scene, { pista = 'parque' } = {}) {
  const G = new THREE.Group(); scene.add(G);
  const HX = 27, Z0 = -14.5, Z1 = 20, ZC = (Z0 + Z1) / 2, ZR = (Z1 - Z0) / 2, HW = 6.6, PEAK = 11.6;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
  const lit = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, sh = true, par = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; par.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tex = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const inst = (g, m, n, f, sh = true) => { const o = new THREE.InstancedMesh(g, m, n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); const c = f(i, d); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (c && c.isColor) o.setColorAt(i, c); } o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
  const roofY = z => HW + (PEAK - HW) * Math.sqrt(Math.max(0, 1 - ((z - ZC) / (ZR + 1.2)) ** 2)) ;

  // ---- suelo: tablas de parqué, colores y líneas reglamentarias ----
  const FW = 2 * HX, FD = Z1 - Z0, PX = 44, cv = document.createElement('canvas'); cv.width = FW * PX; cv.height = Math.round(FD * PX);
  const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 16;
  const planks = document.createElement('canvas'); planks.width = cv.width; planks.height = cv.height;
  { const g = planks.getContext('2d'), th = PX * .13; for (let y = 0; y < planks.height; y += th) { let x = -rnd() * 90; while (x < planks.width) { const w = PX * (1.1 + rnd() * 1.5), l = 63 + rnd() * 9; g.fillStyle = `hsl(${31 + rnd() * 5},${50 + rnd() * 10}%,${l}%)`; g.fillRect(x, y, w, th + 1);
      g.strokeStyle = 'rgba(120,70,25,.10)'; g.lineWidth = 1; for (let k = 0; k < 2; k++) { const yy = y + rnd() * th; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy + (rnd() - .5) * 2); g.stroke(); }
      g.fillStyle = 'rgba(90,50,15,.35)'; g.fillRect(x, y, 1.2, th); x += w; } g.fillStyle = 'rgba(90,50,15,.22)'; g.fillRect(0, y, planks.width, 1); } }
  function pintar(id) { const c = PISTAS[id], g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(planks, 0, 0);
    g.setTransform(PX, 0, 0, PX, HX * PX, -Z0 * PX);
    const wash = (col, a, f) => { g.save(); g.beginPath(); f(); g.fillStyle = col; g.globalAlpha = a; g.fill('evenodd'); g.restore(); };
    wash(c.fuera, .9, () => { g.rect(-22.6, -12.4, 45.2, 24.8); g.rect(-20, -10, 40, 20); });
    if (c.dentro) wash(c.dentro, .92, () => g.rect(-20, -10, 40, 20));
    const area = s => { g.moveTo(s * 20, -7.5); g.arc(s * 20, -1.5, 6, -Math.PI / 2, s > 0 ? -Math.PI : 0, s > 0); g.lineTo(s * 14, 1.5); g.arc(s * 20, 1.5, 6, s > 0 ? Math.PI : 0, Math.PI / 2, s > 0); };
    for (const s of [-1, 1]) wash(c.area, .82, () => { area(s); g.closePath(); });
    wash(c.area, .82, () => g.arc(0, 0, 3, 0, 7));
    g.strokeStyle = g.fillStyle = c.linea; g.lineWidth = .1; g.strokeRect(-20, -10, 40, 20);
    g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.stroke(); g.beginPath(); g.arc(0, 0, 3, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, .14, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); area(s); g.stroke(); for (const x of [14, 10]) { g.beginPath(); g.arc(s * x, 0, .12, 0, 7); g.fill(); }
      for (const z of [-1, 1]) { g.beginPath(); const a = s > 0 ? (z > 0 ? Math.PI : Math.PI / 2) : (z > 0 ? -Math.PI / 2 : 0); g.arc(s * 20, z * 10, .25, a, a + Math.PI / 2); g.stroke(); }
      for (const x of [5, 10]) { g.beginPath(); g.moveTo(s * x, -10.4); g.lineTo(s * x, -9.6); g.stroke(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '800 1.7px "Barlow Condensed", sans-serif';
    for (const s of [-1, 1]) { g.save(); g.translate(s * 21.35, s * 6.3); g.rotate(s * Math.PI / 2); g.fillText('ZONA 14', 0, 0); g.restore(); }
    g.font = '800 1.6px "Barlow Condensed", sans-serif'; for (const [t, x] of [['FÚTBOL SALA', 7], ['ZONA 14', -8]]) { g.save(); g.translate(x, 11.2); g.rotate(Math.PI); g.fillText(t, 0, 0); g.restore(); }
    ft.needsUpdate = true; }
  pintar(pista);
  const floorM = new THREE.MeshStandardMaterial({ map: ft, roughness: .72, envMapIntensity: .55 });
  const floor = add(new THREE.PlaneGeometry(FW, FD), floorM, 0, 0, ZC, false); floor.rotation.x = -Math.PI / 2;

  // ---- paredes ----
  const pads = tex(512, 128, (g, w, h) => { g.fillStyle = '#12613a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = i * 128; const q = g.createLinearGradient(x, 0, x + 128, 0); q.addColorStop(0, 'rgba(0,0,0,.35)'); q.addColorStop(.08, 'rgba(255,255,255,.08)'); q.addColorStop(.92, 'rgba(255,255,255,.03)'); q.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = q; g.fillRect(x, 0, 128, h); } });
  const block = tex(512, 512, (g, w, h) => { g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const x = c * 128 + (r % 2) * 64, y = r * 64; g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '120,100,70'},${rnd() * .09})`; g.fillRect(x, y, 128, 64); g.strokeStyle = 'rgba(110,95,70,.28)'; g.lineWidth = 2; g.strokeRect(x, y, 128, 64); } });
  const glassT = tex(256, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#dcebf2'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,90,100,.55)'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); });
  const rep = (t, x, y) => { const q = t.clone(); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(x, y); q.needsUpdate = true; return q; };
  const glassM = [], wall = (w, x, z, ry, win) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; G.add(q);
    add(new THREE.PlaneGeometry(w, HW), std(0xffffff, { map: rep(block, w / 4, HW / 4), roughness: .95 }), 0, HW / 2, 0, false, q); add(box(w, 2, .12), std(0xffffff, { map: rep(pads, w / 6, 1), roughness: .8 }), 0, 1.02, .06, false, q); add(box(w, .09, .2), std(0xffd23f), 0, 2.07, .08, false, q);
    if (win) { const m = lit(0xffffff, { map: rep(glassT, Math.round(w / 2.2), 1) }); glassM.push(m); add(new THREE.PlaneGeometry(w - 1, 2.1), m, 0, 5.1, .03, false, q); } return q; };
  const wB = wall(FW, 0, Z0, 0, true); wall(FW, 0, Z1, Math.PI, true); const wL = wall(FD, -HX, ZC, Math.PI / 2, false), wR = wall(FD, HX, ZC, -Math.PI / 2, false);
  // hastiales
  for (const s of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(Z0, HW - .02); for (let i = 0; i <= 30; i++) { const z = Z0 + FD * i / 30; q.lineTo(z, roofY(z) + .1); } q.lineTo(Z1, HW - .02); q.closePath(); const m = add(new THREE.ShapeGeometry(q), std(0xd9d2c1, { side: THREE.DoubleSide, roughness: .95 }), s * HX, 0, 0, false); m.rotation.y = -Math.PI / 2; }
  // cubierta curva de chapa, correas y arcos de madera laminada
  const chapa = tex(64, 64, (g, w, h) => { g.fillStyle = '#eeeae0'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(60,60,60,.35)'); q.addColorStop(.3, 'rgba(255,255,255,.2)'); q.addColorStop(.7, 'rgba(0,0,0,.02)'); q.addColorStop(1, 'rgba(60,60,60,.35)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  { const g = new THREE.PlaneGeometry(FW, 1, 1, 40), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = Z0 + (a.getY(i) + .5) * FD; a.setXYZ(i, a.getX(i), roofY(z) + .32, z); } g.computeVertexNormals(); add(g, std(0xffffff, { map: rep(chapa, 90, 1), side: THREE.DoubleSide, roughness: .85 }), 0, 0, 0, false); }
  const madera = std(0xc98f52, { roughness: .62 }), acero = std(0x9aa3a8, { roughness: .4, metalness: .6 }), oscuro = std(0x23282c, { roughness: .6 });
  { const q = new THREE.Shape(), N = 36; for (let i = 0; i <= N; i++) { const z = Z0 + FD * i / N; q[i ? 'lineTo' : 'moveTo'](z, roofY(z) + .2); } for (let i = N; i >= 0; i--) { const z = Z0 + FD * i / N; q.lineTo(z, roofY(z) - .55); } q.closePath(); const g = new THREE.ExtrudeGeometry(q, { depth: .24, bevelEnabled: false }); g.rotateY(-Math.PI / 2); inst(g, madera, 7, (i, d) => { d.position.set(-24.3 + i * 8.1 + .12, 0, 0); }, false); }
  inst(box(.36, HW, .4), madera, 14, (i, d) => d.position.set(-24.3 + (i % 7) * 8.1, HW / 2, i < 7 ? Z0 + .2 : Z1 - .2), false);
  inst(box(FW, .16, .12), std(0xb9b4a6), 9, (i, d) => { const z = Z0 + FD * (i + 1) / 10; d.position.set(0, roofY(z) + .18, z); }, false);
  const cielo = lit(0xffffff); add(box(FW - 3, .06, 2.3), cielo, 0, PEAK + .1, ZC, false);
  // focos LED
  const led = lit(0xffffff); const LP = []; for (const z of [-5.2, 5.2]) for (let i = 0; i < 6; i++) LP.push([-20.25 + i * 8.1, z]);
  inst(box(2.6, .12, .5), oscuro, 12, (i, d) => d.position.set(LP[i][0], 8.7, LP[i][1]), false); inst(box(2.45, .03, .4), led, 12, (i, d) => d.position.set(LP[i][0], 8.62, LP[i][1]), false);
  inst(new THREE.CylinderGeometry(.015, .015, 1, 5), oscuro, 24, (i, d) => { const [x, z] = LP[i >> 1], t = roofY(z) - 8.7; d.position.set(x + (i % 2 ? 1 : -1), 8.7 + t / 2, z); d.scale.y = t; }, false);

  // ---- grada ----
  const ROW = 6, GZ = 13.1, TR = .95, RI = .46, hormigon = std(0xb8b2a6, { roughness: .95 });
  for (let r = 0; r < ROW; r++) add(box(44, .7 + r * RI, TR), hormigon, 0, (.7 + r * RI) / 2, GZ + TR * (r + .5));
  add(box(44, .06, .06), std(0xffd23f), 0, .73, GZ, false);
  const col = c => new THREE.Color(c), seats = []; for (let r = 0; r < ROW; r++) for (let i = 0; i < 78; i++) { const x = -21.4 + i * .556; if ([-11, 0, 11].some(p => Math.abs(x - p) < .75)) continue; seats.push([x, r]); }
  const sg = new THREE.Shape(); sg.moveTo(-.2, 0); sg.lineTo(.22, 0); sg.lineTo(.22, .4); sg.lineTo(.15, .4); sg.lineTo(.13, .08); sg.lineTo(-.2, .06); sg.closePath(); const sG = new THREE.ExtrudeGeometry(sg, { depth: .46, bevelEnabled: false }); sG.translate(0, 0, -.23); sG.rotateY(-Math.PI / 2);
  const V = col('#157a47'), A = col('#ffd23f'); inst(sG, std(0xffffff, { roughness: .5 }), seats.length, (k, d) => { const [x, r] = seats[k]; d.position.set(x, .78 + r * RI, GZ + TR * (r + .55)); const m = Math.floor((x + 22) / 5.5); return (m + r) % 5 === 0 ? A : V; });
  inst(box(1.3, RI / 2, .4), std(0xcfc9bb), 3 * ROW, (i, d) => { const r = i % ROW; d.position.set([-11, 0, 11][Math.floor(i / ROW)], .7 + r * RI + RI / 4, GZ + TR * (r + .8)); });
  // barandilla
  inst(new THREE.CylinderGeometry(.03, .03, 1, 8), acero, 23, (i, d) => d.position.set(-22 + i * 2, 1.2, GZ - .04)); for (const y of [1.25, 1.68]) { const b = add(new THREE.CylinderGeometry(.028, .028, 44, 8), acero, 0, y, GZ - .04); b.rotation.z = Math.PI / 2; }
  // público
  const gente = seats.filter(() => rnd() < .46), ropa = ['#1f7d4a', '#ffd23f', '#f2f2f2', '#2f6fa8', '#c0392f', '#33383d', '#e48b3a', '#7fa8c9'].map(col), piel = ['#f0c4a0', '#c98a5e', '#8d5636', '#e9b48f'].map(col), pelo = ['#3a2416', '#17120f', '#c08f47', '#6b3d1d'].map(col), S0 = gente.map(() => [(rnd() - .5) * .08, .9 + rnd() * .16, rnd()]);
  const at = (k, d, y, z) => { const [x, r] = gente[k]; d.position.set(x + S0[k][0], .78 + r * RI + y * S0[k][1], GZ + TR * (r + .55) + z); };
  const publico = [inst(new THREE.CapsuleGeometry(.17, .3, 4, 10), std(0xffffff, { roughness: .9 }), gente.length, (k, d) => { at(k, d, .38, .02); return ropa[Math.floor(rnd() * 8)]; }), inst(new THREE.SphereGeometry(.125, 14, 10), std(0xffffff, { roughness: .8 }), gente.length, (k, d) => { at(k, d, .82, 0); return piel[Math.floor(rnd() * 4)]; }), inst(new THREE.SphereGeometry(.135, 14, 8, 0, 6.29, 0, 1.6), std(0xffffff, { roughness: .95 }), gente.length, (k, d) => { at(k, d, .845, .025); d.rotation.x = .35; return pelo[Math.floor(rnd() * 4)]; }), inst(box(.34, .13, .42), std(0xffffff, { roughness: .9 }), gente.length, (k, d) => { at(k, d, .14, -.2); return ropa[5]; })];

  // ---- vallas ----
  const mt = VALLAS.map(q => tex(1024, 236, (g, w, h) => pintaValla(g, w, h, q)));
  let mi = 0; const valla = (x, z, ry) => { const m = std(0xffffff, { map: mt[mi++ % 8], roughness: .5 }), o = add(box(3.55, .82, .08), [oscuro, oscuro, oscuro, oscuro, m, oscuro], x, .44, z); o.rotation.y = ry; };
  for (let i = 0; i < 12; i++) valla(-19.8 + i * 3.6, 12.75, Math.PI);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) valla(s * 23.4, -9 + i * 3.6, -s * Math.PI / 2);

  // ---- porterías 3 × 2 ----
  const rayas = tex(32, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d3202c' : '#ffffff'; g.fillRect(0, i * 32, w, 32); } });
  const porteria = s => { const q = new THREE.Group(); q.position.x = s * 20; q.rotation.y = s > 0 ? 0 : Math.PI; G.add(q); const pm = std(0xffffff, { map: rep(rayas, 1, 1.25), roughness: .4 }), lm = std(0xffffff, { map: rep(rayas, 1, 1.9), roughness: .4 });
    for (const z of [-1.54, 1.54]) { add(box(.08, 2.08, .08), pm, .04, 1.04, z, true, q); add(new THREE.CylinderGeometry(.025, .025, .8, 8).rotateZ(Math.PI / 2), acero, .44, 2.03, z, true, q); const b = add(new THREE.CylinderGeometry(.025, .025, 2.06, 8), acero, .96, 1.02, z, true, q); b.rotation.z = .13; add(new THREE.CylinderGeometry(.03, .03, 1.1, 8).rotateZ(Math.PI / 2), acero, .58, .03, z, true, q); }
    add(box(.08, .08, 3.16).rotateX(0), std(0xffffff), .04, 2.04, 0, true, q).visible = false; const t = add(box(.08, 3.16, .08), lm, .04, 2.04, 0, true, q); t.rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(.03, .03, 3.08, 8).rotateX(Math.PI / 2), acero, 1.1, .03, 0, true, q);
    const P = [], n = 24, bx = y => .83 + (1.1 - .83) * (1 - y / 2.03); for (let i = 0; i <= n; i++) { const z = -1.54 + 3.08 * i / n; P.push(.06, 2.03, z, .83, 2.03, z, .83, 2.03, z, 1.1, .03, z); } for (let i = 0; i <= 16; i++) { const y = .03 + 2 * i / 16; P.push(bx(y), y, -1.54, bx(y), y, 1.54); for (const z of [-1.54, 1.54]) P.push(.06, y, z, bx(y), y, z); } for (let i = 1; i < 7; i++) { const x = .06 + .77 * i / 6; P.push(x, 2.03, -1.54, x, 2.03, 1.54); for (const z of [-1.54, 1.54]) P.push(x, 2.03, z, x + .24 * i / 6, .03, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }))); };
  porteria(1); porteria(-1);

  // ---- redes de protección tras las porterías ----
  const malla = tex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = 'rgba(20,40,30,.9)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); });
  for (const s of [-1, 1]) { const o = add(new THREE.PlaneGeometry(24, 5.4), new THREE.MeshBasicMaterial({ map: rep(malla, 200, 45), transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }), s * 24.1, 3.4, 0, false); o.rotation.y = Math.PI / 2; add(new THREE.CylinderGeometry(.03, .03, 24, 6).rotateX(Math.PI / 2), acero, s * 24.1, 6.1, 0, false); }

  // ---- canastas plegadas, espalderas, puertas, banquillos, mesa ----
  for (const s of [-1, 1]) { const q = new THREE.Group(); q.position.set(s * 25.2, 7.1, 0); q.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; G.add(q); const t = tex(256, 150, (g, w, h) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b2430'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.strokeRect(92, 66, 72, 56); }); const b = add(box(1.8, 1.05, .05), std(0xffffff, { map: t }), 0, 0, 0, false, q); b.rotation.x = 1.0; const a = add(new THREE.TorusGeometry(.225, .02, 8, 24), std(0xe8622c), 0, -.55, .1, false, q); a.rotation.x = .45; for (const x of [-.6, .6]) { const c = add(new THREE.CylinderGeometry(.035, .035, 3.2, 8), acero, x, 1.4, -.3, false, q); c.rotation.x = -.12; } }
  const esp = (x) => { for (const dx of [-.45, .45]) add(box(.07, 2.6, .12), madera, x + dx, 1.4, Z0 + .28); inst(new THREE.CylinderGeometry(.022, .022, .9, 8).rotateZ(Math.PI / 2), madera, 13, (i, d) => d.position.set(x, .3 + i * .19, Z0 + .32)); }; for (let i = 0; i < 6; i++) esp(-24.5 + i * 1.02); for (let i = 0; i < 6; i++) esp(19.3 + i * 1.02);
  const banq = (s) => { const x = s * 7.5; add(box(5, .08, .42), std(s < 0 ? 0xffd23f : 0xf2f4f7), x, .46, -12.7); add(box(5, .42, .06), std(s < 0 ? 0xffd23f : 0xf2f4f7), x, .78, -12.92); for (const d of [-2.2, 0, 2.2]) add(box(.07, .46, .4), oscuro, x + d, .23, -12.7); for (let i = 0; i < 4; i++) { add(new THREE.CylinderGeometry(.035, .035, .22, 10), std([0x3fa7d6, 0xffffff][i % 2], { roughness: .3 }), x + 2.9 + i * .1, .11, -12.6 + (i % 2) * .1); } }; banq(-1); banq(1);
  add(box(2.6, .06, .75), std(0xe9e2d2), 0, .76, -12.6); add(box(2.6, .7, .04), std(0x12613a), 0, .4, -12.25); for (const x of [-.8, 0, .8]) { add(box(.42, .06, .42), oscuro, x, .46, -13.2); add(box(.42, .45, .05), oscuro, x, .72, -13.42); }
  { const a = std(0x1c6fb0), v = lit(0x4be08a); for (const x of [-15.6, 15.6]) { add(box(1.9, 2.3, .1), std(0xb3292c, { roughness: .5 }), x, 1.15, Z0 + .16); add(box(.03, 2.3, .12), oscuro, x, 1.15, Z0 + .17); for (const d of [-.45, .45]) add(box(.6, .05, .08), acero, x + d, 1.05, Z0 + .26); add(box(.62, .26, .06), v, x, 2.62, Z0 + .12, false); } }
  add(new THREE.CylinderGeometry(.09, .09, .5, 14), std(0xd3202c, { roughness: .35 }), 13.9, 1.15, Z0 + .24);
  // tableta de equipos: escudo textual grande en el hastial y marcador electrónico en el otro
  const rot = tex(2048, 512, (g, w, h) => { g.clearRect(0, 0, w, h); escudo(g, 20, 12, 392); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#12613a'; g.font = '800 300px "Barlow Condensed", sans-serif'; g.fillText('ZONA 14', 500, 190); g.fillStyle = '#1b2430'; cabe(g, 'CIUDAD DEPORTIVA', 1180, 150); g.fillText('CIUDAD DEPORTIVA', 506, 400); });
  { const o = add(new THREE.PlaneGeometry(15, 3.75), new THREE.MeshStandardMaterial({ map: rot, transparent: true, roughness: .9 }), HX - .05, 4.5, 0, false); o.rotation.y = -Math.PI / 2; }
  // escudos a los lados del marcador
  { const e = tex(420, 512, g => { g.clearRect(0, 0, 420, 512); escudo(g, 4, 2, 412); }); for (const z of [-6.2, 6.2]) { const o = add(new THREE.PlaneGeometry(2.3, 2.8), new THREE.MeshStandardMaterial({ map: e, transparent: true, roughness: .8 }), -HX + .06, 4.7, z, false); o.rotation.y = Math.PI / 2; } }
  const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 420; const mtx = new THREE.CanvasTexture(mc); mtx.colorSpace = THREE.SRGBColorSpace;
  function marcador(l = 0, v = 0, t = '20:00', p = 1) { const g = mc.getContext('2d'); g.fillStyle = '#0b0f0d'; g.fillRect(0, 0, 1024, 420); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 62px "Barlow Condensed", sans-serif'; g.fillStyle = '#fff'; g.fillText('LOCAL', 190, 60); g.fillText('VISITANTE', 834, 60); g.fillText('PERIODO ' + p, 512, 340); g.font = '800 210px "Barlow Condensed", sans-serif'; g.fillStyle = '#ffd23f'; g.fillText(l, 190, 210); g.fillText(v, 834, 210); g.fillStyle = '#ff5140'; g.font = '800 170px "Barlow Condensed", sans-serif'; g.fillText(t, 512, 190); g.fillStyle = '#4be08a'; for (let i = 0; i < 5; i++) for (const x of [110, 754]) { g.globalAlpha = i < 2 ? 1 : .2; g.beginPath(); g.arc(x + i * 40, 350, 13, 0, 7); g.fill(); } g.globalAlpha = 1; mtx.needsUpdate = true; }
  marcador(2, 1, '12:34'); { const o = add(box(5.6, 2.35, .2), [oscuro, oscuro, oscuro, oscuro, lit(0xffffff, { map: mtx }), oscuro], -HX + .2, 4.6, 0, false); o.rotation.y = Math.PI / 2; }

  // ---- balón (talla 4, 20 cm) ----
  const bt = tex(512, 256, (g, w, h) => { g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h); for (const [x, y] of [[64, 60], [192, 60], [320, 60], [448, 60], [0, 190], [128, 190], [256, 190], [384, 190], [512, 190]]) { g.fillStyle = (x / 64 + y) % 4 < 2 ? '#157a47' : '#ffb81c'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; g.lineTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32); } g.fill(); } });
  const balon = add(new THREE.SphereGeometry(.1, 32, 20), std(0xffffff, { map: bt, roughness: .35 }), 0, .1, 0);

  // ---- luz ----
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe2cba4, 1.8); G.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2.0); sol.position.set(-9, 26, -7); sol.target.position.set(0, 0, 2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -27, right: 27, top: 20, bottom: -20, near: 5, far: 45 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 5; G.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight(0xdfeaff, .7); relleno.position.set(14, 10, 18); G.add(relleno);
  // manchas de sol que entran por las ventanas
  const ray = tex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; for (let i = 0; i < 2; i++) g.fillRect(20 + i * 112, 16, 100, h - 32); });
  const soles = []; for (let i = 0; i < 6; i++) { const g = new THREE.PlaneGeometry(6.4, 3.2); g.rotateX(-Math.PI / 2); g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, .5, 0)); const o = add(g, new THREE.MeshBasicMaterial({ map: ray, color: 0xffd9a0, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false }), -20.2 + i * 8.1, .012, -6.2, false); o.receiveShadow = false; soles.push(o); }
  function luz(noche) { hemi.intensity = noche ? 1.05 : 1.8; hemi.color.set(noche ? 0xdfe8ff : 0xffffff); sol.color.set(noche ? 0xf3f7ff : 0xfff1dc); sol.intensity = noche ? 2.3 : 2.0; relleno.intensity = noche ? .45 : .7; for (const m of glassM) m.color.set(noche ? 0x16233a : 0xf2f7f8); cielo.color.set(noche ? 0x1a2740 : 0xffffff); led.color.set(noche ? 0xffffff : 0xfffaf0); for (const o of soles) o.visible = !noche; }
  luz(false);
  return { asientos: gente.map(([x, r], k) => [x, .74 + r * RI, GZ + TR * (r + .55) - .1, Math.PI / 2, S0[k][2], 1]), grupo: G, pintar, luz, marcador, balon, suelo: floor, publico: v => publico.forEach(o => o.visible = v), limites: { x: HX - .8, z0: Z0 + .8, z1: Z1 - .8, techo: 9.6 } };
}
