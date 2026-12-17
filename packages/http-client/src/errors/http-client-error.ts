import type { HttpClientErrorOptions, HttpErrorCode } from '../types';

/**
 * Normalized HTTP error exposed across all consumers regardless of the underlying transport.
 */
export class HttpClientError extends Error {
  public readonly code: HttpErrorCode;
  public readonly status?: number;
  public readonly details?: unknown;
  public readonly originalError?: unknown;

  constructor(options: HttpClientErrorOptions) {
    super(options.message);
    this.name = 'HttpClientError';
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
    this.originalError = options.originalError;

    // Preserve prototype chain across ESM/CJS compilation targets
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isHttpClientError(error: unknown): error is HttpClientError {
  return error instanceof HttpClientError;
}

export function mapHttpStatusToErrorCode(status: number): HttpErrorCode {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'VALIDATION_ERROR';
    default:
      if (status >= 400 && status < 500) {
        return 'CLIENT_ERROR';
      }
      if (status >= 500 && status < 600) {
        return 'SERVER_ERROR';
      }
      return 'UNKNOWN_ERROR';
  }
}

export function normalizeUnknownError(error: unknown): HttpClientError {
  if (isHttpClientError(error)) {
    return error;
  }

  const message =
    error instanceof Error && error.message ? error.message : 'An unexpected error occurred';

  return new HttpClientError({
    code: 'UNKNOWN_ERROR',
    message,
    originalError: error,
  });
}
