import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } }, // lets tests use the same "@/..." imports as the app
  test: { include: ["**/*.test.ts"], exclude: ["node_modules/**", ".next/**"] },
});
