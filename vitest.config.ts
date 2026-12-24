import { defineConfig } from "vitest/config";

export default defineConfig({
  define: { __PRUEBAS__: "false", __COMPILADO__: JSON.stringify("2026-01-01T12:00:00Z") },
  test: { include: ["pruebas/unidad/**/*.test.ts"] },
});
