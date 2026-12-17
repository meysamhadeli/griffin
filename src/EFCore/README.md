# Griffin.EFCore

Griffin.EFCore sets up an EF Core `DbContext` on PostgreSQL with snake_case naming, applies migrations and seed data at startup, and provides a transactional MediatR behavior that dispatches domain events after the handler runs.

::: tip
Register the context with `AddCustomDbContext`, call `UseMigration` once at startup, and add `EfTxBehavior` to the MediatR pipeline. Handlers then write to the context without managing transactions.
:::

## When to use

- You use EF Core with PostgreSQL in an ASP.NET Core service.
- You want migrations and seeding applied on startup.
- You raise domain events from aggregates and want them dispatched after a successful command.

## Install

```bash
dotnet add package Griffin.EFCore
```

## Griffin dependencies

- `Griffin.Core`, for the event and aggregate contracts.
- `Griffin.Polly`, for `RetryOnFailure` used by `EfTxBehavior`.
- `Griffin.Web`, for `AddValidateOptions` and `ICurrentUserProvider`.

## Registration

Your context derives from `AppDbContextBase` and implements `IDbContext`:

```csharp
using Griffin.EFCore;
using Griffin.Core.Model;

public sealed class OrdersDbContext(DbContextOptions<OrdersDbContext> options,
    ICurrentUserProvider currentUser, ILogger<AppDbContextBase> logger)
    : AppDbContextBase(options, currentUser, logger)
{
    public DbSet<Order> Orders => Set<Order>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.FilterSoftDeletedProperties();
        builder.ToSnakeCaseTables();
    }
}
```

Program setup:

```csharp
using Griffin.EFCore;
using MediatR;

var builder = WebApplication.CreateBuilder(args);

builder.AddCustomDbContext<OrdersDbContext>("orders");

builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblyContaining<OrdersDbContext>();
    cfg.AddOpenBehavior(typeof(EfTxBehavior<,>));
});

var app = builder.Build();

app.UseMigration<OrdersDbContext>();

app.Run();
```

The `connectionName` argument is converted to kebab case and read from `ConnectionStrings` (for example `orders` becomes `orders`, and `OrdersDb` becomes `orders-db`). When no connection string with that name exists, the `PostgresOptions.ConnectionString` value is used.

```json
{
  "ConnectionStrings": {
    "orders": "Host=localhost;Database=orders;Username=app;Password=..."
  }
}
```

## Components

| Type | Purpose |
|---|---|
| `AppDbContextBase` | Base context. Handles transactions, saves with concurrency refresh, and tracks domain events. |
| `IDbContext` | Contract for the context, used by `EfTxBehavior`. |
| `EfTxBehavior<TRequest, TResponse>` | MediatR behavior. Opens a `TransactionScope` around the handler and dispatches domain events. |
| `PostgresOptions` | Holds the fallback `ConnectionString`. |
| `ISeedManager` / `SeedManager` | Runs every `IDataSeeder` in the environment, except `test`. |
| `IDataSeeder` | Contract for seed data. |
| `ITestDataSeeder` | Contract for seed data used by tests, run with `ExecuteTestSeedAsync`. |

## Usage

### Write in a handler

The handler changes tracked entities. The behavior saves them and dispatches domain events after the handler returns.

```csharp
using MediatR;

public sealed record ShipOrder(Guid OrderId) : IRequest;

public sealed class ShipOrderHandler(OrdersDbContext db) : IRequestHandler<ShipOrder>
{
    public async Task Handle(ShipOrder request, CancellationToken ct)
    {
        var order = await db.Orders.FindAsync([request.OrderId], ct)
            ?? throw new NotFoundException($"Order {request.OrderId} was not found.");

        order.Ship();
    }
}
```

### Seed data

```csharp
public sealed class CustomerSeeder(OrdersDbContext db) : IDataSeeder
{
    public async Task SeedAllAsync()
    {
        if (await db.Customers.AnyAsync())
        {
            return;
        }

        db.Customers.Add(new Customer("Acme"));
        await db.SaveChangesAsync();
    }
}
```

`SeedManager` resolves the registered `IDataSeeder` and calls `SeedAllAsync` on it, so put all seeding logic inside that method. It skips the run when the environment is named `test`. Tests use `ITestDataSeeder` through `ExecuteTestSeedAsync`.

### Soft delete and naming

`FilterSoftDeletedProperties` adds a query filter `!IsDeleted` to every entity that implements `IEntity`. `ToSnakeCaseTables` renames tables, columns, keys, and foreign keys to snake_case, so `OrderLine` becomes `order_line`.

## Migrations and startup

`UseMigration<TContext>` applies pending migrations and then runs the seeders. It blocks the thread while it runs, so call it once during startup and not per request.

::: warning
`UseMigration` runs migrations on every instance that starts. With several replicas, run migrations from a single deployment step instead.
:::

## Transactions and domain events

`EfTxBehavior` does the following for each request:

1. Opens a `TransactionScope` with `ReadCommitted` isolation.
2. Runs the handler.
3. Reads domain events from the context and dispatches them through `IEventDispatcher`.
4. Saves the context with `RetryOnFailure`, then completes the scope.

::: warning
The scope is completed only when the context has domain events. A command that changes data and raises no events returns without `scope.Complete()`, so its transaction is not committed by this behavior. Raise an event, or move the save and commit into your own transaction handling, for such commands. See the limitations.
:::

## Concurrency

When `SaveChangesAsync` throws `DbUpdateConcurrencyException`, `AppDbContextBase` loads the database values for each conflicting entry and copies them into the original values. If the row was deleted, it logs an error and rethrows. `ProblemDetails` maps the exception to 409.

## API reference

| Type / Member | Purpose |
|---|---|
| `AddCustomDbContext<TContext>(this WebApplicationBuilder, string? connectionName)` | Registers the context, PostgreSQL provider, options, and seed manager. |
| `UseMigration<TContext>(this IApplicationBuilder)` | Applies migrations and runs seeders. |
| `FilterSoftDeletedProperties(this ModelBuilder)` | Adds the soft-delete query filter. |
| `ToSnakeCaseTables(this ModelBuilder)` | Renames tables, columns, and keys to snake_case. |
| `AppDbContextBase.BeginTransactionAsync`, `CommitTransactionAsync`, `RollbackTransactionAsync` | Manual transaction control. |
| `AppDbContextBase.ExecuteTransactionalAsync` | Saves and commits inside the execution strategy. |

## Limitations and notes

- `AddCustomDbContext` configures PostgreSQL. The `DesignTimeDbContextFactoryBase` in this package uses SQL Server, so design-time tooling such as `dotnet ef` targets SQL Server unless you override it.
- `AddCustomDbContext` sets the global Npgsql switch `Npgsql.EnableLegacyTimestampBehavior`. Set this once per process, and check it against your other Npgsql usage.
- `EfTxBehavior` completes its transaction only when domain events exist. Without events, changes are not committed by the behavior.
- `UseMigration` blocks while it runs and migrates every instance that starts.
