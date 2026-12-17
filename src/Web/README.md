# Griffin.Web

Griffin.Web contains ASP.NET Core helpers for HTTP APIs. It discovers minimal endpoints from assemblies, configures API versioning, adds a correlation ID to each request, binds and validates configuration sections, provides a current-user accessor, and offers service-replacement helpers for test hosts.

::: tip
Call `AddMinimalEndpoints` on the `WebApplicationBuilder` and `MapMinimalEndpoints` on the built app. Each endpoint lives in its own class and is discovered automatically.
:::

## When to use

- You build minimal APIs and want endpoints discovered from assemblies instead of registered one by one.
- You need consistent API versioning with version reporting headers.
- You want a correlation ID available to handlers and logs for each request.
- You bind configuration sections to options classes and want them validated at startup.
- You write integration tests that must swap real services for fakes or mocks.

## Install

```bash
dotnet add package Griffin.Web
```

## Griffin dependencies

- `Griffin.Utils` (project reference). Used by `TypeProvider` to find referenced assemblies during endpoint discovery.

NuGet dependencies include Asp.Versioning.Http, Asp.Versioning.Mvc, Asp.Versioning.Mvc.ApiExplorer, Scrutor, Mapster.DependencyInjection, MediatR, and NSubstitute. NSubstitute is used by the mock helper, so it ships with the package.

## Quick start

```csharp
using Griffin.Web;
using Asp.Versioning;

var builder = WebApplication.CreateBuilder(args);

builder.AddMinimalEndpoints();

builder.Services.AddCustomVersioning();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserProvider, CurrentUserProvider>();
builder.Services.AddValidateOptions<AppOptions>();

var app = builder.Build();

app.UseCorrelationId();
app.MapMinimalEndpoints();

app.Run();
```

## Endpoints

### Anatomy of an endpoint

An endpoint is a class that implements `IMinimalEndpoint`. The class holds one method, `MapEndpoint`, which registers one or more routes on the builder it receives.

```csharp
using Griffin.Web;
using MediatR;

public sealed class GetOrder : IMinimalEndpoint
{
    public IEndpointRouteBuilder MapEndpoint(IEndpointRouteBuilder builder)
    {
        builder.MapGet("/orders/{id:guid}", async (Guid id, ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetOrderQuery(id), ct)))
            .WithName("GetOrder");

        return builder;
    }
}
```

The handler parameters follow standard Minimal API binding. Route values such as `id` bind by name. Services such as `ISender` and `CancellationToken` come from dependency injection.

### Discovery rules

`AddMinimalEndpoints` scans assemblies and registers every concrete class that implements `IMinimalEndpoint`. These rules apply:

| Rule | Behavior |
|---|---|
| Assemblies scanned | The assemblies you pass in. With none, the calling assembly plus its referenced and application-part assemblies. |
| Types registered | Classes assignable to `IMinimalEndpoint`. The class name does not matter. |
| Lifetime | `Scoped` by default. Pass another `ServiceLifetime` to change it. |
| Registration | Appended to the existing `IMinimalEndpoint` registrations. |
| Mapping | `MapMinimalEndpoints` resolves every endpoint and calls `MapEndpoint` once for each. |

```csharp
// Scan only one assembly, with a singleton lifetime
builder.AddMinimalEndpoints(ServiceLifetime.Singleton, typeof(GetOrder).Assembly);
```

### Mapping order

`MapMinimalEndpoints` maps the routes when it runs, so it must run after the middleware that should apply to them:

```csharp
app.UseCorrelationId();
app.UseAuthentication();
app.UseAuthorization();

app.MapMinimalEndpoints();
```

::: info
`MapMinimalEndpoints` resolves the endpoints from a scope it creates at call time, so endpoint constructors can take scoped services. Each endpoint is mapped once per call.
:::

::: warning
`MapMinimalEndpoints` creates a service scope and does not dispose it. Call it once at startup. Calling it repeatedly creates more scopes that stay open for the life of the app.
:::

## Components

### API versioning

`AddCustomVersioning` configures `Asp.Versioning` with these defaults:

| Option | Value |
|---|---|
| `ReportApiVersions` | `true`, so responses include `api-supported-versions` and `api-deprecated-versions`. |
| `AssumeDefaultVersionWhenUnspecified` | `true`. Requests without a version use the default. |
| `DefaultApiVersion` | `1.0`. |
| `ApiVersionReader` | Header `api-version`, or a URL segment. |
| `GroupNameFormat` | `'v'VVV`, for Swagger groups such as `v1`. |

Pass a configurator to override any option. It runs after the defaults.

```csharp
builder.Services.AddCustomVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(2, 0);
    options.AssumeDefaultVersionWhenUnspecified = false; // clients must send a version
});
```

`AddCustomVersioning` returns `void`, so it cannot be chained.

### Correlation IDs

`UseCorrelationId` runs as middleware. It reads a header named `correlationId`, or creates a new GUID in `N` format when the header is missing. The value is stored in `HttpContext.Items`. Read it in handlers or logging code with `GetCorrelationId()`.

```csharp
app.UseCorrelationId();

app.MapGet("/ping", (HttpContext context, ILogger<Program> logger) =>
{
    var correlationId = context.GetCorrelationId();
    logger.LogInformation("Ping for correlation {CorrelationId}", correlationId);
    return Results.Ok();
});
```

::: warning
The middleware does not write the correlation ID to the response. If clients need it back, add a response header in your own middleware. `GetCorrelationId()` parses the stored value as a GUID, so a header that is not a GUID causes a `FormatException`. When no value is stored, it returns a new GUID on each call, so read it once per request. Validate the header before it reaches the pipeline if clients are not trusted.
:::

