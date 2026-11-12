import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Windows ini gagal spawn fork worker kadang-kadang (spawn UNKNOWN / OOM):
    // pakai threads dan jalankan berkas satu per satu.
    pool: 'threads',
    fileParallelism: false,
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});