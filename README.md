# Bank Frontend Platform — Monorepo

Reto técnico de **Frontend Platform Engineering** para un entorno bancario. Construye una librería HTTP reutilizable y agnóstica a frameworks (`@gasvil/http-client`) y demuestra su integración en dos aplicaciones consumidoras independientes (**Vue 3** y **Angular 21**) dentro de un monorepo con `pnpm workspaces`.

---

## Arquitectura general

```mermaid
flowchart TB
  subgraph Consumers["Aplicaciones consumidoras (apps/)"]
    A["@gasvil/accounts\nVue 3 + TypeScript + Vite\nTailwind CSS v4"]
    B["@gasvil/transactions\nAngular 21 (standalone, zoneless)\nTailwind CSS v4"]
  end

  subgraph Packages["Paquetes compartidos (packages/)"]
    L["@gasvil/http-client\nLibrería pública (ESM + CJS + .d.ts)\nHttpAdapter + LoadingTracker + HttpClientError"]
    M["@gasvil/mock-api (private)\nHandlers MSW v2 + DTOs bancarios\n(solo para desarrollo en apps/)"]
  end

  A --> L
  B --> L
  A -. "DEV only (msw/browser)" .-> M
  B -. "DEV only (msw/browser)" .-> M
```

### Estructura del monorepo

```text
frontend-technical-challenge/
├── .github/workflows/
│   ├── ci.yml                           # Pipeline CI (PRs): lint, tests, build y typecheck en paralelo
│   └── release.yml                      # Pipeline CD (main): Release Please, build, .tgz y GitHub Packages
├── apps/
│   ├── accounts/                        # Consumidor A (Vue 3 + Vite + Tailwind CSS v4)
│   │   ├── public/mockServiceWorker.js
│   │   ├── src/
│   │   │   ├── features/accounts/       # components/, composables/useAccounts.ts, services/, AccountsView.vue
│   │   │   ├── shared/                  # http-client.ts, composables/useHttpLoading.ts, utils/formatters.ts
│   │   │   ├── App.vue                  # Shell mínimo con indicador global de carga
│   │   │   └── main.ts                  # Bootstrap MSW (solo DEV) + montaje
│   │   └── tests/unit/                  # Vitest + happy-dom (useAccounts, useHttpLoading)
│   └── transactions/                    # Consumidor B (Angular 21 + Tailwind CSS v4)
│       ├── public/mockServiceWorker.js
│       └── src/
│           ├── app/features/transactions/ # components/, services/ (+ *.spec.ts), transactions-view.component.ts
│           ├── app/shared/              # http-client.token.ts, http-loading.service.ts, formatters.ts
│           ├── app/app.component.ts     # Shell mínimo con indicador global (Signals)
│           ├── app/app.config.ts        # provideZonelessChangeDetection + provideBankHttpClient
│           └── main.ts                  # Bootstrap MSW (solo isDevMode) + bootstrapApplication
├── packages/
│   ├── http-client/                     # Librería distribuible (@gasvil/http-client)
│   │   ├── CHANGELOG.md                 # Generado por Release Please
│   │   ├── README.md                    # Documentación de instalación, API y errores del paquete
│   │   ├── src/
│   │   │   ├── adapters/axios-adapter.ts
│   │   │   ├── client/http-client.ts
│   │   │   ├── errors/http-client-error.ts
│   │   │   ├── state/loading-tracker.ts
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   └── tests/                       # Vitest: unit/ + integration/ (handlers MSW genéricos locales)
│   └── mock-api/                        # Paquete privado (@gasvil/mock-api)
│       └── src/                         # data/fixtures.ts, handlers.ts, browser.ts, types.ts
├── .release-please-manifest.json        # Versión rastreada por Release Please
├── eslint.config.mjs                    # ESLint 9 flat config
├── package.json                         # Scripts raíz del monorepo
├── pnpm-workspace.yaml
├── release-please-config.json           # Configuración de Release Please
└── tsconfig.base.json                   # TypeScript estricto compartido
```

---

## Convenciones de idioma

- **Inglés obligatorio** para todo el contenido técnico: carpetas, paquetes, archivos, código, interfaces, variables, comentarios, tests, endpoints, workflows de CI y mensajes de commit.
- **Español obligatorio** para la documentación orientada a desarrolladores (`README.md`, ADRs y estrategia de evolución).

---

## Requisitos previos

- **Node.js** `>= 20.0.0` (probado con Node `24.x`).
- **pnpm** `>= 9.0.0` (recomendado `12.x`, habilitable con `corepack enable pnpm`).

