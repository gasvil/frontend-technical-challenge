import axios, { type AxiosInstance, type AxiosResponse } from 'axios';
import {
  HttpClientError,
  mapHttpStatusToErrorCode,
  normalizeUnknownError,
} from '../errors/http-client-error';
import type {
  HttpAdapter,
  HttpAdapterRequest,
  HttpClientErrorOptions,
  HttpHeaders,
  HttpResponse,
} from '../types';

export interface AxiosAdapterConfig {
  baseURL?: string;
  headers?: HttpHeaders;
  timeout?: number;
}

/**
 * Internal Axios-backed implementation of HttpAdapter.
 * Never exposed in the public API surface so transport can be replaced without breaking changes.
 */
export class AxiosHttpAdapter implements HttpAdapter {
  private readonly instance: AxiosInstance;

  constructor(config: AxiosAdapterConfig) {
    this.instance = axios.create({
      baseURL: config.baseURL,
      headers: config.headers,
      timeout: config.timeout,
    });
  }

  public async request<T>(request: HttpAdapterRequest): Promise<HttpResponse<T>> {
    try {
      const response = await this.instance.request<T>({
        method: request.method,
        url: request.url,
        data: request.body,
        headers: request.headers,
        params: request.params,
        timeout: request.timeout,
        signal: request.signal,
      });

      return {
        data: response.data,
        status: response.status,
        statusText: response.statusText,
        headers: normalizeHeaders(response.headers),
      };
    } catch (error) {
      throw normalizeAxiosError(error);
    }
  }
}

function normalizeHeaders(rawHeaders: AxiosResponse['headers']): HttpHeaders {
  const normalized: HttpHeaders = {};
  if (!rawHeaders) {
    return normalized;
  }

  for (const [key, value] of Object.entries(rawHeaders)) {
    if (typeof value === 'string') {
      normalized[key.toLowerCase()] = value;
    } else if (Array.isArray(value)) {
      normalized[key.toLowerCase()] = value.join(', ');
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      normalized[key.toLowerCase()] = String(value);
    }
  }

  return normalized;
}

function normalizeAxiosError(error: unknown): HttpClientError {
  const buildError = (options: Omit<HttpClientErrorOptions, 'originalError'>): HttpClientError =>
    new HttpClientError({
      ...options,
      originalError: error,
    });

  if (axios.isCancel(error) || (axios.isAxiosError(error) && error.code === 'ERR_CANCELED')) {
    return buildError({
      code: 'CANCELLED_ERROR',
      message: 'Request was cancelled',
    });
  }

  if (!axios.isAxiosError(error)) {
    return normalizeUnknownError(error);
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return buildError({
      code: 'TIMEOUT_ERROR',
      message: error.message || 'Request timed out',
    });
  }

  if (error.response) {
    const { status, statusText, data } = error.response;
    const fallbackMessage = statusText
      ? `Request failed with status ${status} (${statusText})`
      : `Request failed with status ${status}`;

    return buildError({
      code: mapHttpStatusToErrorCode(status),
      status,
      message: extractErrorMessage(data, fallbackMessage),
      details: data,
    });
  }

  if (error.request || error.code === 'ERR_NETWORK') {
    return buildError({
      code: 'NETWORK_ERROR',
      message: error.message || 'Network error: unable to reach the server',
    });
  }

  return normalizeUnknownError(error);
}

const ERROR_MESSAGE_KEYS = ['message', 'error'] as const;

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null) {
    const record = data as Record<string, unknown>;
    for (const key of ERROR_MESSAGE_KEYS) {
      const value = record[key];
      if (typeof value === 'string' && value.trim().length > 0) {
        return value;
      }
    }
  }

  return fallback;
}
