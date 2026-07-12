# Code Index

Quick navigation map for the `aj` codebase. Use this instead of running `find`/`grep` for common lookups.

---

## Source Packages (`src/main/java/pl/devstyle/aj/`)

### `api/` — Cross-cutting HTTP layer

| File | Role |
|------|------|
| `AuthController` | `POST /api/auth/login` — JWT login |
| `HealthController` | `GET /api/health` |
| `SpaForwardController` | Catch-all → `index.html` for SPA routing |
| `LoginRequest` / `LoginResponse` | Auth DTOs |

### `core/` — Infrastructure and framework

#### `core/` (root)

| File | Role |
|------|------|
| `BaseEntity` | `@MappedSuperclass` with `id`, `createdAt`, `@Version updatedAt` |
| `JpaAuditingConfig` | Enables `@CreatedDate` / `@LastModifiedDate` |

#### `core/error/`

| File | Role |
|------|------|
| `GlobalExceptionHandler` | `@ControllerAdvice` — maps domain exceptions to HTTP responses |
| `BusinessConflictException` | → HTTP 409 |
| `EntityNotFoundException` | → HTTP 404 |
| `ErrorResponse` | Standard error body |

#### `core/security/`

| File | Role |
|------|------|
| `SecurityConfiguration` | Central `SecurityFilterChain` — all authorization rules live here |
| `JwtAuthenticationFilter` | Validates Bearer tokens per request |
| `JwtTokenProvider` | Token generation and parsing |
| `CustomUserDetailsService` | Loads `User` by username for Spring Security |

#### `core/oauth2/`

| File | Role |
|------|------|
| `OAuth2MetadataController` | `GET /api/oauth2/client-info`, `GET /.well-known/oauth-authorization-server` |
| `OAuth2AuthorizationFilter` | Handles authorization code flow requests |
| `OAuth2TokenFilter` | `POST /oauth2/token` — issues access tokens |
| `OAuth2IntrospectionFilter` | `POST /oauth2/introspect` — validates tokens |
| `PublicClientRegistrationFilter` | `POST /oauth2/register` — dynamic client registration |
| `AuthorizationCodeService` | Issues and validates authorization codes |
| `RefreshTokenService` | Issues and validates refresh tokens |
| `DatabaseRegisteredClientRepository` | JPA-backed client store |
| `RegisteredClientEntity` | JPA entity for OAuth2 clients (table: `oauth2_registered_client`) |
| `OAuth2ClientAuthenticator` | Authenticates clients during token exchange |

#### `core/plugin/`

| File | Role |
|------|------|
| `PluginController` | `GET/PUT/DELETE/PATCH /api/plugins/**` — registry management |
| `PluginDataController` | `GET/PUT/DELETE /api/plugins/{pluginId}/products/{productId}/data` |
| `PluginObjectController` | `GET/PUT/DELETE /api/plugins/{pluginId}/objects/{objectType}/{objectId}` |
| `PluginDescriptor` | JPA entity — plugin manifest (table: `plugins`) |
| `PluginObject` | JPA entity — plugin-owned objects (table: `plugin_objects`) |
| `PluginDescriptorService` | Business logic for plugin lifecycle |
| `PluginDataService` | CRUD for per-product plugin data (stored in `products.plugin_data`) |
| `PluginObjectService` | CRUD for plugin object store |
| `DbPluginObjectQueryService` | jOOQ query service for plugin objects |
| `EntityType` | Enum — bindable entity types |
| `PluginDescriptorRepository` / `PluginObjectRepository` | JPA repos |
| `PluginResponse` / `PluginObjectResponse` / `SetEnabledRequest` | DTOs |

### `category/` — Category domain

| File | Role |
|------|------|
| `CategoryController` | `GET/POST/PUT/DELETE /api/categories` |
| `CategoryService` | Business logic |
| `Category` | JPA entity (table: `categories`) |
| `CategoryRepository` | JPA repo |
| `CategoryHasProductsException` | Domain exception → 409 |
| `CategoryResponse` / `CreateCategoryRequest` / `UpdateCategoryRequest` | DTOs |

