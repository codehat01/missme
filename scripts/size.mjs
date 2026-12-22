import { build } from "vite";
import { gzipSync } from "node:zlib";

const limit = 8 * 1024;
for (const entry of ["dist/index.js", "dist/react.js"]) {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    build: { write: false, lib: { entry, formats: ["es"] }, minify: true, rollupOptions: { external: ["react"] } }
  });
  const code = [result].flat()[0].output[0].code;
  const size = gzipSync(code).length;
  console.log(`${entry}: ${(size / 1024).toFixed(2)} KB gzipped`);
  if (size > limit) process.exitCode = 1;
}
