# Griffin.ProblemDetails

Griffin.ProblemDetails turns exceptions into RFC 7807 `application/problem+json` responses. Griffin exception types map to fixed HTTP status codes. Any other exception becomes a 500. Empty error responses from the pipeline are written in the same format.

::: tip
Throw a Griffin exception from a handler and the client receives a consistent JSON error. Do not build error responses by hand in each endpoint.
:::

## When to use

- You want one error shape across every endpoint.
- Your handlers throw `ConflictException`, `NotFoundException`, or `ValidationException` and you want those mapped to status codes automatically.

## Install

```bash
dotnet add package Griffin.ProblemDetails
```

## Griffin dependencies

- `Griffin.Core`, for the exception types.

## Registration

Call `UseCustomProblemDetails` on the `WebApplication` before the endpoints and authentication, so that the handler can catch their exceptions.

```csharp
using Griffin.ProblemDetails;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseCustomProblemDetails();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/orders/{id:guid}", (Guid id) => Results.Ok(new { id }));

app.Run();
```

The method extends `WebApplication`, not `IApplicationBuilder`. It is not available on a builder you create yourself.

## Components

The method registers two handlers:

| Handler | Runs for | Response |
|---|---|---|
| `UseStatusCodePages` | Responses that have an error status and no body, such as a 404 from routing. | Problem with the reason phrase as `Detail`. |
| `UseExceptionHandler` | Exceptions thrown from the pipeline. | Problem with the type and mapped status. |

Both set `Content-Type: application/problem+json`.

## Exception handling

### Mapping

Each exception type maps to one status code:

| Exception | Status | Notes |
|---|---|---|
| `ConflictException` | 409 | |
| `ValidationException` | Its own `StatusCode` value | Set on the exception. |
| `BadRequestException` | 400 | |
| `NotFoundException` | 404 | |
| `AppException` | 400 | Always 400, see limitations. |
| `DbUpdateConcurrencyException` | 409 | Raised by EF Core. |
| `RpcException` | 400 | gRPC exception, mapped to 400 over HTTP. |
| Any other exception | 500 | |

### Sample

```csharp
using Griffin.Core.Exception;

public sealed class OrderService(IOrderRepository orders)
{
    public async Task ShipAsync(Guid orderId, CancellationToken ct)
    {
        var order = await orders.FindAsync(orderId, ct)
            ?? throw new NotFoundException($"Order {orderId} was not found.");

        if (order.IsShipped)
        {
            throw new ConflictException("Order is already shipped.");
        }

        order.Ship();
        await orders.SaveAsync(ct);
    }
}
```

A call to `ShipAsync` for an order that has already shipped returns:

```json
{
  "title": "ConflictException",
  "status": 409,
  "detail": "Order is already shipped."
}
```

::: info
`Title` is the exception type name. It is not a standard phrase such as "Conflict". Clients should rely on `status` and `detail`.
:::

### Development details

When `app.Environment.IsDevelopment()` is true, the response also contains an `exception` extension with the full `ToString()` of the error, including the stack trace.

```json
{
  "title": "InvalidOperationException",
  "status": 500,
  "detail": "Something failed.",
  "exception": "System.InvalidOperationException: Something failed. ..."
}
```

::: warning
`Detail` is the raw exception message for every exception, including unknown ones that return 500. Do not put secrets, connection strings, or internal identifiers in exception messages.
:::

## Status code pages

A response with an error status and an empty body is rewritten as a problem. For example, a request to a route that does not exist returns:

```json
{
  "status": 404,
  "detail": "Not Found"
}
```

## API reference

| Type / Member | Purpose |
|---|---|
| `UseCustomProblemDetails(this WebApplication app)` | Adds the status code and exception handlers. Returns the app. |
| `ConflictException`, `NotFoundException`, `BadRequestException`, `AppException` | Griffin exceptions from `Griffin.Core`. |

## Limitations and notes

- `AppException` always returns 400, even when you choose another status. Use `ConflictException` or `NotFoundException` for those cases.
- `RpcException` is mapped to 400 over HTTP. It is not translated to the gRPC status it carries.
- `Detail` exposes the raw message of every exception, including 500 errors. Keep sensitive data out of messages.
- Register `UseCustomProblemDetails` before endpoints and authentication. Exceptions thrown earlier in the pipeline are not converted.
