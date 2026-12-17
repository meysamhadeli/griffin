# Griffin.Core

Griffin.Core is the shared foundation of every Griffin module. It defines domain and integration event contracts, event mapping and dispatch abstractions, CQRS contracts on top of MediatR, a typed exception hierarchy, pagination helpers, and base model types.

::: tip
Most applications reference `Griffin.Core` indirectly through other modules. Reference it directly when you write domain events, command and query handlers, or shared exceptions.
:::

## When to use

- You publish domain events and need a common contract for them, plus a way to map them to integration events.
- You want typed application exceptions that `Griffin.ProblemDetails` converts into HTTP responses.
- You want Sieve-based filtering, sorting, and paging over `IQueryable<T>`.
- You write CQRS handlers on MediatR and want shared `ICommand`, `IQuery`, and handler interfaces.

## Install

```bash
dotnet add package Griffin.Core
```

## Griffin dependencies

None. `Griffin.Core` is the root of the dependency graph. Its NuGet dependencies are MediatR, Sieve, NewId, Google.Protobuf, and Grpc.Core.Testing.

::: info
`Griffin.Core` has no registration extension. Its types are plain contracts and classes, so there is nothing to call in `Program.cs`. Modules such as `Griffin.Wolverine` and `Griffin.ProblemDetails` provide the runtime behavior.
:::

## Components

### Events

Events are MediatR notifications (`IEvent : INotification`). The event kinds are:

| Contract | Meaning |
|---|---|
| `IDomainEvent` | Raised inside the domain model. Not sent over the wire. |
| `IIntegrationEvent` | Published to other services through a message transport. |
| `IInternalCommand` / `InternalCommand` | A command that a domain event asks the application to run. |
| `IHaveIntegrationEvent` | Marker for domain events that can be translated into an integration event. |
| `IntegrationEventWrapper<TDomainEvent>` | Wraps a domain event so it can travel as an integration event. |
| `MessageEnvelope<TMessage>` | Carries a message together with its header dictionary. |

Mapping is done by `IEventMapper`. It returns `null` when a domain event has no mapping for the requested target. `CompositeEventMapper` runs several mappers and combines their results.

```csharp
using Griffin.Core;
using Griffin.Core.Event;

public sealed class OrderPlacedMapper : IEventMapper
{
    public IIntegrationEvent? MapToIntegrationEvent(IDomainEvent @event) =>
        @event is OrderPlaced placed
            ? new OrderPlacedIntegration(placed.OrderId, placed.Total)
            : null;

    public IInternalCommand? MapToInternalCommand(IDomainEvent @event) => null;
}

public sealed record OrderPlacedIntegration(Guid OrderId, decimal Total) : IIntegrationEvent;
```

### Dispatching events

`IEventDispatcher` sends one event or a list of events. The optional `Type` argument lets you send an event as a specific contract type.

```csharp
public sealed class OrderPlacedHandler(IEventDispatcher dispatcher)
{
    public Task HandleAsync(OrderPlaced @event, CancellationToken ct) =>
        dispatcher.SendAsync(@event, cancellationToken: ct);
}

// Batch
await dispatcher.SendAsync(events, cancellationToken: ct);
```

The dispatcher is an abstraction. The transport is provided by a module such as `Griffin.Wolverine`.

### CQRS contracts

Griffin.Core adds thin interfaces over MediatR so handlers share one vocabulary:

```csharp
using Griffin.Core.CQRS;

public sealed record PlaceOrder(Guid CustomerId, IReadOnlyList<OrderLine> Lines) : ICommand<Guid>;

public sealed class PlaceOrderHandler : ICommandHandler<PlaceOrder, Guid>
{
    public Task<Guid> Handle(PlaceOrder request, CancellationToken cancellationToken)
    {
        var orderId = Guid.NewGuid();
        return Task.FromResult(orderId);
    }
}

public sealed record GetOrderSummary(Guid OrderId) : IQuery<OrderSummary>;

public sealed class GetOrderSummaryHandler : IQueryHandler<GetOrderSummary, OrderSummary>
{
    public Task<OrderSummary> Handle(GetOrderSummary request, CancellationToken cancellationToken) =>
        Task.FromResult(new OrderSummary(request.OrderId));
}

public sealed record OrderSummary(Guid OrderId);
```

Use `ICommand` without a type argument when the command returns nothing. It is `ICommand<Unit>`.

### Exceptions

Every exception in the hierarchy derives from `CustomException`, which carries a `HttpStatusCode` and an optional integer `code`. The status code is what `Griffin.ProblemDetails` uses for the response.

