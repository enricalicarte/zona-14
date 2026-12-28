// Un jugador posado a medida: movimiento base + brazos y mirada puestos a mano. Todo en metros del avatar, mirando a +X, izquierda = -Z
import * as THREE from 'three';
import { crearPersonaje } from '/home/claude/src/zona14-motor-3d/avatares/fuente/personajes.js';
import { aimBone, V } from '/home/claude/src/zona14-motor-3d/avatares/fuente/avatar.js';
import { CARAS } from '/home/claude/src/zona14-motor-3d/avatares/fuente/caras.js';
import { cabeza, clavi } from '/home/claude/src/zona14-motor-3d/avatares/fuente/portero.js';
const wp = (p, b) => p.bones[b].getWorldPosition(V(0, 0, 0));
export const E = 1.55;
Object.assign(CARAS, { chulo: ['', [0, 1.05, .12, 0, .2, -.25, 0, .32]], gritazo: ['', [1.22, .05, .2, 0, -.04, .15, 0, .9]], risa: ['', [1.15, 1.05, .34, 0, .1, .7, 0, 0]], alucina: ['', [1.35, -.12, -.3, 0, -.24, 1.5, .35, 0]], llanto: ['', [0, -1.15, -.05, 0, .3, .5, 1.25, 0]], duda: ['', [0, -.35, -.25, 0, .02, .9, .35, 0]] });
// posturas que se repiten
export const POSE = {
  cabeza: { brazoI: { cabeza: 1, m: [-.02, .15, .13], c: [.3, 1, .1], d: [-.1, -.6, .8], p: [0, -1, 0] }, brazoD: { cabeza: 1, m: [-.02, .15, .13], c: [.3, 1, .1], d: [-.1, -.6, .8], p: [0, -1, 0] } },
  chist: { brazoD: { cabeza: 1, m: [.125, .03, -.09], c: [.1, .5, -1], d: [.02, -.12, 1], p: [-.3, -1, 0], k: 'indice' } },
  cruzados: { brazoI: { m: [.215, -.17, -.245], c: [.15, 1, -.5], d: [.05, -1, .12], p: [-1, 0, .1], k: 'puno' }, brazoD: { m: [.255, -.14, -.205], c: [.15, 1, -.5], d: [.05, -1, .15], p: [-1, 0, .1], k: 'puno' } },
  protesta: { brazoI: { m: [.24, .33, -.12], c: [-.2, .3, -1], d: [.35, .9, .25], p: [.35, -.1, 1], k: 'abierta' }, brazoD: { m: [.24, .33, -.12], c: [-.2, .3, -1], d: [.35, .9, .25], p: [.35, -.1, 1], k: 'abierta' } },
  piensa: { brazoD: { cabeza: 1, m: [.105, .035, -.105], c: [.2, .5, -1], d: [.1, -.35, .9], p: [-1, -.3, 0], k: 'puno' }, brazoI: { m: [.2, -.2, -.27], c: [.1, 1, -.5], d: [.05, -1, .1], p: [-1, 0, 0], k: 'puno' } },
  morros: { brazoD: { cabeza: 1, m: [.075, .075, -.085], c: [.5, .6, -1], d: [-.15, -.2, 1], p: [-.5, -1, .1], k: 'puno' }, brazoI: { cabeza: 1, m: [.075, .075, -.085], c: [.5, .6, -1], d: [-.15, -.2, 1], p: [-.5, -1, .1], k: 'puno' } },
  jarras: { brazoI: { m: [.0, .08, -.36], c: [-.35, 1, 0], d: [.3, -.8, -.4], k: 'puno' }, brazoD: { m: [.0, .08, -.36], c: [-.35, 1, 0], d: [.3, -.8, -.4], k: 'puno' } }
};
/** ejes del pecho: delante, izquierda, arriba */
function pecho(p) { const l = wp(p, 'upperarm_l').sub(wp(p, 'upperarm_r')).normalize(), u = wp(p, 'neck_01').sub(wp(p, 'spine_01')).normalize(), f = l.clone().cross(u).normalize(); return { f, l, u: f.clone().cross(l).normalize() }; }
/** brazo a un punto: mano en M (mundo), codo empujado hacia C */
function brazo(p, sd, M, C, dedos) { const U = 'upperarm_' + sd, L = 'lowerarm_' + sd, H = 'hand_' + sd; clavi(p, sd, M.clone().sub(wp(p, U)).normalize(), 1); const S = wp(p, U), l1 = S.distanceTo(wp(p, L)), l2 = wp(p, L).distanceTo(wp(p, H)), d = M.clone().sub(S), D = Math.min(d.length(), (l1 + l2) * .995); d.normalize(); const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), c = C.clone().addScaledVector(d, -C.dot(d)).normalize(), codo = S.clone().addScaledVector(d, a).addScaledVector(c, h);
  aimBone(p, U, L, codo.clone().sub(S), 1); aimBone(p, L, H, S.clone().addScaledVector(d, D).sub(codo), 1); if (dedos) aimBone(p, H, 'middle_01_' + sd, dedos, 1); }
