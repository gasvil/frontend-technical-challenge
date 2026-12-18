import { AxiosHttpAdapter } from '../adapters/axios-adapter';
import { normalizeUnknownError } from '../errors/http-client-error';
import { LoadingTracker } from '../state/loading-tracker';
import type {
  HttpAdapter,
  HttpAdapterRequest,
  HttpClient,
  HttpClientConfig,
  HttpHeaders,
  HttpInterceptors,
  HttpRequestConfig,
  HttpResponse,
  LoadingListener,
  LoadingState,
  Unsubscribe,
} from '../types';

export function createHttpClient(config: HttpClientConfig): HttpClient {
  return new DefaultHttpClient(config);
}

class DefaultHttpClient implements HttpClient {
  private readonly baseURL: string;
  private readonly adapter: HttpAdapter;
  private readonly defaultHeaders: HttpHeaders;
  private readonly defaultTimeout?: number;
  private readonly interceptors: HttpInterceptors;
  private readonly loadingTracker = new LoadingTracker();

  constructor(config: HttpClientConfig) {
    this.baseURL = config.baseURL;
    this.defaultHeaders = { ...config.headers };
    this.defaultTimeout = config.timeout;
    this.interceptors = config.interceptors ?? {};
    this.adapter =
      config.adapter ??
      new AxiosHttpAdapter({
        headers: this.defaultHeaders,
        timeout: this.defaultTimeout,
      });
  }

  public get<T>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'GET',
      url,
    });
  }

  public post<TResponse, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<TResponse>> {
    return this.request<TResponse>({
      ...config,
      method: 'POST',
      url,
      body,
    });
  }

  public put<TResponse, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: HttpRequestConfig,
  ): Promise<HttpResponse<TResponse>> {
    return this.request<TResponse>({
      ...config,
      method: 'PUT',
      url,
      body,
    });
  }

  public delete<T>(url: string, config?: HttpRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'DELETE',
      url,
    });
  }

  public async request<T>(rawRequest: HttpAdapterRequest): Promise<HttpResponse<T>> {
    let preparedRequest: HttpAdapterRequest = {
      ...rawRequest,
      url: resolveRequestUrl(this.baseURL, rawRequest.url),
      headers: {
        ...this.defaultHeaders,
        ...rawRequest.headers,
      },
      timeout: rawRequest.timeout ?? this.defaultTimeout,
    };

    const requestKey = preparedRequest.requestKey;
    this.loadingTracker.start(requestKey);

    try {
      if (this.interceptors.onRequest) {
        preparedRequest = await this.interceptors.onRequest(preparedRequest);
      }

      const rawResponse = await this.adapter.request<T>(preparedRequest);

      if (this.interceptors.onResponse) {
        return await this.interceptors.onResponse(rawResponse);
      }

      return rawResponse;
    } catch (error) {
      let normalizedError = normalizeUnknownError(error);

      if (this.interceptors.onError) {
        normalizedError = await this.interceptors.onError(normalizedError);
      }

      throw normalizedError;
    } finally {
      this.loadingTracker.end(requestKey);
    }
  }

  public getLoadingState(): LoadingState {
    return this.loadingTracker.getState();
  }

  public subscribe(listener: LoadingListener): Unsubscribe {
    return this.loadingTracker.subscribe(listener);
  }

  public isKeyLoading(requestKey: string): boolean {
    return this.loadingTracker.isKeyLoading(requestKey);
  }
}

const ABSOLUTE_URL_PATTERN = /^([a-z][a-z\d+\-.]*:)?\/\//i;

function resolveRequestUrl(baseURL: string, url: string): string {
  if (!baseURL || ABSOLUTE_URL_PATTERN.test(url)) {
    return url;
  }

  if (!url) {
    return baseURL;
  }

  return `${trimTrailingSlashes(baseURL)}/${trimLeadingSlashes(url)}`;
}

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

function trimLeadingSlashes(value: string): string {
  let start = 0;
  while (start < value.length && value[start] === '/') {
    start += 1;
  }
  return value.slice(start);
}
