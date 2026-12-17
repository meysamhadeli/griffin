# Griffin.Mongo

MongoDB integration with a Griffin-style context, a generic repository, and a unit of work. Writes are queued as commands on the context and run together in one transaction when the unit of work commits.

::: tip
Register a context that derives from `MongoDbContext` with `AddMongoDbContext<TContext>()` on the `WebApplicationBuilder`. Entities should implement `IAggregate<TId>`.
:::

## When to use

- Your data lives in MongoDB and you want a repository API similar to the EF Core modules.
- You need several writes to commit together.

## Install

```bash
dotnet add package Griffin.Mongo
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.Web`

## Registration

```csharp
using Griffin.Mongo;

var builder = WebApplication.CreateBuilder(args);

builder.AddMongoDbContext<OrdersMongoContext>();

var app = builder.Build();
app.Run();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Mongo/Extensions.cs#L11-L16)

Configuration:

```json
{
  "MongoOptions": {
    "ConnectionString": "mongodb://localhost:27017",
    "DatabaseName": "orders"
  }
}
```

The Aspire connection string named `mongo` overrides `MongoOptions`.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Mongo/Extensions.cs#L18-L49)

## Context

```csharp
using Griffin.Mongo;
using Microsoft.Extensions.Options;

public sealed class OrdersMongoContext(IOptions<MongoOptions> options) : MongoDbContext(options)
{
}

public sealed class Order : IAggregate<Guid>
{
    public Guid Id { get; set; }
    public string Status { get; set; } = "Pending";
}
```

`MongoDbContext` registers a camelCase convention and `ImmutablePocoConvention`, so immutable records and camelCase field names work without extra configuration.

## Repository

`IMongoRepository<TEntity, TId>` provides reads and writes that go straight to the collection.

```csharp
public sealed class OrderQueries(IMongoRepository<Order, Guid> orders)
{
    public Task<Order?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        orders.FindByIdAsync(id, cancellationToken);
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Mongo/IMongoRepository.cs#L5)

## Transactional writes

Queue writes with `AddCommand` and commit them through `IMongoUnitOfWork<TContext>`. The context runs queued commands in one transaction.

```csharp
using Griffin.Mongo;

public sealed class PlaceOrderHandler(
    OrdersMongoContext context,
    IMongoUnitOfWork<OrdersMongoContext> unitOfWork)
{
    public async Task Handle(Order order, CancellationToken cancellationToken)
    {
        context.AddCommand(() =>
            context.GetCollection<Order>().InsertOneAsync(order));

        await unitOfWork.CommitAsync(cancellationToken);
    }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Mongo/MongoDbContext.cs#L13)

## API reference

| Type or method | Purpose |
|---|---|
| `AddMongoDbContext<TContext>()` | Registers the context, options, and conventions on the builder. |
| `MongoDbContext` | Base context. `GetCollection<T>`, `AddCommand`, `SaveChangesAsync`. |
| `IMongoRepository<TEntity, TId>` | `FindByIdAsync`, `FindOneAsync`, `FindAsync`, `GetAllAsync`, `AddAsync`, `UpdateAsync`, `DeleteAsync`, `DeleteByIdAsync`. |
| `IMongoUnitOfWork<TContext>` | Commits queued commands for a context. |

## Notes and limitations

- Repository methods write directly to the collection and do not join the context's transaction. Use `AddCommand` for writes that must commit together.
- `DeleteRangeAsync` deletes one document instead of the whole range. Do not rely on it until it is fixed; delete with a filter through `AddCommand` if needed.
- `RawQuery` is not implemented and throws `NotImplementedException`.
