// Pone en cada página del PDF el correo de quien lo compró, en pequeño, abajo y en el centro. No bloquea nada: quita las ganas de reenviarlo a un grupo
// tonos.json dice, página a página, si el borde de abajo es claro (1) u oscuro (0). Lo escribe el taller de las guías cuando cambian los PDF
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'; import fs from 'node:fs';
const TONOS = JSON.parse(fs.readFileSync(new URL('./tonos.json', import.meta.url), 'utf8')), CLARO = rgb(.93, .95, .9), OSCURO = rgb(.2, .32, .26), limpio = t => t.replace(/[^\x20-\x7e\xa1-\xff]/g, '?').slice(0, 90);
export async function sella(pdf, correo, guia) { const d = await PDFDocument.load(pdf, { updateMetadata: false }), f = await d.embedFont(StandardFonts.Helvetica), t = limpio(`Copia de ${correo}`), tono = TONOS[guia] || '';
  d.getPages().forEach((p, i) => { const { width: W } = p.getSize(); let s = 7, w = f.widthOfTextAtSize(t, s); if (w > W * .8) { s *= W * .8 / w; w = W * .8; } p.drawText(t, { x: (W - w) / 2, y: 5.5, size: s, font: f, color: tono[i] === '0' ? CLARO : OSCURO }); });
  return Buffer.from(await d.save({ useObjectStreams: false, updateFieldAppearances: false })); }
