# Griffin.Caching

Griffin.Caching adds two MediatR pipeline behaviors. `CachingBehavior` serves query responses from an EasyCaching provider and stores them after the handler runs. `InvalidateCachingBehavior` removes cache entries after a command succeeds. Both are opt-in per request through marker interfaces.

::: tip
Register the behaviors once. Individual handlers stay unaware of caching. A request opts in by implementing `ICacheRequest` or `IInvalidateCacheRequest`.
:::

## When to use

- A query is read often and its result changes rarely.
- A command changes data that a cached query depends on, and you want to evict the cached entry.
- You want caching configured once in the pipeline instead of inside each handler.

## Install

```bash
dotnet add package Griffin.Caching
```

## Griffin dependencies

None. The package references EasyCaching.Core 1.9.2, MediatR, and `Microsoft.Extensions.Logging.Abstractions`.

## Registration

Both behaviors resolve the EasyCaching provider named `mem`. Register it, or the behaviors fail when resolved.

```csharp
using Griffin.Caching;
using MediatR;

builder.Services.AddEasyCaching(options => options.UseInMemory("mem"));

builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblyContaining<Program>();
    cfg.AddOpenBehavior(typeof(CachingBehavior<,>));
    cfg.AddOpenBehavior(typeof(InvalidateCachingBehavior<,>));
});
```

::: info
The in-memory provider keeps entries in the memory of one process. Both behaviors look up the provider named `"mem"`, so a distributed EasyCaching provider (for example Redis) must also be registered under that name when you run several instances.
:::

## Components

| Type | Purpose |
|---|---|
| `ICacheRequest` | Opt-in contract for queries. Provides `CacheKey` and `AbsoluteExpirationRelativeToNow` (`DateTime?`). |
| `CachingBehavior<TRequest, TResponse>` | Returns the cached value when it exists. Otherwise runs the handler and stores the response. |
| `IInvalidateCacheRequest` | Opt-in contract for commands. Provides `CacheKey`. |
| `InvalidateCachingBehavior<TRequest, TResponse>` | Runs the handler, then removes the entry for `CacheKey`. |

Requests that implement neither interface pass through both behaviors unchanged.

## Usage

### Cache a query

```csharp
using Griffin.Caching;
using MediatR;

public sealed record GetProductQuery(Guid TenantId, Guid ProductId)
    : IRequest<ProductDto>, ICacheRequest
{
    // Include every input that changes the result, such as the tenant.
    public string CacheKey => $"tenant:{TenantId}:product:{ProductId}";

    // null uses the default expiration.
    public DateTime? AbsoluteExpirationRelativeToNow => null;
}

public sealed class GetProductHandler : IRequestHandler<GetProductQuery, ProductDto>
{
    public Task<ProductDto> Handle(GetProductQuery request, CancellationToken ct) =>
        Task.FromResult(new ProductDto(request.ProductId, "Keyboard"));
}

public sealed record ProductDto(Guid Id, string Name);
```

The first call runs the handler and stores the result. Later calls with the same key return the stored value until it expires.

### Evict on write

```csharp
public sealed record RenameProductCommand(Guid TenantId, Guid ProductId, string Name)
    : IRequest, IInvalidateCacheRequest
{
    // Must match the CacheKey used by GetProductQuery.
    public string CacheKey => $"tenant:{TenantId}:product:{ProductId}";
}
```

The handler runs first. The entry is removed only when the handler returns. If the handler throws, the entry stays in the cache.

## Expiration

When a request does not set `AbsoluteExpirationRelativeToNow`, the default is one hour from now. The value is passed to `SetAsync` as a `TimeSpan`. See the known issue below before relying on this value.

## Known issue

`CachingBehavior` calls `SetAsync(cacheKey, response, expirationTime.TimeOfDay)`. `TimeOfDay` is the clock time of the expiration moment, not the duration. The entry therefore lives until the clock reaches that time-of-day value, not for the configured duration. For example, an entry set at 14:30 for a 5-minute lifetime is kept for about 14 hours and 35 minutes. The default one-hour setting has the same error.

Until this is fixed, do not rely on `AbsoluteExpirationRelativeToNow`. Set expiration in the EasyCaching provider options and verify the effective lifetime in your environment.

## API reference

| Type / Member | Purpose |
|---|---|
| `ICacheRequest.CacheKey` | Key for the stored response. |
| `ICacheRequest.AbsoluteExpirationRelativeToNow` | Requested lifetime. `null` uses the default. |
| `IInvalidateCacheRequest.CacheKey` | Key removed after the handler succeeds. |
| `CachingBehavior<TRequest, TResponse>` | Read-through cache behavior. |
| `InvalidateCachingBehavior<TRequest, TResponse>` | Eviction behavior. |

## Limitations and notes

- The in-memory provider is per process. Use a distributed provider when you run several instances.
- Cache only read requests. Caching a command returns stale data after writes.
- Keep `CacheKey` unique per input. Include the tenant or user ID when the result depends on them.
- Eviction happens only after a successful handler. A failed write leaves the cached value in place, which is intended.
