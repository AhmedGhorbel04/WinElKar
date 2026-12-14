import { defineConfig, globalIgnores } from 'eslint/config'
import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'
export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/dist/**',
    '**/next-env.d.ts',
    '**/.turbo/**',
    '**/.expo/**',
    '**/test-results/**',
    '**/playwright-report/**',
    'skills/**',
    'data/skills/**',
    '.*/*/**',
    'packages/database/src/schema.ts',
  ]),
  ...next,
  ...ts,
  {
    settings: { next: { rootDir: 'apps/web/' } },
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
])
