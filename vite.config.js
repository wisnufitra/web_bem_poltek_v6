import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Migrasi dari Create React App (react-scripts, tidak lagi dipelihara). Nama variabel lingkungan TETAP REACT_APP_*
// agar `.env.local`, skrip uji, dan kode aplikasi (process.env.REACT_APP_*) tidak perlu diubah.
const ENV_KEYS = [
  'REACT_APP_RECAPTCHA_SITE_KEY',
  'REACT_APP_APPCHECK_DEBUG_TOKEN',
  'REACT_APP_USE_EMULATORS',
  'REACT_APP_EMU_FIRESTORE_PORT',
  'REACT_APP_EMU_AUTH_PORT',
  'REACT_APP_GAS_GATEWAY_URL',
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');       // .env* + variabel proses berawalan REACT_APP_
  const define = {
    'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : mode),
    'process.env.PUBLIC_URL': JSON.stringify(''),
  };
  ENV_KEYS.forEach((k) => { define[`process.env.${k}`] = JSON.stringify(env[k] ?? process.env[k] ?? ''); });

  return {
    plugins: [react()],
    define,
    publicDir: 'public',
    server: { port: 3000, open: false },
    preview: { port: 4173 },
    build: {
      outDir: process.env.BUILD_PATH || 'build',        // sama dengan "public": "build" di firebase.json
      emptyOutDir: true,
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      // Jangkauan browser mirip konfigurasi lama (iOS Safari 13+, Chrome/Edge 80+, Firefox 78+)
      target: ['chrome80', 'edge88', 'firefox78', 'safari13'],
    },
  };
});
