import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@gasvil/http-client': path.resolve(
        __dirname,
        '../../packages/http-client/src/index.ts',
      ),
      '@gasvil/mock-api': path.resolve(__dirname, '../../packages/mock-api/src/index.ts'),
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.spec.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
});
