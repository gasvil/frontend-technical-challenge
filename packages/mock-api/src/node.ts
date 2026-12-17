import { setupServer } from 'msw/node';
import { createHandlers, type MockHandlersOptions } from './handlers';

export function createMockServer(options?: MockHandlersOptions) {
  return setupServer(...createHandlers(options));
}

export { resetMockData } from './data/fixtures';