---

## Instalación y ejecución

```bash
# 1. Instalar dependencias de todo el monorepo
pnpm install

# 2. Compilar paquetes compartidos y aplicaciones
pnpm build

# 3. Levantar ambos portales en paralelo (Accounts :5173 y Transactions :4200)
pnpm dev
```

### Scripts disponibles (desde la raíz)

| Comando                             | Descripción                                                                                 |
| :---------------------------------- | :------------------------------------------------------------------------------------------ |
| `pnpm dev`                          | Compila los paquetes compartidos y levanta `accounts` (`:5173`) y `transactions` (`:4200`). |
| `pnpm dev:accounts`                 | Levanta únicamente el portal de cuentas (Vue 3) en `http://localhost:5173`.                 |
| `pnpm dev:transactions`             | Levanta únicamente el portal de movimientos (Angular 21) en `http://localhost:4200`.        |
| `pnpm build`                        | Compila todos los paquetes y aplicaciones en orden de dependencias.                         |
| `pnpm build:lib`                    | Compila únicamente `@gasvil/http-client` (ESM, CJS y `.d.ts`).                              |
| `pnpm test`                         | Ejecuta las pruebas unitarias y de integración con Vitest.                                  |
| `pnpm test:watch`                   | Ejecuta Vitest en modo observación para `@gasvil/http-client`.                              |
| `pnpm typecheck`                    | Valida tipos en todo el monorepo (`tsc`, `vue-tsc` y `ngc`).                                |
| `pnpm lint`                         | Ejecuta ESLint sobre el monorepo.                                                           |
| `pnpm format` / `pnpm format:check` | Formatea o verifica formato con Prettier.                                                   |
| `pnpm pack:lib`                     | Genera el tarball `.tgz` distribuible de `@gasvil/http-client`.                             |

> **Navegación cruzada entre portales:** Ambas aplicaciones comparten una barra superior con enlaces entre **Accounts (Vue)** (`http://localhost:5173`, `strictPort: true`) y **Transactions (Angular)** (`http://localhost:4200`). Las URLs de destino pueden sobreescribirse opcionalmente con `VITE_TRANSACTIONS_URL` en `apps/accounts` y `globalThis.__BANK_PLATFORM_ENV__?.accountsUrl` en `apps/transactions`.
>
> **Nota sobre MSW en desarrollo:** Ambos consumidores cargan `@gasvil/mock-api/browser` de forma dinámica únicamente en modo desarrollo (`import.meta.env.DEV` / `isDevMode()`), con una latencia simulada de `350 ms` para hacer visibles los estados de carga. También incluyen botones **Simulate 500** y **Simulate 404** para comprobar en vivo el manejo de `HttpClientError`.

---

## Uso e integración de `@gasvil/http-client`

> La guía completa de **instalación externa** (GitHub Packages y `.tgz`), ejemplos de `GET`/`POST`/`PUT`/`DELETE`, cancelación (`AbortController`), interceptores, `HttpAdapter` personalizado, referencia de API y tabla de códigos `HttpErrorCode` vive en **[packages/http-client/README.md](packages/http-client/README.md)** (incluido automáticamente en el paquete publicado).

A continuación se muestra cómo cada consumidor del monorepo conecta la suscripción agnóstica de la librería con su modelo de reactividad:

### 1. Integración en Vue 3 (`ref` + composable)

El composable [useHttpLoading.ts](apps/accounts/src/shared/composables/useHttpLoading.ts) conecta `httpClient.subscribe()` con `ref`, `computed` y limpieza automática en `onUnmounted`:

```ts
const { isLoading: isGlobalLoading, state } = useHttpLoading();
const { isLoading: isListLoading } = useHttpLoading('accounts.list');
```

### 2. Integración en Angular (`InjectionToken` + `Signal`)

La instancia se inyecta mediante [http-client.token.ts](apps/transactions/src/app/shared/http-client.token.ts) (`provideBankHttpClient()`) y [http-loading.service.ts](apps/transactions/src/app/shared/http-loading.service.ts) expone el estado como **Angular Signals** (compatible con `provideZonelessChangeDetection()`):

```ts
private readonly loading = inject(HttpLoadingService);
public readonly isListLoading = this.loading.isKeyLoading('transactions.list');
```

---

## Decisiones Arquitectónicas (ADRs)

### ADR-001: Monorepo con `pnpm workspaces` y nombrado por dominio

