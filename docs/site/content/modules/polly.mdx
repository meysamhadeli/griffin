# Griffin.Polly

A small synchronous retry helper built on Polly. It adds a `RetryOnFailure` extension method that re-runs an action when it throws, and logs each failure.

::: tip
Set `Extensions.Logger` once at startup before calling `RetryOnFailure`. Without a logger, the first retry fails.
:::

## When to use

- You call a synchronous operation that can fail transiently and should be retried a few times.

## Install

```bash
dotnet add package Griffin.Polly
```

## Griffin dependencies

None.

## Setup

```csharp
using Griffin.Polly;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

Extensions.Logger = app.Services
    .GetRequiredService<ILoggerFactory>()
    .CreateLogger("Griffin.Polly");

app.Run();
```

## Usage

```csharp
using Griffin.Polly;

public sealed class LegacyClient
{
    public string Fetch() => /* synchronous call that may throw */ "ok";

    public string FetchWithRetry() =>
        this.RetryOnFailure(() => Fetch(), retryCount: 3);
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Polly/Extensions.cs#L12-L21)

## API reference

| Member | Purpose |
|---|---|
| `Extensions.Logger` | Static `ILogger` used to report retries. Must be set before use. |
| `RetryOnFailure<T>(this object, Func<T>, int retryCount)` | Runs the action and retries up to `retryCount` times after the first failure. |

## Notes and limitations

- `Logger` is a static property. Set it once at startup. A missing logger throws a `NullReferenceException` on the first failure.
- All exceptions are retried. There is no backoff and no exception filter.
- The helper is synchronous. Use Polly's async pipelines for I/O-bound calls.
