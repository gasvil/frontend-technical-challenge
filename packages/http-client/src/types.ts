import type { HttpClientError } from './errors/http-client-error';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type HttpHeaders = Record<string, string>;

export type HttpQueryParams = Record<string, string | number | boolean | undefined | null>;

export interface HttpRequestConfig {
  headers?: HttpHeaders;
  params?: HttpQueryParams;
  timeout?: number;
  signal?: AbortSignal;
  /** Optional key to track loading state per operation (e.g. "accounts.list") */
  requestKey?: string;
}

export interface HttpAdapterRequest extends HttpRequestConfig {
  method: HttpMethod;
  url: string;
  body?: unknown;
}

export interface HttpResponse<T> {
  data: T;
  status: number;
  statusText: string;
  headers: HttpHeaders;
}

/**
 * Transport adapter contract that decouples HttpClient from the underlying HTTP implementation.
 */
export interface HttpAdapter {
  request<T>(request: HttpAdapterRequest): Promise<HttpResponse<T>>;
}

export interface HttpInterceptors {
  onRequest?: (
    request: HttpAdapterRequest,
  ) => HttpAdapterRequest | Promise<HttpAdapterRequest>;
  onResponse?: <T>(response: HttpResponse<T>) => HttpResponse<T> | Promise<HttpResponse<T>>;
  onError?: (error: HttpClientError) => HttpClientError | Promise<HttpClientError>;
}

export interface HttpClientConfig {
  baseURL: string;
  headers?: HttpHeaders;
  timeout?: number;
  interceptors?: HttpInterceptors;
  /** Optional custom adapter; defaults to the built-in HTTP transport adapter */
  adapter?: HttpAdapter;
}

export type HttpErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'CANCELLED_ERROR'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'CLIENT_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

export interface HttpClientErrorOptions {
  code: HttpErrorCode;
  status?: number;
  message: string;
  details?: unknown;
  originalError?: unknown;
}

export interface LoadingState {
  /** True while at least one request is in flight */
  readonly isLoading: boolean;
  /** Total number of active in-flight requests */
  readonly pendingCount: number;
  /** Per-key active loading flags */
  readonly keys: Readonly<Record<string, boolean>>;
}

export type LoadingListener = (state: LoadingState) => void;

export type Unsubscribe = () => void;

export interface HttpClient {
  get<T>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>>;
  post<TResponse, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<TResponse>>;
  put<TResponse, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<TResponse>>;
  delete<T>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>>;
  request<T>(request: HttpAdapterRequest): Promise<HttpResponse<T>>;
  /** Returns an immutable snapshot of the current loading state */
  getLoadingState(): LoadingState;
  /** Subscribes to loading state changes and returns an unsubscribe callback */
  subscribe(listener: LoadingListener): Unsubscribe;
  /** Returns true if at least one request with the given key is in flight */
  isKeyLoading(requestKey: string): boolean;
}
