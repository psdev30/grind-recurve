import { expect, afterEach } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';

expect.extend(matchers);

// Ensure DOM is reset between every test since vitest globals aren't enabled
// (so @testing-library/react cannot register cleanup automatically)
afterEach(() => {
  cleanup();
});

// CodeMirror uses ResizeObserver internally
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
