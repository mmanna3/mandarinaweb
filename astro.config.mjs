// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';

const COMPAT = fileURLToPath(new URL('./node_modules/@dimforge/rapier3d-compat/dist/', import.meta.url));

/**
 * El motor de física trae su programa (3 MB) escrito como texto adentro del JavaScript. Al compilar, se lo saca a un archivo
 * .wasm aparte: pesa menos y el navegador lo va preparando mientras baja. En desarrollo queda como viene.
 */
const fisicaAparte = () => ({
  name: 'fisica-aparte',
  apply: /** @type {const} */ ('build'),
  /** @param {string} codigo @param {string} id */
  transform(codigo, id) {
    if (!id.includes('rapier3d-compat') || !id.split('?')[0].endsWith('rapier.mjs')) return;
    let veces = 0;
    const code = codigo.replace(/\w+\.toByteArray\("AGFzb[A-Za-z0-9+/=]+"\)\.buffer/, () => (veces++, '__rapierWasm'));
    if (veces !== 1) throw new Error('Cambió la forma en que Rapier trae su .wasm: revisar fisicaAparte en astro.config.mjs');
    return { code: `import __rapierWasm from ${JSON.stringify(`${COMPAT}rapier_wasm3d_bg.wasm?url`)};\n${code}`, map: null };
  },
});

/** Con PRUEBAS=1 la web compilada deja a mano `cuarto`, `gajos`, etc., igual que en desarrollo (ver README). */
const pruebas = process.env.PRUEBAS === '1' || process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
  site: 'https://mandarinaextrema.com.ar',
  devToolbar: { enabled: false },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss(), fisicaAparte()],
    define: { __PRUEBAS__: JSON.stringify(pruebas), __COMPILADO__: JSON.stringify(new Date().toISOString()) },
  },
  experimental: {
    fonts: [
      {
        provider: fontProviders.google(),
        name: 'Reenie Beanie',
        cssVariable: '--font-birome',
        weights: ['400'],
        styles: ['normal'],
        subsets: ['latin'],
      },
      {
        provider: fontProviders.google(),
        name: 'Rock Salt',
        cssVariable: '--font-tiza',
        weights: ['400'],
        styles: ['normal'],
        subsets: ['latin'],
      },
      {
        provider: fontProviders.google(),
        name: 'Archivo Narrow',
        cssVariable: '--font-archivo',
        weights: ['400', '600', '700'],
        styles: ['normal'],
        subsets: ['latin'],
      },
      { // la de imprenta, para leer cómodo (lectura.ts)
        provider: fontProviders.google(),
        name: 'Literata',
        cssVariable: '--font-lectura',
        weights: ['400', '500'],
        styles: ['normal'],
        subsets: ['latin'],
      },
      {
        provider: fontProviders.google(),
        name: 'Cinzel',
        cssVariable: '--font-cinzel',
        weights: ['600'],
        styles: ['normal'],
        subsets: ['latin'],
      },
    ],
  },
});