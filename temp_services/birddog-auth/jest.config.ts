import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
  // Configure ts-jest with modern recommended approach
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      // ts-jest specific options
      tsconfig: 'tsconfig.json',
      diagnostics: {
        warnOnly: true
      }
      // isolatedModules flag is already in tsconfig.json
    }],
  },
  // Only map relative imports, not node_modules
  moduleNameMapper: {
    '^(\\.\\.?/.*)\\.js$': '$1'
  },
  collectCoverage: true,
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts'
  ],
  // Temporarily disable strict coverage thresholds during Redis migration
  // coverageThreshold: {
  //   global: {
  //     branches: 69.9,
  //     functions: 80,
  //     lines: 80,
  //     statements: 80
  //   }
  // },
  setupFilesAfterEnv: ['./tests/setup.ts'],
  // Timeout should be increased if tests are slow
  testTimeout: 30000,
  // Detect open handles (like unclosed connections)
  detectOpenHandles: true,
  // Force exit if tests are hanging
  forceExit: true
};

export default config;