/** gira la mano alrededor del eje de los dedos para que la palma mire hacia `palma` */
function palmaA(p, sd, palma) { const h = p.bones['hand_' + sd], a = wp(p, 'hand_' + sd), e = wp(p, 'middle_01_' + sd).sub(a).normalize(), x = wp(p, 'index_01_' + sd).sub(wp(p, 'pinky_01_' + sd)).normalize(), n = e.clone().cross(x).multiplyScalar(sd === 'l' ? 1 : -1).normalize(), t = palma.clone().addScaledVector(e, -palma.dot(e)).normalize(); n.addScaledVector(e, -n.dot(e)).normalize(); const an = Math.atan2(n.clone().cross(t).dot(e), n.dot(t)), q = new THREE.Quaternion().setFromAxisAngle(e, an), pq = h.parent.getWorldQuaternion(new THREE.Quaternion()), wq = h.getWorldQuaternion(new THREE.Quaternion()); h.quaternion.copy(pq.invert().multiply(q.multiply(wq))); h.updateMatrixWorld(true); }
/** dedos: 'puno', 'abierta', 'indice' (señala) o nada */
function dedos(p, sd, k) { if (!k) return; for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (const n of [1, 2, 3]) { const b = p.bones[`${f}_0${n}_${sd}`]; if (!b) continue; b.quaternion.copy(p.restQ[b.name]); const cierra = k === 'puno' || (k === 'indice' && f !== 'index'); if (cierra && p.curl[b.name]) { const ax = new THREE.Vector3(p.curl[b.name].x, p.curl[b.name].y, p.curl[b.name].z).normalize(); b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax, f === 'thumb' ? .5 : [1.25, 1.6, 1.0][n - 1])); } } p.root.updateMatrixWorld(true); }
/**
 * o: opciones de crearPersonaje + { mov, t, cara, mira:[f,l,u] dirección de la mirada en ejes del pecho, incl: inclinación del tronco, gira, brazoI/brazoD: { m:[f,l,u] mano desde el hombro, c:[f,l,u] codo, d:[f,l,u] dedos, p:[..] palma, k: dedos } }
 */
export function figurin(o = {}) { if (o.pose) o = { ...POSE[o.pose], ...o };
  const P = crearPersonaje({ semilla: 0, ...o }), p = P.p; if (!p.curl && o.portero) p.curl = {}; P.expresion = null; P.haz(o.mov || 'quieto', { mezcla: 0 }); P.expresion = o.cara || 'tranquilo'; P._ex = P._ea = o.cara || 'tranquilo'; P.ponEn(o.t ?? 1.2); P._t = 1.2; P._et = 0; P._ex = P._ea = P.expresion; P._coloca();
  const g = new THREE.Group(), r = P.root; r.removeFromParent();
  for (const [b, x, y, z] of o.huesos || []) { const h = p.bones[b], a = pecho(p), q = new THREE.Quaternion(); for (const [ax, an] of [[a.l, x], [a.u, y], [a.f, z]]) if (an) q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, an)); const pq = h.parent.getWorldQuaternion(new THREE.Quaternion()), wq = h.getWorldQuaternion(new THREE.Quaternion()); h.quaternion.copy(pq.invert().multiply(q.multiply(wq))); r.updateMatrixWorld(true); }
  const a = pecho(p), ej = (v, w = a) => V(0, 0, 0).addScaledVector(w.f, v[0]).addScaledVector(w.l, v[1]).addScaledVector(w.u, v[2]);
  if (o.mira) { const c = wp(p, 'Head'); cabeza(p, c.clone().addScaledVector(ej(o.mira).normalize(), 6), 0, null, 1, 0); r.updateMatrixWorld(true); }
  for (const [k, sd] of [['brazoI', 'l'], ['brazoD', 'r']]) { const b = o[k]; if (!b) continue; const s = sd === 'l' ? 1 : -1, F = b.cabeza ? wp(p, 'Head') : wp(p, 'upperarm_' + sd), M = F.clone().add(ej([b.m[0], b.m[1] * s, b.m[2]])); brazo(p, sd, M, ej([b.c ? b.c[0] : 0, (b.c ? b.c[1] : 1) * s, b.c ? b.c[2] : -1]), b.d && ej([b.d[0], b.d[1] * s, b.d[2]])); if (b.p) palmaA(p, sd, ej([b.p[0], b.p[1] * s, b.p[2]])); dedos(p, sd, b.k); r.updateMatrixWorld(true); }
  r.updateMatrixWorld(true); const cab = wp(p, 'Head'), pel = wp(p, 'pelvis'); g.add(r); g.scale.setScalar(E * (o.esc || 1)); g.userData = { P, cab, pel, bal: P.balon ? P.balon.clone() : null, hueso: b => { g.updateMatrixWorld(true); return g.worldToLocal(wp(p, b)); } }; return g; }
