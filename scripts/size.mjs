import { build } from "vite";
import { gzipSync } from "node:zlib";

const cases = [
  ["plain with dust", 'export { missme } from "./dist/index.js"', 7],
  ["react with dust", 'export { MissMe } from "./dist/react.js"', 7],
  ["react with ice", 'export { MissMe } from "./dist/react.js"; export { ice } from "./dist/index.js"', 8.5],
  ["everything", 'export * from "./dist/index.js"; export { MissMe as Component } from "./dist/react.js"', 10]
];
for (const [name, code, limit] of cases) {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [{ name: "entry", resolveId: id => (id === "entry" ? process.cwd().replaceAll("\\", "/") + "/entry.js" : null), load: id => (id.endsWith("/entry.js") ? code : null) }],
    build: { write: false, minify: true, rollupOptions: { input: "entry", external: ["react"], preserveEntrySignatures: "strict", output: { format: "es" } } }
  });
  const size = gzipSync([result].flat()[0].output[0].code).length / 1024;
  console.log(`${name}: ${size.toFixed(2)} KB gzipped (limit ${limit})`);
  if (size > limit) process.exitCode = 1;
}