### `product/` — Product domain

| File | Role |
|------|------|
| `ProductController` | `GET/POST/PUT/DELETE /api/products` |
| `ProductService` | Business logic |
| `Product` | JPA entity (table: `products`) |
| `ProductRepository` | JPA repo |
| `DbProductQueryService` | jOOQ query service for product reads |
| `ProductResponse` / `CreateProductRequest` / `UpdateProductRequest` | DTOs |

### `user/` — User domain

| File | Role |
|------|------|
| `User` | JPA entity (table: `users`) |
| `Permission` | Enum of available permissions |
| `UserRepository` | JPA repo |

### `footprint/` — Carbon footprint module (hexagonal architecture)

#### `footprint/api/` — Public facade and types (inward-facing)

| File | Role |
|------|------|
| `FootprintFacade` | Interface — entry point for all footprint calculations |
| `FootprintParameters` | Input: product + options |
| `CalculationOptions` | Strictness, normalisation, factor version ref |
| `FootprintBreakdown` | Output: tree of breakdown nodes |
| `BreakdownNode` / `LeafBreakdownNode` / `CompositeBreakdownNode` | Breakdown tree nodes |
| `FootprintWarning` | Non-fatal issues returned alongside results |
| `Strictness` / `Normalisation` / `Unit` / `FactorVersionRef` | Value types |
| `exception/` | Typed exceptions: `MissingFactorException`, `InvalidParametersException`, `ApplicabilityResolutionException`, `FactorVersionOverlapException`, `MissingProductAttributeException`, `FootprintCalculationException` |

#### `footprint/internal/` — Domain engine (private)

| File | Role |
|------|------|
| `DefaultFootprintFacade` | Implements `FootprintFacade` |
| `BreakdownTreeBuilder` | Builds the emission breakdown tree |
| `BreakdownScaler` | Scales breakdown values by quantity |
| `ComponentTreeRegistry` | Registry of `Component` definitions |
| `RoundingPolicy` | Rounding rules for emission values |
| `ports/EmissionFactorPort` | SPI — fetch emission factors |
| `ports/ProductAttributesPort` | SPI — fetch product attributes |

#### `footprint/spi/stub/` — Dev/test adapters

| File | Role |
|------|------|
| `InMemoryEmissionFactorPort` | In-memory stub (active when `app.footprint.adapters=in-memory`) |
| `InMemoryProductAttributesPort` | In-memory stub for product attributes |

#### `footprint/web/` — HTTP layer

| File | Role |
|------|------|
| `FootprintController` | `GET /api/products/{productId}/footprint` |
| `FootprintQueryRequest` / `FootprintResponseDto` | HTTP DTOs |
| `FootprintExceptionHandler` | `@ControllerAdvice` scoped to footprint exceptions |

#### `footprint/export/` — Export layer

| File | Role |
|------|------|
| `FootprintExportController` | `GET /api/footprints/calculations/{correlationId}/export` |
| `BreakdownCsvFlattener` | Converts breakdown tree to CSV rows |

#### `footprint/audit/` — Audit persistence

| File | Role |
|------|------|
| `FootprintAuditListener` | `@EventListener` — persists audit records async with retry |
| `FootprintAuditEntity` | JPA entity (table: `footprint_audit_log`) |
| `FootprintAuditMapper` | Maps domain result → audit entity |
| `FootprintAuditRepository` | JPA repo |
| `FootprintCalculatedEvent` | Spring event published after each calculation |

#### `footprint/config/`

| File | Role |
|------|------|
| `FootprintModuleConfig` | `@Configuration` — wires adapters based on `app.footprint.adapters` property |

### `archetype/pricing/` — Pricing calculator archetype