- **Contexto:** Se requiere desarrollar y validar una librería compartida junto a consumidores en distintos frameworks sin fricción ni duplicación de repositorios.
- **Decisión:** Usar `pnpm workspaces` con dependencias `workspace:*` y nombrar las aplicaciones por su dominio bancario (`accounts`, `transactions`) en lugar de la tecnología (`vue-app`, `angular-app`).
- **Consecuencias:** Permite iteración atómica, _hoisting_ estricto (evita dependencias fantasma) y deja explícito que la tecnología es un detalle de implementación de cada _microfrontend_ o portal.

### ADR-002: Patrón Adapter (`HttpAdapter`) encapsulando Axios

- **Contexto:** Exponer tipos o instancias de Axios en la API pública acopla a todos los consumidores a una librería de transporte específica.
- **Decisión:** Ocultar `AxiosHttpAdapter` detrás del contrato público `HttpAdapter` y aceptar un `adapter` opcional en `createHttpClient`. Ningún tipo de Axios se reexporta en `dist/index.d.ts`.
- **Consecuencias:** Facilita migrar a `fetch` o `ky` en el futuro sin _breaking changes_ y permite pruebas unitarias rápidas inyectando un adaptador _mock_ sin red.

### ADR-003: Estados de carga agnósticos con Pub-Sub y conteo de concurrencia

- **Contexto:** Vue (`ref`), Angular (`Signal`) y otros frameworks tienen modelos de reactividad distintos; además, múltiples peticiones simultáneas con la misma clave no deben apagar el indicador antes de tiempo.
- **Decisión:** Implementar `LoadingTracker` como un Pub-Sub ligero que mantiene contadores internos global (`pendingCount`) y por `requestKey`, emitiendo _snapshots_ inmutables (`Object.freeze`).
- **Consecuencias:** Cero dependencias de framework en la librería, adaptadores triviales (~15 líneas) en cada consumidor y comportamiento determinista ante peticiones solapadas.

### ADR-004: Desacoplamiento total entre `@gasvil/http-client` y `@gasvil/mock-api`

- **Contexto:** Los mocks bancarios (`/accounts`, `/transactions`) se necesitan en los consumidores del navegador, pero no deben contaminar la librería HTTP genérica.
- **Decisión:** Mantener `@gasvil/mock-api` como paquete privado (`"private": true`) usado exclusivamente por `apps/`. Las pruebas de integración de `packages/http-client` usan handlers genéricos de MSW (`/items`, `/slow`, `/error`) definidos localmente en `tests/integration/`.
- **Consecuencias:** `@gasvil/http-client` no depende ni siquiera en `devDependencies` de DTOs bancarios y puede extraerse o publicarse de forma independiente.

### ADR-005: Empaquetado dual ESM/CJS con `tsup` y `exports` explícitos

- **Contexto:** Distintos _bundlers_ y entornos (Vite, Angular CLI, Node.js, herramientas legacy) requieren soporte limpio de módulos ESM y CommonJS con sus declaraciones de tipos.
- **Decisión:** Compilar con `tsup` generando `dist/index.js`, `dist/index.cjs`, `dist/index.d.ts`, `dist/index.d.cts` y _sourcemaps_, declarando `exports`, `files: ["dist"]` y `sideEffects: false`.
- **Consecuencias:** Resolución determinista en cualquier consumidor y _tree-shaking_ habilitado.

### ADR-006: Arquitectura ligera orientada a _features_ (SRP) y Tailwind CSS v4

- **Contexto:** Cada aplicación consumidora debe demostrar separación clara entre transporte, estado y presentación sin caer en sobre-ingeniería (Pinia, NgRx, routers o capas de casos de uso innecesarias).
- **Decisión:** Organizar ambos consumidores en `shared/` + `features/<domain>/` (`services/`, estado reactivo dedicado, componentes presentacionales puros y una vista principal) y estilizar con Tailwind CSS v4 (`@tailwindcss/vite` en Vue, `@tailwindcss/postcss` en Angular).
- **Consecuencias:** Código homogéneo, fácil de leer en ambos frameworks, sin CSS personalizado duplicado y con _bundles_ mínimos.

---

## Estrategia de versionamiento y evolución

### Semantic Versioning (SemVer)

`@gasvil/http-client` sigue el estándar `MAJOR.MINOR.PATCH`:

- **`PATCH` (`1.0.x`):** correcciones de errores, ajustes internos en `AxiosHttpAdapter` o mejoras de rendimiento sin cambios en el contrato público.
- **`MINOR` (`1.x.0`):** nuevas capacidades retrocompatibles (por ejemplo, soporte de reintentos con _backoff_, nuevo adaptador `fetch` opt-in o nuevos hooks de observabilidad).
- **`MAJOR` (`x.0.0`):** cambios incompatibles en firmas públicas, eliminación de APIs deprecadas o cambio del adaptador por defecto si altera semántica observable.

