// Escribe el enlace privado para hacer compras de mentira con la tienda cerrada y una clave de prueba de Stripe (sk_test_…)
// Uso: node herramientas/enlace-ensayo.mjs <archivo con la clave maestra>   y con «cuenta» al final, el enlace para ver las descargas de la guía gratis
import fs from 'node:fs'; import { codigoEnsayo, codigoCuenta } from '../tienda/nucleo.js';
const C = JSON.parse(fs.readFileSync(new URL('../tienda/catalogo.json', import.meta.url), 'utf8')); const M = fs.readFileSync(process.argv[2], 'utf8').trim(); console.log(process.argv[3] === 'cuenta' ? `${C.direccion}/api/cuenta?c=${codigoCuenta(M)}` : `${C.direccion}/guias/?ensayo=${codigoEnsayo(M)}`);
