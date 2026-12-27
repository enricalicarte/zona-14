// Separa el juego en una página ligera (juego/zona14.html) y su código (juego/zona14.js).
// Uso: node herramientas/parte-juego.mjs ruta/al/index.html-del-juego
import fs from 'node:fs'; import path from 'node:path'; const R = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'juego');
const h = fs.readFileSync(process.argv[2], 'utf8'), a = '<script type="module">', i = h.lastIndexOf(a), j = h.lastIndexOf('</script>'); if (i < 0 || j < i || h.length - i < 1e6) throw new Error('No encuentro el código del juego');
fs.writeFileSync(path.join(R, 'zona14.js'), h.slice(i + a.length, j)); fs.writeFileSync(path.join(R, 'zona14.html'), h.slice(0, i) + '<script type="module" src="zona14.js"></script>' + h.slice(j + 9)); for (const f of ['zona14.html', 'zona14.js']) console.log(f, (fs.statSync(path.join(R, f)).size / 1e6).toFixed(2) + ' MB');
