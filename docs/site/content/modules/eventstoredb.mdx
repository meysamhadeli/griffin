# Griffin.EventStoreDB

Event sourcing on EventStoreDB. It provides a repository for event-sourced aggregates, projection processing for domain events, and a subscription that feeds events to projections.

::: tip
Call `AddEventStore` with your configuration and the assemblies that contain aggregates and projections. Aggregates must derive from `AggregateEventSourcing<TId>`.
:::

## When to use

- Your aggregates store their state as a sequence of domain events.
- You want projections built from the event stream.
- You need concurrency control based on stream revisions.

## Install

```bash
dotnet add package Griffin.EventStoreDB
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.Web`

## Registration

```csharp
using Griffin.EventStoreDB;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEventStore(builder.Configuration, typeof(Program).Assembly);

var app = builder.Build();
app.Run();
```

Configuration:

```json
{
  "EventStoreOptions": {
    "ConnectionString": "esdb://localhost:2113?tls=false"
  }
}
```

The Aspire connection string named `eventstore` overrides `EventStoreOptions`.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Extensions.cs#L12-L26)

## Aggregates

Aggregates record domain events with `AddDomainEvent` and apply them to state in `When`. `Id` and `Version` come from the base class.

```csharp
using Griffin.EventStoreDB;

public sealed record OrderPlaced(Guid OrderId);
public sealed record OrderCancelled(Guid OrderId);

public sealed record Order : AggregateEventSourcing<Guid>
{
    public string Status { get; private set; } = "Pending";

    public static Order Place(Guid id)
    {
        var order = new Order();
        order.AddDomainEvent(new OrderPlaced(id));
        order.When(new OrderPlaced(id));
        return order;
    }

    public void Cancel()
    {
        var @event = new OrderCancelled(Id);
        AddDomainEvent(@event);
        When(@event);
    }

    public override void When(object @event)
    {
        switch (@event)
        {
            case OrderPlaced:
                Status = "Placed";
                break;
            case OrderCancelled:
                Status = "Cancelled";
                break;
        }
    }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Events/AggregateEventSourcing.cs)

## Repository

`IEventStoreDBRepository<T>` loads, appends, and updates aggregates.

```csharp
public sealed class PlaceOrderHandler(IEventStoreDBRepository<Order> orders)
{
    public async Task Handle(Guid orderId, CancellationToken cancellationToken)
    {
        var order = Order.Place(orderId);
        await orders.Add(order, cancellationToken);
    }
}

public sealed class CancelOrderHandler(IEventStoreDBRepository<Order> orders)
{
    public async Task Handle(Guid orderId, CancellationToken cancellationToken)
    {
        var order = await orders.Find(orderId, cancellationToken);
        if (order is null) return;

        order.Cancel();
        await orders.Update(order, cancellationToken: cancellationToken);
    }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Repository/EventStoreDBRepository.cs#L7-L16)

`Update` appends at the expected stream revision. Without `expectedRevision`, it uses the aggregate's `Version`; pass a value to override it.

## Projections

Projections implement `IProjectionProcessor`. Each event from the subscription is delivered to `ProcessEventAsync<T>`.

```csharp
public sealed class OrderSummaryProjection : IProjectionProcessor
{
    public Task ProcessEventAsync<T>(StreamEvent<T> streamEvent, CancellationToken cancellationToken = default)
        where T : INotification
    {
        if (streamEvent.Data is OrderPlaced placed)
        {
            // Update a read model for placed.OrderId.
        }

        return Task.CompletedTask;
    }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Config.cs#L75-L90)

## Subscriptions

`AddEventStoreDBSubscriptionToAll` starts a background worker that reads all events from the `$all` stream and sends them to the registered projections. By default the worker stores its checkpoint in EventStoreDB (`checkpointToEventStoreDB: true`). Set it to `false` to supply your own `ISubscriptionCheckpointRepository`.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Config.cs#L47-L55)

## API reference

| Type or method | Purpose |
|---|---|
| `AddEventStore(configuration, params Assembly[])` | Validates `EventStoreOptions` and registers the database, repository, and projections. |
| `AddEventStoreDB` | Registers the client, repository, subscription, and checkpoint repository (unless `UseInternalCheckpointing` is `false`). |
| `AddEventStoreDBSubscriptionToAll` | Registers the background subscription to the `$all` stream. |
| `AddProjections` | Scans assemblies for `IProjectionProcessor` implementations. |
| `AggregateEventSourcing<TId>` | Base class for aggregates with `AddDomainEvent` and `When`. |
| `IEventStoreDBRepository<T>` | `Find`, `Add`, `Update(T, expectedRevision?)`, `Delete`. |

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/EventStoreDB/Config.cs#L27-L44)

## Notes and limitations

- `Delete` appends like `Update`; it does not delete the stream. Model deletion as a domain event and keep the stream as history.
- Projections run inside the subscription worker, so slow projections delay that subscription.