| File | Role |
|------|------|
| `Calculator` | Base interface for pricing strategies |
| `SimpleFixedCalculator` | Fixed-price implementation |
| `Component` / `SimpleComponent` / `CompositeComponent` | Pricing component tree |
| `ComponentId` / `CalculatorId` / `ComponentVersion` | Value types |
| `Applicability` / `Validity` | When a calculator applies / is valid |
| `ParameterValue` / `QuantityExtractor` | Input resolution |

---

## REST API Summary

| Method | Path | Controller | Notes |
|--------|------|------------|-------|
| POST | `/api/auth/login` | `AuthController` | Returns JWT |
| GET | `/api/health` | `HealthController` | Public |
| GET | `/api/categories` | `CategoryController` | |
| GET | `/api/categories/{id}` | `CategoryController` | |
| POST | `/api/categories` | `CategoryController` | |
| PUT | `/api/categories/{id}` | `CategoryController` | |
| DELETE | `/api/categories/{id}` | `CategoryController` | |
| GET | `/api/products` | `ProductController` | |
| GET | `/api/products/{id}` | `ProductController` | |
| POST | `/api/products` | `ProductController` | |
| PUT | `/api/products/{id}` | `ProductController` | |
| DELETE | `/api/products/{id}` | `ProductController` | |
| GET | `/api/products/{productId}/footprint` | `FootprintController` | |
| GET | `/api/footprints/calculations/{correlationId}/export` | `FootprintExportController` | CSV export |
| GET | `/api/plugins` | `PluginController` | |
| GET | `/api/plugins/{pluginId}` | `PluginController` | |
| PUT | `/api/plugins/{pluginId}/manifest` | `PluginController` | Register/update plugin |
| DELETE | `/api/plugins/{pluginId}` | `PluginController` | |
| PATCH | `/api/plugins/{pluginId}/enabled` | `PluginController` | Enable/disable |
| GET | `/api/plugins/{pluginId}/products/{productId}/data` | `PluginDataController` | |
| PUT | `/api/plugins/{pluginId}/products/{productId}/data` | `PluginDataController` | |
| DELETE | `/api/plugins/{pluginId}/products/{productId}/data` | `PluginDataController` | |
| GET | `/api/plugins/{pluginId}/objects` | `PluginObjectController` | |
| GET | `/api/plugins/{pluginId}/objects/{objectType}` | `PluginObjectController` | |
| GET | `/api/plugins/{pluginId}/objects/{objectType}/{objectId}` | `PluginObjectController` | |
| PUT | `/api/plugins/{pluginId}/objects/{objectType}/{objectId}` | `PluginObjectController` | |
| DELETE | `/api/plugins/{pluginId}/objects/{objectType}/{objectId}` | `PluginObjectController` | |
| GET | `/api/oauth2/client-info` | `OAuth2MetadataController` | |
| GET | `/.well-known/oauth-authorization-server` | `OAuth2MetadataController` | OIDC discovery |

---

## Database Tables

| Table | Entity / Owner | Migration |
|-------|----------------|-----------|
| `categories` | `Category` | `001-create-categories-table.yaml` |
| `products` | `Product` | `002-create-products-table.yaml` |
| `plugins` | `PluginDescriptor` | `004-create-plugins-table.yaml` |
| `plugin_objects` | `PluginObject` | `006-create-plugin-objects-table.yaml` |
| `users` | `User` | `008-create-users-table.yaml` |
| `user_permissions` | `User.permissions` (collection) | `008-create-users-table.yaml` |
| `oauth2_registered_client` | `RegisteredClientEntity` | `009-create-oauth2-registered-client-table.yaml` |
| `footprint_audit_log` | `FootprintAuditEntity` | `011-create-footprint-audit-log.yaml` |

---

## Test Infrastructure (`src/test/java/pl/devstyle/aj/`)

