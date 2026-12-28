// El titular: líneas al mismo ancho, con volumen y contorno
const AC = /[ÁÉÍÓÚÑÜ]/;
export function titular(x, W, H, o) { const U = Math.min(W, H) / 720, L = o.lineas, an = (o.ancho || .9) * W, FU = `${o.cursiva === false ? '' : 'italic '}900 200px BC`; x.save(); x.font = FU; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.lineJoin = 'round'; x.miterLimit = 2;
  const cap = 200 * .7, filas = L.map(l => { const t = typeof l === 'string' ? l : l.t, m = x.measureText(t), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, k = Math.min(an * (l.w || 1) / w, (l.max || o.max || .2) * H / cap); return { t, k, w: w * k, l: m.actualBoundingBoxLeft * k, h: cap * k, c: l.c, ac: AC.test(t) }; });
  let y = 0; const gap = (o.gap ?? .026) * H; filas.forEach((f, i) => { if (i) y += gap + (f.ac ? f.h * .17 : 0); y += f.h; f.y = y; }); const alto = y, cx = (o.x ?? .5) * W, y0 = (o.y ?? .05) * H + (filas[0].ac ? filas[0].h * .16 : 0);
  x.translate(cx, y0 + alto / 2); x.rotate((o.giro ?? -3) * Math.PI / 180); x.translate(0, -alto / 2);
  const pon = (f, fn) => { x.save(); x.translate((o.alin === 'izq' ? -an / 2 : -f.w / 2) + f.l, f.y); x.scale(f.k, f.k); fn(f); x.restore(); }, P = Math.round(15 * U);
  // halo oscuro para despegar del fondo
  x.shadowColor = o.halo || 'rgba(0,0,0,.55)'; x.shadowBlur = 46 * U; for (const f of filas) pon(f, () => { x.lineWidth = 26 * U / f.k; x.strokeStyle = o.canto; x.strokeText(f.t, 0, 0); }); x.shadowBlur = 0; x.shadowColor = 'transparent';
  for (const f of filas) { for (let i = P; i >= 0; i--) pon(f, () => { x.lineWidth = 17 * U / f.k; x.strokeStyle = x.fillStyle = o.canto; x.strokeText(f.t, i * .45 / f.k, i / f.k); }); }
  for (const f of filas) pon(f, () => { const g = x.createLinearGradient(0, -cap, 0, 0), c = f.c || o.color; g.addColorStop(0, c[0]); g.addColorStop(.45, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillText(f.t, 0, 0); });
  x.restore(); return { alto: y0 + alto }; }
