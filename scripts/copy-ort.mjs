// Copies the ONNX Runtime files the captions page loads at runtime into public/ort,
// so they are served from our own site in the same version as package.json.
import { copyFileSync, mkdirSync } from "node:fs";

const from = "node_modules/onnxruntime-web/dist";
const to = "public/ort";
mkdirSync(to, { recursive: true });
for (const file of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  copyFileSync(`${from}/${file}`, `${to}/${file}`);
}