| File | Role |
|------|------|
| `IntegrationTests` | Base class for integration tests — starts TestContainers PostgreSQL |
| `TestcontainersConfiguration` | TestContainers `@Bean` definitions |
| `TestAjApplication` | Main class for running the app with TestContainers (dev mode) |
| `SecurityMockMvcConfiguration` | Required import for MockMvc + Spring Security 7 |
| `WithMockAdminUser` | Custom annotation — injects admin JWT principal |
| `WithMockEditUser` | Custom annotation — injects edit-permission JWT principal |

### Test classes by module

| Test Class | What it tests |
|------------|---------------|
| `CategoryIntegrationTests` | Category CRUD HTTP flows |
| `CategoryValidationTests` | Category request validation |
| `ProductIntegrationTests` | Product CRUD HTTP flows |
| `ProductValidationTests` | Product request validation |
| `UserIntegrationTests` | User persistence |
| `ApiLayerTests` | Cross-cutting API behaviour |
| `AuthIntegrationTests` | Login, JWT issuance |
| `JwtTokenProviderTests` | Token generation/parsing unit tests |
| `SecurityTestHelperTests` | Security test annotation smoke tests |
| `PluginRegistryIntegrationTests` | Plugin manifest registration |
| `PluginDatabaseTests` | Plugin data persistence |
| `PluginDataAndObjectsIntegrationTests` | Plugin data + object store |
| `PluginObjectApiAndFilterTests` | Plugin object HTTP + filtering |
| `PluginObjectEntityBindingTests` | Plugin object ↔ entity binding |
| `PluginGapTests` / `PluginObjectGapTests` | Edge-case / gap coverage |
| `OAuth2IntegrationTests` | Authorization code flow |
| `TokenExchangeIntegrationTests` | Token exchange endpoint |
| `OAuth2IntrospectionTests` | Token introspection |
| `FootprintControllerIntegrationTests` | Footprint HTTP API |
| `FootprintControllerValidationTests` | Footprint request validation |
| `FootprintEngineIntegrationTests` | Engine calculation logic |
| `FootprintAuditListenerIntegrationTests` | Audit persistence |
| `BreakdownScalerTests` | Scaler unit tests |
| `SimpleFixedCalculatorTests` | Pricing calculator unit tests |
| `ValidityTests` | Validity value object tests |

---

## External Directories

| Path | Contents |
|------|----------|
| `plugins/ai-description/` | AI-description plugin (frontend) |
| `plugins/box-size/` | Box-size plugin (frontend) |
| `plugins/warehouse/` | Warehouse plugin |
| `plugins/delivery-methods/` | Delivery methods plugin (global courier list + per-product disable toggles) |
| `plugins/sdk.ts` / `plugins/server-sdk.ts` | Plugin browser/server SDKs |
| `mcp-server/` | MCP server (separate Maven module) |
| `tools/kg-claude-demo/` | KG + Claude demo tooling |
| `tools/kg-simple-demo/` | KG simple demo tooling |
| `week7/` – `week10/` | Weekly exercise code (not production) |
| `litellm/` | LiteLLM proxy config |
| `compose.yml` | Docker Compose for local dev (PostgreSQL + services) |
| `start-dev.sh` | Local dev startup script |

---

## Host Frontend Plugin Integration (`src/main/frontend/src/`)

This index otherwise catalogs the Java backend only; these two files are the host-side wiring that every plugin (including the ones listed above) depends on, so they're called out explicitly rather than folded into the per-plugin rows.

| File | Role |
|------|------|
| `components/layout/Sidebar.tsx` | Renders each registered plugin's `menu.main` extension point as a sidebar nav item; gated on the `EDIT` permission (not `PLUGIN_MANAGEMENT`, which only gates the separate plugin-registry admin link) |
| `components/shared/Icons.tsx` | Resolves a plugin manifest's `icon` string (e.g. `"truck"`) to a `lucide-react` component via a hardcoded `ICON_MAP`, falling back to a dynamic kebab-to-PascalCase lookup, then to `Plug` if still unresolved |
