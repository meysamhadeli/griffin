# Griffin.TestBase

Reusable fixtures for ASP.NET Core integration tests. They start the application under test with `WebApplicationFactory`, run the infrastructure it needs in containers (PostgreSQL, MongoDB, RabbitMQ, EventStoreDB), seed data, issue fake JWT claims, and provide helpers for database access and messaging.

::: tip
Docker must be running. Fixtures start the containers during `InitializeAsync`. Add `Griffin.TestBase` to an xUnit integration test project.
:::

## When to use

- You write integration tests for a Griffin-based service.
- You want database, HTTP, and message bus helpers without writing container setup yourself.

## Install

```bash
dotnet add package Griffin.TestBase
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.EFCore`
- `Griffin.Mongo`
- `Griffin.Web`

## Fixture and tests

```csharp
using Griffin.TestBase;

public sealed class OrdersFixture : TestWriteFixture<Program, OrdersDbContext>
{
    public OrdersFixture()
    {
        RegisterServices(services =>
            services.AddSingleton<IPaymentGateway, FakePaymentGateway>());
    }
}

public sealed class OrderTests(OrdersFixture fixture)
    : TestWriteBase<Program, OrdersDbContext>(fixture)
{
    [Fact]
    public async Task Get_order_returns_ok()
    {
        var response = await Fixture.HttpClient.GetAsync("/orders/" + Guid.NewGuid());

        Assert.NotEqual(System.Net.HttpStatusCode.InternalServerError, response.StatusCode);
    }

    [Fact]
    public async Task Writes_are_visible_through_the_database()
    {
        await Fixture.ExecuteDbContextAsync(async db =>
        {
            // Arrange or assert against the DbContext.
            await Task.CompletedTask;
        });
    }
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/TestBase/TestBase.cs#L38)

`RegisterServices` replaces or adds services for the test host. Call it from the fixture constructor, before the host starts.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/TestBase/TestBase.cs#L171)

## Seeding

Classes that implement `ITestDataSeeder` are discovered automatically by the fixture. Use them to insert shared reference data.

## Fixture types

| Fixture | Use when |
|---|---|
| `TestWriteFixture<TEntryPoint, TWContext>` | Tests that write through an EF Core context. |
| `TestReadFixture<TEntryPoint, TRContext>` | Tests that use a Mongo read context and insert seed documents. |
| `TestFixture<TEntryPoint, TWContext, TRContext>` | Tests that use both a write and a read context. |

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/TestBase/TestBase.cs#L514)

## API reference

| Member | Purpose |
|---|---|
| `HttpClient` | Client for the test host. |
| `RegisterServices(Action<IServiceCollection>)` | Adds or replaces services in the test host. |
| `ExecuteDbContextAsync` | Runs a delegate with the write context. |
| `InsertAsync` and `InsertMongoDbContextAsync` | Insert seed data. |
| `SendAsync` | Sends a MediatR request through the test host. |
| `Publish` | Publishes a message and waits for the handler. |

## Notes and limitations

- Fake JWT claims are fixed to the admin role and the hardcoded scope `flight-api`. Endpoints that check a different scope will fail in tests.
- Tests run in the `test` environment. Code that reads environment-specific settings should handle `test`.
- Containers add startup time. Share fixtures across tests in a collection.
