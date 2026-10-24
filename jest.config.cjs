// Jest standalone (menggantikan jest bawaan react-scripts). resetMocks=true meniru perilaku CRA:
// implementasi jest.fn() dikosongkan sebelum tiap tes (tes memasangnya ulang di beforeEach).
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['<rootDir>/src/**/*.test.{js,jsx,ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.js'],
  transform: { '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest' },
  moduleNameMapper: {
    '\\.(css|less|scss)$': 'identity-obj-proxy',
    '\\.(png|jpe?g|gif|svg|webp|ico)$': '<rootDir>/src/__mocks__/fileMock.js',
  },
  resetMocks: true,
  testPathIgnorePatterns: ['/node_modules/', '/tests/'],
};
