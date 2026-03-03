import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    exclude: ['node_modules', 'e2e/**/*', '.next/**/*'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: [
        'src/shared/api/**/*.{ts,tsx}',
        'src/features/**/api/**/*.ts',
      ],
      thresholds: {
        lines: 80,
        branches: 80,
        functions: 80,
        statements: 80,
      },
      exclude: [
        'src/**/__tests__/**',
        'e2e/**/*',
        'src/test/**/*',
        '.next/**/*',
        '**/*.d.ts',
        '**/*.config.{js,cjs,mjs,ts}',
        'src/**/index.ts',
        'src/shared/api/client.ts',
        'src/shared/api/error-codes.ts',
        'src/shared/api/auth-session.ts',
        'src/shared/hooks/use-basic-data.ts',
        'src/features/**/api/schemas.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
