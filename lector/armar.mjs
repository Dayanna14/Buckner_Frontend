// Arma public/lector/worker.js. Se corre a mano solo si cambia algo de esta carpeta o la versión del lector:
//   node lector/armar.mjs
// onnxruntime-web trae varios motores: se usa el que solo necesita WebAssembly, que pesa la mitad.
import { build } from 'esbuild';
import { copyFileSync } from 'node:fs';

await build({
  entryPoints: ['lector/worker.mjs'], outfile: 'public/lector/worker.js', bundle: true, format: 'esm', minify: true, target: 'es2022',
  alias: { 'onnxruntime-web': './node_modules/onnxruntime-web/dist/ort.wasm.min.mjs' },
  legalComments: 'eof', logLevel: 'info',
});
for (const [de, a] of [
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.wasm'],
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.mjs'],
  ['zxing-wasm/dist/reader/zxing_reader.wasm', 'zxing_reader.wasm'],
  ['pdfjs-dist/build/pdf.worker.min.mjs', 'pdf.worker.min.mjs'],
]) copyFileSync('node_modules/' + de, 'public/lector/' + a);
