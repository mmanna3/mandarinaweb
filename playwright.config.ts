import { defineConfig } from "@playwright/test";

const ci = !!process.env.CI;
// En integración continua no hay placa de video: el cuarto se dibuja por software, muy despacio. Por eso los tiempos largos y la ventana chica.
export default defineConfig({
  testDir: "pruebas/navegador",
  timeout: ci ? 360_000 : 90_000,
  expect: { timeout: ci ? 150_000 : 20_000 },
  workers: ci ? 1 : 2,
  fullyParallel: true,
  retries: ci ? 1 : 0,
  forbidOnly: ci,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // En la compu se usa el Chrome instalado; en integración continua, el que baja Playwright.
    channel: process.env.NAVEGADOR ?? (ci ? undefined : "chrome"),
    baseURL: "http://localhost:4330",
    viewport: ci ? { width: 960, height: 540 } : { width: 1280, height: 720 },
    screenshot: "only-on-failure",
    launchOptions: { args: ci || process.platform !== "darwin" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : ["--use-angle=metal", "--ignore-gpu-blocklist"] },
  },
  webServer: {
    command: "npx astro build --outDir .pruebas && npx astro preview --outDir .pruebas --port 4330",
    env: { PRUEBAS: "1" },
    url: "http://localhost:4330",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
