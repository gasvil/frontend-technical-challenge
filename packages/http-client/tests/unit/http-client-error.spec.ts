import { describe, expect, it } from 'vitest';
import {
  HttpClientError,
  isHttpClientError,
  mapHttpStatusToErrorCode,
  normalizeUnknownError,
} from '../../src/errors/http-client-error';

describe('HttpClientError', () => {
  it('stores normalized metadata and preserves instanceof checks', () => {
    const cause = new Error('Underlying failure');
    const error = new HttpClientError({
      code: 'BAD_REQUEST',
      status: 400,
      message: 'Invalid account ID',
      details: { field: 'accountId' },
      originalError: cause,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(HttpClientError);
    expect(isHttpClientError(error)).toBe(true);
    expect(error.name).toBe('HttpClientError');
    expect(error.code).toBe('BAD_REQUEST');
    expect(error.status).toBe(400);
    expect(error.message).toBe('Invalid account ID');
    expect(error.details).toEqual({ field: 'accountId' });
    expect(error.originalError).toBe(cause);
  });

  it('returns false in isHttpClientError for non-HttpClientError values', () => {
    expect(isHttpClientError(new Error('plain'))).toBe(false);
    expect(isHttpClientError({ code: 'BAD_REQUEST' })).toBe(false);
    expect(isHttpClientError(null)).toBe(false);
  });
});

describe('mapHttpStatusToErrorCode', () => {
  it.each([
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [422, 'VALIDATION_ERROR'],
    [418, 'CLIENT_ERROR'],
    [429, 'CLIENT_ERROR'],
    [500, 'SERVER_ERROR'],
    [503, 'SERVER_ERROR'],
    [302, 'UNKNOWN_ERROR'],
  ] as const)('maps HTTP status %i to %s', (status, expectedCode) => {
    expect(mapHttpStatusToErrorCode(status)).toBe(expectedCode);
  });
});

describe('normalizeUnknownError', () => {
  it('returns the same instance when given an HttpClientError', () => {
    const original = new HttpClientError({ code: 'NOT_FOUND', status: 404, message: 'Missing' });
    expect(normalizeUnknownError(original)).toBe(original);
  });

  it('wraps a standard Error preserving its message and original reference', () => {
    const original = new Error('Boom');
    const normalized = normalizeUnknownError(original);

    expect(normalized).toBeInstanceOf(HttpClientError);
    expect(normalized.code).toBe('UNKNOWN_ERROR');
    expect(normalized.message).toBe('Boom');
    expect(normalized.originalError).toBe(original);
  });

  it('uses fallback message for an Error with empty message or non-Error values', () => {
    const emptyError = new Error('');
    expect(normalizeUnknownError(emptyError).message).toBe('An unexpected error occurred');

    const stringError = normalizeUnknownError('raw-failure');
    expect(stringError.code).toBe('UNKNOWN_ERROR');
    expect(stringError.message).toBe('An unexpected error occurred');
    expect(stringError.originalError).toBe('raw-failure');
  });
});
