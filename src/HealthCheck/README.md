# Griffin.HealthCheck

Health checks and a health UI for ASP.NET Core. It registers checks for the infrastructure Griffin modules use (PostgreSQL, MongoDB, EventStoreDB, RabbitMQ) and maps health endpoints.

::: tip
Call `AddCustomHealthCheck` on the service collection and `UseCustomHealthCheck` on the application. Both are controlled by `HealthOptions`.
:::

## When to use

- You want liveness and readiness endpoints for an API.
- You want a browsable health dashboard during development.

## Install

```bash
dotnet add package Griffin.HealthCheck
```

## Griffin dependencies

- `Griffin.EFCore`
- `Griffin.EventStoreDB`
- `Griffin.Mongo`
- `Griffin.Web`
- `Griffin.Wolverine`

## Registration

```csharp
using Griffin.HealthCheck;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCustomHealthCheck();

var app = builder.Build();

app.UseCustomHealthCheck();
app.Run();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/HealthCheck/Extensions.cs#L21-L69)

Configuration:

```json
{
  "HealthOptions": {
    "Enabled": true
  }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/HealthCheck/Extensions.cs#L72-L88)

## Endpoints

| Path | Available when | Purpose |
|---|---|---|
| `/health` | Development only | Runs all registered checks. |
| `/alive` | Development only | Runs only the self check. |
| `/health-ui` | `HealthOptions.Enabled` is `true` | Health dashboard. |

The UI reads results from `/health`, so the dashboard only works where `/health` is mapped (Development).

## Checks

| Check | Added when |
|---|---|
| Self | Always, as the liveness check. |
| RabbitMQ | `HealthOptions.Enabled` is `true`. Uses `RabbitMqOptions`. |
| PostgreSQL | A PostgreSQL connection string is configured. |
| MongoDB | A MongoDB connection string is configured. |
| EventStoreDB | An EventStoreDB connection string is configured. |

The UI evaluates checks every 60 seconds.

## API reference

| Type or method | Purpose |
|---|---|
| `AddCustomHealthCheck()` | Registers checks and the UI storage. |
| `UseCustomHealthCheck()` | Maps `/health`, `/alive`, and `/health-ui`. |
| `HealthOptions` | `Enabled` flag for the UI and the RabbitMQ check. |

## Notes and limitations

- The RabbitMQ check is always added when health checks are enabled, even if the service does not use RabbitMQ. Disable `HealthOptions.Enabled` in such services.
- The RabbitMQ check builds its AMQP URI from `UserName`, `Password`, and `HostName` without escaping or a port. Credentials with special characters will fail the check.
- The UI stores results in memory, so history is lost on restart.
