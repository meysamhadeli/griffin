# Griffin.Wolverine

Messaging setup for WolverineFx. It adds durable inbox and outbox storage in PostgreSQL, EF Core transaction integration, RabbitMQ or in-memory transports, retry and error policies, and a domain-event dispatcher that routes events to internal commands or integration events.

::: tip
Call `AddCustomWolverine` on `WebApplicationBuilder` before `Build()`. Pass every assembly that contains Wolverine handlers so they are discovered at startup.
:::

## When to use

- You publish integration events and need them delivered reliably.
- You want handlers to run through a durable inbox with retries and an error queue.
- You want domain events converted into internal commands or integration events automatically.

## Install

```bash
dotnet add package Griffin.Wolverine
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.Web`

## Registration

```csharp
using Griffin.Wolverine;
using Griffin.Web;

var builder = WebApplication.CreateBuilder(args);

builder.AddCustomWolverine(
    builder.Environment,
    TransportType.RabbitMq,
    persistenceConnectionName: "wolverine",
    typeof(Program).Assembly);

var app = builder.Build();

app.Run();
```

Configuration for RabbitMQ:

```json
{
  "RabbitMqOptions": {
    "HostName": "localhost",
    "UserName": "guest",
    "Password": "guest",
    "Port": 5672
  }
}
```

The RabbitMQ connection string from Aspire (`rabbitmq`) is used when present. The persistence connection string is resolved from `persistenceConnectionName` first, then from `PostgresOptions`. If neither is set, startup fails.

## Persistence

Wolverine stores inbox and outbox messages in PostgreSQL and participates in EF Core transactions. Keepalive is appended automatically.

```csharp
// Griffin.Wolverine
options.PersistMessagesWithPostgresql(connectionString);
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Wolverine/Extensions.cs#L40)

## Transports

| `TransportType` | Behavior |
|---|---|
| `RabbitMq` | Uses RabbitMQ with the `RabbitMqOptions` section or the `rabbitmq` Aspire connection string. |
| `InMemory` | Uses the in-process transport. Messages do not cross process boundaries. |

In the `test` environment, external transports are stubbed so tests do not need a broker.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Wolverine/Extensions.cs#L64-L100)

## Retry and error policy

- `ValidationException` is moved straight to the error queue.
- All other exceptions are retried with a cooldown of 200, 400, and 800 ms before Wolverine's default error handling applies.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Wolverine/Extensions.cs#L36-L60)

## Publishing messages from a handler

Use Wolverine's `IMessageBus` in handlers. With the durable outbox enabled, published messages are stored in PostgreSQL and sent after the handler completes.

```csharp
using Wolverine;

public sealed record PlaceOrder(Guid OrderId);
public sealed record OrderPlaced(Guid OrderId);

public static class PlaceOrderHandler
{
    public static async Task Handle(PlaceOrder command, IMessageBus bus)
    {
        // Persist the order here, then publish the integration event.
        await bus.PublishAsync(new OrderPlaced(command.OrderId));
    }
}
```

## Domain event dispatching

`EventDispatcher` implements `IEventDispatcher`. For each domain event it:

- Sends a `DurableInternalCommand` when the mapped type implements `IInternalCommand`.
- Publishes the mapped `IIntegrationEvent` values as integration messages.

Mapping is provided by `IEventMapper` implementations registered in `Griffin.Core`.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Wolverine/EventDispatcher.cs#L14)

## API reference

| Type or method | Purpose |
|---|---|
| `AddCustomWolverine(env, TransportType, persistenceConnectionName?, params Assembly[])` | Registers Wolverine, persistence, transport, and policies. |
| `TransportType` | `RabbitMq` or `InMemory`. |
| `RabbitMqOptions` | `HostName`, `UserName`, `Password`, `Port`, and `ExchangeName`. |
| `EventDispatcher` | Routes domain events to internal commands or integration events. |

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Wolverine/Extensions.cs#L21-L106)

## Notes and limitations

- Retries apply to every exception except `ValidationException`, including errors that will not recover on retry.
- The durable inbox and outbox require PostgreSQL. There is no alternative store in this module.
- `InMemory` transport is for development and tests only.
