/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  displayName: 'auth-lib',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: {
          module: 'commonjs',
          target: 'es2021',
          moduleResolution: 'node',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          verbatimModuleSyntax: false,
          types: ['jest', 'node'],
        },
      },
    ],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  moduleNameMapper: {
    '^@vrushali/data$': '<rootDir>/../data/src/index.ts',
    '^@vrushali/auth$': '<rootDir>/src/index.ts',
  },
};
