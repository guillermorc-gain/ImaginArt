// Hace web/motivos.json: los dibujos de los temas (Fluent Emoji de Microsoft, MIT), para que estén sin conexión.
// Uso: npm i --no-save @iconify-json/fluent-emoji-flat && node herramientas/motivos.mjs [carpeta con node_modules]
import fs from 'node:fs';
import path from 'node:path';
const raiz = path.resolve(import.meta.dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(process.argv[2] || raiz, 'node_modules/@iconify-json/fluent-emoji-flat/icons.json')));
const { TODOS_LOS_DIBUJOS } = await import(path.join(raiz, 'web/js/motivos.js'));
const res = {}; const faltan = [];
for (const n of TODOS_LOS_DIBUJOS()) { const i = d.icons[n] || d.icons[d.aliases?.[n]?.parent]; if (i) res[n] = i.body; else faltan.push(n); }
fs.writeFileSync(path.join(raiz, 'web/motivos.json'), JSON.stringify(res));
console.log(Object.keys(res).length, 'dibujos. No están:', faltan.join(' '));