### Conventional Commits y Release Please

Todos los mensajes de commit se escriben en **inglés** siguiendo Conventional Commits. El repositorio automatiza el cálculo de versión SemVer, la actualización de [packages/http-client/CHANGELOG.md](packages/http-client/CHANGELOG.md) y la creación de PRs de _release_ mediante **Release Please** ([release-please-config.json](release-please-config.json) y [.release-please-manifest.json](.release-please-manifest.json)):

- `feat(http-client): add retry policy configuration`
- `fix(http-client): normalize ETIMEDOUT as TIMEOUT_ERROR`
- `refactor(mock-api): split handlers by banking domain`
- `chore(ci): upload packed library tarball artifact`
- `feat(http-client)!: remove deprecated legacy header option` (_breaking change_)

### Política de deprecación

1. **Marcado:** cualquier API que vaya a retirarse se marca con `@deprecated` en JSDoc (indicando el reemplazo exacto) y registra una advertencia única en desarrollo durante una versión `MINOR`.
2. **Ventana de soporte:** se mantiene compatibilidad por al menos **un ciclo `MINOR` completo** (y mínimo 60 días en un entorno productivo multi-equipo) junto con notas de migración.
3. **Remoción:** solo se elimina en la siguiente versión `MAJOR`.

### Hoja de ruta: migración de transporte sin _breaking changes_

Gracias a `HttpAdapter`, reemplazar Axios por `fetch` nativo o `ky` se realiza de forma gradual:

1. Implementar `FetchHttpAdapter implements HttpAdapter` y exportarlo como opción _opt-in_ en una versión `MINOR`.
2. Validar en un consumidor piloto pasando `adapter: createFetchAdapter(...)` sin tocar ningún servicio ni componente.
3. Activar `FetchHttpAdapter` como adaptador por defecto en la siguiente `MAJOR` (manteniendo `AxiosHttpAdapter` como paquete opcional si algún equipo lo requiere).

---

## CI/CD (GitHub Actions)

La automatización está dividida en dos workflows independientes:

1. **Validación de Pull Requests ([ci.yml](.github/workflows/ci.yml)):**
   Se ejecuta en cada `pull_request` hacia `main` (y vía `workflow_dispatch`) con `concurrency` (`cancel-in-progress: true`) y 3 jobs en paralelo sobre `ubuntu-latest` (`pnpm@12.29.0`, Node `24` y `pnpm install --frozen-lockfile`):
   - `lint` (_Lint_): ejecuta `pnpm format:check` y `pnpm lint`.
   - `unit-test` (_Unit test_): ejecuta `pnpm test` (Vitest + MSW).
   - `build-and-typecheck` (_Build & Typecheck_): ejecuta `pnpm build` seguido de `pnpm typecheck` (`tsc`, `vue-tsc` y `ngc`).

2. **Versionamiento, empaquetado y publicación ([release.yml](.github/workflows/release.yml)):**
   Se ejecuta tras cada `push` a `main` (y vía `workflow_dispatch`) con `permissions: {}` a nivel raíz y dos jobs:
   - `release-please` (_Release Please_): ejecuta `googleapis/release-please-action@v5` usando `secrets.RELEASE_PLEASE_TOKEN` (recomendado para que los PRs de _release_ disparen `ci.yml`) o `secrets.GITHUB_TOKEN` como respaldo, con [release-please-config.json](release-please-config.json) y [.release-please-manifest.json](.release-please-manifest.json).
   - `build-and-publish` (_Build, Pack & Publish Library_): corre únicamente cuando `release-please` crea una nueva versión (`release_created == 'true'`) o vía `workflow_dispatch`:
     - Instala dependencias con `pnpm install --frozen-lockfile`.
     - Compila paquetes y aplicaciones con `pnpm build`.
     - Empaqueta `@gasvil/http-client` en `$GITHUB_WORKSPACE/release` mediante `pnpm --filter @gasvil/http-client pack --pack-destination "$GITHUB_WORKSPACE/release"`.
     - Sube el `.tgz` resultante como artifact (`gasvil-http-client-package`, retención de 14 días).
     - Publica `@gasvil/http-client` en **GitHub Packages** (`https://npm.pkg.github.com`) con `pnpm --filter @gasvil/http-client publish --no-git-checks` únicamente cuando `release_created == 'true'` (en `workflow_dispatch` solo valida build y generación del `.tgz`).
