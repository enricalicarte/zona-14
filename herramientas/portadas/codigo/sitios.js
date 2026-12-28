// Los escenarios de la ciudad deportiva, con su público
import * as THREE from 'three';
import { crearCampo } from '/home/claude/juego/src/campo.js';
import { crearStreet } from '/home/claude/juego/src/street.js';
import { crearPabellon } from '/home/claude/juego/src/pabellon.js';
import { cargaFiguras } from '/home/claude/juego/src/figuras.js';
let PUB = null; const hechos = {};
export async function sitio(k = 'campo1', hora = 'noche') { const id = k + hora; if (hechos[id]) return hechos[id]; PUB ||= await cargaFiguras(THREE); const esc = new THREE.Scene(), pu = [];
  if (k === 'sala') { const e = 1.35, g = new THREE.Group(); esc.add(g); const s = crearPabellon(THREE, g); g.rotation.y = Math.PI; s.grupo.scale.setScalar(e); s.balon.visible = false; s.publico(false); g.updateMatrixWorld(true); const q = new THREE.Group(); g.add(q); pu.push(PUB.publico(q, s.asientos.map(([x, y, z, ...r]) => [x * e, y * e, z * e, ...r]), { lejos: 200 })); esc.background = new THREE.Color('#1a2420'); return hechos[id] = { esc, exp: 1.0, sala: s, actualiza(t, a, c, f) { pu.forEach(p => { p.actualiza?.(t, a, c, f); }); } }; }
  if (k === 'nada') { esc.background = new THREE.Color('#0a1512'); esc.add(new THREE.HemisphereLight('#9fc0ff', '#ffb978', 1.5)); return hechos[id] = { esc, exp: 1 }; }
  const f = crearCampo(THREE, esc, { sitio: k === 'street' ? 'campo1' : k, ambiente: hora, briznas: 60000, sombra: 2048 }); let st = null; if (k === 'street') { st = crearStreet(THREE, esc, f); f.grupo.traverse(q => q); }
  for (const { grada, sitios } of f.asientos()) if (sitios.length) { const q = new THREE.Group(); f.grupo.add(q); pu.push(PUB.publico(q, sitios, { lejos: 200 })); } f.sinMunecos();
  return hechos[id] = { esc, exp: f.exposicion, campo: f, st, actualiza(t, a, c, fo) { f.actualiza(t, a, c, fo); pu.forEach(p => p.actualiza?.(t, a, c, fo)); } }; }