| Exception | Default status | Typical use |
|---|---|---|
| `NotFoundException` | 404 | The requested resource does not exist. |
| `ConflictException` | 409 | The request conflicts with current state. |
| `BadRequestException` | 400 | The request is malformed. |
| `ValidationException` | 400 | Input failed validation. |
| `DomainException` | 400 (configurable) | A business rule was violated. |
| `AppException` | 400 (configurable) | Application error with a custom status. |
| `InternalServerException` | 500 | An unexpected failure you want to report explicitly. |
| `CustomException` | 500 (configurable) | Base type for your own exceptions. |

```csharp
using System.Net;
using Griffin.Core.Exception;

public sealed class OrderService
{
    public void Cancel(Order? order)
    {
        if (order is null)
            throw new NotFoundException("Order was not found.", code: 1001);

        if (order.Status == OrderStatus.Shipped)
            throw new ConflictException("A shipped order cannot be cancelled.", code: 1002);

        if (order.Total < 0)
            throw new DomainException("Total cannot be negative.");

        if (order.IsLocked)
            throw new AppException("Order is locked by another process.", HttpStatusCode.Locked);
    }
}
```

`AggregateNotFoundException.For<T>(id)` creates a message such as `Order with id '…' was not found`. It derives from `System.Exception`, not `CustomException`, so it does not carry a status code. Map it yourself if you need an HTTP response.

`GrpcExceptionInterceptor` is an `Interceptor` that converts any exception thrown by a unary gRPC handler into `RpcException` with `StatusCode.Internal` and the original message. It does not read the typed status codes above.

```csharp
builder.Services.AddGrpc(options => options.Interceptors.Add<GrpcExceptionInterceptor>());
```

### Models

`Entity<T>` and `Aggregate<TId>` are abstract records implementing `IEntity<T>` and `IAggregate<TId>`. `IVersion` lets a model expose a version for optimistic concurrency.

```csharp
using Griffin.Core.Model;

public sealed record Order(Guid Id) : Aggregate<Guid>
{
    public OrderStatus Status { get; private set; } = OrderStatus.Draft;
}
```

### Pagination

`ApplyPagingAsync` applies Sieve filtering, sorting, and paging to an `IQueryable<TEntity>` and returns an `IPageList<TEntity>`. It runs the count query first, then fetches the requested page.

```csharp
using Griffin.Core.Pagination;
using Sieve.Services;

public sealed class OrderQueries(AppDbContext db, ISieveProcessor sieve)
{
    public Task<IPageList<Order>> ListAsync(IPageRequest request, CancellationToken ct) =>
        db.Orders
            .Where(o => o.TenantId == tenantId)
            .ApplyPagingAsync(request, sieve, ct);
}
```

`IPageRequest` supplies `PageNumber`, `PageSize`, `SortOrder`, and `Filters`. `IPageList<T>` exposes the items and paging metadata. `PageList<T>` is the default implementation, with `Create`, `Empty`, `HasNext`, and `HasPrevious`.

## API reference

| Type / Member | Purpose |
|---|---|
| `IEventDispatcher.SendAsync<T>(T, Type?, CancellationToken)` | Dispatches one event. |
| `IEventDispatcher.SendAsync<T>(IReadOnlyList<T>, Type?, CancellationToken)` | Dispatches a batch of events. |
| `IEventMapper.MapToIntegrationEvent(IDomainEvent)` | Returns an integration event, or `null`. |
| `IEventMapper.MapToInternalCommand(IDomainEvent)` | Returns an internal command, or `null`. |
| `CompositeEventMapper(IEnumerable<IEventMapper>)` | Combines several mappers. |
| `ICommand<T>`, `ICommandHandler<TCommand, TResponse>` | Command contract and handler. |
| `IQuery<T>`, `IQueryHandler<TQuery, TResponse>` | Query contract and handler. |
| `CustomException(message, statusCode, code)` | Base exception with an HTTP status. |
| `GrpcExceptionInterceptor` | Maps unhandled gRPC exceptions to `RpcException`. |
| `ApplyPagingAsync(IPageRequest, ISieveProcessor, CancellationToken)` | Filter, sort, and page an `IQueryable`. |
| `PageList<T>.Create(items, pageNumber, pageSize, totalItems)` | Builds a page result. |
| `Aggregate<TId>`, `Entity<T>`, `IVersion` | Base model types. |

## Limitations and notes

- `AppException` accepts any `HttpStatusCode`, but `Griffin.ProblemDetails` hard-codes status 400 for it. Use `ConflictException`, `NotFoundException`, or a custom `CustomException` subclass when you need another status in an HTTP response.
- `AggregateNotFoundException` is not a `CustomException`, so no status code is attached.
- `GrpcExceptionInterceptor` maps every exception to `StatusCode.Internal`. Typed statuses are not translated.
- The package references `Grpc.Core.Testing`. It is needed only for gRPC test helpers. Remove it from your build if you do not use gRPC testing.
