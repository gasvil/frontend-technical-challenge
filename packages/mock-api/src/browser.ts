import { setupWorker } from 'msw/browser';
import { createHandlers, type MockHandlersOptions } from './handlers';

export function createMockWorker(options?: MockHandlersOptions) {
  return setupWorker(...createHandlers(options));
}

export { resetMockData } from './data/fixtures';
