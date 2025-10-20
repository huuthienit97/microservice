module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended'
  ],
  root: true,
  env: {
    node: true,
    es2022: true,
    jest: true,
  },
  ignorePatterns: [
    '.eslintrc.js', 
    'dist/', 
    'node_modules/', 
    'coverage/',
    'prisma/generated/',
    '*.d.ts'
  ],
  rules: {
    // TypeScript specific rules
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': [
      'error', 
      { 
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true
      }
    ],
    '@typescript-eslint/no-var-requires': 'error',

    // General ESLint rules
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'prefer-const': 'error',
    'no-var': 'error',
    'eqeqeq': ['error', 'always'],
    'no-throw-literal': 'error',
    'no-async-promise-executor': 'error',
    'no-constant-condition': 'error',
    'no-duplicate-imports': 'error',
    'no-empty-function': 'error',
    'no-eval': 'error',
    'dot-notation': 'error',
    'no-param-reassign': ['error', { props: false }],
    'no-useless-return': 'error',
    'prefer-template': 'error',
    'spaced-comment': ['error', 'always'],
  },
  overrides: [
    {
      files: ['*.test.ts', '*.spec.ts'],
      env: {
        jest: true,
      },
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/explicit-function-return-type': 'off',
        'no-magic-numbers': 'off',
      }
    },
    {
      files: ['prisma/seed.ts', 'scripts/*.ts'],
      rules: {
        'no-console': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
      }
    }
  ]
};