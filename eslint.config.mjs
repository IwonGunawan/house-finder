import nx from '@nx/eslint-plugin';

const eslintConfig = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist', '**/out-tsc'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            // web talks to the API over HTTP only: it must never reach the
            // database, source adapters, or the monitoring engine (single SQLite writer).
            {
              sourceTag: 'scope:web',
              onlyDependOnLibsWithTags: ['type:shared', 'type:domain'],
            },
            {
              sourceTag: 'scope:api',
              onlyDependOnLibsWithTags: [
                'type:shared',
                'type:domain',
                'type:data',
                'type:adapter',
                'type:engine',
              ],
            },
            {
              sourceTag: 'type:shared',
              onlyDependOnLibsWithTags: ['type:shared'],
            },
            {
              sourceTag: 'type:domain',
              onlyDependOnLibsWithTags: ['type:shared', 'type:domain'],
            },
            {
              sourceTag: 'type:data',
              onlyDependOnLibsWithTags: [
                'type:shared',
                'type:domain',
                'type:data',
              ],
            },
            {
              sourceTag: 'type:adapter',
              onlyDependOnLibsWithTags: [
                'type:shared',
                'type:domain',
                'type:adapter',
              ],
            },
            {
              sourceTag: 'type:engine',
              onlyDependOnLibsWithTags: [
                'type:shared',
                'type:domain',
                'type:adapter',
                'type:data',
                'type:engine',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    // Override or add rules here
    rules: {},
  },
];

export default eslintConfig;
