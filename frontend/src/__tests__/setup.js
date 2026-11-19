import '@testing-library/jest-dom';

// Mock i18n so utility modules that import it don't fail in jsdom
vi.mock('../i18n', () => ({
  default: {
    language: 'en',
    t: (key) => {
      const map = {
        'common.units.hrs': 'h',
        'common.units.mins': 'm',
      };
      return map[key] ?? key;
    },
  },
}));

// Silence console.error noise from React in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (typeof args[0] === 'string' && args[0].includes('Warning:')) return;
    originalError(...args);
  };
});
afterAll(() => {
  console.error = originalError;
});
