// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://mandarinaextrema.com.ar',
  devToolbar: { enabled: false },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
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
        name: 'Covered By Your Grace',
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