# `@gasvil/http-client`

Librería HTTP reutilizable, tipada y agnóstica a frameworks escrita en TypeScript. Estandariza el consumo de servicios REST (`GET`, `POST`, `PUT`, `DELETE`), la normalización de errores (`HttpClientError`) y el seguimiento de estados de carga concurrentes (`LoadingState`), ocultando el transporte interno detrás del contrato `HttpAdapter`.

- **Formatos:** ESM (`dist/index.js`), CommonJS (`dist/index.cjs`), declaraciones TypeScript (`.d.ts` / `.d.cts`) y _sourcemaps_.
- **Sin dependencias de framework:** compatible con Vue, Angular, React o entornos sin framework.
- **Sin acoplamiento al transporte:** ningún tipo de Axios se expone en la API pública.

---

## Instalación

### Desde GitHub Packages

1. Configura el registro para el scope `@gasvil` en el `.npmrc` de tu proyecto (o en tu `~/.npmrc`):

```ini
@gasvil:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

2. Exporta un token de GitHub con permiso `read:packages`:

```bash
export NODE_AUTH_TOKEN=ghp_tu_token_aqui
```

3. Instala el paquete:

```bash
pnpm add @gasvil/http-client
# o
npm install @gasvil/http-client
```

### Desde un tarball (`.tgz`)

Si descargaste el artifact `gasvil-http-client-package` desde GitHub Actions o generaste el archivo localmente con `pnpm pack:lib`:

```bash
pnpm add ./gasvil-http-client-1.1.0.tgz
```

---

## Inicio rápido

```ts
import { createHttpClient, isHttpClientError } from '@gasvil/http-client';

export const httpClient = createHttpClient({
  baseURL: '/api',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    'X-Bank-Channel': 'web-portal',
  },
  interceptors: {
    onRequest: (request) => ({
      ...request,
      headers: {
        ...request.headers,
        'X-Correlation-Id': crypto.randomUUID(),
      },
    }),
    onResponse: (response) => response,
    onError: (error) => {
      // Punto central para telemetría o enriquecimiento de errores
      return error;
    },
  },
});

// GET con query params y requestKey
const { data: items } = await httpClient.get<Item[]>('/items', {
  params: { active: true },
  requestKey: 'items.list',
});

// POST con tipado de respuesta y payload
const created = await httpClient.post<Item, CreateItemPayload>(
  '/items',
  { name: 'Alpha', category: 'core' },
  { requestKey: 'items.create' },
);

// PUT
await httpClient.put<Item, Partial<CreateItemPayload>>(`/items/${created.data.id}`, {
  category: 'extra',
});

// DELETE
await httpClient.delete(`/items/${created.data.id}`);
```

---

## Cancelación de peticiones (`AbortController`)

Todas las operaciones aceptan `signal?: AbortSignal`. Al abortar una petición, el error se normaliza con código `CANCELLED_ERROR`:

```ts
const controller = new AbortController();

const request = httpClient.get<Item[]>('/items', {
  signal: controller.signal,
  requestKey: 'items.list',
});

controller.abort();

