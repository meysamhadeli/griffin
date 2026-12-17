# Griffin.Jwt

JWT bearer authentication and authorization policies for ASP.NET Core. It configures the bearer scheme from a `Jwt` configuration section, defines policies for API scopes and admin roles, and provides an HTTP handler that forwards the caller's token to outbound calls.

::: tip
Call `AddJwt` on the service collection and add `UseAuthentication` and `UseAuthorization` to the pipeline. Policies are applied with `RequireAuthorization`.
:::

## When to use

- Your API validates bearer tokens from an identity provider.
- Endpoints need scope or role checks.
- Outbound HTTP calls must carry the caller's access token.

## Install

```bash
dotnet add package Griffin.Jwt
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.Web`

## Registration

```csharp
using Griffin.Jwt;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddJwt();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();
app.Run();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Jwt/JwtExtensions.cs#L12-L74)

Configuration:

```json
{
  "Jwt": {
    "Authority": "https://localhost:5001",
    "Audience": "orders-api"
  }
}
```

## Policies

| Policy | Requirement |
|---|---|
| `nameof(ApiScope)` | Token has the API scope claim for this service. |
| `IdentityConstant.Role.Admin` | Token has the admin role. |

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Jwt/JwtExtensions.cs#L43-L52)

Protect an endpoint:

```csharp
using Griffin.Web;
using Duende.IdentityServer.EntityFramework.Entities;

public sealed class GetOrdersEndpoint : IMinimalEndpoint
{
    public IEndpointRouteBuilder MapEndpoint(IEndpointRouteBuilder builder)
    {
        builder.MapGet("/orders", () => Results.Ok())
            .RequireAuthorization(nameof(ApiScope));

        return builder;
    }
}
```

## Forwarding the caller's token

`AuthHeaderHandler` is a `DelegatingHandler` that copies the incoming `Authorization` header to the outbound request. Register it on the typed or named client that calls another service.

```csharp
builder.Services.AddHttpContextAccessor();
builder.Services.AddTransient<AuthHeaderHandler>();

builder.Services.AddHttpClient("orders")
    .AddHttpMessageHandler<AuthHeaderHandler>();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Jwt/AuthHeaderHandler.cs#L6-L22)

## API reference

| Type or method | Purpose |
|---|---|
| `AddJwt()` | Configures JWT bearer authentication and policies from the `Jwt` section. |
| `AuthHeaderHandler` | Forwards the incoming bearer token to outbound requests. |

## Notes and limitations

- `AddJwt` reads the `Jwt` section. Verify `Authority` and `Audience` are set in each environment, since a missing value is not reported at startup.
- The handler requires `IHttpContextAccessor`. Without `AddHttpContextAccessor`, outbound calls fail at resolution time.
