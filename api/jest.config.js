/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  displayName: 'api',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
      },
    ],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  moduleNameMapper: {
    '^@vrushali/data$': '<rootDir>/../libs/data/src/index.ts',
    '^@vrushali/auth$': '<rootDir>/../libs/auth/src/index.ts',
  },
};
