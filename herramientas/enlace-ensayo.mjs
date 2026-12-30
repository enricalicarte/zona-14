// Escribe el enlace privado para hacer compras de mentira con la tienda cerrada y una clave de prueba de Stripe (sk_test_…)
// Uso: node herramientas/enlace-ensayo.mjs <archivo con la clave maestra>
import fs from 'node:fs'; import { codigoEnsayo } from '../tienda/nucleo.js';
const C = JSON.parse(fs.readFileSync(new URL('../tienda/catalogo.json', import.meta.url), 'utf8')); console.log(`${C.direccion}/guias/?ensayo=${codigoEnsayo(fs.readFileSync(process.argv[2], 'utf8').trim())}`);