### Configuration binding

Three overloads of `GetOptions<TModel>` bind a section to a new instance: one on `IConfiguration`, one on `IServiceCollection`, and one on `WebApplication`. The `IServiceCollection` overload builds a temporary service provider, so prefer the `WebApplication` or `IConfiguration` overloads in `Program.cs`.

`AddValidateOptions<TModel>()` binds the section named after the type (`AppOptions` binds to the `AppOptions` section), applies data annotation validation, and registers the value as a singleton. Missing or invalid values fail at startup.

```csharp
using System.ComponentModel.DataAnnotations;

public sealed class PaymentOptions
{
    [Required]
    public string ApiKey { get; set; } = string.Empty;
}

builder.Services.AddValidateOptions<PaymentOptions>();

// appsettings.json
// { "PaymentOptions": { "ApiKey": "..." } }

var app = builder.Build();
var options = app.GetOptions<PaymentOptions>("PaymentOptions");
```

### Current user

`ICurrentUserProvider.GetCurrentUserId()` reads the `ClaimTypes.NameIdentifier` claim and parses it as `long`. It needs `IHttpContextAccessor`, so register it as shown in the quick start.

```csharp
public sealed class CreateOrderEndpoint : IMinimalEndpoint
{
    public IEndpointRouteBuilder MapEndpoint(IEndpointRouteBuilder builder)
    {
        builder.MapPost("/orders", (ICurrentUserProvider currentUser) =>
        {
            var userId = currentUser.GetCurrentUserId();
            return Results.Ok(new { userId });
        }).RequireAuthorization();

        return builder;
    }
}
```

::: warning
When the claim is missing or is not a number, `GetCurrentUserId()` returns `0`, not `null`. Check for `0` before treating the value as a real user ID.
:::

### Service replacement for tests

The extension methods on `IServiceCollection` swap registrations in a test host.

| Method | Effect |
|---|---|
| `ReplaceScoped<TService, TImplementation>()` / `ReplaceScoped<TService>(factory)` | Replaces the registration with a scoped one. |
| `ReplaceTransient<...>()` | Replaces the registration with a transient one. |
| `ReplaceSingleton<...>()` | Replaces the registration with a singleton one. |
| `Unregister<TService>()` | Removes the first registration for `TService`. |
| `ReplaceServiceWithSingletonMock<TService>()` | Removes the registration and adds an NSubstitute singleton mock. |

```csharp
public sealed class OrdersApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            services.ReplaceSingleton<IEmailSender, FakeEmailSender>();
            services.ReplaceServiceWithSingletonMock<IPaymentGateway>();
        });
    }
}
```

`ServiceProviderExtensions.StartTestHostedServices` and `StopTestHostedServices` start and stop every `IHostedService` on an `IServiceProvider`. Use them when a test host does not run the normal host lifecycle.

### Other helpers

- `BaseController` is an abstract `ControllerBase` for MVC controllers that need the same conventions as minimal endpoints.
- `SlugifyParameterTransformer` converts route values to kebab case. Wire it in with `RouteTokenTransformerConvention` if you use MVC controllers.
- `ConfigurationHelper.GetConfiguration(basePath)` builds an `IConfiguration` from `appsettings` files outside the host, for example in tools or tests.

```csharp
builder.Services.AddControllers(options =>
    options.Conventions.Add(new RouteTokenTransformerConvention(new SlugifyParameterTransformer())));
```

## Configuration

`AppOptions` is an example options class shipped with the package. It exposes `Name`, which you can bind from configuration to label the application in health checks and telemetry.

```json
{
  "AppOptions": {
    "Name": "orders-api"
  }
}
```

## API reference

| Type / Member | Purpose |
|---|---|
| `AddMinimalEndpoints(lifetime, params Assembly[])` | Registers every `IMinimalEndpoint` found in the assemblies. Extends `WebApplicationBuilder`. |
| `MapMinimalEndpoints(IEndpointRouteBuilder)` | Maps all registered endpoints. |
| `IMinimalEndpoint.MapEndpoint(IEndpointRouteBuilder)` | Maps one endpoint. |
| `AddCustomVersioning(Action<ApiVersioningOptions>?)` | Configures API versioning. Returns `void`. |
| `UseCorrelationId(IApplicationBuilder)` | Adds the correlation ID middleware. |
| `HttpContext.GetCorrelationId()` | Returns the correlation ID as a `Guid`. |
| `GetOptions<TModel>(section)` | Binds a configuration section. |
| `AddValidateOptions<TModel>()` | Binds, validates, and registers options as a singleton. |
| `ICurrentUserProvider.GetCurrentUserId()` | Returns the user ID from the name identifier claim, or `0`. |
| `ReplaceScoped`, `ReplaceTransient`, `ReplaceSingleton`, `Unregister`, `ReplaceServiceWithSingletonMock<T>` | Service-replacement helpers for tests. |
| `StartTestHostedServices`, `StopTestHostedServices` | Start and stop hosted services on an `IServiceProvider`. |

## Limitations and notes

- `AddCustomVersioning` returns `void`. Call it on its own line.
- The default version is `1.0`, and unversioned requests are accepted by default. Set `AssumeDefaultVersionWhenUnspecified` to `false` if clients must always send a version.
- The correlation ID is not returned in a response header by default.
- `GetCurrentUserId()` returns `0` when no user is present.
- `GetOptions` on `IServiceCollection` builds a temporary service provider. Avoid it in hot paths.
- `MapMinimalEndpoints` leaves its service scope open. Call it once.
