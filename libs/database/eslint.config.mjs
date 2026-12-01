import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...baseConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: ['{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}'],
          // @prisma/client is imported only by the generated client (gitignored,
          // so invisible to Nx). better-sqlite3 is a peer of the Prisma adapter
          // and is loaded by it at runtime, never imported by our code.
          ignoredDependencies: ['@prisma/client', 'better-sqlite3'],
        },
      ],
    },
    languageOptions: {
      parser: await import('jsonc-eslint-parser'),
    },
  },
  {
    ignores: ['**/out-tsc'],
  },
];

export default eslintConfig;
