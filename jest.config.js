/**
 * Workspace-Level Jest Configuration
 * 
 * Monorepo configuration cho microservice project
 * Cursor Test Explorer sẽ sử dụng config này
 */

module.exports = {
  projects: [
    // Storage Service
    // {
    //   displayName: 'storage-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/storage-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.tsx?$': ['ts-jest', {
    //       tsconfig: './services/storage-service/tsconfig.test.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/types/**',
    //     '!<rootDir>/src/app.ts',
    //     '!<rootDir>/src/routes/docs/**'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 100,
    //       functions: 100,
    //       lines: 100,
    //       statements: 100
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
    //   maxWorkers: '50%',
    //   detectOpenHandles: false,
    //   clearMocks: true,
    //   resetMocks: true,
    //   restoreMocks: true,
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1'
    //   },
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
    //   transformIgnorePatterns: [
    //     'node_modules/(?!ali-oss)'
    //   ]
    // },
    
    // Blog Service
    // {\
    //   displayName: 'blog-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/blog-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.ts$': ['ts-jest', {
    //       tsconfig: './services/blog-service/tsconfig.test.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/**/*.test.ts',
    //     '!<rootDir>/src/**/*.spec.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/types/**'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 100,
    //       functions: 100,
    //       lines: 100,
    //       statements: 100
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
    //   maxWorkers: 1,
    //   clearMocks: true,
    //   resetMocks: true,
    //   restoreMocks: true,
    //   detectOpenHandles: false,
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1'
    //   }
    // },

    // User Service
    // {
    //   displayName: 'user-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/user-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.tsx?$': ['ts-jest', {
    //       tsconfig: './services/user-service/tsconfig.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/types/**'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 100,
    //       functions: 100,
    //       lines: 100,
    //       statements: 100
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/utils/setup.ts'],
    //   detectOpenHandles: false,
    //   clearMocks: true,
    //   restoreMocks: true,
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1',
    //     '^@shared/(.*)$': '<rootDir>/../../packages/shared/src/$1'
    //   },
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
    //   transformIgnorePatterns: ['node_modules/(?!(.*\\.mjs$))']
    // },

    // Auth Service
    {
      displayName: 'auth-service',
      preset: 'ts-jest',
      testEnvironment: 'node',
      rootDir: './services/auth-service',
      roots: ['<rootDir>/tests', '<rootDir>/src'],
      testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
      transform: {
        '^.+\\.tsx?$': ['ts-jest', {
          tsconfig: './services/auth-service/tsconfig.test.json',
          isolatedModules: true,
          diagnostics: false
        }]
      },
      collectCoverageFrom: [
        '<rootDir>/src/**/*.ts',
        '!<rootDir>/src/**/*.d.ts',
        '!<rootDir>/src/index.ts',
        '!<rootDir>/src/types/**'
      ],
      coverageThreshold: {
        global: {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100
        }
      },
      coverageDirectory: '<rootDir>/coverage',
      setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
      detectOpenHandles: false,
      clearMocks: true,
      restoreMocks: true,
      moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
        '^@shared/(.*)$': '<rootDir>/../../packages/shared/src/$1'
      },
      moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node']
    },

    // Eggymon Challenge Service
    // {
    //   displayName: 'eggymon-challenge-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/eggymon-challenge-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.tsx?$': ['ts-jest', {
    //       tsconfig: './services/eggymon-challenge-service/tsconfig.test.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/types/**',
    //     '!<rootDir>/src/routes/docs/**',
    //     '!<rootDir>/src/app.ts'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 100,
    //       functions: 100,
    //       lines: 100,
    //       statements: 100
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
    //   detectOpenHandles: false,
    //   clearMocks: true,
    //   resetMocks: true,
    //   restoreMocks: true,
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1'
    //   },
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node']
    // },

    // PPoint Service
    // {
    //   displayName: 'ppoint-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/ppoint-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.tsx?$': ['ts-jest', {
    //       tsconfig: './services/ppoint-service/tsconfig.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/config/**'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 70,
    //       functions: 70,
    //       lines: 70,
    //       statements: 70
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
    //   detectOpenHandles: false,
    //   clearMocks: true,
    //   restoreMocks: true,
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1',
    //     '^@shared/(.*)$': '<rootDir>/../../packages/shared/src/$1'
    //   },
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node']
    // },

    // Wallet Service
    // {
    //   displayName: 'wallet-service',
    //   preset: 'ts-jest',
    //   testEnvironment: 'node',
    //   rootDir: './services/wallet-service',
    //   roots: ['<rootDir>/tests', '<rootDir>/src'],
    //   testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    //   transform: {
    //     '^.+\\.tsx?$': ['ts-jest', {
    //       tsconfig: './services/wallet-service/tsconfig.json',
    //       isolatedModules: true,
    //       diagnostics: false
    //     }]
    //   },
    //   collectCoverageFrom: [
    //     '<rootDir>/src/**/*.ts',
    //     '!<rootDir>/src/**/*.d.ts',
    //     '!<rootDir>/src/index.ts',
    //     '!<rootDir>/src/config/**'
    //   ],
    //   coverageThreshold: {
    //     global: {
    //       branches: 70,
    //       functions: 70,
    //       lines: 70,
    //       statements: 70
    //     }
    //   },
    //   coverageDirectory: '<rootDir>/coverage',
    //   setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
    //   detectOpenHandles: false,
    //   clearMocks: true,
    //   restoreMocks: true,
    //   moduleNameMapper: {
    //     '^@/(.*)$': '<rootDir>/src/$1',
    //     '^@shared/(.*)$': '<rootDir>/../../packages/shared/src/$1'
    //   },
    //   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node']
    // }
  ],
  
  // Global settings
  collectCoverage: false, // Enable only when running coverage
  coverageReporters: ['text', 'lcov', 'html'],
  verbose: true
};

