import type { Page } from "@playwright/test";
import { entrar, expect, test } from "./ayuda";

// Todas las X, tocadas con el mouse: si algo queda encima (aunque sea invisible), la prueba falla.
const boton = (page: Page, nombre: string) => page.getByRole("button", { name: nombre, exact: true });
const enter = (nombre: string) => (page: Page) => boton(page, nombre).press("Enter");

const X: { que: string; abrir: (page: Page) => Promise<unknown>; cierra: string; cerrada: string }[] = [
  { que: "letras", abrir: enter("Letras"), cierra: "Volver a la habitación", cerrada: ".letras" },
  { que: "una letra", abrir: async (page) => { await enter("Letras")(page); await boton(page, "Leer Frases y fresas").click(); }, cierra: "Dejar la hoja en el piso", cerrada: ".cuaderno" },
  { que: "reproductor", abrir: enter("Escuchar"), cierra: "Volver a la habitación", cerrada: ".reproductor" },
  { que: "discos", abrir: async (page) => { await enter("Escuchar")(page); await boton(page, "Escuchar otra").click(); }, cierra: "Volver a la habitación", cerrada: ".discoteca" },
  { que: "un disco", abrir: async (page) => { await enter("Escuchar")(page); await boton(page, "Escuchar otra").click(); await boton(page, "Ver Alien, 2021").click(); }, cierra: "Ver los otros discos", cerrada: ".estuche" },
  { que: "foto", abrir: (page) => page.locator(".objeto--foto").first().press("Enter"), cierra: "Volver a la habitación", cerrada: ".foto" },
  { que: "bollo", abrir: enter("Desarrugar un bollo de papel"), cierra: "Volver a hacerlo un bollo", cerrada: ".bollo" },
  { que: "celular", abrir: enter("Mirar el celular"), cierra: "Volver a la habitación", cerrada: ".celular" },
  { que: "escritos", abrir: enter("Abrir el libro de escritos"), cierra: "Volver a la habitación", cerrada: ".escritos" },
];
for (const { que, abrir, cierra, cerrada } of X) test(`la X cierra: ${que}`, async ({ page }) => {
  await entrar(page);
  await abrir(page);
  await expect(page.locator(cerrada)).toBeVisible();
  await boton(page, cierra).click({ timeout: 15_000 });
  await expect(page.locator(cerrada)).toHaveCount(0);
});

test("con algo abierto, lo que queda atrás no se puede tocar", async ({ page }) => {
  await entrar(page);
  await enter("Letras")(page);
  await expect(page.locator(".gajos")).toHaveCSS("pointer-events", "none");
});