try {
  await request;
} catch (error) {
  if (isHttpClientError(error) && error.code === 'CANCELLED_ERROR') {
    // Petición cancelada intencionalmente
  }
}
```

---

## Manejo de errores

Cualquier fallo de transporte, timeout, cancelación, respuesta HTTP `4xx`/`5xx` o error inesperado en interceptores se normaliza a una instancia de `HttpClientError`:

```ts
try {
  await httpClient.get('/items/missing');
} catch (error) {
  if (isHttpClientError(error)) {
    console.error(error.code, error.status, error.message, error.details);
  }
}
```

### Propiedades de `HttpClientError`

| Propiedad       | Tipo                  | Descripción                                                  |
| :-------------- | :-------------------- | :----------------------------------------------------------- |
| `code`          | `HttpErrorCode`       | Código semántico normalizado.                                |
| `message`       | `string`              | Mensaje extraído del backend (`message`/`error`) o fallback. |
| `status`        | `number \| undefined` | Código de estado HTTP (cuando hubo respuesta).               |
| `details`       | `unknown`             | Cuerpo de error original devuelto por el servidor.           |
| `originalError` | `unknown`             | Error original capturado para diagnóstico.                   |

### Códigos `HttpErrorCode`

| Código             | Origen / Estado HTTP         |
| :----------------- | :--------------------------- |
| `BAD_REQUEST`      | `400`                        |
| `UNAUTHORIZED`     | `401`                        |
| `FORBIDDEN`        | `403`                        |
| `NOT_FOUND`        | `404`                        |
| `CONFLICT`         | `409`                        |
| `VALIDATION_ERROR` | `422`                        |
| `CLIENT_ERROR`     | Otros `4xx`                  |
| `SERVER_ERROR`     | `5xx`                        |
| `TIMEOUT_ERROR`    | `ECONNABORTED` / `ETIMEDOUT` |
| `CANCELLED_ERROR`  | `AbortSignal` / cancelación  |
| `NETWORK_ERROR`    | Sin respuesta / fallo de red |
| `UNKNOWN_ERROR`    | Cualquier otro error         |

---

## Estado de carga agnóstico

El cliente mantiene un rastreador Pub-Sub con conteo de referencias global (`pendingCount`) y por `requestKey`, emitiendo _snapshots_ inmutables (`Object.freeze`):

```ts
const unsubscribe = httpClient.subscribe((state) => {
  console.log({
    isLoading: state.isLoading,
    pendingCount: state.pendingCount,
    isListLoading: Boolean(state.keys['items.list']),
  });
});

// Lectura puntual
const current = httpClient.getLoadingState();
const loadingList = httpClient.isKeyLoading('items.list');

// Al destruir el componente o servicio
unsubscribe();
```

---

## Adaptador de transporte personalizado

Puedes reemplazar el transporte por defecto (Axios) inyectando cualquier implementación de `HttpAdapter`. El cliente resuelve `baseURL` con `url`, fusiona los `headers` por defecto y aplica los `interceptors` antes de invocar al adaptador:

```ts
import { createHttpClient, type HttpAdapter } from '@gasvil/http-client';

const customAdapter: HttpAdapter = {
  async request(req) {
    const response = await fetch(req.url, {
      method: req.method,
      headers: req.headers,
      body: req.body ? JSON.stringify(req.body) : undefined,
      signal: req.signal,
    });

    return {
      data: await response.json(),
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
    };
  },
};

const client = createHttpClient({
  baseURL: 'https://api.example.com',
  adapter: customAdapter,
});
```

---

## Referencia rápida de la API pública

### `createHttpClient(config: HttpClientConfig): HttpClient`

- **`baseURL`** (`string`, requerido): URL base resuelta contra cada petición relativa (las URLs absolutas `http://` o `https://` se respetan sin cambios).
- **`headers`** (`Record<string, string>`, opcional): encabezados por defecto fusionados con los de cada petición.
- **`timeout`** (`number`, opcional): tiempo máximo en milisegundos.
- **`interceptors`** (`HttpInterceptors`, opcional): hooks `onRequest`, `onResponse` y `onError` (síncronos o asíncronos).
- **`adapter`** (`HttpAdapter`, opcional): adaptador de transporte personalizado.

### Métodos de `HttpClient`

- `get<T>(url, config?)`
- `post<TResponse, TBody = unknown>(url, body?, config?)`
- `put<TResponse, TBody = unknown>(url, body?, config?)`
- `delete<T>(url, config?)`
- `request<T>(request)`
- `getLoadingState(): LoadingState`
- `subscribe(listener: LoadingListener): Unsubscribe`
- `isKeyLoading(requestKey: string): boolean`

### `HttpRequestConfig`

- `headers?: HttpHeaders`
- `params?: Record<string, string | number | boolean | undefined | null>`
- `timeout?: number`
- `signal?: AbortSignal`
- `requestKey?: string`

---

## Repositorio y cambios

- Repositorio: <https://github.com/gasvil/frontend-technical-challenge>
- Historial de versiones: [CHANGELOG.md](https://github.com/gasvil/frontend-technical-challenge/blob/main/packages/http-client/CHANGELOG.md)
